import { useEffect, useRef, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { User, UserX, Camera, Music, VolumeX, PawPrint, Cigarette } from 'lucide-react'
import { useAuth } from '../../auth/context/AuthContext'
import { Card, ControlledInput, Button } from '../../../shared/components'
import { userService } from '../services/user.service'
import { reportService } from '../services/report.service'
import { profileSchema, type ProfileFormData } from '../zod-schemas/profile.schema'
import type { AxiosError } from 'axios'
import type { User as UserType } from '../types/user.types'

const DEFAULT_PREFERENCES = { music: false, silence: false, animals: false, smoker: false }

const PREFERENCE_OPTIONS = [
  { name: 'preferences.music' as const, icon: Music, label: 'Musique', description: "J'aime écouter de la musique pendant le trajet" },
  { name: 'preferences.silence' as const, icon: VolumeX, label: 'Silence', description: 'Je préfère les trajets calmes, sans discussion' },
  { name: 'preferences.animals' as const, icon: PawPrint, label: 'Animaux', description: "J'accepte les animaux de compagnie à bord" },
  { name: 'preferences.smoker' as const, icon: Cigarette, label: 'Fumeur', description: 'Il est possible de fumer pendant le trajet' },
]

interface Message {
  type: 'success' | 'error' | ''
  text: string
}

const Profile = () => {
  const { user, updateUser } = useAuth()
  const [message, setMessage] = useState<Message>({ type: '', text: '' })
  const [blockedUsers, setBlockedUsers] = useState<UserType[]>([])
  const [unblockingId, setUnblockingId] = useState<string | null>(null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    reportService.getBlockedUsers().then(setBlockedUsers).catch(() => {})
  }, [])

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    setUploadingPhoto(true)
    try {
      const updatedUser = await userService.uploadPhoto(user._id, file)
      updateUser({ ...user, photo: updatedUser.photo })
      setMessage({ type: 'success', text: 'Photo mise à jour avec succès' })
    } catch {
      setMessage({ type: 'error', text: "Erreur lors de l'upload de la photo" })
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleUnblock = async (userId: string) => {
    setUnblockingId(userId)
    try {
      await reportService.unblockUser(userId)
      setBlockedUsers((prev) => prev.filter((u) => u._id !== userId))
    } catch {
      setMessage({ type: 'error', text: 'Erreur lors du déblocage' })
    } finally {
      setUnblockingId(null)
    }
  }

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
      preferences: DEFAULT_PREFERENCES,
    },
  })

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        bio: user.bio || '',
        preferences: { ...DEFAULT_PREFERENCES, ...user.preferences },
      })
    }
  }, [user, reset])

  const onSubmit = async (data: ProfileFormData) => {
    setMessage({ type: '', text: '' })
    try {
      const updated = await userService.updateProfile(user!._id, data)
      updateUser({ ...user!, ...updated })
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
              <div className="relative w-32 h-32 mx-auto mb-4">
                <div className="w-32 h-32 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden">
                  {user?.photo ? (
                    <img src={user.photo} alt="Photo de profil" className="w-full h-full object-cover" />
                  ) : (
                    <User size={48} className="text-primary-600" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-primary-600 text-white flex items-center justify-center hover:bg-primary-700 disabled:opacity-50 transition-colors shadow-md"
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </div>
              <h2 className="text-xl font-semibold mb-1">{fullName}</h2>
              <p className="text-gray-600 mb-4">{user?.email}</p>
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

                <div className="mb-4">
                  <h3 className="block text-sm font-medium text-gray-700 mb-1">
                    Préférences de trajet
                  </h3>
                  <div className="divide-y divide-gray-100">
                    {PREFERENCE_OPTIONS.map(({ name, icon: Icon, label, description }) => (
                      <Controller
                        key={name}
                        control={control}
                        name={name}
                        render={({ field }) => (
                          <label className="flex items-center justify-between gap-3 py-3 cursor-pointer">
                            <div className="flex items-center gap-3">
                              <Icon size={20} className="text-gray-500" />
                              <div>
                                <p className="text-sm font-medium text-gray-800">{label}</p>
                                <p className="text-xs text-gray-500">{description}</p>
                              </div>
                            </div>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                              className="sr-only"
                            />
                            <div
                              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                                field.value ? 'bg-primary-600' : 'bg-gray-300'
                              }`}
                            >
                              <div
                                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                                  field.value ? 'translate-x-5' : ''
                                }`}
                              />
                            </div>
                          </label>
                        )}
                      />
                    ))}
                  </div>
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

        {/* Blocked users */}
        {blockedUsers.length > 0 && (
          <div className="mt-6">
            <Card>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <UserX size={20} className="text-gray-500" />
                Utilisateurs bloqués
              </h2>
              <div className="space-y-3">
                {blockedUsers.map((blocked) => (
                  <div
                    key={blocked._id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600">
                        {blocked.firstName[0]}{blocked.lastName[0]}
                      </div>
                      <span className="text-sm font-medium text-gray-800">
                        {blocked.firstName} {blocked.lastName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(blocked._id)}
                      disabled={unblockingId === blocked._id}
                      className="text-xs font-medium px-3 py-1 rounded-full border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition-colors"
                    >
                      {unblockingId === blocked._id ? "Déblocage..." : "Débloquer"}
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

export default Profile
