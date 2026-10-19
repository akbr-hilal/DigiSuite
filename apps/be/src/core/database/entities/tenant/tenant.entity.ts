import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ schema: 'tenant', name: 'tenants' })
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ unique: true, nullable: true })
  slug: string;

  @Column({ unique: true, length: 10, nullable: true })
  code: string;

  @Column({ nullable: true })
  businessCategory: string;

  @Column({ nullable: true })
  whatsappNumber: string;

  @Column()
  ownerName: string;

  @Column()
  ownerEmail: string;

  @Column({ default: 'ACTIVE' })
  status: string; // ACTIVE, SUSPENDED

  // Tax & Service Charge POS Settings
  @Column({ name: 'enable_tax', default: true })
  enableTax: boolean;

  @Column({ name: 'tax_percentage', type: 'decimal', precision: 5, scale: 2, default: 11.00 })
  taxPercentage: number;

  @Column({ name: 'enable_service_charge', default: false })
  enableServiceCharge: boolean;

  @Column({ name: 'service_charge_percentage', type: 'decimal', precision: 5, scale: 2, default: 0.00 })
  serviceChargePercentage: number;

  @Column({ name: 'tax_inclusive', default: false })
  taxInclusive: boolean;

  @Column({ name: 'enable_debt_payment', default: true })
  enableDebtPayment: boolean;

  // Report & Document Customization Settings
  @Column({ name: 'report_settings', type: 'jsonb', nullable: true, default: null })
  reportSettings: Record<string, any> | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
