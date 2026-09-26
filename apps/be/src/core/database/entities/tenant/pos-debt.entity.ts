import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { PosCustomer } from './pos-customer.entity';
import { PosDebtPayment } from './pos-debt-payment.entity';

@Entity({ name: 'pos_debts', schema: 'tenant' })
export class PosDebt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenantId: string;

  @Index()
  @Column()
  outletId: string;

  @Index()
  @Column()
  orderId: string;

  @Index()
  @Column()
  customerId: string;

  @Column({ nullable: true })
  createdBy?: string;

  @Column({ default: 'UNPAID' }) // 'UNPAID' | 'PARTIAL' | 'PAID'
  status: 'UNPAID' | 'PARTIAL' | 'PAID';

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  paidAmount: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  remainingAmount: number;

  @Column({ type: 'date', nullable: true })
  dueDate?: string; // YYYY-MM-DD

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'timestamp', nullable: true })
  reminderSentAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  paidAt?: Date;

  @ManyToOne(() => PosCustomer, { onDelete: 'RESTRICT', eager: true })
  @JoinColumn({ name: 'customerId' })
  customer: PosCustomer;

  @OneToMany(() => PosDebtPayment, (p) => p.debt)
  payments: PosDebtPayment[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
