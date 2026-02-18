import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import { Membership } from '../../memberships/entities/membership.entity';
import { Role } from '../../memberships/entities/role.entity';

@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 11 })
  ruc: string;

  @Column({ name: 'legal_name' })
  legalName: string;

  @Column({ name: 'trade_name', type: 'text', nullable: true })
  tradeName: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({
    name: 'verification_status',
    type: 'text',
    default: VerificationStatus.PENDING,
  })
  verificationStatus: VerificationStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Membership, (m) => m.company)
  memberships: Membership[];

  @OneToMany(() => Role, (r) => r.company)
  roles: Role[];
}
