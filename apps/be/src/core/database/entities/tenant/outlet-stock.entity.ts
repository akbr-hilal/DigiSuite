import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { PosProduct } from './pos-product.entity';
import { Outlet } from './outlet.entity';

@Entity('tenant_outlet_stocks', { schema: 'tenant' })
@Unique(['tenantId', 'outletId', 'productId'])
export class OutletStock {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id' })
  outletId: string;

  @ManyToOne(() => Outlet, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'outlet_id' })
  outlet: Outlet;

  @Index()
  @Column({ name: 'product_id' })
  productId: string;

  @ManyToOne(() => PosProduct, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'product_id' })
  product: PosProduct;

  @Column({ type: 'integer', default: 0 })
  stock: number;

  @Column({ name: 'min_stock', type: 'integer', default: 5 })
  minStock: number;

  @Column({ name: 'cost_price', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costPrice: number;

  @Column({ name: 'shelf_location', length: 100, nullable: true })
  shelfLocation: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
