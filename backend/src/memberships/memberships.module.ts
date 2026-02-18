import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Company } from '../companies/entities/company.entity';
import { Document } from '../documents/entities/document.entity';
import { Membership } from './entities/membership.entity';
import { Role } from './entities/role.entity';
import { MembershipRole } from './entities/membership-role.entity';
import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';
import { LocalStorageProvider } from '../common/providers/local-storage.provider';
import { IStorageProvider } from '../common/providers/storage-provider.interface';

@Module({
  imports: [
    MulterModule.register({ storage: memoryStorage() }),
    TypeOrmModule.forFeature([User, Company, Membership, Role, MembershipRole, Document]),
  ],
  controllers: [MembershipsController],
  providers: [
    MembershipsService,
    LocalStorageProvider,
    { provide: 'StorageProvider', useExisting: LocalStorageProvider },
  ],
  exports: [MembershipsService],
})
export class MembershipsModule {}
