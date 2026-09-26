import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

export type ThreatSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ThreatType = 'BRUTE_FORCE' | 'SQL_INJECTION' | 'XSS_ATTACK' | 'RATE_LIMIT_DDOS' | 'UNAUTHORIZED_ACCESS';

@Entity({ schema: 'iam', name: 'security_threat_logs' })
export class SecurityThreatLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'ip_address', type: 'varchar', length: 64 })
  ipAddress: string;

  @Column({ name: 'threat_type', type: 'varchar', length: 64 })
  threatType: ThreatType;

  @Column({ name: 'target_url', type: 'varchar', length: 255 })
  targetUrl: string;

  @Column({ type: 'varchar', length: 32, default: 'CRITICAL' })
  severity: ThreatSeverity;

  @Column({ type: 'varchar', length: 32, default: 'SECURITY' })
  category: 'SECURITY' | 'TECHNICAL' | 'BUSINESS';

  @Column({ name: 'tenant_id', type: 'varchar', length: 64, nullable: true })
  tenantId?: string;

  @Column({ name: 'is_resolved', type: 'boolean', default: false })
  isResolved: boolean;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ name: 'action_taken', type: 'varchar', length: 64, default: 'BLOCKED_AND_LOGGED' })
  actionTaken: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
