import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PromoCoupon } from '../../core/database/entities/tenant/promo-coupon.entity';
import { SubscriptionInvoice } from '../../core/database/entities/tenant/subscription-invoice.entity';

@Injectable()
export class PromoCouponService {
  private readonly logger = new Logger('PromoCouponService');

  constructor(
    @InjectRepository(PromoCoupon)
    private readonly promoRepository: Repository<PromoCoupon>,
    @InjectRepository(SubscriptionInvoice)
    private readonly invoiceRepository: Repository<SubscriptionInvoice>,
  ) {}

  /**
   * Validate & Calculate discount for a Promo Coupon Code (Tenant Checkout)
   */
  async validateCoupon(code: string, amount: number, tenantId?: string) {
    if (!code || !code.trim()) {
      throw new BadRequestException('Kode promo wajib diisi.');
    }

    const uppercaseCode = code.trim().toUpperCase();
    const coupon = await this.promoRepository.findOne({ where: { code: uppercaseCode } });

    if (!coupon || !coupon.isActive) {
      throw new NotFoundException(`Kode promo '${uppercaseCode}' tidak ditemukan atau sudah tidak aktif.`);
    }

    if (coupon.validUntil && new Date() > new Date(coupon.validUntil)) {
      throw new BadRequestException(`Kode promo '${uppercaseCode}' sudah kedaluwarsa.`);
    }

    // Cek batas total penggunaan voucher (Jika sudah mencapai limit, otomatis nonaktifkan)
    if (coupon.maxUsageLimit > 0 && coupon.currentUsageCount >= coupon.maxUsageLimit) {
      if (coupon.isActive) {
        coupon.isActive = false;
        await this.promoRepository.save(coupon);
      }
      throw new BadRequestException(`Kuota penggunaan kode promo '${uppercaseCode}' sudah habis.`);
    }

    // Cek apakah tenant yang bersangkutan sudah pernah menggunakan voucher ini pada invoice yang sudah LUNAS (PAID)
    if (tenantId) {
      const alreadyUsedInvoice = await this.invoiceRepository
        .createQueryBuilder('inv')
        .where('inv.tenantId = :tenantId', { tenantId })
        .andWhere('inv.status = :status', { status: 'PAID' })
        .andWhere('(inv.voucherCode = :code OR inv.voucherCode LIKE :likeCode)', {
          code: uppercaseCode,
          likeCode: `%|VOUCHER:${uppercaseCode}%`,
        })
        .getOne();

      if (alreadyUsedInvoice) {
        throw new BadRequestException(
          `Tenant Anda sudah pernah menggunakan kode promo '${uppercaseCode}'. Kode ini hanya berlaku 1 kali per akun bisnis.`
        );
      }
    }

    if (amount < coupon.minTransaction) {
      throw new BadRequestException(
        `Minimal transaksi untuk menggunakan kode promo ini adalah Rp ${Number(coupon.minTransaction).toLocaleString('id-ID')}.`
      );
    }

    let discountAmount = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discountAmount = (amount * coupon.discountValue) / 100;
      if (coupon.maxDiscountAmount > 0 && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = Number(coupon.maxDiscountAmount);
      }
    } else {
      discountAmount = Number(coupon.discountValue);
    }

    return {
      valid: true,
      code: coupon.code,
      title: coupon.title,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      calculatedDiscount: Math.min(discountAmount, amount),
      finalAmount: Math.max(0, amount - discountAmount),
    };
  }

  /**
   * Record coupon usage upon successful payment fulfillment.
   * Increments currentUsageCount and automatically deactivates coupon if maxUsageLimit is reached.
   */
  async recordCouponUsage(code: string, tenantId?: string): Promise<PromoCoupon | null> {
    if (!code || !code.trim()) return null;
    const uppercaseCode = code.trim().toUpperCase();

    const coupon = await this.promoRepository.findOne({ where: { code: uppercaseCode } });
    if (!coupon) return null;

    coupon.currentUsageCount = Number(coupon.currentUsageCount || 0) + 1;

    // Jika kuota penggunaan mencapai atau melebihi limit, otomatis ubah status menjadi INACTIVE
    if (coupon.maxUsageLimit > 0 && coupon.currentUsageCount >= coupon.maxUsageLimit) {
      coupon.isActive = false;
      this.logger.log(
        `🔒 [PromoCoupon] Kuota kode promo '${coupon.code}' telah tercapai (${coupon.currentUsageCount}/${coupon.maxUsageLimit}). Status otomatis diubah menjadi NONAKTIF.`
      );
    }

    const saved = await this.promoRepository.save(coupon);
    this.logger.log(
      `🎟️ [PromoCoupon] Penggunaan kode '${coupon.code}' bertambah: ${saved.currentUsageCount}/${saved.maxUsageLimit} dipakai (Aktif: ${saved.isActive})`
    );
    return saved;
  }

  /**
   * Get all active promo coupons
   */
  async getActiveCoupons() {
    return this.promoRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Get all promo coupons (SuperAdmin FE Internal)
   */
  async getAllCoupons() {
    return this.promoRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Create a new promo coupon (SuperAdmin)
   */
  async createCoupon(dto: {
    code: string;
    title: string;
    discountType?: string;
    discountValue: number;
    minTransaction?: number;
    maxDiscountAmount?: number;
    maxUsageLimit?: number;
    validUntil?: string;
    isActive?: boolean;
  }) {
    if (!dto.code || !dto.code.trim()) {
      throw new BadRequestException('Kode promo wajib diisi.');
    }
    if (!dto.title || !dto.title.trim()) {
      throw new BadRequestException('Judul promo wajib diisi.');
    }

    const code = dto.code.trim().toUpperCase();
    const existing = await this.promoRepository.findOne({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Kode promo '${code}' sudah ada di database.`);
    }

    const coupon = this.promoRepository.create({
      code,
      title: dto.title.trim(),
      discountType: dto.discountType || 'PERCENTAGE',
      discountValue: dto.discountValue || 0,
      minTransaction: dto.minTransaction || 0,
      maxDiscountAmount: dto.maxDiscountAmount || 0,
      maxUsageLimit: dto.maxUsageLimit !== undefined ? dto.maxUsageLimit : 100,
      currentUsageCount: 0,
      validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.promoRepository.save(coupon);
    this.logger.log(`✅ [PromoCoupon] Kode promo baru '${saved.code}' tersimpan.`);
    return saved;
  }

  /**
   * Update an existing promo coupon (SuperAdmin)
   */
  async updateCoupon(id: string, dto: any) {
    const coupon = await this.promoRepository.findOne({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Kode promo tidak ditemukan.');
    }

    if (dto.title && dto.title.trim()) coupon.title = dto.title.trim();
    if (dto.discountType) coupon.discountType = dto.discountType;
    if (dto.discountValue !== undefined) coupon.discountValue = dto.discountValue;
    if (dto.minTransaction !== undefined) coupon.minTransaction = dto.minTransaction;
    if (dto.maxDiscountAmount !== undefined) coupon.maxDiscountAmount = dto.maxDiscountAmount;
    if (dto.maxUsageLimit !== undefined) coupon.maxUsageLimit = dto.maxUsageLimit;
    if (dto.validUntil) coupon.validUntil = new Date(dto.validUntil);
    if (dto.isActive !== undefined) coupon.isActive = dto.isActive;

    const updated = await this.promoRepository.save(coupon);
    this.logger.log(`✅ [PromoCoupon] Kode promo '${updated.code}' diperbarui.`);
    return updated;
  }

  /**
   * Delete a promo coupon (SuperAdmin)
   */
  async deleteCoupon(id: string) {
    const coupon = await this.promoRepository.findOne({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Kode promo tidak ditemukan.');
    }

    await this.promoRepository.remove(coupon);
    this.logger.log(`🗑️ [PromoCoupon] Kode promo '${coupon.code}' berhasil dihapus.`);
    return { success: true, message: `Kode promo '${coupon.code}' berhasil dihapus.` };
  }
}
