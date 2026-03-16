import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input, Button, Card } from '../../../shared/components'
import { rideService } from '../services/ride.service'
import type { RideFormData } from '../types/ride.types'
import type { AxiosError } from 'axios'

const CreateRide = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState<RideFormData>({
    departure: '',
    destination: '',
    date: '',
    time: '',
    availableSeats: 1,
    price: '',
    description: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await rideService.createRide(formData)
      navigate('/dashboard')
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setError(axiosError.response?.data?.message || 'Erreur lors de la création du trajet')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Proposer un trajet</h1>

        <Card>
          <form onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Départ"
                name="departure"
                value={formData.departure}
                onChange={handleChange}
                placeholder="Ville de départ"
                required
              />

              <Input
                label="Destination"
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                placeholder="Ville d'arrivée"
                required
              />

              <Input
                label="Date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
                required
              />

              <Input
                label="Heure"
                name="time"
                type="time"
                value={formData.time}
                onChange={handleChange}
                required
              />

              <Input
                label="Places disponibles"
                name="availableSeats"
                type="number"
                min={1}
                max={8}
                value={formData.availableSeats}
                onChange={handleChange}
                required
              />

              <Input
                label="Prix par personne (€)"
                name="price"
                type="number"
                min={0}
                step={0.5}
                value={formData.price}
                onChange={handleChange}
                placeholder="15"
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={4}
                className="input-field resize-none"
                placeholder="Informations supplémentaires sur le trajet..."
              />
            </div>

            <div className="flex gap-4">
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                disabled={loading}
              >
                {loading ? 'Création...' : 'Publier le trajet'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(-1)}
              >
                Annuler
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}

export default CreateRide
