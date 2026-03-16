import type { RideFormData } from '../../features/rides/types/ride.types'

export const validateEmail = (email: string): boolean => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

export const validatePhone = (phone: string): boolean => {
  const re = /^(\+33|0)[1-9](\d{2}){4}$/
  return re.test(phone.replace(/\s/g, ''))
}

export const validatePassword = (password: string): boolean => {
  return password.length >= 6
}

export const validateRideForm = (formData: RideFormData): Record<string, string> => {
  const errors: Record<string, string> = {}

  if (!formData.departure?.trim()) {
    errors.departure = 'Le lieu de départ est requis'
  }

  if (!formData.destination?.trim()) {
    errors.destination = 'La destination est requise'
  }

  if (!formData.date) {
    errors.date = 'La date est requise'
  }

  if (!formData.time) {
    errors.time = "L'heure est requise"
  }

  if (!formData.price || Number(formData.price) < 0) {
    errors.price = 'Le prix doit être supérieur ou égal à 0'
  }

  if (!formData.availableSeats || formData.availableSeats < 1) {
    errors.availableSeats = 'Au moins 1 place doit être disponible'
  }

  return errors
}
