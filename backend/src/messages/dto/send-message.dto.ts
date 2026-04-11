import { IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class SendMessageDto {
  @IsOptional()
  @IsMongoId({ message: 'receiverId doit etre un id Mongo valide' })
  receiverId?: string;

  @IsOptional()
  @IsMongoId({ message: 'rideId doit etre un id Mongo valide' })
  rideId?: string;

  @IsString({ message: 'Le contenu du message est obligatoire' })
  @MinLength(1, { message: 'Le contenu ne peut pas etre vide' })
  @MaxLength(2000, { message: 'Maximum 2000 caracteres' })
  content: string;
}
