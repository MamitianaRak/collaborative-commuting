import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  IsIn,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateRideDto {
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

  @IsDateString({}, { message: 'Format de date invalide' })
  @IsNotEmpty({ message: 'La date est requise' })
  date: string;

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

  @IsBoolean()
  @IsOptional()
  isImmediate?: boolean;

  @IsString()
  @IsOptional()
  @IsIn(['automatic', 'manual'])
  approvalMode?: 'automatic' | 'manual';
}
