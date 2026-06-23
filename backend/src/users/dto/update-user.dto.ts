import {
  IsString,
  IsOptional,
  IsBoolean,
  MaxLength,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class UpdatePreferencesDto {
  @IsBoolean()
  @IsOptional()
  music?: boolean;

  @IsBoolean()
  @IsOptional()
  silence?: boolean;

  @IsBoolean()
  @IsOptional()
  animals?: boolean;

  @IsBoolean()
  @IsOptional()
  smoker?: boolean;
}

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  firstName?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.trim())
  lastName?: string;

  @IsString()
  @IsOptional()
  @Transform(({ value }) => value?.replace(/\s+/g, '').trim())
  @Matches(/^\+\d{6,15}$/, { message: 'Format téléphone invalide (ex: +261340000000)' })
  phone?: string;

  @IsString()
  @IsOptional()
  @MaxLength(200, { message: 'La bio ne doit pas dépasser 200 caractères' })
  @Transform(({ value }) => value?.trim())
  bio?: string;

  @IsString()
  @IsOptional()
  photo?: string;

  @IsBoolean()
  @IsOptional()
  isDriver?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => UpdatePreferencesDto)
  preferences?: UpdatePreferencesDto;
}
