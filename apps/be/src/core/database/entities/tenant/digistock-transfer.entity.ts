import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { DigiStockTransferItem } from './digistock-transfer-item.entity';

export type StockTransferStatus = 'PENDING' | 'IN_TRANSIT' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

@Entity('digistock_transfers', { schema: 'tenant' })
export class DigiStockTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'transfer_number', length: 60 })
  transferNumber: string;

  @Index()
  @Column({ name: 'from_outlet_id' })
  fromOutletId: string;

  @Column({ name: 'from_outlet_name', length: 150 })
  fromOutletName: string;

  @Index()
  @Column({ name: 'to_outlet_id' })
  toOutletId: string;

  @Column({ name: 'to_outlet_name', length: 150 })
  toOutletName: string;

  @Column({ type: 'varchar', length: 30, default: 'PENDING' })
  status: StockTransferStatus;

  @Column({ name: 'total_items', type: 'int', default: 0 })
  totalItems: number;

  @Column({ name: 'total_quantity', type: 'int', default: 0 })
  totalQuantity: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ name: 'requested_by_id', nullable: true })
  requestedById: string;

  @Column({ name: 'requested_by_name', length: 100, nullable: true })
  requestedByName: string;

  @Column({ name: 'approved_by_id', nullable: true })
  approvedById: string;

  @Column({ name: 'approved_by_name', length: 100, nullable: true })
  approvedByName: string;

  @Column({ name: 'received_by_id', nullable: true })
  receivedById: string;

  @Column({ name: 'received_by_name', length: 100, nullable: true })
  receivedByName: string;

  @Column({ name: 'shipped_at', nullable: true })
  shippedAt: Date;

  @Column({ name: 'received_at', nullable: true })
  receivedAt: Date;

  @OneToMany(() => DigiStockTransferItem, (item) => item.transfer, { cascade: true, eager: true })
  items: DigiStockTransferItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
