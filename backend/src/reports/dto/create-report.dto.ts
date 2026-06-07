import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum ReportReason {
  INAPPROPRIATE_BEHAVIOR = 'inappropriate_behavior',
  NO_SHOW = 'no_show',
  FRAUD = 'fraud',
  OTHER = 'other',
}

export class CreateReportDto {
  @IsEnum(ReportReason, { message: 'La raison du signalement est invalide' })
  reason: ReportReason;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'La description ne doit pas dépasser 500 caractères' })
  description?: string;
}
