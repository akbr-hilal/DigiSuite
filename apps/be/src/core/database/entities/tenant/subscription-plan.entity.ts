import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'subscription_plans', schema: 'tenant' })
export class SubscriptionPlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ type: 'numeric', default: 0 })
  priceMonthly: number;

  @Column({ type: 'numeric', default: 0 })
  priceYearly: number;

  @Column({ default: false })
  isTrial: boolean;

  @Column({ default: 30 }) // Custom active duration in days (e.g. 14 for Trial, 30 for Monthly, 365 for Yearly, or custom N days)
  durationDays: number;

  @Column({ default: 3 }) // Grace period days before hard lock
  gracePeriodDays: number;

  @Column({ default: 1 })
  maxOutlets: number;

  @Column({ default: 3 })
  maxEmployees: number;

  @Column({ default: 500 })
  maxProducts: number;

  @Column('simple-array', { nullable: true })
  includedModules: string[];

  @Column({ nullable: true })
  description?: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
