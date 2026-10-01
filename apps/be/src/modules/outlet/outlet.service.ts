import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Outlet } from '../../core/database/entities/tenant/outlet.entity';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';
import { CreateOutletDto, UpdateOutletDto } from './dto/create-outlet.dto';

@Injectable()
export class OutletService {
  constructor(
    @InjectRepository(Outlet)
    private readonly outletRepository: Repository<Outlet>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
  ) {}

  async getTenantOutlets(tenantId: string): Promise<{ outlets: Outlet[]; maxOutlets: number }> {
    const outlets = await this.outletRepository.find({
      where: { tenantId },
      order: { isMain: 'DESC', createdAt: 'ASC' },
    });

    // Default max outlets (Pro = 5, Enterprise = 999)
    const maxOutlets = 5;

    return { outlets, maxOutlets };
  }

  async getAllOutletsForSuperAdmin(): Promise<Outlet[]> {
    return this.outletRepository.find({
      order: { tenantId: 'ASC', isMain: 'DESC' },
    });
  }

  async createOutlet(tenantId: string, dto: CreateOutletDto): Promise<Outlet> {
    const currentCount = await this.outletRepository.count({ where: { tenantId } });
    const maxOutlets = 5; // Default quota

    if (currentCount >= maxOutlets) {
      throw new BadRequestException(
        `Gagal menambah cabang. Kuota cabang Anda telah mencapai batas maksimal (${maxOutlets} Outlet). Silakan upgrade paket subskripsi Anda di DigitaSuite Store.`
      );
    }

    const existingCode = await this.outletRepository.findOne({
      where: { tenantId, code: dto.code },
    });
    if (existingCode) {
      throw new BadRequestException(`Kode cabang '${dto.code}' sudah digunakan oleh cabang lain.`);
    }

    // If first outlet or dto.isMain is true
    const isMain = currentCount === 0 || dto.isMain === true;

    if (isMain) {
      await this.outletRepository.update({ tenantId }, { isMain: false });
    }

    const newOutlet = this.outletRepository.create({
      tenantId,
      code: dto.code,
      name: dto.name,
      address: dto.address || '',
      city: dto.city || '',
      phoneNumber: dto.phoneNumber || '',
      timezone: dto.timezone || 'WIB',
      isMain,
      isActive: dto.isActive ?? true,
    });

    return this.outletRepository.save(newOutlet);
  }

  async updateOutlet(tenantId: string, id: string, dto: UpdateOutletDto): Promise<Outlet> {
    const outlet = await this.outletRepository.findOne({ where: { id, tenantId } });
    if (!outlet) {
      throw new NotFoundException('Cabang / Outlet tidak ditemukan.');
    }

    if (dto.isMain === true && !outlet.isMain) {
      await this.outletRepository.update({ tenantId }, { isMain: false });
    }

    Object.assign(outlet, dto);
    return this.outletRepository.save(outlet);
  }

  async deleteOutlet(tenantId: string, id: string): Promise<void> {
    const outlet = await this.outletRepository.findOne({ where: { id, tenantId } });
    if (!outlet) {
      throw new NotFoundException('Cabang / Outlet tidak ditemukan.');
    }

    if (outlet.isMain) {
      throw new BadRequestException('Cabang Utama (Main Branch) tidak dapat dihapus.');
    }

    await this.outletRepository.remove(outlet);
  }
}
