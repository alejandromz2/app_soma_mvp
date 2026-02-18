import {
  Body,
  Controller,
  Delete,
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
import { DocumentsService } from './documents.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import type { MulterFile } from '../common/providers/storage-provider.interface';
import { DocumentScope } from '../common/enums/document-scope.enum';

@ApiTags('Documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['scope', 'docType'],
      properties: {
        scope: { type: 'string', enum: Object.values(DocumentScope) },
        docType: { type: 'string' },
        companyId: { type: 'string', format: 'uuid' },
        issuedAt: { type: 'string', format: 'date' },
        expiresAt: { type: 'string', format: 'date' },
        tags: { type: 'array', items: { type: 'string' } },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiOperation({ summary: 'Subir documento (metadata + archivo opcional)' })
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreateDocumentDto,
    @UploadedFile() file?: MulterFile,
  ) {
    return this.documentsService.create(user.id, dto, file);
  }

  @Get()
  @ApiOperation({ summary: 'Listar documentos del usuario (filtros: scope, companyId)' })
  async findAll(
    @CurrentUser() user: User,
    @Query('scope') scope?: DocumentScope,
    @Query('companyId') companyId?: string,
  ) {
    return this.documentsService.findAll(user.id, scope, companyId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar status o expiresAt' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateDocumentDto,
  ) {
    return this.documentsService.update(id, user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete del documento' })
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    await this.documentsService.softDelete(id, user.id);
    return { success: true };
  }
}
