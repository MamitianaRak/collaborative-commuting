import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_CONFIG } from "../../../shared/config/api.config";
import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
  User,
} from "../types/auth.types";

const AUTH_TOKEN_KEY = "@auth_token";
const AUTH_USER_KEY = "@auth_user";

class AuthService {
  private apiClient = axios.create({
    baseURL: API_CONFIG.BASE_URL,
    timeout: API_CONFIG.TIMEOUT,
  });

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await this.apiClient.post<AuthResponse>(
      "/auth/login",
      credentials
    );
    await this.saveAuthData(response.data);
    return response.data;
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await this.apiClient.post<AuthResponse>(
      "/auth/register",
      data
    );
    await this.saveAuthData(response.data);
    return response.data;
  }

  async logout(): Promise<void> {
    await AsyncStorage.multiRemove([AUTH_TOKEN_KEY, AUTH_USER_KEY]);
  }

  async getCurrentUser(): Promise<User | null> {
    const token = await this.getToken();
    if (!token) return null;

    try {
      this.setAuthHeader(token);
      const response = await this.apiClient.get<User>("/auth/me");
      return response.data;
    } catch {
      await this.logout();
      return null;
    }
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
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(authData.user));
    this.setAuthHeader(authData.token);
  }

  private setAuthHeader(token: string): void {
    this.apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  }
}

export const authService = new AuthService();
