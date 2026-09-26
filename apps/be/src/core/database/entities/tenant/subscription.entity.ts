import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { SubscriptionPlan } from './subscription-plan.entity';

@Entity({ name: 'subscriptions', schema: 'tenant' })
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenantId: string;

  @Index()
  @Column({ nullable: true })
  planId?: string;

  @Column({ default: 'TRIAL' }) // 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED'
  status: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

  @Column({ default: 'MONTHLY' }) // 'MONTHLY' | 'YEARLY'
  billingCycle: 'MONTHLY' | 'YEARLY';

  @Column({ type: 'timestamp', nullable: true })
  trialEndsAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  currentPeriodStart?: Date;

  @Column({ type: 'timestamp', nullable: true })
  currentPeriodEnd?: Date;

  @ManyToOne(() => SubscriptionPlan, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'planId' })
  plan?: SubscriptionPlan;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
