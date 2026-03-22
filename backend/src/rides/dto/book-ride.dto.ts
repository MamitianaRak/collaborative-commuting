import { IsNumber, Min, Max } from 'class-validator';

export class BookRideDto {
  @IsNumber({}, { message: 'Le nombre de places doit être un nombre' })
  @Min(1, { message: 'Minimum 1 place' })
  @Max(8, { message: 'Maximum 8 places' })
  seats: number;
}
