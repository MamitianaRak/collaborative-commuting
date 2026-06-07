import type { User } from '../../users/types/user.types'
import type { LoginCredentials, RegisterData } from '../zod-schemas/auth.schemas'

export interface AuthResponse {
  token: string
  refreshToken: string
  user: User
}

export interface AuthContextType {
  user: User | null
  login: (credentials: LoginCredentials) => Promise<AuthResponse>
  register: (userData: RegisterData) => Promise<AuthResponse>
  logout: () => Promise<void>
  updateUser: (user: User) => void
  isAuthenticated: boolean
  loading: boolean
}
