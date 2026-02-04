import api from './api'

export const rideService = {
  // Rechercher des trajets
  searchRides: async (params) => {
    const response = await api.get('/rides/search', { params })
    return response.data
  },

  // Récupérer tous les trajets
  getAllRides: async () => {
    const response = await api.get('/rides')
    return response.data
  },

  // Récupérer un trajet par ID
  getRideById: async (id) => {
    const response = await api.get(`/rides/${id}`)
    return response.data
  },

  // Créer un nouveau trajet
  createRide: async (rideData) => {
    const response = await api.post('/rides', rideData)
    return response.data
  },

  // Mettre à jour un trajet
  updateRide: async (id, rideData) => {
    const response = await api.put(`/rides/${id}`, rideData)
    return response.data
  },

  // Supprimer un trajet
  deleteRide: async (id) => {
    const response = await api.delete(`/rides/${id}`)
    return response.data
  },

  // Réserver une place
  bookRide: async (rideId, seats) => {
    const response = await api.post(`/rides/${rideId}/book`, { seats })
    return response.data
  },

  // Annuler une réservation
  cancelBooking: async (rideId) => {
    const response = await api.delete(`/rides/${rideId}/book`)
    return response.data
  },

  // Récupérer les trajets d'un utilisateur
  getUserRides: async (userId) => {
    const response = await api.get(`/users/${userId}/rides`)
    return response.data
  },
}
