import { z } from "zod";

const locationCoordinatesSchema = z
  .tuple([
    z.number({ message: "Longitude invalide" }),
    z.number({ message: "Latitude invalide" }),
  ])
  .refine(([lng]) => lng >= -180 && lng <= 180, {
    message: "Longitude hors limites",
  })
  .refine(([, lat]) => lat >= -90 && lat <= 90, {
    message: "Latitude hors limites",
  });

const buildDateTime = (date: string, time: string): Date | null => {
  if (!date || !time) return null;
  const combined = new Date(`${date}T${time}:00`);
  return Number.isNaN(combined.getTime()) ? null : combined;
};

export const createRideSchema = z
  .object({
    departure: z.string().trim().min(2, "Le lieu de départ est requis"),
    destination: z.string().trim().min(2, "La destination est requise"),
    departureCoordinates: locationCoordinatesSchema.optional(),
    destinationCoordinates: locationCoordinatesSchema.optional(),
    date: z.string().trim().min(1, "La date est requise"),
    time: z.string().trim().min(1, "L'heure est requise"),
    availableSeats: z
      .number()
      .int("Le nombre de places doit être un entier")
      .min(1, "Minimum 1 place")
      .max(8, "Maximum 8 places"),
    price: z
      .number()
      .min(0, "Le prix ne peut pas être négatif")
      .max(1000, "Le prix ne peut pas dépasser 1000€"),
    description: z
      .string()
      .trim()
      .max(500, "La description ne doit pas dépasser 500 caractères")
      .optional(),
    isImmediate: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    const normalizedDeparture = values.departure.trim().toLowerCase();
    const normalizedDestination = values.destination.trim().toLowerCase();

    if (normalizedDeparture === normalizedDestination) {
      ctx.addIssue({
        code: "custom",
        message: "Le lieu de départ et la destination doivent être différents",
        path: ["destination"],
      });
    }

    if (!values.departureCoordinates) {
      ctx.addIssue({
        code: "custom",
        message: "Sélectionnez un point de départ valide dans la liste",
        path: ["departureCoordinates"],
      });
    }

    if (!values.destinationCoordinates) {
      ctx.addIssue({
        code: "custom",
        message: "Sélectionnez une destination valide dans la liste",
        path: ["destinationCoordinates"],
      });
    }

    if (
      values.departureCoordinates &&
      values.destinationCoordinates &&
      values.departureCoordinates[0] === values.destinationCoordinates[0] &&
      values.departureCoordinates[1] === values.destinationCoordinates[1]
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Le point de départ et la destination doivent être différents",
        path: ["destinationCoordinates"],
      });
    }

    const departureDateTime = buildDateTime(values.date, values.time);
    if (!departureDateTime) {
      ctx.addIssue({
        code: "custom",
        message: "Date/heure invalide",
        path: ["time"],
      });
      return;
    }

    if (!values.isImmediate && departureDateTime.getTime() < Date.now()) {
      ctx.addIssue({
        code: "custom",
        message: "La date et l'heure du trajet doivent être dans le futur",
        path: ["time"],
      });
    }
  });

export const searchRideSchema = z.object({
  departure: z.string().trim().min(1, "Le lieu de départ est requis"),
  destination: z.string().trim().min(1, "La destination est requise"),
  date: z.string().trim().min(1, "La date est requise"),
});

export type CreateRideFormData = z.infer<typeof createRideSchema>;
export type SearchRideParams = z.infer<typeof searchRideSchema>;
