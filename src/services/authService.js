import api from './api'

export const authService = {
  // inscript
  register: async (userData) => {
    const response = await api.post('/auth/register', userData)
    return response.data
  },

  // conx
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials)
    if (response.data.token) {
      localStorage.setItem('token', response.data.token)
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  // deconx
  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  // recup user actuel
  getCurrentUser: () => {
    const user = localStorage.getItem('user')
    return user ? JSON.parse(user) : null
  },

  // Vérifier si l'utilisateur est connecté
  isAuthenticated: () => {
    return !!localStorage.getItem('token')
  },
}
