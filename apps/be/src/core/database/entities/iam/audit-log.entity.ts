import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity({ schema: 'iam', name: 'audit_logs' })
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  @Index('idx_iam_audit_user')
  userId: string;

  @Column({ nullable: true })
  userName: string;

  @Column({ nullable: true })
  userRole: string;

  @Column({ nullable: true })
  @Index('idx_iam_audit_tenant')
  tenantId: string;

  @Column()
  action: string; // e.g. "SUBSCRIBE_MODULE", "UPDATE_TEAM_ROLE", "UPDATE_PAYMENT_CONFIG"

  @Column({ nullable: true })
  moduleCode: string;

  @Column({ nullable: true })
  ipAddress: string;

  @Column('text', { nullable: true })
  details: string; // PDP Compliant: No credentials, passwords, or transaction body

  @CreateDateColumn()
  timestamp: Date;
}
