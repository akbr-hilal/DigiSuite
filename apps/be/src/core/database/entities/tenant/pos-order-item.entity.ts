import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PosOrder } from './pos-order.entity';

@Entity('tenant_pos_order_items', { schema: 'tenant' })
export class PosOrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'order_id' })
  orderId: string;

  @ManyToOne(() => PosOrder, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: PosOrder;

  @Column({ name: 'product_id', nullable: true })
  productId: string;

  @Column({ name: 'product_name', length: 150 })
  productName: string;

  @Column({ length: 50, nullable: true })
  sku: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  price: number;

  @Column({ name: 'cost_price', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costPrice: number;

  @Column({ type: 'integer', default: 1 })
  quantity: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: number;

  @Column({ name: 'selected_modifiers', type: 'jsonb', nullable: true })
  selectedModifiers: Array<{
    groupId?: string;
    groupName: string;
    optionId?: string;
    name: string;
    priceDelta: number;
  }>;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
