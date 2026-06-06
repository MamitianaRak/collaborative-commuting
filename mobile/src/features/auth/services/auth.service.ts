import axios, { type InternalAxiosRequestConfig, type AxiosError } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_CONFIG } from "../../../shared/config/api.config";
import type { LoginCredentials, RegisterData } from "../zod-schemas/auth.schemas";
import type { AuthResponse, User } from "../types/auth.types";

const AUTH_TOKEN_KEY = "@auth_token";
const AUTH_REFRESH_TOKEN_KEY = "@auth_refresh_token";
const AUTH_USER_KEY = "@auth_user";

class AuthService {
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
    // Request interceptor
    this.apiClient.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
    );

    // Response interceptor avec refresh automatique
    this.apiClient.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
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

          const refreshToken = await AsyncStorage.getItem(AUTH_REFRESH_TOKEN_KEY);
          if (!refreshToken) {
            this.isRefreshing = false;
            await this.clearAuthData();
            return Promise.reject(error);
          }

          try {
            const response = await axios.post(`${API_CONFIG.BASE_URL}/auth/refresh`, { refreshToken });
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
      },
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

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await this.apiClient.post<AuthResponse>(
      "/auth/login",
      credentials,
    );
    await this.saveAuthData(response.data);
    return response.data;
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await this.apiClient.post<AuthResponse>(
      "/auth/register",
      data,
    );
    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await this.apiClient.post("/auth/logout");
    } catch {
      // Ignorer les erreurs (token déjà expiré, etc.)
    }
    await this.clearAuthData();
  }

  async forgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
    const response = await this.apiClient.post("/auth/forgot-password", { email });
    return response.data;
  }

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const response = await this.apiClient.post("/auth/reset-password", { token, password });
    return response.data;
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const response = await this.apiClient.get(`/auth/verify-email?token=${token}`);
    return response.data;
  }

  async getToken(): Promise<string | null> {
    return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  }

  async getStoredUser(): Promise<User | null> {
    const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
  }

  private async saveAuthData(authData: AuthResponse): Promise<void> {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, authData.token);
    await AsyncStorage.setItem(AUTH_REFRESH_TOKEN_KEY, authData.refreshToken);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(authData.user));
  }

  private async clearAuthData(): Promise<void> {
    await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_REFRESH_TOKEN_KEY, AUTH_USER_KEY]);
  }
}

export const authService = new AuthService();
