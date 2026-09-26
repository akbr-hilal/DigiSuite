import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { PosModifierOption } from './pos-modifier-option.entity';

@Entity('tenant_pos_modifier_groups', { schema: 'tenant' })
export class PosModifierGroup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({ length: 100 })
  name: string;

  @Column({ name: 'selection_type', length: 20, default: 'SINGLE' })
  selectionType: 'SINGLE' | 'MULTIPLE';

  @Column({ name: 'is_required', default: false })
  isRequired: boolean;

  @Column({ name: 'min_select', type: 'integer', default: 0 })
  minSelect: number;

  @Column({ name: 'max_select', type: 'integer', nullable: true })
  maxSelect: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => PosModifierOption, (opt) => opt.group, { cascade: true, eager: true })
  options: PosModifierOption[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
