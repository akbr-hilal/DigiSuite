import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'module', name: 'modules' })
export class ModuleRegistry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string; // DIGIPOS, DIGISTOCK, CASHDIGI, DIGICRM, DIGITAX, DIGIHR

  @Column()
  name: string;

  @Column({ nullable: true })
  subtitle?: string;

  @Column('text')
  description: string;

  @Column({ default: 'Store' })
  iconName: string;

  @Column({ nullable: true })
  badge?: string;

  @Column({ default: 'ACTIVE' }) // 'ACTIVE' | 'COMING_SOON' | 'MAINTENANCE' | 'INACTIVE'
  status: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 299000 })
  priceIdrMonthly: number;

  @Column({ default: true })
  isActive: boolean;

  @Column('simple-array')
  allowedRoles: string[];

  @Column('simple-json', { nullable: true })
  featureFlags?: Record<string, boolean>;

  @Column('simple-json', { nullable: true })
  permissions?: Array<{ key: string; label: string }>;

  @Column({ default: 99 })
  sortOrder: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
