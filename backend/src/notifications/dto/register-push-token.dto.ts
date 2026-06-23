import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class RegisterPushTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'Le token push est requis' })
  @Matches(/^ExponentPushToken\[.+\]$/, { message: 'Format de token push invalide' })
  token: string;
}
