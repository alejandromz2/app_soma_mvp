import {
  Entity,
  PrimaryColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Membership } from './membership.entity';
import { Role } from './role.entity';

@Entity('membership_roles')
export class MembershipRole {
  @PrimaryColumn({ name: 'membership_id', type: 'varchar' })
  membershipId: string;

  @PrimaryColumn({ name: 'role_id', type: 'varchar' })
  roleId: string;

  @ManyToOne(() => Membership, (m) => m.membershipRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'membership_id' })
  membership: Membership;

  @ManyToOne(() => Role, (r) => r.membershipRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'role_id' })
  role: Role;
}
