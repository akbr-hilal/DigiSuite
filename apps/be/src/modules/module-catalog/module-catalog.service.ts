import { Injectable, BadRequestException, NotFoundException, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModuleRegistry } from '../../core/database/entities/module/module-registry.entity';

@Injectable()
export class ModuleCatalogService implements OnModuleInit {
  private readonly logger = new Logger('ModuleCatalogService');

  constructor(
    @InjectRepository(ModuleRegistry)
    private readonly moduleRepository: Repository<ModuleRegistry>,
  ) {}

  async onModuleInit() {
    const seedModules = [
      {
        code: 'CASHDIGI',
        name: 'DigitaCash',
        subtitle: 'Pembukuan & Keuangan',
        description: 'Pencatatan arus kas, laba rugi otomatis, neraca keuangan, dan invoice supplier.',
        iconName: 'Wallet',
        badge: 'CORE MODULE',
        status: 'ACTIVE',
        sortOrder: 1,
        priceIdrMonthly: 149000,
        allowedRoles: ['OWNER', 'ADMIN', 'FINANCE', 'STORE_MANAGER'],
        featureFlags: { ocr_invoice_scan: true, wa_financial_report: true },
        permissions: [
          { key: 'cashdigi:journal_entry', label: 'Pencatatan Jurnal Kas & Biaya' },
          { key: 'cashdigi:view_financial_report', label: 'Lihat Laporan Laba Rugi & Neraca' },
        ],
      },
      {
        code: 'DIGIPOS',
        name: 'DigitaPoS',
        subtitle: 'Aplikasi Kasir & Penjualan',
        description: 'Mesin kasir digital, cetak struk bluetooth, pembayaran QRIS, & rekap shift harian.',
        iconName: 'ShoppingBag',
        badge: 'CORE MODULE',
        status: 'ACTIVE',
        sortOrder: 2,
        priceIdrMonthly: 149000,
        allowedRoles: ['OWNER', 'ADMIN', 'KASIR', 'STORE_MANAGER'],
        featureFlags: { ai_recommendation: true, thermal_printer_bluetooth: true },
        permissions: [
          { key: 'digipos:checkout', label: 'Proses Transaksi Kasir (Checkout)' },
          { key: 'digipos:open_shift', label: 'Buka / Tutup Shift Laci Kasir' },
          { key: 'digipos:void_order', label: 'Void / Hapus Struk Transaksi' },
          { key: 'digipos:apply_discount', label: 'Berikan Diskon Manual di Kasir' },
        ],
      },
      {
        code: 'DIGISTOCK',
        name: 'DigitaStock',
        subtitle: 'Kontrol Stok & Gudang',
        description: 'Manajemen inventaris produk, multi-gudang, & peringatan otomatis stok menipis.',
        iconName: 'Warehouse',
        badge: 'CORE MODULE',
        status: 'ACTIVE',
        sortOrder: 3,
        priceIdrMonthly: 149000,
        allowedRoles: ['OWNER', 'ADMIN', 'GUDANG', 'STORE_MANAGER'],
        featureFlags: { stock_opname_scan: true, auto_reorder_ai: true },
        permissions: [
          { key: 'digistock:stock_opname', label: 'Input Penyesuaian Stok Opname' },
          { key: 'digistock:receive_goods', label: 'Penerimaan & Mutasi Barang Antar-Gudang' },
        ],
      },
      {
        code: 'DIGICRM',
        name: 'DigitaCRM',
        subtitle: 'Loyalitas Pelanggan & WA Marketing',
        description: 'Database member pelanggan, broadcast promo WhatsApp, & program poin belanja.',
        iconName: 'Users',
        badge: 'ADD-ON MODULE',
        status: 'ACTIVE',
        sortOrder: 4,
        priceIdrMonthly: 199000,
        allowedRoles: ['OWNER', 'ADMIN', 'MARKETING', 'STORE_MANAGER'],
        featureFlags: { wa_broadcast_bulk: true, loyalty_tier_points: true },
        permissions: [
          { key: 'digicrm:send_broadcast', label: 'Kirim Broadcast WhatsApp Massal' },
          { key: 'digicrm:manage_loyalty', label: 'Kelola Poin & Tier Member Pelanggan' },
          { key: 'digicrm:export_contacts', label: 'Export Database Kontak Pelanggan' },
        ],
      },
      {
        code: 'DIGITAX',
        name: 'DigitaTax',
        subtitle: 'Perpajakan Usaha & PPN',
        description: 'Kalkulasi otomatis PPh/PPN transaksi usaha & laporan perpajakan terstandar.',
        iconName: 'FileText',
        badge: 'ADD-ON MODULE',
        status: 'COMING_SOON',
        sortOrder: 5,
        priceIdrMonthly: 199000,
        allowedRoles: ['OWNER', 'FINANCE', 'STORE_MANAGER'],
        featureFlags: { efaktur_auto_sync: true },
        permissions: [
          { key: 'digitax:calculate_tax', label: 'Kalkulasi & Rekap Pajak PPN/PPh' },
          { key: 'digitax:export_efaktur', label: 'Export File E-Faktur & Laporan Pajak' },
        ],
      },
      {
        code: 'DIGIHR',
        name: 'DigitaHR',
        subtitle: 'Manajemen Karyawan & Payroll',
        description: 'Absensi digital staf toko, pembagian shift kerja, & slip gaji (payroll).',
        iconName: 'HeartHandshake',
        badge: 'ADD-ON MODULE',
        status: 'COMING_SOON',
        sortOrder: 6,
        priceIdrMonthly: 199000,
        allowedRoles: ['OWNER', 'ADMIN', 'STORE_MANAGER'],
        featureFlags: { gps_attendance_lock: true },
        permissions: [
          { key: 'digihr:attendance_check', label: 'Absensi Shift Karyawan & Lokasi GPS' },
          { key: 'digihr:process_payroll', label: 'Hitung Gaji, Bonus, & Slip Gaji' },
        ],
      },
    ];

    try {
      for (const s of seedModules) {
        const existing = await this.moduleRepository.findOne({ where: { code: s.code } });
        if (!existing) {
          const created = this.moduleRepository.create(s);
          await this.moduleRepository.save(created);
          this.logger.log(`🌱 [ModuleCatalogSeeder] Modul '${s.name}' (${s.code}) diawali di database.`);
        } else {
          let needsUpdate = false;
          // Auto-migrate legacy names to Digita prefix if still old
          const legacyNames = ['CashDigi', 'DigiPoS', 'DigiStock', 'DigiCRM', 'DigiTax', 'DigiHR'];
          if (legacyNames.includes(existing.name)) {
            existing.name = s.name;
            needsUpdate = true;
          }
          if (existing.sortOrder !== s.sortOrder) {
            existing.sortOrder = s.sortOrder;
            needsUpdate = true;
          }
          if (s.subtitle && existing.subtitle !== s.subtitle) {
            existing.subtitle = s.subtitle;
            needsUpdate = true;
          }
          if (!existing.permissions || existing.permissions.length === 0) {
            existing.permissions = s.permissions;
            needsUpdate = true;
          }
          if (needsUpdate) {
            await this.moduleRepository.save(existing);
            this.logger.log(`🌱 [ModuleCatalogSeeder] Modul '${existing.name}' (${existing.code}) disinkronkan ke versi terbaru.`);
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`⚠️ [ModuleCatalogSeeder] Seed module error or table initializing: ${err.message}`);
    }
  }

  /**
   * Get all active modules in catalog (For FE Tenant & Subscription Plans dropdown)
   */
  async getActiveModules() {
    return this.moduleRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  /**
   * Get all modules in catalog including inactive (SuperAdmin FE Internal)
   */
  async getAllModules() {
    return this.moduleRepository.find({
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  /**
   * Create new module in catalog (SuperAdmin)
   */
  async createModule(dto: {
    code: string;
    name: string;
    subtitle?: string;
    description?: string;
    iconName?: string;
    badge?: string;
    status?: string;
    sortOrder?: number;
    priceIdrMonthly?: number;
    allowedRoles?: string[];
    featureFlags?: Record<string, boolean>;
    permissions?: Array<{ key: string; label: string }>;
    isActive?: boolean;
  }) {
    if (!dto.code || !dto.code.trim()) {
      throw new BadRequestException('Kode modul wajib diisi.');
    }
    if (!dto.name || !dto.name.trim()) {
      throw new BadRequestException('Nama modul wajib diisi.');
    }

    const code = dto.code.trim().toUpperCase();
    const existing = await this.moduleRepository.findOne({ where: { code } });
    if (existing) {
      throw new BadRequestException(`Modul dengan kode '${code}' sudah ada di database.`);
    }

    // Auto calculate next sort order so new modules are ALWAYS placed at the bottom
    let nextSortOrder = dto.sortOrder;
    if (nextSortOrder === undefined || nextSortOrder === null) {
      const [maxOrderMod] = await this.moduleRepository.find({
        order: { sortOrder: 'DESC' },
        take: 1,
      });
      nextSortOrder = (maxOrderMod?.sortOrder ?? 6) + 1;
    }

    const moduleRegistry = this.moduleRepository.create({
      code,
      name: dto.name.trim(),
      subtitle: dto.subtitle?.trim() || null,
      description: dto.description || '',
      iconName: dto.iconName || 'Store',
      badge: dto.badge || (dto.status === 'COMING_SOON' ? 'SEGERA HADIR' : 'SUITE MODULE'),
      status: dto.status || 'ACTIVE',
      sortOrder: nextSortOrder,
      priceIdrMonthly: dto.priceIdrMonthly || 149000,
      allowedRoles: dto.allowedRoles || ['OWNER', 'ADMIN'],
      featureFlags: dto.featureFlags || {},
      permissions: dto.permissions || [
        { key: `${code.toLowerCase()}:view`, label: `Lihat Dashboard & Fitur ${dto.name}` },
        { key: `${code.toLowerCase()}:manage`, label: `Kelola Operasional & Transaksi ${dto.name}` },
      ],
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    const saved = await this.moduleRepository.save(moduleRegistry);
    this.logger.log(`✅ [ModuleCatalog] Modul baru '${saved.name}' (${saved.code}) tersimpan di database urutan #${saved.sortOrder}.`);
    return saved;
  }

  /**
   * Update existing module catalog, feature flags & permissions manifest (SuperAdmin)
   */
  async updateModule(id: string, dto: any) {
    const mod = await this.moduleRepository.findOne({ where: { id } });
    if (!mod) {
      throw new NotFoundException('Modul tidak ditemukan di katalog.');
    }

    if (dto.name && dto.name.trim()) mod.name = dto.name.trim();
    if (dto.subtitle !== undefined) mod.subtitle = dto.subtitle ? dto.subtitle.trim() : null;
    if (dto.description !== undefined) mod.description = dto.description;
    if (dto.iconName) mod.iconName = dto.iconName;
    if (dto.badge !== undefined) mod.badge = dto.badge;
    if (dto.status) mod.status = dto.status;
    if (dto.priceIdrMonthly !== undefined) mod.priceIdrMonthly = dto.priceIdrMonthly;
    if (dto.allowedRoles) mod.allowedRoles = dto.allowedRoles;
    if (dto.featureFlags) mod.featureFlags = dto.featureFlags;
    if (dto.permissions) mod.permissions = dto.permissions;
    if (dto.isActive !== undefined) mod.isActive = dto.isActive;

    const updated = await this.moduleRepository.save(mod);
    this.logger.log(`✅ [ModuleCatalog] Modul '${updated.name}' & Permissions Manifest (${updated.permissions?.length || 0}) berhasil diperbarui.`);
    return updated;
  }

  /**
   * Delete module from catalog (SuperAdmin)
   */
  async deleteModule(id: string) {
    const mod = await this.moduleRepository.findOne({ where: { id } });
    if (!mod) {
      throw new NotFoundException('Modul tidak ditemukan.');
    }

    await this.moduleRepository.remove(mod);
    this.logger.log(`🗑️ [ModuleCatalog] Modul '${mod.name}' berhasil dihapus.`);
    return { success: true, message: `Modul '${mod.name}' berhasil dihapus dari katalog.` };
  }
}
