import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class UpdateMemberRolesDto {
  @ApiProperty({ description: 'IDs de roles', type: [String] })
  @IsArray()
  @IsString({ each: true })
  roleIds: string[];
}
