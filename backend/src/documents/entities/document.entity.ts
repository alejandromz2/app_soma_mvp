import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Company } from '../../companies/entities/company.entity';
import { DocumentScope } from '../../common/enums/document-scope.enum';
import { DocumentStatus } from '../../common/enums/document-status.enum';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_user_id', type: 'varchar' })
  ownerUserId: string;

  @Column({ name: 'company_id', type: 'varchar', nullable: true })
  companyId: string | null;

  @Column({ type: 'text' })
  scope: DocumentScope;

  @Column({ name: 'doc_type' })
  docType: string;

  @Column({ name: 'file_url' })
  fileUrl: string;

  @Column({ name: 'file_name' })
  fileName: string;

  @Column({ name: 'mime_type', type: 'text', nullable: true })
  mimeType: string | null;

  @Column({ type: 'int', nullable: true })
  size: number | null;

  @Column({ name: 'issued_at', type: 'date', nullable: true })
  issuedAt: Date | null;

  @Column({ name: 'expires_at', type: 'date', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'text', default: DocumentStatus.PENDING_REVIEW })
  status: DocumentStatus;

  @Column({ type: 'simple-json', nullable: true, default: '[]' })
  tags: string[];

  @Column({ name: 'company_visibility', default: true })
  companyVisibility: boolean;

  @Column({ name: 'deleted_at', type: 'datetime', nullable: true })
  deletedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, (u) => u.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_user_id' })
  ownerUser: User;

  @ManyToOne(() => Company, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'company_id' })
  company: Company | null;
}
