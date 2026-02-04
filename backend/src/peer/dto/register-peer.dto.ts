import { IsString, IsNotEmpty, IsBoolean, IsOptional } from "class-validator";

export class RegisterPeerDto {
  @IsString()
  @IsNotEmpty()
  peerId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsBoolean()
  @IsOptional()
  isDriver?: boolean;
}
