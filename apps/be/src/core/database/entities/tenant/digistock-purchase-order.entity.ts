import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { DigiStockPurchaseOrderItem } from './digistock-purchase-order-item.entity';

export type PurchaseOrderStatus = 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';

@Entity('digistock_purchase_orders', { schema: 'tenant' })
export class DigiStockPurchaseOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'po_number', length: 60 })
  poNumber: string;

  @Index()
  @Column({ name: 'supplier_id' })
  supplierId: string;

  @Column({ name: 'supplier_name', length: 150 })
  supplierName: string;

  @Index()
  @Column({ name: 'outlet_id' })
  outletId: string;

  @Column({ name: 'outlet_name', length: 150 })
  outletName: string;

  @Column({ type: 'varchar', length: 30, default: 'DRAFT' })
  status: PurchaseOrderStatus;

  @Column({ name: 'total_amount', type: 'decimal', precision: 14, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ name: 'order_date', type: 'date', nullable: true })
  orderDate: Date;

  @Column({ name: 'expected_date', type: 'date', nullable: true })
  expectedDate: Date;

  @Column({ name: 'received_date', type: 'date', nullable: true })
  receivedDate: Date;

  @Column({ name: 'payment_status', length: 30, default: 'UNPAID' })
  paymentStatus: 'UNPAID' | 'PAID';

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'created_by_id', nullable: true })
  createdById: string;

  @Column({ name: 'created_by_name', length: 100, nullable: true })
  createdByName: string;

  @OneToMany(() => DigiStockPurchaseOrderItem, (item) => item.purchaseOrder, { cascade: true, eager: true })
  items: DigiStockPurchaseOrderItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
