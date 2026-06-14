import apiClient from "../../../shared/config/api.config";
import type { UserPreferences } from "../../auth/types/auth.types";

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  bio?: string;
  preferences?: UserPreferences;
}

export interface UserProfile {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  bio?: string;
  photo?: string;
  isDriver: boolean;
  rating: number;
  ratingCount: number;
  preferences?: UserPreferences;
}

class UserService {
  async updateProfile(userId: string, data: UpdateProfileData): Promise<UserProfile> {
    const response = await apiClient.put(`/users/${userId}`, data);
    return response.data;
  }

  async uploadPhoto(userId: string, imageUri: string, mimeType: string): Promise<UserProfile> {
    const filename = imageUri.split('/').pop() || 'photo.jpg';
    // eslint-disable-next-line no-undef
    const body = new FormData();
    body.append('photo', { uri: imageUri, name: filename, type: mimeType } as unknown as Blob);

    const response = await apiClient.post(`/users/${userId}/photo`, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }
}

export const userService = new UserService();
