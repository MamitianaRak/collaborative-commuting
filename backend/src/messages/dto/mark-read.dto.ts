import { IsOptional, IsBoolean } from 'class-validator';

export class MarkReadDto {
  @IsOptional()
  @IsBoolean({ message: 'isRead doit etre un booleen' })
  isRead?: boolean;
}
