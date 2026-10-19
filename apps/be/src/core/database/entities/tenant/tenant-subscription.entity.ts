import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export enum ModuleCode {
  DIGIPOS = 'DIGIPOS',
  DIGISTOCK = 'DIGISTOCK',
  CASHDIGI = 'CASHDIGI',
  DIGICRM = 'DIGICRM',
  DIGITAX = 'DIGITAX',
  DIGIHR = 'DIGIHR',
  DIGILEGAL = 'DIGILEGAL',
  DIGIPAY = 'DIGIPAY',
}

@Entity({ schema: 'tenant', name: 'tenant_module_subscriptions' })
export class TenantSubscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index('idx_tenant_sub_tenant')
  tenantId: string;

  @Column({ type: 'varchar', length: 50, nullable: true, default: 'DIGIPOS' })
  moduleCode?: string;

  @Column({ default: 'ACTIVE' })
  status: string; // ACTIVE, EXPIRED, CANCELLED

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  amountPaidIdr: number;

  @CreateDateColumn()
  subscribedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  expiresAt: Date;

  @Column({ default: true })
  autoRenew: boolean;
}
