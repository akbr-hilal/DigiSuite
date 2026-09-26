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
import { PosDebt } from './pos-debt.entity';

@Entity({ name: 'pos_debt_payments', schema: 'tenant' })
export class PosDebtPayment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  tenantId: string;

  @Index()
  @Column()
  debtId: string;

  @Column({ nullable: true })
  cashierId?: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: number;

  @Column({ default: 'CASH' }) // 'CASH' | 'QRIS' | 'TRANSFER'
  method: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @CreateDateColumn()
  paidAt: Date;

  @ManyToOne(() => PosDebt, (d) => d.payments, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'debtId' })
  debt: PosDebt;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
