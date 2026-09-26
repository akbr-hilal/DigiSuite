import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'pos_tables', schema: 'tenant' })
export class PosTable {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column({ nullable: true })
  outletId?: string;

  @Column()
  tableNumber: string; // e.g. "Meja 01", "Meja 02", "VIP 1"

  @Column({ type: 'int', default: 4 })
  capacity: number; // Max seat capacity (e.g. 4 persons)

  @Column({ default: 'AVAILABLE' }) // 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING'
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';

  @Column({ nullable: true })
  currentOrderId?: string;

  @Column({ nullable: true })
  notes?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
