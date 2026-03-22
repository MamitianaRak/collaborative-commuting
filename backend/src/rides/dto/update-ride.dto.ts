import {
  IsString,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsArray,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateRideDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  departure?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  destination?: string;

  @IsOptional()
  @IsArray()
  departureCoordinates?: number[];

  @IsOptional()
  @IsArray()
  destinationCoordinates?: number[];

  @IsDateString({}, { message: 'Format de date invalide' })
  @IsOptional()
  date?: string;

  @IsString()
  @IsOptional()
  time?: string;

  @IsNumber({}, { message: 'Le nombre de places doit être un nombre' })
  @Min(1, { message: 'Minimum 1 place' })
  @Max(8, { message: 'Maximum 8 places' })
  @IsOptional()
  availableSeats?: number;

  @IsNumber({}, { message: 'Le prix doit être un nombre' })
  @Min(0, { message: 'Le prix ne peut pas être négatif' })
  @IsOptional()
  price?: number;

  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'La description ne doit pas dépasser 500 caractères' })
  @Transform(({ value }) => value?.trim())
  description?: string;

  @IsBoolean()
  @IsOptional()
  isImmediate?: boolean;
}
