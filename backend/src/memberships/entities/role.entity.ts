import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { MembershipRole } from './membership-role.entity';

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'company_id', type: 'varchar', nullable: true })
  companyId: string | null;

  @Column({ type: 'simple-json', nullable: true, default: '[]' })
  permissions: string[];

  @ManyToOne(() => Company, (c) => c.roles, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'company_id' })
  company: Company | null;

  @OneToMany(() => MembershipRole, (mr) => mr.role)
  membershipRoles: MembershipRole[];
}
