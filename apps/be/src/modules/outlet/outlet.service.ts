import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository, InjectDataSource } from "@nestjs/typeorm";
import { Repository, MoreThan, DataSource } from "typeorm";
import { Outlet } from "../../core/database/entities/tenant/outlet.entity";
import { SubscriptionPlan } from "../../core/database/entities/tenant/subscription-plan.entity";
import { Subscription } from "../../core/database/entities/tenant/subscription.entity";
import { PosOrder } from "../../core/database/entities/tenant/pos-order.entity";
import { PosShiftLog } from "../../core/database/entities/tenant/pos-shift-log.entity";
import { OutletStock } from "../../core/database/entities/tenant/outlet-stock.entity";
import { DigiStockMovement } from "../../core/database/entities/tenant/digistock-movement.entity";
import { User } from "../../core/database/entities/iam/user.entity";
import { CreateOutletDto, UpdateOutletDto } from "./dto/create-outlet.dto";

export interface DeleteOutletResult {
  success: boolean;
  mode: "HARD_DELETE" | "SOFT_DELETE";
  message: string;
}

@Injectable()
export class OutletService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Outlet)
    private readonly outletRepository: Repository<Outlet>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepository: Repository<Subscription>,
    @InjectRepository(PosOrder)
    private readonly posOrderRepository: Repository<PosOrder>,
    @InjectRepository(PosShiftLog)
    private readonly posShiftLogRepository: Repository<PosShiftLog>,
    @InjectRepository(OutletStock)
    private readonly outletStockRepository: Repository<OutletStock>,
    @InjectRepository(DigiStockMovement)
    private readonly digiStockMovementRepository: Repository<DigiStockMovement>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getTenantAllowedOutlets(tenantId: string): Promise<number> {
    const sub = await this.subscriptionRepository.findOne({
      where: { tenantId },
      relations: ["plan"],
    });

    // Default kuota dasar: jika Trial = 1 cabang (Starter), jika Plan terdaftar gunakan maxOutlets
    const baseQuota = sub?.plan?.maxOutlets ? Number(sub.plan.maxOutlets) : 1;
    const extraOutlets = Number(sub?.extraOutlets || 0);
    return Math.max(1, baseQuota + extraOutlets);
  }

  async getTenantOutlets(
    tenantId: string,
  ): Promise<{ outlets: Outlet[]; maxOutlets: number; activeOutlets: number }> {
    const outlets = await this.outletRepository.find({
      where: { tenantId },
      order: { isMain: "DESC", isActive: "DESC", createdAt: "ASC" },
    });

    const maxOutlets = await this.getTenantAllowedOutlets(tenantId);
    const activeOutlets = outlets.filter((o) => o.isActive).length;

    return { outlets, maxOutlets, activeOutlets };
  }

  async getAllOutletsForSuperAdmin(): Promise<Outlet[]> {
    return this.outletRepository.find({
      order: { tenantId: "ASC", isMain: "DESC" },
    });
  }

  async createOutlet(tenantId: string, dto: CreateOutletDto): Promise<Outlet> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Concurrency Hardening: PostgreSQL Advisory Lock per tenant to serialize quota checks
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [tenantId]);

      const currentActiveCount = await manager.count(Outlet, {
        where: { tenantId, isActive: true },
      });
      const maxOutlets = await this.getTenantAllowedOutlets(tenantId);

      if (currentActiveCount >= maxOutlets) {
        throw new BadRequestException(
          `Gagal menambah cabang. Kuota cabang aktif Anda telah mencapai batas maksimal (${currentActiveCount}/${maxOutlets} Outlet). Silakan beli Add-On Kuota Cabang atau upgrade paket lisensi Anda di DigitaSuite Store.`,
        );
      }

      const existingCode = await manager.findOne(Outlet, {
        where: { tenantId, code: dto.code },
      });
      if (existingCode) {
        throw new BadRequestException(
          `Kode cabang '${dto.code}' sudah digunakan oleh cabang lain.`,
        );
      }

      // If first outlet or dto.isMain is true
      const totalCount = await manager.count(Outlet, {
        where: { tenantId },
      });
      const isMain = totalCount === 0 || dto.isMain === true;

      if (isMain) {
        await manager.update(Outlet, { tenantId }, { isMain: false });
      }

      const newOutlet = manager.create(Outlet, {
        tenantId,
        code: dto.code,
        name: dto.name,
        address: dto.address || "",
        city: dto.city || "",
        phoneNumber: dto.phoneNumber || "",
        timezone: dto.timezone || "WIB",
        isMain,
        isActive: dto.isActive ?? true,
      });

      return manager.save(newOutlet);
    });
  }

  async updateOutlet(
    tenantId: string,
    id: string,
    dto: UpdateOutletDto,
  ): Promise<Outlet> {
    const outlet = await this.outletRepository.findOne({
      where: { id, tenantId },
    });
    if (!outlet) {
      throw new NotFoundException("Cabang / Outlet tidak ditemukan.");
    }

    if (dto.isMain === true && !outlet.isMain) {
      await this.outletRepository.update({ tenantId }, { isMain: false });
    }

    Object.assign(outlet, dto);
    return this.outletRepository.save(outlet);
  }

  async deleteOutlet(
    tenantId: string,
    id: string,
  ): Promise<DeleteOutletResult> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Concurrency Hardening: PostgreSQL Advisory Lock per tenant
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [tenantId]);

      const outlet = await manager.findOne(Outlet, {
        where: { id, tenantId },
      });
      if (!outlet) {
        throw new NotFoundException("Cabang / Outlet tidak ditemukan.");
      }

      if (outlet.isMain) {
        throw new BadRequestException(
          "Cabang Utama (Pusat) tidak dapat dihapus atau ditutup.",
        );
      }

      // 2. Pre-flight check: Shift kasir yang sedang aktif / terbuka
      const openShift = await manager.findOne(PosShiftLog, {
        where: { tenantId, outletId: id, status: "OPEN" },
      });
      if (openShift) {
        throw new BadRequestException(
          `Gagal menghapus cabang. Masih terdapat shift kasir yang aktif (OPEN) oleh kasir '${openShift.cashierName}'. Mohon lakukan tutup shift kasir terlebih dahulu.`,
        );
      }

      // 3. Pre-flight check: Riwayat data
      const ordersCount = await manager.count(PosOrder, {
        where: { tenantId, outletId: id },
      });
      const movementsCount = await manager.count(DigiStockMovement, {
        where: { tenantId, outletId: id },
      });
      const positiveStocksCount = await manager.count(OutletStock, {
        where: { tenantId, outletId: id, stock: MoreThan(0) },
      });

      const hasHistoricalData =
        ordersCount > 0 || movementsCount > 0 || positiveStocksCount > 0;

      if (!hasHistoricalData) {
        // MODE A: HARD DELETE (Cabang Bersih / Tanpa Riwayat)
        await manager.delete(OutletStock, { tenantId, outletId: id });
        await manager.remove(outlet);

        return {
          success: true,
          mode: "HARD_DELETE",
          message: `Cabang '${outlet.name}' belum memiliki riwayat transaksi dan telah dihapus secara permanen dari database.`,
        };
      } else {
        // MODE B: SOFT DELETE / DEACTIVATE (Cabang Memiliki Riwayat)
        outlet.isActive = false;
        await manager.save(outlet);

        // Re-assign staf kasir / karyawan yang terikat ke cabang ini ke Cabang Utama
        const mainOutlet = await manager.findOne(Outlet, {
          where: { tenantId, isMain: true },
        });
        if (mainOutlet) {
          await manager.update(
            User,
            { tenantId, primaryOutletId: id },
            { primaryOutletId: mainOutlet.id },
          );
        }

        const reasonParts: string[] = [];
        if (ordersCount > 0)
          reasonParts.push(`${ordersCount} transaksi penjualan`);
        if (positiveStocksCount > 0)
          reasonParts.push(`${positiveStocksCount} item stok fisik`);
        if (movementsCount > 0)
          reasonParts.push(`${movementsCount} riwayat mutasi`);

        return {
          success: true,
          mode: "SOFT_DELETE",
          message: `Cabang '${outlet.name}' memiliki ${reasonParts.join(", ")} dan telah dinonaktifkan (arsip). Riwayat transaksi masa lalu tetap aman untuk pembukuan dan kuota cabang aktif Anda telah berkurang.`,
        };
      }
    });
  }

  async restoreOutlet(tenantId: string, id: string): Promise<Outlet> {
    return this.dataSource.transaction(async (manager) => {
      // 1. Concurrency Hardening: PostgreSQL Advisory Lock per tenant
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [tenantId]);

      const outlet = await manager.findOne(Outlet, {
        where: { id, tenantId },
      });
      if (!outlet) {
        throw new NotFoundException("Cabang / Outlet tidak ditemukan.");
      }

      if (outlet.isActive) {
        return outlet;
      }

      const currentActiveCount = await manager.count(Outlet, {
        where: { tenantId, isActive: true },
      });
      const maxOutlets = await this.getTenantAllowedOutlets(tenantId);

      if (currentActiveCount >= maxOutlets) {
        throw new BadRequestException(
          `Gagal mengaktifkan cabang. Kuota cabang aktif telah mencapai batas maksimal (${currentActiveCount}/${maxOutlets} Outlet). Silakan beli Add-On Kuota Cabang terlebih dahulu di DigitaSuite Store.`,
        );
      }

      outlet.isActive = true;
      return manager.save(outlet);
    });
  }
}
