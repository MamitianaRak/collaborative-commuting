import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { authService } from '../services/auth.service'
import type { LoginCredentials, RegisterData } from '../zod-schemas/auth.schemas'
import type { AuthResponse, AuthContextType } from '../types/auth.types'
import type { User } from '../../users/types/user.types'

const AuthContext = createContext<AuthContextType | null>(null)

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Charger l'utilisateur depuis le localStorage au montage
    const currentUser = authService.getCurrentUser()
    setUser(currentUser)
    setLoading(false)
  }, [])

  const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const data = await authService.login(credentials)
    setUser(data.user)
    return data
  }

  const register = async (userData: RegisterData): Promise<AuthResponse> => {
    const data = await authService.register(userData)
    return data
  }

  const logout = async () => {
    await authService.logout()
    setUser(null)
  }

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser)
    localStorage.setItem('user', JSON.stringify(updatedUser))
  }

  const value: AuthContextType = {
    user,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
