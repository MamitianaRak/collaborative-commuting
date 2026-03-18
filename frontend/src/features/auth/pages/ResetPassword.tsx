import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlledInput, Button, Card } from '../../../shared/components'
import { authService } from '../services/auth.service'
import { resetPasswordSchema, type ResetPasswordFormData } from '../zod-schemas/auth.schemas'
import type { AxiosError } from 'axios'

const ResetPassword = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState('')

  const tokenFromUrl = searchParams.get('token') || ''

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: tokenFromUrl,
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (data: ResetPasswordFormData) => {
    setServerError('')
    setSuccess('')
    try {
      const response = await authService.resetPassword(data.token, data.password)
      setSuccess(response.message)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setServerError(axiosError.response?.data?.message || 'Token invalide ou expiré')
    }
  }

  return (
    <div className="min-h-[calc(100vh-theme(spacing.16))] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Nouveau mot de passe</h2>
          <p className="text-gray-600 mt-2">
            Choisissez un nouveau mot de passe
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)}>
            {serverError && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {serverError}
              </div>
            )}

            {success && (
              <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4">
                {success} Redirection...
              </div>
            )}

            {!tokenFromUrl && (
              <ControlledInput
                control={control}
                name="token"
                label="Token de réinitialisation"
                placeholder="Collez le token reçu"
                required
              />
            )}

            <ControlledInput
              control={control}
              name="password"
              label="Nouveau mot de passe"
              type="password"
              placeholder="••••••••"
              required
            />

            <ControlledInput
              control={control}
              name="confirmPassword"
              label="Confirmer le mot de passe"
              type="password"
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting || !!success}
            >
              {isSubmitting ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              <Link to="/login" className="text-primary-600 hover:text-primary-700 font-medium">
                Retour à la connexion
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  )
}

export default ResetPassword
