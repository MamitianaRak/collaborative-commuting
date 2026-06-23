import axios, { type InternalAxiosRequestConfig, type AxiosError } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_CONFIG } from "../../../shared/config/api.config";
import type {
  CreateRideFormData,
  SearchRideParams,
} from "../zod-schemas/ride.schemas";
import type { Ride, UserRidesResponse, UserBookingsResponse } from "../types/ride.types";

const AUTH_TOKEN_KEY = "@auth_token";
const AUTH_REFRESH_TOKEN_KEY = "@auth_refresh_token";
const AUTH_USER_KEY = "@auth_user";

class RideService {
  private apiClient = axios.create({
    baseURL: API_CONFIG.BASE_URL,
    timeout: API_CONFIG.TIMEOUT,
  });

  private isRefreshing = false;
  private failedQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: unknown) => void;
  }> = [];

  constructor() {
    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.apiClient.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      }
    );

    this.apiClient.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & {
          _retry?: boolean;
        };
        const isAuthRoute = originalRequest?.url?.startsWith("/auth/");

        if (error.response?.status === 401 && isAuthRoute) {
          return Promise.reject(error);
        }

        if (error.response?.status === 401 && !originalRequest._retry) {
          if (this.isRefreshing) {
            return new Promise((resolve, reject) => {
              this.failedQueue.push({
                resolve: (token: string) => {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                  resolve(this.apiClient(originalRequest));
                },
                reject,
              });
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          const refreshToken = await AsyncStorage.getItem(
            AUTH_REFRESH_TOKEN_KEY
          );
          if (!refreshToken) {
            this.isRefreshing = false;
            await this.clearAuthData();
            return Promise.reject(error);
          }

          try {
            const response = await axios.post(
              `${API_CONFIG.BASE_URL}/auth/refresh`,
              {
                refreshToken,
              }
            );
            const { token, refreshToken: newRefreshToken } = response.data;

            await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
            await AsyncStorage.setItem(AUTH_REFRESH_TOKEN_KEY, newRefreshToken);

            originalRequest.headers.Authorization = `Bearer ${token}`;
            this.processQueue(null, token);

            return this.apiClient(originalRequest);
          } catch (refreshError) {
            this.processQueue(refreshError, null);
            await this.clearAuthData();
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(error);
      }
    );
  }

  private processQueue(error: unknown, token: string | null = null): void {
    this.failedQueue.forEach(({ resolve, reject }) => {
      if (token) {
        resolve(token);
      } else {
        reject(error);
      }
    });
    this.failedQueue = [];
  }

  private async clearAuthData(): Promise<void> {
    await AsyncStorage.multiRemove([
      AUTH_TOKEN_KEY,
      AUTH_REFRESH_TOKEN_KEY,
      AUTH_USER_KEY,
    ]);
  }

  async searchRides(params: SearchRideParams): Promise<Ride[]> {
    const response = await this.apiClient.get<{ data: Ride[]; meta: unknown }>(
      "/rides/search",
      { params }
    );
    return response.data.data;
  }

  async getAllRides(): Promise<Ride[]> {
    const response = await this.apiClient.get<Ride[]>("/rides");
    return response.data;
  }

  async getRideById(id: string): Promise<Ride> {
    const response = await this.apiClient.get<Ride>(`/rides/${id}`);
    return response.data;
  }

  async createRide(rideData: CreateRideFormData): Promise<Ride> {
    const response = await this.apiClient.post<Ride>("/rides", rideData);
    return response.data;
  }

  async updateRide(
    id: string,
    rideData: Partial<CreateRideFormData>
  ): Promise<Ride> {
    const response = await this.apiClient.put<Ride>(`/rides/${id}`, rideData);
    return response.data;
  }

  async deleteRide(id: string): Promise<void> {
    await this.apiClient.delete(`/rides/${id}`);
  }

  async bookRide(rideId: string, seats: number): Promise<void> {
    await this.apiClient.post(`/rides/${rideId}/book`, { seats });
  }

  async cancelBooking(rideId: string): Promise<void> {
    await this.apiClient.delete(`/rides/${rideId}/book`);
  }

  async getUserRides(userId: string): Promise<UserRidesResponse> {
    const response = await this.apiClient.get<UserRidesResponse>(
      `/users/${userId}/rides`
    );
    return response.data;
  }

  async getUserBookings(userId: string): Promise<UserBookingsResponse> {
    const response = await this.apiClient.get<UserBookingsResponse>(
      `/users/${userId}/bookings`
    );
    return response.data;
  }

  async getPassengers(rideId: string): Promise<Array<{ _id: string; firstName: string; lastName: string; photo?: string }>> {
    const response = await this.apiClient.get(`/rides/${rideId}/passengers`);
    return response.data;
  }

  async completeRide(rideId: string): Promise<{ message: string }> {
    const response = await this.apiClient.patch<{ message: string }>(`/rides/${rideId}/complete`);
    return response.data;
  }

  async getChatAccess(rideId: string): Promise<{ allowed: boolean; partnerId?: string; partnerName?: string }> {
    const response = await this.apiClient.get<{ allowed: boolean; partnerId?: string; partnerName?: string }>(
      `/rides/${rideId}/chat-access`,
    );
    return response.data;
  }
}

export const rideService = new RideService();
