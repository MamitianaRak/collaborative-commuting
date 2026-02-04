export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return re.test(email)
}

export const validatePhone = (phone) => {
  const re = /^(\+33|0)[1-9](\d{2}){4}$/
  return re.test(phone.replace(/\s/g, ''))
}

export const validatePassword = (password) => {
  return password.length >= 6
}

export const validateRideForm = (formData) => {
  const errors = {}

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

  if (!formData.price || formData.price < 0) {
    errors.price = 'Le prix doit être supérieur ou égal à 0'
  }

  if (!formData.availableSeats || formData.availableSeats < 1) {
    errors.availableSeats = 'Au moins 1 place doit être disponible'
  }

  return errors
}
