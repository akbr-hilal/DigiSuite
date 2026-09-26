import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('tenant_pos_shift_logs', { schema: 'tenant' })
export class PosShiftLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id' })
  outletId: string;

  @Column({ name: 'cashier_id' })
  cashierId: string;

  @Column({ name: 'cashier_name' })
  cashierName: string;

  @Column({ name: 'starting_cash', type: 'decimal', precision: 12, scale: 2, default: 0 })
  startingCash: number;

  @Column({ name: 'ending_cash', type: 'decimal', precision: 12, scale: 2, default: 0 })
  endingCash: number;

  @Column({ name: 'expected_cash', type: 'decimal', precision: 12, scale: 2, default: 0 })
  expectedCash: number;

  @Column({ name: 'difference', type: 'decimal', precision: 12, scale: 2, default: 0 })
  difference: number;

  @Column({ length: 20, default: 'OPEN' }) // OPEN | CLOSED
  status: string;

  @Column({ name: 'opened_at', type: 'timestamp' })
  openedAt: Date;

  @Column({ name: 'closed_at', type: 'timestamp', nullable: true })
  closedAt: Date;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
