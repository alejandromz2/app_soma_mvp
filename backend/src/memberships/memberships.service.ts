import { Inject, Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { User } from '../users/entities/user.entity';
import { Company } from '../companies/entities/company.entity';
import { Membership } from './entities/membership.entity';
import { Role } from './entities/role.entity';
import { MembershipRole } from './entities/membership-role.entity';
import { UserStatus } from '../common/enums/user-status.enum';
import { MembershipStatus } from '../common/enums/membership-status.enum';
import { MemberType } from '../common/enums/member-type.enum';
import { DocumentTypeEnum } from '../common/enums/document-type.enum';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberRolesDto } from './dto/update-member-roles.dto';
import type { IStorageProvider } from '../common/providers/storage-provider.interface';
import type { MulterFile } from '../common/providers/storage-provider.interface';
import { Document } from '../documents/entities/document.entity';

const BULK_COLUMNS = ['email', 'firstName', 'lastName', 'documentType', 'documentNumber', 'phone', 'memberType', 'roles'];

export interface BulkImportRow {
  email: string;
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
  phone?: string;
  memberType?: string;
  roles?: string;
}

export interface BulkImportResult {
  created: number;
  invited: number;
  duplicates: number;
  invalidRows: { row: number; errors: string[] }[];
  summary: string;
}

@Injectable()
export class MembershipsService {
  private readonly saltRounds = 10;

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Company) private readonly companyRepo: Repository<Company>,
    @InjectRepository(Membership) private readonly membershipRepo: Repository<Membership>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(MembershipRole) private readonly membershipRoleRepo: Repository<MembershipRole>,
    @InjectRepository(Document) private readonly documentRepo: Repository<Document>,
    @Inject('StorageProvider') private readonly storage: IStorageProvider,
  ) {}

  async addMember(
    companyId: string,
    userId: string,
    options: { memberType?: MemberType; roleIds?: string[] } = {},
  ): Promise<Membership> {
    await this.companyRepo.findOneOrFail({ where: { id: companyId } });
    const existing = await this.membershipRepo.findOne({ where: { companyId, userId } });
    if (existing) return existing;
    const membership = this.membershipRepo.create({
      userId,
      companyId,
      membershipStatus: MembershipStatus.ACTIVE,
      memberType: options.memberType ?? MemberType.ADMIN,
      joinedAt: new Date(),
    });
    await this.membershipRepo.save(membership);
    if (options.roleIds?.length) await this.setMembershipRoles(membership.id, options.roleIds, companyId);
    return membership;
  }

  async invite(companyId: string, dto: InviteMemberDto, inviterUserId: string): Promise<Membership> {
    await this.companyRepo.findOneOrFail({ where: { id: companyId } });
    let user = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (!user) {
      const tempPassword = await bcrypt.hash(`temp-${Date.now()}-${Math.random()}`, this.saltRounds);
      user = this.userRepo.create({
        email: dto.email.toLowerCase(),
        passwordHash: tempPassword,
        firstName: 'Pending',
        lastName: 'Invitation',
        documentType: DocumentTypeEnum.DNI,
        documentNumber: '00000000',
        status: UserStatus.PENDING_VERIFICATION,
      });
      await this.userRepo.save(user);
    }
    let membership = await this.membershipRepo.findOne({
      where: { companyId, userId: user.id },
      relations: ['membershipRoles', 'membershipRoles.role'],
    });
    if (membership) {
      if (membership.membershipStatus === MembershipStatus.LEFT || membership.membershipStatus === MembershipStatus.REMOVED) {
        membership.membershipStatus = MembershipStatus.INVITED;
        membership.memberType = (dto.memberType as MemberType) ?? membership.memberType;
        await this.membershipRepo.save(membership);
        if (dto.roleIds?.length) await this.setMembershipRoles(membership.id, dto.roleIds, companyId);
        return membership;
      }
      throw new BadRequestException('El usuario ya es miembro o tiene invitación pendiente');
    }
    membership = this.membershipRepo.create({
      userId: user.id,
      companyId,
      membershipStatus: MembershipStatus.INVITED,
      memberType: (dto.memberType as MemberType) ?? MemberType.EMPLOYEE,
    });
    await this.membershipRepo.save(membership);
    if (dto.roleIds?.length) await this.setMembershipRoles(membership.id, dto.roleIds, companyId);
    return membership;
  }

  async approve(companyId: string, userId: string): Promise<Membership> {
    const membership = await this.membershipRepo.findOne({
      where: { companyId, userId },
      relations: ['user', 'company'],
    });
    if (!membership) throw new NotFoundException('Membresía no encontrada');
    if (membership.membershipStatus !== MembershipStatus.INVITED) {
      throw new BadRequestException('Solo se puede aprobar una invitación pendiente');
    }
    membership.membershipStatus = MembershipStatus.ACTIVE;
    membership.joinedAt = new Date();
    return this.membershipRepo.save(membership);
  }

  async updateRoles(companyId: string, userId: string, dto: UpdateMemberRolesDto): Promise<Membership> {
    const membership = await this.membershipRepo.findOne({
      where: { companyId, userId },
      relations: ['membershipRoles'],
    });
    if (!membership) throw new NotFoundException('Membresía no encontrada');
    await this.setMembershipRoles(membership.id, dto.roleIds, companyId);
    return this.membershipRepo.findOneOrFail({
      where: { id: membership.id },
      relations: ['user', 'membershipRoles', 'membershipRoles.role'],
    });
  }

  private async setMembershipRoles(membershipId: string, roleIds: string[], companyId: string): Promise<void> {
    await this.membershipRoleRepo.delete({ membershipId });
    const roles = await this.roleRepo.find({
      where: [{ id: In(roleIds) }, { companyId, id: In(roleIds) }],
    });
    const validIds = new Set(roles.map((r) => r.id));
    for (const roleId of roleIds) {
      if (!validIds.has(roleId)) continue;
      await this.membershipRoleRepo.save(
        this.membershipRoleRepo.create({ membershipId, roleId }),
      );
    }
  }

  async remove(companyId: string, userId: string): Promise<void> {
    const membership = await this.membershipRepo.findOne({ where: { companyId, userId } });
    if (!membership) throw new NotFoundException('Membresía no encontrada');
    membership.membershipStatus = MembershipStatus.REMOVED;
    membership.leftAt = new Date();
    await this.membershipRepo.save(membership);
    await this.markCompanyDependentDocumentsVisibility(companyId, userId, false);
  }

  async leave(companyId: string, userId: string): Promise<void> {
    const membership = await this.membershipRepo.findOne({ where: { companyId, userId } });
    if (!membership) throw new NotFoundException('Membresía no encontrada');
    if (membership.membershipStatus !== MembershipStatus.ACTIVE && membership.membershipStatus !== MembershipStatus.SUSPENDED) {
      throw new ForbiddenException('Solo puedes salir si estás activo o suspendido');
    }
    membership.membershipStatus = MembershipStatus.LEFT;
    membership.leftAt = new Date();
    await this.membershipRepo.save(membership);
    await this.markCompanyDependentDocumentsVisibility(companyId, userId, false);
  }

  private async markCompanyDependentDocumentsVisibility(
    companyId: string,
    userId: string,
    visible: boolean,
  ): Promise<void> {
    await this.documentRepo.update(
      { ownerUserId: userId, companyId, companyVisibility: !visible },
      { companyVisibility: visible },
    );
  }

  async listMembers(companyId: string): Promise<Membership[]> {
    return this.membershipRepo.find({
      where: { companyId },
      relations: ['user', 'membershipRoles', 'membershipRoles.role'],
      order: { createdAt: 'DESC' },
    });
  }

  async bulkImport(
    companyId: string,
    file: MulterFile,
    dryRun: boolean,
  ): Promise<BulkImportResult> {
    const rows = this.parseBulkFile(file);
    const result: BulkImportResult = {
      created: 0,
      invited: 0,
      duplicates: 0,
      invalidRows: [],
      summary: '',
    };
    const docTypeMap: Record<string, DocumentTypeEnum> = {
      DNI: DocumentTypeEnum.DNI,
      CE: DocumentTypeEnum.CE,
      PASSPORT: DocumentTypeEnum.PASSPORT,
    };
    const memberTypeMap: Record<string, MemberType> = {
      EMPLOYEE: MemberType.EMPLOYEE,
      CONTRACTOR: MemberType.CONTRACTOR,
      VISITOR: MemberType.VISITOR,
      SECURITY: MemberType.SECURITY,
      ADMIN: MemberType.ADMIN,
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const errors = this.validateBulkRow(row);
      if (errors.length) {
        result.invalidRows.push({ row: i + 2, errors });
        continue;
      }
      const email = (row.email ?? '').toString().trim().toLowerCase();
      if (!email) {
        result.invalidRows.push({ row: i + 2, errors: ['email requerido'] });
        continue;
      }
      if (dryRun) {
        const existing = await this.userRepo.findOne({ where: { email } });
        const existingMembership = existing
          ? await this.membershipRepo.findOne({ where: { companyId, userId: existing.id } })
          : null;
        if (existingMembership && existingMembership.membershipStatus === MembershipStatus.ACTIVE) result.duplicates++;
        else if (existing) result.invited++;
        else result.created++;
        continue;
      }
      let user = await this.userRepo.findOne({ where: { email } });
      const hadMembership = user
        ? await this.membershipRepo.findOne({
            where: { companyId, userId: user.id },
            select: ['id', 'membershipStatus'],
          })
        : null;
      if (hadMembership && hadMembership.membershipStatus === MembershipStatus.ACTIVE) {
        result.duplicates++;
        continue;
      }
      if (!user) {
        const tempPassword = await bcrypt.hash(`bulk-${Date.now()}-${i}`, this.saltRounds);
        user = this.userRepo.create({
          email,
          passwordHash: tempPassword,
          firstName: (row.firstName ?? '').toString().trim() || 'Usuario',
          lastName: (row.lastName ?? '').toString().trim() || 'Importado',
          documentType: docTypeMap[(row.documentType ?? '').toString().toUpperCase()] ?? DocumentTypeEnum.DNI,
          documentNumber: (row.documentNumber ?? '').toString().trim() || '00000000',
          phone: (row.phone ?? '').toString().trim() || null,
          status: UserStatus.PENDING_VERIFICATION,
        });
        await this.userRepo.save(user);
        result.created++;
      } else {
        result.invited++;
      }
      let membership = await this.membershipRepo.findOne({ where: { companyId, userId: user.id } });
      if (!membership) {
        membership = this.membershipRepo.create({
          userId: user.id,
          companyId,
          membershipStatus: MembershipStatus.INVITED,
          memberType: memberTypeMap[(row.memberType ?? '').toString().toUpperCase()] ?? MemberType.EMPLOYEE,
        });
        await this.membershipRepo.save(membership);
      }
      const roleNames = (row.roles ?? '').toString().split(',').map((s: string) => s.trim()).filter(Boolean);
      if (roleNames.length) {
      const roles = await this.roleRepo.find({
        where: [
          { name: In(roleNames), companyId: IsNull() },
          { name: In(roleNames), companyId },
        ],
      });
        await this.setMembershipRoles(membership.id, roles.map((r) => r.id), companyId);
      }
    }

    if (!dryRun && file) {
      try {
        await this.storage.upload(file, `imports/${companyId}/${Date.now()}`);
      } catch {
        // ignore storage errors in MVP
      }
    }

    result.summary = `created: ${result.created}, invited: ${result.invited}, duplicates: ${result.duplicates}, invalid: ${result.invalidRows.length}`;
    return result;
  }

  private validateBulkRow(row: Record<string, unknown>): string[] {
    const errors: string[] = [];
    if (!(row.email ?? '').toString().trim()) errors.push('email requerido');
    if (!(row.firstName ?? '').toString().trim()) errors.push('firstName requerido');
    if (!(row.lastName ?? '').toString().trim()) errors.push('lastName requerido');
    if (!(row.documentType ?? '').toString().trim()) errors.push('documentType requerido');
    if (!(row.documentNumber ?? '').toString().trim()) errors.push('documentNumber requerido');
    return errors;
  }

  private parseBulkFile(file: MulterFile): Record<string, unknown>[] {
    const buf = file.buffer;
    const ext = (file.originalname || '').toLowerCase();
    if (ext.endsWith('.csv')) {
      const parsed = parse(buf, { columns: true, skip_empty_lines: true, trim: true });
      return parsed as Record<string, unknown>[];
    }
    if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
      const wb = XLSX.read(buf, { type: 'buffer' });
      const first = wb.SheetNames[0];
      const sheet = wb.Sheets[first];
      const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      return data;
    }
    throw new BadRequestException('Formato no soportado. Use CSV o XLSX.');
  }
}
