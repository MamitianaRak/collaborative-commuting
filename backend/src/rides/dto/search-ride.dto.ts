import { IsString, IsOptional, IsDateString, IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';

export class SearchRideDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  departure?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  destination?: string;

  @IsDateString({}, { message: 'Format de date invalide' })
  @IsOptional()
  date?: string;

  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => (value ? parseFloat(value) : undefined))
  lat?: number;

  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => (value ? parseFloat(value) : undefined))
  lng?: number;

  @IsNumber()
  @IsOptional()
  @Transform(({ value }) => (value ? parseFloat(value) : undefined))
  radius?: number; // en km, defaut 10
}
