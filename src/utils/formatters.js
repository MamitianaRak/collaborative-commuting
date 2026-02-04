export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export const formatTime = (time) => {
  return time
}

export const formatPrice = (price) => {
  return `${parseFloat(price).toFixed(2)}€`
}

export const calculateTotalPrice = (price, seats) => {
  return price * seats
}
