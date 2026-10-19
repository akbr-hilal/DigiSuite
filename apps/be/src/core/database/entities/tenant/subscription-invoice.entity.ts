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
import { Subscription } from './subscription.entity';

@Entity({ name: 'subscription_invoices', schema: 'tenant' })
@Index(['tenantId', 'status'])
export class SubscriptionInvoice {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenantId: string;

  @Index()
  @Column({ nullable: true })
  subscriptionId?: string;

  @Index()
  @Column({ nullable: true })
  planId?: string;

  @Column({ unique: true })
  invoiceNumber: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ default: 'TIER_PLAN' }) // 'TIER_PLAN' | 'MODULE_ADDON' | 'ADDON_OUTLET' | 'ADDON_USER'
  itemType: string;

  @Column({ type: 'int', default: 1 })
  itemQuantity: number;

  @Column({ type: 'jsonb', nullable: true })
  itemMetadata?: Record<string, any>;

  @Column({ default: 'PENDING' }) // 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'CANCELLED'
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'CANCELLED';

  @Column({ type: 'timestamp', nullable: true })
  dueDate?: Date;

  @Column({ type: 'timestamp', nullable: true })
  billingPeriodStart?: Date;

  @Column({ type: 'timestamp', nullable: true })
  billingPeriodEnd?: Date;

  @Column({ default: 'WESELAJA' })
  paymentGateway: string; // 'WESELAJA' | 'XENDIT'

  @Column({ nullable: true })
  paymentLinkId?: string;

  @Column({ type: 'text', nullable: true })
  paymentLinkUrl?: string;

  @Column({ nullable: true })
  paymentReferenceCode?: string;

  @Column({ nullable: true })
  xenditInvoiceId?: string;

  @Column({ type: 'text', nullable: true })
  xenditInvoiceUrl?: string;

  @Column({ nullable: true })
  voucherCode?: string;

  @Column({ type: 'timestamp', nullable: true })
  paidAt?: Date;

  @ManyToOne(() => SubscriptionPlan, { eager: true, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'planId' })
  plan?: SubscriptionPlan;

  @ManyToOne(() => Subscription, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'subscriptionId' })
  subscription?: Subscription;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
