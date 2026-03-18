import { IsNumber, IsOptional, IsString, Min, Max, MaxLength } from 'class-validator';

export class RateUserDto {
  @IsNumber()
  @Min(1, { message: 'La note minimum est 1' })
  @Max(5, { message: 'La note maximum est 5' })
  rating: number;

  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'Le commentaire ne doit pas dépasser 500 caractères' })
  comment?: string;
}
