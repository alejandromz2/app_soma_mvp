import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Company } from './entities/company.entity';
import { Membership } from '../memberships/entities/membership.entity';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';
import { StubRucProvider } from '../common/providers/stub-ruc.provider';
import { IRucVerificationProvider } from '../common/providers/ruc-verification-provider.interface';
import { MembershipsModule } from '../memberships/memberships.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Company, Membership]),
    MembershipsModule,
  ],
  controllers: [CompaniesController],
  providers: [
    CompaniesService,
    StubRucProvider,
    { provide: 'RucVerificationProvider', useExisting: StubRucProvider },
  ],
  exports: [CompaniesService, TypeOrmModule],
})
export class CompaniesModule {}
