import { IsNumber, IsOptional, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export class NearbyRideRequestDto {
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'La latitude doit être un nombre' })
  lat: number;

  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'La longitude doit être un nombre' })
  lng: number;

  @IsOptional()
  @Transform(({ value }) => parseFloat(value))
  @IsNumber({}, { message: 'Le rayon doit être un nombre' })
  @Min(0.1)
  @Max(50)
  radius?: number; // km, défaut 10
}
