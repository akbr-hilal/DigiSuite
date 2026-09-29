import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type UserRole = 'SUPERADMIN' | 'OWNER' | 'ADMIN' | 'KASIR' | 'GUDANG' | 'FINANCE';

@Entity({ schema: 'iam', name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index('idx_iam_user_email')
  email: string;

  @Column()
  password: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  phoneNumber: string;

  @Column({ type: 'varchar', default: 'OWNER' })
  role: UserRole;

  @Column({ nullable: true })
  @Index('idx_iam_user_tenant')
  tenantId: string;

  @Column({ type: 'uuid', nullable: true })
  @Index('idx_iam_user_primary_outlet')
  primaryOutletId: string;

  @Column('simple-array', { nullable: true })
  assignedOutletIds: string[];

  @Column('simple-array', { nullable: true })
  assignedModules: string[];

  @Column({ default: false })
  isSuperAdmin: boolean;

  @Column({ default: false })
  mustChangePassword: boolean;

  @Column({ name: 'is_email_verified', default: false })
  isEmailVerified: boolean;

  @Column({ name: 'email_verification_token', nullable: true })
  emailVerificationToken: string;

  @Column({ name: 'email_verification_code', length: 10, nullable: true })
  emailVerificationCode: string;

  @Column({ name: 'email_verification_expires_at', type: 'timestamp', nullable: true })
  emailVerificationExpiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
