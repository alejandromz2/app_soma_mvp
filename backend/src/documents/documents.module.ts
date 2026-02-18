import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from './entities/document.entity';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { LocalStorageProvider } from '../common/providers/local-storage.provider';
import { IStorageProvider } from '../common/providers/storage-provider.interface';

@Module({
  imports: [
    MulterModule.register({ storage: memoryStorage() }),
    TypeOrmModule.forFeature([Document]),
  ],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    LocalStorageProvider,
    { provide: 'StorageProvider', useExisting: LocalStorageProvider },
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
