import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlledInput, Button, Card } from '../../../shared/components'
import { rideService } from '../services/ride.service'
import { createRideSchema, type CreateRideFormData } from '../zod-schemas/ride.schemas'
import type { AxiosError } from 'axios'

const CreateRide = () => {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const {
    control,
    handleSubmit,
    register,
    formState: { errors, isSubmitting },
  } = useForm<CreateRideFormData>({
    resolver: zodResolver(createRideSchema),
    defaultValues: {
      departure: '',
      destination: '',
      date: '',
      time: '',
      availableSeats: 1,
      price: 0,
      description: '',
    },
  })

  const onSubmit = async (data: CreateRideFormData) => {
    setServerError('')
    try {
      await rideService.createRide(data)
      navigate('/')
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setServerError(axiosError.response?.data?.message || 'Erreur lors de la création du trajet')
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Proposer un trajet</h1>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)}>
            {serverError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ControlledInput
                control={control}
                name="departure"
                label="Départ"
                placeholder="Ville de départ"
                required
              />

              <ControlledInput
                control={control}
                name="destination"
                label="Destination"
                placeholder="Ville d'arrivée"
                required
              />

              <ControlledInput
                control={control}
                name="date"
                label="Date"
                type="date"
                required
              />

              <ControlledInput
                control={control}
                name="time"
                label="Heure"
                type="time"
                required
              />

              <ControlledInput
                control={control}
                name="availableSeats"
                label="Places disponibles"
                type="number"
                min={1}
                max={8}
                required
              />

              <ControlledInput
                control={control}
                name="price"
                label="Prix par personne (€)"
                type="number"
                min={0}
                step={0.5}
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
                rows={4}
                className={`input-field resize-none ${errors.description ? 'border-red-500' : ''}`}
                placeholder="Informations supplémentaires sur le trajet..."
                {...register('description')}
              />
              {errors.description && (
                <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
              )}
            </div>

            <div className="flex gap-4">
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Création...' : 'Publier le trajet'}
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
