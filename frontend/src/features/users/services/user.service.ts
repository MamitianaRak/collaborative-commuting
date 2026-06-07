import api from '../../../shared/config/api.config'
import type { User } from '../types/user.types'
import type { ProfileFormData } from '../zod-schemas/profile.schema'
import type { UserBookingsResponse } from '../../rides/types/ride.types'

export const userService = {
  // Récupérer le profil utilisateur
  getUserProfile: async (userId: string): Promise<User> => {
    const response = await api.get(`/users/${userId}`)
    return response.data
  },

  // Mettre à jour le profil
  updateProfile: async (userId: string, userData: ProfileFormData): Promise<User> => {
    const response = await api.put(`/users/${userId}`, userData)
    return response.data
  },

  // Récupérer les réservations d'un utilisateur
  getUserBookings: async (userId: string): Promise<UserBookingsResponse> => {
    const response = await api.get(`/users/${userId}/bookings`)
    return response.data
  },

  // Noter un utilisateur
  rateUser: async (userId: string, rating: number): Promise<void> => {
    const response = await api.post(`/users/${userId}/rate`, { rating })
    return response.data
  },

  // Upload photo de profil
  uploadPhoto: async (userId: string, file: File): Promise<User> => {
    const formData = new FormData()
    formData.append('photo', file)
    const response = await api.post(`/users/${userId}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}
