import type { User } from '../../users/types/user.types'

export interface Ride {
  _id: string
  departure: string
  destination: string
  date: string
  time: string
  availableSeats: number
  price: number
  description?: string
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  driver?: Pick<User, '_id' | 'firstName' | 'lastName' | 'rating'>
  bookings?: Booking[]
}

export interface Booking {
  _id: string
  ride: string | Ride
  user: string | User
  seats: number
  status: 'pending' | 'confirmed' | 'cancelled'
}
