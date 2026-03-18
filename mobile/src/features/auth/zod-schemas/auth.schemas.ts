import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .min(1,'L\'email est requis')
    .email('Format email invalide'),
  password: z
    .string()
    .min(1,'Le mot de passe est requis'),
})

export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1,'Le prénom est requis'),
    lastName: z
      .string()
      .min(1,'Le nom est requis'),
    email: z
      .string()
      .min(1,'L\'email est requis')
      .email('Format email invalide'),
    phone: z
      .string()
      .min(1,'Le téléphone est requis'),
    password: z
      .string()
      .min(1,'Le mot de passe est requis')
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z
      .string()
      .min(1,'Veuillez confirmer le mot de passe'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, 'L\'email est requis')
    .email('Format email invalide'),
})

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Le token est requis'),
    password: z
      .string()
      .min(1, 'Le mot de passe est requis')
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmPassword: z
      .string()
      .min(1, 'Veuillez confirmer le mot de passe'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

export type LoginCredentials = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
export type RegisterData = Omit<RegisterFormData, 'confirmPassword'>
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
