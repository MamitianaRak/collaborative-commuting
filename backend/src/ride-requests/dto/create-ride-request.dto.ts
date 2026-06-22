import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  Min,
  Max,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateRideRequestDto {
  @IsString()
  @IsNotEmpty({ message: 'Le lieu de départ est requis' })
  @Transform(({ value }) => value?.trim())
  departure: string;

  @IsString()
  @IsNotEmpty({ message: 'La destination est requise' })
  @Transform(({ value }) => value?.trim())
  destination: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  pickupCoordinates: number[]; // [lng, lat]

  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  destinationCoordinates?: number[]; // [lng, lat]

  @IsOptional()
  @IsNumber({}, { message: 'Le nombre de places doit être un nombre' })
  @Min(1, { message: 'Minimum 1 place' })
  @Max(8, { message: 'Maximum 8 places' })
  seats?: number;

  @IsOptional()
  @IsNumber({}, { message: 'Le prix maximum doit être un nombre' })
  @Min(0, { message: 'Le prix ne peut pas être négatif' })
  maxPrice?: number;
}
