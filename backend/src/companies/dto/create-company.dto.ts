import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateCompanyDto {
  @ApiProperty({ description: 'RUC 11 dígitos', example: '20123456789' })
  @IsString()
  @Length(11, 11, { message: 'RUC debe tener 11 dígitos' })
  @Matches(/^\d+$/, { message: 'RUC debe contener solo números' })
  ruc: string;

  @ApiProperty({ example: 'Empresa SAC' })
  @IsString()
  @IsNotEmpty()
  legalName: string;

  @ApiPropertyOptional({ example: 'Mi Empresa' })
  @IsOptional()
  @IsString()
  tradeName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;
}
