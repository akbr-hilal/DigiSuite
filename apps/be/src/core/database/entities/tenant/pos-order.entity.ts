import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { PosOrderItem } from './pos-order-item.entity';

@Entity('tenant_pos_orders', { schema: 'tenant' })
@Index(['tenantId', 'outletId', 'createdAt'])
@Index(['tenantId', 'shiftId', 'orderStatus'])
export class PosOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'order_number', length: 50 })
  orderNumber: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id' })
  outletId: string;

  @Column({ name: 'shift_id', nullable: true })
  shiftId: string;

  @Column({ name: 'customer_id', nullable: true })
  customerId: string;

  @Column({ name: 'customer_name', length: 100, nullable: true, default: 'Pelanggan Umum' })
  customerName: string;

  @Column({ name: 'table_id', nullable: true })
  tableId: string;

  @Column({ name: 'table_name', length: 50, nullable: true })
  tableName: string;

  @Column({ name: 'order_type', length: 30, default: 'DINE_IN' }) // DINE_IN, TAKEAWAY, DELIVERY
  orderType: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: number;

  @Column({ name: 'service_charge_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  serviceChargeAmount: number;

  @Column({ name: 'tax_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ name: 'discount_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ name: 'cash_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  cashAmount: number;

  @Column({ name: 'change_amount', type: 'decimal', precision: 12, scale: 2, default: 0 })
  changeAmount: number;

  @Column({ name: 'payment_method', length: 30, default: 'CASH' }) // CASH, QRIS, TRANSFER, DEBT, SPLIT
  paymentMethod: string;

  @Column({ name: 'split_payments', type: 'jsonb', nullable: true })
  splitPayments?: Array<{ method: string; amount: number; referenceNumber?: string }>;

  @Column({ name: 'payment_status', length: 30, default: 'PAID' }) // PENDING, PAID, CANCELLED
  paymentStatus: string;

  @Column({ name: 'order_status', length: 30, default: 'COMPLETED' }) // COMPLETED, VOID
  orderStatus: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'created_by_id', nullable: true })
  createdById: string;

  @Column({ name: 'created_by_name', nullable: true })
  createdByName: string;

  @OneToMany(() => PosOrderItem, (item) => item.order, { cascade: true, eager: true })
  items: PosOrderItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
