export const formatDate = (date: string | Date): string => {
  return new Date(date).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export const formatTime = (time: string): string => {
  return time
}

export const formatPrice = (price: number | string): string => {
  return `${parseFloat(String(price)).toFixed(2)}€`
}

export const calculateTotalPrice = (price: number, seats: number): number => {
  return price * seats
}
