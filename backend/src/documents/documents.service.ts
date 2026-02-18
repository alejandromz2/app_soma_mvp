import { Inject, Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from './entities/document.entity';
import { DocumentScope } from '../common/enums/document-scope.enum';
import { DocumentStatus } from '../common/enums/document-status.enum';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import type { IStorageProvider } from '../common/providers/storage-provider.interface';
import { User } from '../users/entities/user.entity';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private readonly documentRepo: Repository<Document>,
    @Inject('StorageProvider') private readonly storage: IStorageProvider,
  ) {}

  async create(
    ownerUserId: string,
    dto: CreateDocumentDto,
    file?: import('../common/providers/storage-provider.interface').MulterFile,
  ): Promise<Document> {
    if (dto.scope === DocumentScope.COMPANY_DEPENDENT && !dto.companyId) {
      throw new BadRequestException('companyId es requerido para documentos COMPANY_DEPENDENT');
    }
    let fileUrl = '';
    let fileName = '';
    let mimeType: string | null = null;
    let size: number | null = null;
    if (file) {
      const path = `documents/${ownerUserId}/${Date.now()}`;
      const result = await this.storage.upload(file, path);
      fileUrl = result.url;
      fileName = file.originalname || result.key;
      mimeType = file.mimetype || null;
      size = file.size || null;
    }
    const doc = this.documentRepo.create({
      ownerUserId,
      companyId: dto.companyId ?? null,
      scope: dto.scope,
      docType: dto.docType,
      fileUrl,
      fileName: fileName || dto.docType,
      mimeType,
      size,
      issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : null,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      status: DocumentStatus.PENDING_REVIEW,
      tags: dto.tags ?? [],
      companyVisibility: true,
    });
    return this.documentRepo.save(doc);
  }

  async findAll(
    ownerUserId: string,
    scope?: DocumentScope,
    companyId?: string,
  ): Promise<Document[]> {
    const qb = this.documentRepo
      .createQueryBuilder('d')
      .where('d.owner_user_id = :ownerUserId', { ownerUserId })
      .andWhere('d.deleted_at IS NULL');
    if (scope) qb.andWhere('d.scope = :scope', { scope });
    if (companyId) {
      qb.andWhere('d.company_id = :companyId', { companyId });
      qb.andWhere('d.company_visibility = :vis', { vis: true });
    } else {
      qb.andWhere('(d.company_id IS NULL OR d.company_visibility = :vis)', { vis: true });
    }
    return qb.orderBy('d.created_at', 'DESC').getMany();
  }

  async findOne(id: string, ownerUserId: string): Promise<Document> {
    const doc = await this.documentRepo.findOne({
      where: { id, ownerUserId },
    });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    if (doc.deletedAt) throw new NotFoundException('Documento no encontrado');
    if (doc.companyId && !doc.companyVisibility) throw new ForbiddenException('Sin acceso a este documento');
    return doc;
  }

  async update(id: string, ownerUserId: string, dto: UpdateDocumentDto): Promise<Document> {
    const doc = await this.findOne(id, ownerUserId);
    if (dto.status !== undefined) doc.status = dto.status;
    if (dto.expiresAt !== undefined) doc.expiresAt = new Date(dto.expiresAt);
    return this.documentRepo.save(doc);
  }

  async softDelete(id: string, ownerUserId: string): Promise<void> {
    const doc = await this.findOne(id, ownerUserId);
    doc.deletedAt = new Date();
    await this.documentRepo.save(doc);
  }
}
