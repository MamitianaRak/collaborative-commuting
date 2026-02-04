import api from './api'

export const userService = {
  // Récupérer le profil utilisateur
  getUserProfile: async (userId) => {
    const response = await api.get(`/users/${userId}`)
    return response.data
  },

  // Mettre à jour le profil
  updateProfile: async (userId, userData) => {
    const response = await api.put(`/users/${userId}`, userData)
    return response.data
  },

  // Récupérer les réservations d'un utilisateur
  getUserBookings: async (userId) => {
    const response = await api.get(`/users/${userId}/bookings`)
    return response.data
  },

  // Noter un utilisateur
  rateUser: async (userId, rating) => {
    const response = await api.post(`/users/${userId}/rate`, { rating })
    return response.data
  },
}
