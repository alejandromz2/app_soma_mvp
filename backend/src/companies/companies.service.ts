import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Inject } from '@nestjs/common';
import { Company } from './entities/company.entity';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import type { IRucVerificationProvider } from '../common/providers/ruc-verification-provider.interface';
import { CreateCompanyDto } from './dto/create-company.dto';
import { Membership } from '../memberships/entities/membership.entity';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private readonly companyRepo: Repository<Company>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    @Inject('RucVerificationProvider')
    private readonly rucProvider: IRucVerificationProvider,
  ) {}

  async findForUser(userId: string): Promise<Company[]> {
    const memberships = await this.membershipRepo.find({
      where: { userId },
      relations: ['company'],
    });
    return memberships.map((m) => m.company).filter(Boolean);
  }

  async create(dto: CreateCompanyDto): Promise<Company> {
    const validation = this.rucProvider.validateFormat(dto.ruc);
    if (!validation.valid) {
      throw new ConflictException(validation.message ?? 'RUC inválido');
    }
    const existing = await this.companyRepo.findOne({ where: { ruc: dto.ruc } });
    if (existing) {
      throw new ConflictException('Ya existe una empresa con ese RUC');
    }
    const company = this.companyRepo.create({
      ruc: dto.ruc,
      legalName: dto.legalName,
      tradeName: dto.tradeName ?? null,
      address: dto.address ?? null,
      verificationStatus: VerificationStatus.PENDING,
    });
    return this.companyRepo.save(company);
  }

  async findById(id: string): Promise<Company> {
    const company = await this.companyRepo.findOne({ where: { id } });
    if (!company) throw new NotFoundException('Empresa no encontrada');
    return company;
  }

  async findByRuc(ruc: string): Promise<Company | null> {
    return this.companyRepo.findOne({ where: { ruc } });
  }

  async verify(id: string): Promise<Company> {
    const company = await this.findById(id);
    const result = await this.rucProvider.verify?.(company.ruc);
    if (result?.verified) {
      company.verificationStatus = VerificationStatus.VERIFIED;
      return this.companyRepo.save(company);
    }
    return company;
  }
}
