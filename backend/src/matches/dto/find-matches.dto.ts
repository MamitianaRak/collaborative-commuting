import { IsNotEmpty, IsNumber, IsString, IsOptional } from 'class-validator';

export class FindMatchesDto {
  @IsNotEmpty()
  @IsNumber()
  departureLatitude: number;

  @IsNotEmpty()
  @IsNumber()
  departureLongitude: number;

  @IsNotEmpty()
  @IsNumber()
  destinationLatitude: number;

  @IsNotEmpty()
  @IsNumber()
  destinationLongitude: number;

  @IsOptional()
  @IsNumber()
  proximityThreshold?: number; // en km, défaut 50

  @IsOptional()
  @IsNumber()
  maxResults?: number; // nombre de résultats, défaut 10
}
