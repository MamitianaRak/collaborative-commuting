import api from '../../../shared/config/api.config'
import type { CreateReportData, ReportReason } from '../types/report.types'
import type { User } from '../types/user.types'

export const reportService = {
  // Signaler un utilisateur
  reportUser: async (userId: string, reason: ReportReason, description?: string): Promise<void> => {
    const data: CreateReportData = { reason, ...(description ? { description } : {}) }
    const response = await api.post(`/users/${userId}/report`, data)
    return response.data
  },

  // Bloquer un utilisateur
  blockUser: async (userId: string): Promise<void> => {
    const response = await api.post(`/users/${userId}/block`)
    return response.data
  },

  // Débloquer un utilisateur
  unblockUser: async (userId: string): Promise<void> => {
    const response = await api.delete(`/users/${userId}/block`)
    return response.data
  },

  // Récupérer les utilisateurs bloqués
  getBlockedUsers: async (): Promise<User[]> => {
    const response = await api.get('/users/me/blocked')
    return response.data
  },
}
