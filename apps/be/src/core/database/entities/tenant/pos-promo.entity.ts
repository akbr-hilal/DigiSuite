import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'pos_promos', schema: 'tenant' })
export class PosPromo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tenantId: string;

  @Column({ nullable: true })
  code?: string; // Coupon code if applicable (e.g. MEMBER5K, DISKON10)

  @Column()
  name: string; // Promo Title (e.g. Promo Merdeka 10%, Buy 1 Get 1 Kopi)

  @Column({ default: 'PERCENTAGE' }) // 'PERCENTAGE' | 'FIXED' | 'BOGO'
  discountType: 'PERCENTAGE' | 'FIXED' | 'BOGO';

  @Column({ type: 'numeric', default: 0 })
  discountValue: number; // 10 (%) or 5000 (Rp)

  @Column({ type: 'numeric', default: 0 })
  minSubtotal: number; // Minimum transaction subtotal required

  // BOGO / Buy X Get Y Parameters
  @Column({ nullable: true })
  buyProductId?: string;

  @Column({ type: 'int', default: 1 })
  buyQuantity: number;

  @Column({ nullable: true })
  getProductId?: string;

  @Column({ type: 'int', default: 1 })
  getQuantity: number;

  @Column({ default: 'COUPON' }) // 'AUTOMATIC' | 'COUPON'
  promoType: 'AUTOMATIC' | 'COUPON';

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
