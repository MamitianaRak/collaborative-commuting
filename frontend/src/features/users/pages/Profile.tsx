import { useState, useEffect, type ChangeEvent, type FormEvent } from 'react'
import { useAuth } from '../../auth/context/AuthContext'
import { Card, Input, Button } from '../../../shared/components'
import { userService } from '../services/user.service'
import type { ProfileFormData } from '../types/user.types'
import type { AxiosError } from 'axios'

interface Message {
  type: 'success' | 'error' | ''
  text: string
}

const Profile = () => {
  const { user } = useAuth()
  const [formData, setFormData] = useState<ProfileFormData>({
    name: '',
    email: '',
    phone: '',
    bio: '',
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<Message>({ type: '', text: '' })

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
      })
    }
  }, [user])

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      await userService.updateProfile(user!._id, formData)
      setMessage({ type: 'success', text: 'Profil mis à jour avec succès' })
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setMessage({
        type: 'error',
        text: axiosError.response?.data?.message || 'Erreur lors de la mise à jour'
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Mon profil</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="lg:col-span-1">
            <div className="text-center">
              <div className="w-32 h-32 mx-auto rounded-full bg-primary-100 flex items-center justify-center mb-4">
                <span className="text-6xl">👤</span>
              </div>
              <h2 className="text-xl font-semibold mb-1">{user?.name}</h2>
              <p className="text-gray-600 mb-4">{user?.email}</p>
              <div className="flex items-center justify-center gap-1 text-lg">
                <span>⭐</span>
                <span className="font-medium">{user?.rating || '5.0'}</span>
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

              <form onSubmit={handleSubmit}>
                <Input
                  label="Nom complet"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />

                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />

                <Input
                  label="Téléphone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />

                <div className="mb-4">
                  <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
                    Bio
                  </label>
                  <textarea
                    id="bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    rows={4}
                    className="input-field resize-none"
                    placeholder="Parlez-nous un peu de vous..."
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading}
                >
                  {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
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
