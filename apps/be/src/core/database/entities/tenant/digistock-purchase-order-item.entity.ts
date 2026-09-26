import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { DigiStockPurchaseOrder } from './digistock-purchase-order.entity';

@Entity('digistock_purchase_order_items', { schema: 'tenant' })
export class DigiStockPurchaseOrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'po_id' })
  poId: string;

  @ManyToOne(() => DigiStockPurchaseOrder, (po) => po.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'po_id' })
  purchaseOrder: DigiStockPurchaseOrder;

  @Index()
  @Column({ name: 'product_id' })
  productId: string;

  @Column({ name: 'product_name', length: 150 })
  productName: string;

  @Column({ length: 50, nullable: true })
  sku: string;

  @Column({ name: 'ordered_quantity', type: 'int', default: 1 })
  orderedQuantity: number;

  @Column({ name: 'received_quantity', type: 'int', default: 0 })
  receivedQuantity: number;

  @Column({ name: 'unit_cost', type: 'decimal', precision: 12, scale: 2, default: 0 })
  unitCost: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  subtotal: number;

  @Column({ length: 30, default: 'Pcs' })
  unit: string;
}
