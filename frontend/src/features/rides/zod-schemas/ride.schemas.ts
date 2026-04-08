import { z } from 'zod'

export const createRideSchema = z.object({
  departure: z
    .string()
    .min(1, 'Le lieu de départ est requis'),
  destination: z
    .string()
    .min(1, 'La destination est requise'),
  departureCoordinates: z
    .array(z.number())
    .length(2)
    .optional(),
  destinationCoordinates: z
    .array(z.number())
    .length(2)
    .optional(),
  date: z
    .string()
    .min(1, 'La date est requise'),
  time: z
    .string()
    .min(1, "L'heure est requise"),
  availableSeats: z
    .number()
    .min(1, 'Minimum 1 place')
    .max(8, 'Maximum 8 places'),
  price: z
    .number()
    .min(0, 'Le prix ne peut pas être négatif'),
  description: z
    .string()
    .optional(),
  isImmediate: z
    .boolean()
    .optional(),
})

export const searchRideSchema = z.object({
  departure: z
    .string()
    .min(1,'Le lieu de départ est requis'),
  destination: z
    .string()
    .min(1,'La destination est requise'),
  date: z
    .string()
    .min(1,'La date est requise'),
})

export type CreateRideFormData = z.infer<typeof createRideSchema>
export type SearchParams = z.infer<typeof searchRideSchema>
