import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserStatus } from '../../common/enums/user-status.enum';
import { DocumentTypeEnum } from '../../common/enums/document-type.enum';
import { Membership } from '../../memberships/entities/membership.entity';
import { Document } from '../../documents/entities/document.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  @Column({ type: 'text', nullable: true })
  phone: string | null;

  @Column({ name: 'document_type', type: 'text' })
  documentType: DocumentTypeEnum;

  @Column({ name: 'document_number' })
  documentNumber: string;

  @Column({ name: 'birth_date', type: 'date', nullable: true })
  birthDate: Date | null;

  @Column({ type: 'text', nullable: true })
  nationality: string | null;

  @Column({ type: 'text', nullable: true })
  address: string | null;

  @Column({ name: 'avatar_url', type: 'text', nullable: true })
  avatarUrl: string | null;

  @Column({ type: 'simple-json', nullable: true, default: '{}' })
  preferences: Record<string, unknown>;

  @Column({ type: 'simple-json', nullable: true, default: '{}' })
  metadata: Record<string, unknown>;

  @Column({ type: 'text', default: UserStatus.PENDING_VERIFICATION })
  status: UserStatus;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Membership, (m) => m.user)
  memberships: Membership[];

  @OneToMany(() => Document, (d) => d.ownerUser)
  documents: Document[];
}
