import { IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class ProposeRideRequestDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(8)
  seats: number;
}
