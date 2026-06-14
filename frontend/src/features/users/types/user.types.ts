export interface UserPreferences {
  music: boolean
  silence: boolean
  animals: boolean
  smoker: boolean
}

export interface User {
  _id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  bio?: string
  photo?: string
  isDriver?: boolean
  rating: number
  ratingCount: number
  preferences?: UserPreferences
  createdAt: string
}
