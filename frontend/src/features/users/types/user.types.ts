export interface User {
  _id: string
  name: string
  email: string
  phone: string
  bio?: string
  rating?: number
  role: 'user' | 'admin'
  createdAt: string
}

export interface ProfileFormData {
  name: string
  email: string
  phone: string
  bio: string
}
