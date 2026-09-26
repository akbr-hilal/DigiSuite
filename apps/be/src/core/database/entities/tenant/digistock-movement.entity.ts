import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

export type DigiStockMovementType = 'IN' | 'OUT' | 'ADJUSTMENT';
export type DigiStockMovementReason =
  | 'POS_SALE'
  | 'POS_VOID_RESTORE'
  | 'RESTOCK'
  | 'DAMAGE_SPOILED'
  | 'MANUAL_ADJUSTMENT'
  | 'INITIAL_IMPORT'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'PURCHASE_ORDER';

@Entity('digistock_movements', { schema: 'tenant' })
export class DigiStockMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id', nullable: true })
  outletId: string;

  @Index()
  @Column({ name: 'product_id' })
  productId: string;

  @Column({ name: 'product_name', length: 150 })
  productName: string;

  @Column({ length: 50, nullable: true })
  sku: string;

  @Column({ type: 'varchar', length: 20 }) // 'IN', 'OUT', 'ADJUSTMENT'
  type: DigiStockMovementType;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'previous_stock', type: 'int', default: 0 })
  previousStock: number;

  @Column({ name: 'current_stock', type: 'int', default: 0 })
  currentStock: number;

  @Column({ type: 'varchar', length: 50 })
  reason: DigiStockMovementReason;

  @Index()
  @Column({ name: 'reference_id', length: 100, nullable: true })
  referenceId: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'created_by_id', nullable: true })
  createdById: string;

  @Column({ name: 'created_by_name', length: 100, nullable: true })
  createdByName: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
