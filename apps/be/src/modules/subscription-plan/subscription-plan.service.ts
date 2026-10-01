import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';

@Injectable()
export class SubscriptionPlanService {
  private readonly logger = new Logger('SubscriptionPlanService');

  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
  ) {}

  /**
   * Get active subscription plans for Tenant DigitaSuite Store
   */
  async getActivePlans() {
    return this.planRepository.find({
      where: { isActive: true },
      order: { priceMonthly: 'ASC' },
    });
  }

  /**
   * Get all subscription plans (SuperAdmin FE Internal)
   */
  async getAllPlans() {
    return this.planRepository.find({
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Create a new subscription plan (SuperAdmin)
   */
  async createPlan(dto: {
    code: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    isTrial?: boolean;
    durationDays?: number;
    gracePeriodDays?: number;
    maxOutlets?: number;
    maxEmployees?: number;
    maxProducts?: number;
    includedModules?: string[];
    description?: string;
    isActive?: boolean;
  }) {
    if (!dto.name || !dto.name.trim()) {
      throw new BadRequestException('Nama paket subskripsi wajib diisi.');
    }

    const code = dto.code ? dto.code.trim().toUpperCase() : dto.name.trim().toUpperCase().replace(/\s+/g, '_');

    const existingCode = await this.planRepository.findOne({ where: { code } });
    if (existingCode) {
      throw new BadRequestException(`Paket dengan kode '${code}' sudah ada di database.`);
    }

    const plan = this.planRepository.create({
      code,
      name: dto.name.trim(),
      priceMonthly: dto.priceMonthly || 0,
      priceYearly: dto.priceYearly || 0,
      isTrial: dto.isTrial !== undefined ? dto.isTrial : false,
      durationDays: dto.durationDays !== undefined ? dto.durationDays : 30,
      gracePeriodDays: dto.gracePeriodDays !== undefined ? dto.gracePeriodDays : 3,
      maxOutlets: dto.maxOutlets !== undefined ? dto.maxOutlets : 1,
      maxEmployees: dto.maxEmployees !== undefined ? dto.maxEmployees : 3,
      maxProducts: dto.maxProducts !== undefined ? dto.maxProducts : 500,
      includedModules: dto.includedModules || ['DIGIPOS'],
      description: dto.description || '',
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.planRepository.save(plan);
    this.logger.log(`✅ [SubscriptionPlan] Paket baru '${saved.name}' (${saved.code}) tersimpan.`);
    return saved;
  }

  /**
   * Update an existing subscription plan (SuperAdmin)
   */
  async updatePlan(id: string, dto: any) {
    const plan = await this.planRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException('Paket subskripsi tidak ditemukan.');
    }

    if (dto.name && dto.name.trim()) plan.name = dto.name.trim();
    if (dto.priceMonthly !== undefined) plan.priceMonthly = dto.priceMonthly;
    if (dto.priceYearly !== undefined) plan.priceYearly = dto.priceYearly;
    if (dto.isTrial !== undefined) plan.isTrial = dto.isTrial;
    if (dto.durationDays !== undefined) plan.durationDays = dto.durationDays;
    if (dto.gracePeriodDays !== undefined) plan.gracePeriodDays = dto.gracePeriodDays;
    if (dto.maxOutlets !== undefined) plan.maxOutlets = dto.maxOutlets;
    if (dto.maxEmployees !== undefined) plan.maxEmployees = dto.maxEmployees;
    if (dto.maxProducts !== undefined) plan.maxProducts = dto.maxProducts;
    if (dto.includedModules) plan.includedModules = dto.includedModules;
    if (dto.description !== undefined) plan.description = dto.description;
    if (dto.isActive !== undefined) plan.isActive = dto.isActive;

    const updated = await this.planRepository.save(plan);
    this.logger.log(`✅ [SubscriptionPlan] Paket '${updated.name}' diperbarui.`);
    return updated;
  }

  /**
   * Delete a subscription plan (SuperAdmin)
   */
  async deletePlan(id: string) {
    const plan = await this.planRepository.findOne({ where: { id } });
    if (!plan) {
      throw new NotFoundException('Paket subskripsi tidak ditemukan.');
    }

    await this.planRepository.remove(plan);
    this.logger.log(`🗑️ [SubscriptionPlan] Paket '${plan.name}' berhasil dihapus.`);
    return { success: true, message: `Paket '${plan.name}' berhasil dihapus.` };
  }
}
