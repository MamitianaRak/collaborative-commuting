import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsDateString,
  IsArray,
  IsIn,
  ArrayMinSize,
  ArrayMaxSize,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateRideSubscriptionDto {
  @IsString()
  @IsNotEmpty({ message: 'Le lieu de départ est requis' })
  @Transform(({ value }) => value?.trim())
  departure: string;

  @IsString()
  @IsNotEmpty({ message: 'La destination est requise' })
  @Transform(({ value }) => value?.trim())
  destination: string;

  @IsOptional()
  @IsArray()
  departureCoordinates?: number[]; // [lng, lat]

  @IsOptional()
  @IsArray()
  destinationCoordinates?: number[]; // [lng, lat]

  @IsArray()
  @ArrayMinSize(1, { message: 'Sélectionnez au moins un jour de la semaine' })
  @ArrayMaxSize(7, { message: 'Maximum 7 jours' })
  @IsIn([0, 1, 2, 3, 4, 5, 6], { each: true, message: 'Jour de la semaine invalide' })
  daysOfWeek: number[]; // 0 = Sunday ... 6 = Saturday

  @IsString()
  @IsNotEmpty({ message: "L'heure est requise" })
  time: string;

  @IsNumber({}, { message: 'Le nombre de places doit être un nombre' })
  @Min(1, { message: 'Minimum 1 place' })
  @Max(8, { message: 'Maximum 8 places' })
  availableSeats: number;

  @IsNumber({}, { message: 'Le prix doit être un nombre' })
  @Min(0, { message: 'Le prix ne peut pas être négatif' })
  price: number;

  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'La description ne doit pas dépasser 500 caractères' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @IsString()
  @IsOptional()
  @IsIn(['automatic', 'manual'])
  approvalMode?: 'automatic' | 'manual';

  @IsDateString({}, { message: 'Format de date invalide' })
  @IsOptional()
  startDate?: string;

  @IsDateString({}, { message: 'Format de date invalide' })
  @IsOptional()
  endDate?: string;
}
