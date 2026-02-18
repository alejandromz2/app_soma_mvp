import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, IsDateString, IsArray } from 'class-validator';
import { DocumentScope } from '../../common/enums/document-scope.enum';

export class CreateDocumentDto {
  @ApiProperty({ enum: DocumentScope })
  @IsEnum(DocumentScope)
  scope: DocumentScope;

  @ApiProperty({ example: 'DNI' })
  @IsString()
  docType: string;

  @ApiPropertyOptional({ description: 'Requerido si scope es COMPANY_DEPENDENT' })
  @IsOptional()
  @IsUUID()
  companyId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
