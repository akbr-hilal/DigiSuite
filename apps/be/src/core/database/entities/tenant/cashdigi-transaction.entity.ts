import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type CashDigiTransactionType = 'IN' | 'OUT';
export type CashDigiTransactionSource =
  | 'POS_ORDER'
  | 'POS_DEBT_PAYMENT'
  | 'POS_VOID'
  | 'PURCHASE_ORDER'
  | 'MANUAL'
  | 'OCR_SCAN'
  | 'DIGIPAY_VAULT'
  | 'STOCK_INITIAL';

@Entity('cashdigi_transactions', { schema: 'tenant' })
@Index(['tenantId', 'outletId', 'transactionDate'])
@Index(['tenantId', 'type'])
export class CashDigiTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id', nullable: true })
  outletId: string;

  @Index()
  @Column({ type: 'varchar', length: 10 }) // 'IN' or 'OUT'
  type: CashDigiTransactionType;

  @Column({ length: 100 })
  category: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amount: number;

  @Column({ name: 'tax_amount', type: 'decimal', precision: 14, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ name: 'payment_method', length: 50, default: 'CASH' })
  paymentMethod: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Index()
  @Column({ name: 'reference_id', length: 100, nullable: true })
  referenceId: string;

  @Column({ type: 'varchar', length: 50, default: 'MANUAL' })
  source: CashDigiTransactionSource;

  @Column({ name: 'created_by_id', nullable: true })
  createdById: string;

  @Column({ name: 'created_by_name', length: 100, nullable: true })
  createdByName: string;

  @Column({ name: 'transaction_date', type: 'timestamp with time zone', default: () => 'CURRENT_TIMESTAMP' })
  transactionDate: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
