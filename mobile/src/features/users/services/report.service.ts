import apiClient from '../../../shared/config/api.config';

export type ReportReason = 'inappropriate_behavior' | 'no_show' | 'fraud' | 'other';

export interface ReportUserPayload {
  reason: ReportReason;
  description?: string;
}

export interface BlockedUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
}

class ReportService {
  async reportUser(targetUserId: string, payload: ReportUserPayload): Promise<void> {
    await apiClient.post(`/users/${targetUserId}/report`, payload);
  }

  async blockUser(targetUserId: string): Promise<void> {
    await apiClient.post(`/users/${targetUserId}/block`);
  }

  async unblockUser(targetUserId: string): Promise<void> {
    await apiClient.delete(`/users/${targetUserId}/block`);
  }

  async getBlockedUsers(): Promise<BlockedUser[]> {
    const response = await apiClient.get<BlockedUser[]>('/users/blocked');
    return response.data;
  }
}

export const reportService = new ReportService();
