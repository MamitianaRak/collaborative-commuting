import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ControlledInput, Button, Card } from '../../../shared/components'
import { authService } from '../services/auth.service'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '../zod-schemas/auth.schemas'
import type { AxiosError } from 'axios'

const ForgotPassword = () => {
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState('')
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setServerError('')
    setSuccess('')
    try {
      const response = await authService.forgotPassword(data.email)
      setSuccess(response.message)
    } catch (err) {
      const axiosError = err as AxiosError<{ message: string }>
      setServerError(axiosError.response?.data?.message || 'Une erreur est survenue')
    }
  }

  return (
    <div className="min-h-[calc(100vh-theme(spacing.16))] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Mot de passe oublié</h2>
          <p className="text-gray-600 mt-2">
            Entrez votre email pour recevoir un lien de réinitialisation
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
                {success}
              </div>
            )}

            <ControlledInput
              control={control}
              name="email"
              label="Email"
              type="email"
              placeholder="votre@email.com"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Envoi...' : 'Envoyer le lien'}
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

export default ForgotPassword
