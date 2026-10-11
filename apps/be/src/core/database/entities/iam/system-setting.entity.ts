import {
  Entity,
  PrimaryColumn,
  Column,
  UpdateDateColumn,
  CreateDateColumn,
} from 'typeorm';

export type MaintenanceModeType = 'BANNER_ONLY' | 'GRACEFUL' | 'HARD_LOCKDOWN';

export interface MaintenanceConfig {
  isActive: boolean;
  mode: MaintenanceModeType;
  title: string;
  message: string;
  estimatedEndTime?: string;
  allowedIps?: string[];
}

@Entity({ schema: 'iam', name: 'system_settings' })
export class SystemSetting {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  key: string;

  @Column({ type: 'jsonb' })
  value: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description?: string;

  @Column({ name: 'updated_by_id', nullable: true })
  updatedById?: string;

  @Column({ name: 'updated_by_name', length: 150, nullable: true })
  updatedByName?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
