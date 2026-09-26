import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PosModifierGroup } from './pos-modifier-group.entity';

@Entity('tenant_pos_modifier_options', { schema: 'tenant' })
export class PosModifierOption {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'group_id' })
  groupId: string;

  @ManyToOne(() => PosModifierGroup, (grp) => grp.options, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group: PosModifierGroup;

  @Column({ length: 100 })
  name: string;

  @Column({ name: 'price_delta', type: 'decimal', precision: 12, scale: 2, default: 0 })
  priceDelta: number;

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  @Column({ name: 'sort_order', type: 'integer', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
