import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { DigiStockTransfer } from './digistock-transfer.entity';

@Entity('digistock_transfer_items', { schema: 'tenant' })
export class DigiStockTransferItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'transfer_id' })
  transferId: string;

  @ManyToOne(() => DigiStockTransfer, (t) => t.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'transfer_id' })
  transfer: DigiStockTransfer;

  @Index()
  @Column({ name: 'product_id' })
  productId: string;

  @Column({ name: 'product_name', length: 150 })
  productName: string;

  @Column({ length: 50, nullable: true })
  sku: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ length: 30, default: 'Pcs' })
  unit: string;

  @Column({ type: 'text', nullable: true })
  notes: string;
}
