import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../memberships/entities/role.entity';
import { User } from '../users/entities/user.entity';
import { UserStatus } from '../common/enums/user-status.enum';
import { DocumentTypeEnum } from '../common/enums/document-type.enum';

const DEFAULT_ROLES = [
  { name: 'ADMIN', permissions: ['*'] },
  { name: 'MEMBER', permissions: ['read', 'write'] },
  { name: 'VIEWER', permissions: ['read'] },
];

@Injectable()
export class SeedsService implements OnModuleInit {
  private readonly saltRounds = 10;

  constructor(
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async onModuleInit() {
    await this.seedRoles();
    await this.seedAdminUser();
  }

  private async seedRoles() {
    for (const r of DEFAULT_ROLES) {
      const exists = await this.roleRepo.findOne({
        where: { name: r.name, companyId: IsNull() },
      });
      if (!exists) {
        await this.roleRepo.save(
          this.roleRepo.create({
            name: r.name,
            companyId: null,
            permissions: r.permissions,
          }),
        );
      }
    }
  }

  private async seedAdminUser() {
    const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@soma.local';
    let admin = await this.userRepo.findOne({ where: { email: adminEmail } });
    if (!admin) {
      const password = process.env.ADMIN_PASSWORD ?? 'Admin123!';
      admin = this.userRepo.create({
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, this.saltRounds),
        firstName: 'Admin',
        lastName: 'SOMA',
        documentType: DocumentTypeEnum.DNI,
        documentNumber: '00000000',
        status: UserStatus.ACTIVE,
      });
      await this.userRepo.save(admin);
    }
  }
}
