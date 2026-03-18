import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { User, Star } from 'lucide-react'
import { useAuth } from '../../auth/context/AuthContext'
import { Card, ControlledInput, Button } from '../../../shared/components'
import { userService } from '../services/user.service'
import { profileSchema, type ProfileFormData } from '../zod-schemas/profile.schema'
import type { AxiosError } from 'axios'

interface Message {
  type: 'success' | 'error' | ''
  text: string
}

const Profile = () => {
  const { user } = useAuth()
  const [message, setMessage] = useState<Message>({ type: '', text: '' })

  const {
    control,
    handleSubmit,
    reset,
    register,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      bio: '',
    },
  })

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        bio: user.bio || '',
      })
    }
  }, [user, reset])

  const onSubmit = async (data: ProfileFormData) => {
    setMessage({ type: '', text: '' })
    try {
      await userService.updateProfile(user!._id, data)
      setMessage({ type: 'success', text: 'Profil mis à jour avec succès' })
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setMessage({
        type: 'error',
        text: axiosError.response?.data?.message || 'Erreur lors de la mise à jour'
      })
    }
  }

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ')

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Mon profil</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="lg:col-span-1">
            <div className="text-center">
              <div className="w-32 h-32 mx-auto rounded-full bg-primary-100 flex items-center justify-center mb-4">
                <User size={48} className="text-primary-600" />
              </div>
              <h2 className="text-xl font-semibold mb-1">{fullName}</h2>
              <p className="text-gray-600 mb-4">{user?.email}</p>
              <div className="flex items-center justify-center gap-1 text-lg">
                <Star size={18} className="text-yellow-400 fill-yellow-400" />
                <span className="font-medium">
                  {user?.rating || 0} ({user?.ratingCount || 0} avis)
                </span>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Membre depuis {new Date(user?.createdAt || Date.now()).getFullYear()}
              </p>
            </div>
          </Card>

          {/* Edit Form */}
          <div className="lg:col-span-2">
            <Card>
              <h2 className="text-xl font-semibold mb-6">Informations personnelles</h2>

              {message.text && (
                <div
                  className={`p-3 rounded-lg mb-4 ${
                    message.type === 'success'
                      ? 'bg-green-50 text-green-600'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  {message.text}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)}>
                <ControlledInput
                  control={control}
                  name="firstName"
                  label="Prénom"
                  required
                />

                <ControlledInput
                  control={control}
                  name="lastName"
                  label="Nom"
                  required
                />

                <ControlledInput
                  control={control}
                  name="phone"
                  label="Téléphone"
                  type="tel"
                  required
                />

                <div className="mb-4">
                  <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    rows={4}
                    className={`input-field resize-none ${errors.bio ? 'border-red-500' : ''}`}
                    placeholder="Parlez-nous un peu de vous..."
                    {...register('bio')}
                  />
                  {errors.bio && (
                    <p className="text-red-500 text-sm mt-1">{errors.bio.message}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Enregistrement...' : 'Enregistrer les modifications'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile
