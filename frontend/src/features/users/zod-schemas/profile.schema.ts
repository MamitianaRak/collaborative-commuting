import { z } from 'zod'

export const preferencesSchema = z.object({
  music: z.boolean(),
  silence: z.boolean(),
  animals: z.boolean(),
  smoker: z.boolean(),
})

export const profileSchema = z.object({
  firstName: z
    .string()
    .min(1,'Le prénom est requis'),
  lastName: z
    .string()
    .min(1,'Le nom est requis'),
  phone: z
    .string()
    .min(1,'Le téléphone est requis'),
  bio: z
    .string()
    .max(200, 'La bio ne doit pas dépasser 200 caractères'),
  preferences: preferencesSchema,
})

export type ProfileFormData = z.infer<typeof profileSchema>
