import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  ManyToMany,
  JoinTable,
  JoinColumn,
} from 'typeorm';
import { PosCategory } from './pos-category.entity';
import { PosModifierGroup } from './pos-modifier-group.entity';

@Entity('tenant_pos_products', { schema: 'tenant' })
export class PosProduct {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Index()
  @Column({ name: 'outlet_id', nullable: true })
  outletId: string;

  @Column({ name: 'category_id', nullable: true })
  categoryId: string;

  @ManyToOne(() => PosCategory, { onDelete: 'SET NULL', eager: true })
  @JoinColumn({ name: 'category_id' })
  category: PosCategory;

  @Column({ length: 50 })
  sku: string;

  @Column({ length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  price: number;

  @Column({ name: 'cost_price', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costPrice: number;

  @Column({ type: 'integer', default: 0 })
  stock: number;

  @Column({ length: 30, default: 'Porsi' })
  unit: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @ManyToMany(() => PosModifierGroup, { eager: true, cascade: true })
  @JoinTable({
    name: 'tenant_pos_product_modifiers',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'modifier_group_id', referencedColumnName: 'id' },
  })
  modifierGroups: PosModifierGroup[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
