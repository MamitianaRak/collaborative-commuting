import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlledInput, Button, Card } from '../../../shared/components'
import { rideService } from '../services/ride.service'
import { createRideSchema, type CreateRideFormData } from '../zod-schemas/ride.schemas'
import LocationPicker from '../components/LocationPicker'
import { Zap, Clock } from 'lucide-react'
import type { AxiosError } from 'axios'

const CreateRide = () => {
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const {
    control,
    handleSubmit,
    register,
    watch,
    setValue,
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
      isImmediate: false,
    },
  })

  const isImmediate = watch('isImmediate')

  const handleImmediateToggle = (immediate: boolean) => {
    setValue('isImmediate', immediate)
    if (immediate) {
      const now = new Date()
      setValue('date', now.toISOString().split('T')[0])
      setValue('time', now.toTimeString().slice(0, 5))
    } else {
      setValue('date', '')
      setValue('time', '')
    }
  }

  const onSubmit = async (data: CreateRideFormData) => {
    setServerError('')
    try {
      await rideService.createRide(data)
      navigate('/dashboard')
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setServerError(axiosError.response?.data?.message || 'Error creating ride')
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

            {/* Immediate toggle */}
            <div className="flex gap-3 mb-6">
              <button
                type="button"
                onClick={() => handleImmediateToggle(false)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 transition-colors ${
                  !isImmediate
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Clock size={20} />
                <span className="font-medium">Planifier</span>
              </button>
              <button
                type="button"
                onClick={() => handleImmediateToggle(true)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border-2 transition-colors ${
                  isImmediate
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
              >
                <Zap size={20} />
                <span className="font-medium">Maintenant</span>
              </button>
            </div>

            {/* Location pickers with map */}
            <LocationPicker
              label="Départ"
              value={watch('departure')}
              coordinates={watch('departureCoordinates')}
              onLocationChange={(name, coords) => {
                setValue('departure', name, { shouldValidate: true })
                setValue('departureCoordinates', coords)
              }}
              placeholder="Ville de départ"
              error={errors.departure?.message}
            />

            <LocationPicker
              label="Destination"
              value={watch('destination')}
              coordinates={watch('destinationCoordinates')}
              onLocationChange={(name, coords) => {
                setValue('destination', name, { shouldValidate: true })
                setValue('destinationCoordinates', coords)
              }}
              placeholder="Ville d'arrivée"
              error={errors.destination?.message}
            />

            {/* Date/Time - hidden if immediate */}
            {!isImmediate && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                label="Prix par personne (Ar)"
                type="number"
                min={0}
                placeholder="15000"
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
                className={`w-full border rounded-lg px-3 py-2 resize-none ${errors.description ? 'border-red-500' : 'border-gray-300'} focus:ring-2 focus:ring-primary-500 focus:border-transparent`}
                placeholder="Point de rendez-vous, informations utiles..."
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
                {isSubmitting ? 'Création...' : isImmediate ? 'Partir maintenant' : 'Publier le trajet'}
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
