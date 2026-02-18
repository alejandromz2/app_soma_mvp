import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Company } from '../../companies/entities/company.entity';
import { MembershipStatus } from '../../common/enums/membership-status.enum';
import { MemberType } from '../../common/enums/member-type.enum';
import { MembershipRole } from './membership-role.entity';

@Entity('memberships')
export class Membership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'varchar' })
  userId: string;

  @Column({ name: 'company_id', type: 'varchar' })
  companyId: string;

  @Column({
    name: 'membership_status',
    type: 'text',
    default: MembershipStatus.INVITED,
  })
  membershipStatus: MembershipStatus;

  @Column({
    name: 'member_type',
    type: 'text',
    default: MemberType.EMPLOYEE,
  })
  memberType: MemberType;

  @Column({ name: 'joined_at', type: 'datetime', nullable: true })
  joinedAt: Date | null;

  @Column({ name: 'left_at', type: 'datetime', nullable: true })
  leftAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (u) => u.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Company, (c) => c.memberships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'company_id' })
  company: Company;

  @OneToMany(() => MembershipRole, (mr) => mr.membership)
  membershipRoles: MembershipRole[];
}
