import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { MembershipsService } from './memberships.service';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRolesDto } from './dto/update-member-roles.dto';
import type { MulterFile } from '../common/providers/storage-provider.interface';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('Memberships')
@ApiBearerAuth()
@Controller('companies/:companyId')
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Post('invitations')
  @ApiOperation({ summary: 'Invitar usuario por email' })
  async invite(
    @Param('companyId') companyId: string,
    @Body() dto: InviteMemberDto,
    @CurrentUser() user: User,
  ) {
    return this.membershipsService.invite(companyId, dto, user.id);
  }

  @Get('members')
  @ApiOperation({ summary: 'Listar miembros de la empresa' })
  async listMembers(@Param('companyId') companyId: string) {
    return this.membershipsService.listMembers(companyId);
  }

  @Post('members/:userId/approve')
  @ApiOperation({ summary: 'Aprobar membresía' })
  async approve(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    return this.membershipsService.approve(companyId, userId);
  }

  @Patch('members/:userId/roles')
  @ApiOperation({ summary: 'Asignar roles al miembro' })
  async updateRoles(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberRolesDto,
  ) {
    return this.membershipsService.updateRoles(companyId, userId, dto);
  }

  @Delete('members/:userId')
  @ApiOperation({ summary: 'Remover miembro de la empresa' })
  async remove(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
  ) {
    await this.membershipsService.remove(companyId, userId);
    return { success: true };
  }

  @Post('members/:userId/leave')
  @ApiOperation({ summary: 'Salir de la empresa (self)' })
  async leave(
    @Param('companyId') companyId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    if (userId !== user.id) throw new ForbiddenException('Solo puedes salir con tu propio userId');
    await this.membershipsService.leave(companyId, userId);
    return { success: true };
  }

  @Post('members/import')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        dryRun: { type: 'boolean' },
      },
    },
  })
  @ApiOperation({ summary: 'Importación masiva CSV/XLSX; dryRun=true solo valida' })
  async bulkImport(
    @Param('companyId') companyId: string,
    @UploadedFile() file: MulterFile,
    @Query('dryRun') dryRun?: string,
  ) {
    if (!file) throw new BadRequestException('Archivo requerido');
    return this.membershipsService.bulkImport(
      companyId,
      file,
      dryRun === 'true' || dryRun === '1',
    );
  }
}
