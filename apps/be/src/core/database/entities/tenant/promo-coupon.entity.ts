import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'promo_coupons', schema: 'tenant' })
export class PromoCoupon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  title: string;

  @Column({ default: 'PERCENTAGE' }) // 'PERCENTAGE' | 'FIXED_AMOUNT'
  discountType: string;

  @Column({ type: 'numeric', default: 0 })
  discountValue: number;

  @Column({ type: 'numeric', default: 0 })
  minTransaction: number;

  @Column({ type: 'numeric', default: 0 })
  maxDiscountAmount: number;

  @Column({ default: 100 })
  maxUsageLimit: number;

  @Column({ default: 0 })
  currentUsageCount: number;

  @Column({ type: 'timestamp', nullable: true })
  validFrom?: Date;

  @Column({ type: 'timestamp', nullable: true })
  validUntil?: Date;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
