import { Injectable, OnModuleInit, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import { User } from "./entities/iam/user.entity";
import { Role } from "./entities/iam/role.entity";
import { RolePermission } from "./entities/iam/role-permission.entity";
import { BusinessCategory } from "./entities/tenant/business-category.entity";
import { SubscriptionPlan } from "./entities/tenant/subscription-plan.entity";
import { PromoCoupon } from "./entities/tenant/promo-coupon.entity";
import { ModuleRegistry } from "./entities/module/module-registry.entity";
import { SupportTicketCategory } from "./entities/tenant/support-ticket-category.entity";
import { SupportTicket } from "./entities/tenant/support-ticket.entity";
import { NotificationTemplate } from "./entities/tenant/notification-template.entity";
import { PosCategory } from "./entities/tenant/pos-category.entity";
import { PosProduct } from "./entities/tenant/pos-product.entity";
import { Tenant } from "./entities/tenant/tenant.entity";
import { Outlet } from "./entities/tenant/outlet.entity";
import { TenantSubscription } from "./entities/tenant/tenant-subscription.entity";
import { PosOrder } from "./entities/tenant/pos-order.entity";
import { PosOrderItem } from "./entities/tenant/pos-order-item.entity";
import { OutletStock } from "./entities/tenant/outlet-stock.entity";
import { CashDigiTransaction } from "./entities/tenant/cashdigi-transaction.entity";

@Injectable()
export class SuperAdminSeederService implements OnModuleInit {
  private readonly logger = new Logger("SuperAdminSeeder");

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(BusinessCategory)
    private readonly categoryRepository: Repository<BusinessCategory>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(PromoCoupon)
    private readonly promoRepository: Repository<PromoCoupon>,
    @InjectRepository(ModuleRegistry)
    private readonly moduleRegistryRepository: Repository<ModuleRegistry>,
    @InjectRepository(SupportTicketCategory)
    private readonly ticketCatRepository: Repository<SupportTicketCategory>,
    @InjectRepository(SupportTicket)
    private readonly ticketRepository: Repository<SupportTicket>,
    @InjectRepository(NotificationTemplate)
    private readonly notificationTplRepository: Repository<NotificationTemplate>,
    @InjectRepository(PosCategory)
    private readonly posCatRepository: Repository<PosCategory>,
    @InjectRepository(PosProduct)
    private readonly posProdRepository: Repository<PosProduct>,
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    @InjectRepository(Outlet)
    private readonly outletRepository: Repository<Outlet>,
    @InjectRepository(TenantSubscription)
    private readonly tenantSubRepository: Repository<TenantSubscription>,
    @InjectRepository(PosOrder)
    private readonly posOrderRepository: Repository<PosOrder>,
    @InjectRepository(PosOrderItem)
    private readonly posOrderItemRepository: Repository<PosOrderItem>,
    @InjectRepository(OutletStock)
    private readonly outletStockRepository: Repository<OutletStock>,
    @InjectRepository(CashDigiTransaction)
    private readonly cashDigiRepository: Repository<CashDigiTransaction>,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    const nodeEnv = this.configService.get<string>('NODE_ENV', 'development');
    const isProduction = nodeEnv === 'production';

    // 1. Master System Data (Always seeded in dev, staging, and production)
    await this.seedSuperAdmin();
    await this.seedDefaultRoles();
    await this.seedBusinessCategories();
    await this.seedModuleCatalog();
    await this.seedSubscriptionPlans();
    await this.seedPromoCoupons();
    await this.seedSupportTicketCategories();
    await this.seedNotificationTemplates();

    // 2. Demo / Dummy Sample Data (Only in dev / staging, skipped in production)
    if (!isProduction) {
      await this.clearSampleSupportTickets();
      await this.seedDemoTenantAndSampleData();
    } else {
      this.logger.log(
        `🛡️ [Seeder] Environment Production terdeteksi: Seeding data demo (Kopi Kenangan) dilewati untuk menjaga database production tetap bersih.`,
      );
    }
  }

  async clearSampleSupportTickets() {
    try {
      const result = await this.ticketRepository.delete({
        tenantId: "TNT-KOPI-01",
      });
      if (result.affected && result.affected > 0) {
        this.logger.log(
          `🧹 [Support Ticket Cleanup] ${result.affected} sampel tiket support dummy berhasil dibersihkan.`,
        );
      }
    } catch (e: any) {}
  }

  async seedSuperAdmin() {
    try {
      const existingSuperAdmin = await this.userRepository.findOne({
        where: { role: "SUPERADMIN" },
      });

      if (existingSuperAdmin) {
        this.logger.log(
          `✅ [SuperAdmin Seeder] Akun SuperAdmin ('${existingSuperAdmin.email}') sudah ada di database.`,
        );
        return;
      }

      const email = this.configService.get<string>("SUPERADMIN_EMAIL") || "ceo@digitalink.id";
      const rawPassword =
        this.configService.get<string>("SUPERADMIN_PASSWORD") || "SuperAdmin_DigitaSuite_2026!";
      const name = this.configService.get<string>("SUPERADMIN_NAME") || "SuperAdmin DigitaSuite";
      const phoneNumber = this.configService.get<string>("SUPERADMIN_PHONE") || "081299999999";

      const hashedPassword = await bcrypt.hash(rawPassword, 12);

      const superAdminUser = this.userRepository.create({
        email,
        password: hashedPassword,
        name,
        phoneNumber,
        role: "SUPERADMIN",
        isSuperAdmin: true,
        isEmailVerified: true,
        tenantId: "INTERNAL_DIGITALINK",
        assignedModules: [
          "DIGIPOS",
          "DIGISTOCK",
          "CASHDIGI",
          "DIGICRM",
          "DIGITAX",
          "DIGIHR",
        ],
      });

      await this.userRepository.save(superAdminUser);
      this.logger.log(
        `🎉 [SuperAdmin Seeder] Akun SuperAdmin CEO berhasil di-seed otomatis! (Email: ${email})`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [SuperAdmin Seeder] Gagal seeding SuperAdmin: ${error?.message}`,
      );
    }
  }

  async seedDefaultRoles() {
    try {
      const count = await this.roleRepository.count();
      if (count > 0) return;

      const roles = [
        {
          code: "OWNER",
          name: "Owner (Pemilik Usaha)",
          description:
            "Akses penuh ke seluruh modul, manajemen tim, pengaturan tenant, dan laporan keuangan.",
          isSystemDefault: true,
        },
        {
          code: "ADMIN",
          name: "Admin Tenant (Pengelola)",
          description:
            "Akses operasional tinggi untuk membantu owner mengelola cabang, staf, dan katalog.",
          isSystemDefault: true,
        },
        {
          code: "KASIR",
          name: "Kasir POS (Front Office)",
          description:
            "Akses khusus modul DigitaPoS untuk pemrosesan transaksi kasir dan shift laci kas.",
          isSystemDefault: true,
        },
        {
          code: "GUDANG",
          name: "Staf Gudang (Logistik)",
          description:
            "Akses modul DigitaStock untuk pengelolaan persediaan, stock opname, dan mutasi barang.",
          isSystemDefault: true,
        },
        {
          code: "FINANCE",
          name: "Staf Keuangan (Finance)",
          description:
            "Akses modul DigitaCash untuk pembukuan kas, tagihan invoice, dan laporan keuangan.",
          isSystemDefault: true,
        },
      ];

      for (const r of roles) {
        const savedRole = await this.roleRepository.save(
          this.roleRepository.create(r),
        );

        // Seed default permissions per role
        if (r.code === "KASIR") {
          const kasirPerms = [
            {
              roleId: savedRole.id,
              moduleCode: "DIGIPOS",
              permissionKey: "digipos:checkout",
              isAllowed: true,
            },
            {
              roleId: savedRole.id,
              moduleCode: "DIGIPOS",
              permissionKey: "digipos:open_shift",
              isAllowed: true,
            },
            {
              roleId: savedRole.id,
              moduleCode: "DIGIPOS",
              permissionKey: "digipos:void_order",
              isAllowed: false,
            },
            {
              roleId: savedRole.id,
              moduleCode: "DIGIPOS",
              permissionKey: "digipos:apply_discount",
              isAllowed: true,
            },
          ];
          await this.rolePermissionRepository.save(
            this.rolePermissionRepository.create(kasirPerms),
          );
        }
      }

      this.logger.log(
        `🎉 [Role Seeder] 5 Default System Roles (OWNER, ADMIN, KASIR, GUDANG, FINANCE) berhasil di-seed!`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [Role Seeder] Gagal seeding default roles: ${error?.message}`,
      );
    }
  }

  async seedBusinessCategories() {
    try {
      const count = await this.categoryRepository.count();
      if (count > 0) return;

      const defaultCategories = [
        {
          name: "Retail & Perdagangan",
          code: "RETAIL",
          description: "Toko kelontong, minimarket, distro, ATK, pakaian",
          isActive: true,
        },
        {
          name: "F&B (Kafe, Resto, Kuliner)",
          code: "FNB",
          description:
            "Restoran, kafe, kedai kopi, katering, franchise makanan",
          isActive: true,
        },
        {
          name: "Jasa & Servis",
          code: "SERVICES",
          description:
            "Salon, laundry, cuci mobil, bengkel, konsultasi, perbaikan",
          isActive: true,
        },
        {
          name: "Kesehatan & Kecantikan",
          code: "HEALTH_BEAUTY",
          description: "Apotek, klinik, toko obat, spa, produk kecantikan",
          isActive: true,
        },
        {
          name: "Manufaktur & Produksi",
          code: "MANUFACTURING",
          description: "Pabrik skala kecil, konveksi, percetakan, pengolahan",
          isActive: true,
        },
        {
          name: "Lainnya",
          code: "OTHER",
          description: "Sektor usaha umum lainnya",
          isActive: true,
        },
      ];

      await this.categoryRepository.save(defaultCategories);
      this.logger.log(
        `🎉 [Seeder] 6 Kategori Sektor Bisnis default berhasil di-seed.`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [Seeder] Gagal seeding kategori bisnis: ${error?.message}`,
      );
    }
  }

  async seedModuleCatalog() {
    try {
      const count = await this.moduleRegistryRepository.count();
      if (count > 0) return;

      const modules = [
        {
          code: "CASHDIGI",
          name: "DigitaCash",
          subtitle: "Pembukuan & Keuangan",
          description:
            "Pencatatan arus kas (cashflow), laba rugi otomatis, neraca keuangan, dan invoice.",
          iconName: "Wallet",
          category: "KEUANGAN & AKUNTANSI",
          status: "ACTIVE",
          sortOrder: 1,
          href: "/cashdigi",
          allowedRoles: ["OWNER", "ADMIN", "FINANCE"],
          featureFlags: { autoJournal: true, exportExcel: true },
        },
        {
          code: "DIGIPOS",
          name: "DigitaPoS",
          subtitle: "Aplikasi Kasir & Penjualan",
          description:
            "Aplikasi kasir digital multi-cabang, cetak struk thermal, QRIS dinamis, dan manajemen shift.",
          iconName: "ShoppingBag",
          category: "KASIR & PENJUALAN",
          status: "ACTIVE",
          sortOrder: 2,
          href: "/digipos",
          allowedRoles: ["OWNER", "ADMIN", "KASIR"],
          featureFlags: {
            offlineMode: true,
            thermalPrint: true,
            qrisDynamic: true,
          },
        },
        {
          code: "DIGISTOCK",
          name: "DigitaStock",
          subtitle: "Kontrol Stok & Gudang",
          description:
            "Kontrol stok opname, peringatan stok menipis, pengadaan barang, & pergerakan inventaris.",
          iconName: "Warehouse",
          category: "INVENTARIS & LOGISTIK",
          status: "ACTIVE",
          sortOrder: 3,
          href: "/digistock",
          allowedRoles: ["OWNER", "ADMIN", "GUDANG"],
          featureFlags: { stockAlert: true, barcodeScanner: true },
        },
        {
          code: "DIGICRM",
          name: "DigitaCRM",
          subtitle: "Loyalitas Pelanggan & WA Marketing",
          description:
            "Program loyalitas poin, segmen pelanggan, dan blast promosi WhatsApp resmi.",
          iconName: "Users",
          category: "PEMASARAN & CRM",
          status: "COMING_SOON",
          sortOrder: 4,
          href: "/digicrm",
          allowedRoles: ["OWNER", "ADMIN"],
          featureFlags: { waBroadcast: false },
        },
        {
          code: "DIGITAX",
          name: "DigitaTax",
          subtitle: "Perpajakan Usaha & PPN",
          description:
            "Kalkulasi otomatis PPN 11%, laporan pajak bulanan, dan integrasi DJP.",
          iconName: "FileText",
          category: "PERPAJAKAN & LEGAL",
          status: "COMING_SOON",
          sortOrder: 5,
          href: "/digitax",
          allowedRoles: ["OWNER", "FINANCE"],
          featureFlags: { efaktur: false },
        },
        {
          code: "DIGIHR",
          name: "DigitaHR",
          subtitle: "Manajemen Karyawan & Payroll",
          description:
            "Absensi GPS/Foto, manajemen shift kerja karyawan, dan hitung gaji bersih otomatis.",
          iconName: "UserCheck",
          category: "SUMBER DAYA MANUSIA",
          status: "COMING_SOON",
          sortOrder: 6,
          href: "/digihr",
          allowedRoles: ["OWNER", "ADMIN"],
          featureFlags: { gpsAttendance: false },
        },
      ];

      await this.moduleRegistryRepository.save(modules);
      this.logger.log(
        `🎉 [Seeder] 6 Katalog Modul DigitaSuite berhasil di-seed.`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [Seeder] Gagal seeding katalog modul: ${error?.message}`,
      );
    }
  }

  async seedSubscriptionPlans() {
    try {
      const count = await this.planRepository.count();
      if (count > 0) return;

      const plans = [
        {
          code: "STARTER_FREE",
          name: "Starter Free",
          description: "Paket dasar gratis untuk usaha rintisan baru.",
          priceMonthly: 0,
          priceYearly: 0,
          maxOutlets: 1,
          maxStaff: 2,
          includedModules: ["DIGIPOS"],
          isPopular: false,
          isActive: true,
        },
        {
          code: "GROWTH_PRO",
          name: "Growth Pro",
          description:
            "Paket terpopuler untuk usaha berkembang dengan 3 cabang.",
          priceMonthly: 149000,
          priceYearly: 1490000,
          maxOutlets: 3,
          maxStaff: 10,
          includedModules: ["DIGIPOS", "DIGISTOCK", "CASHDIGI"],
          isPopular: true,
          isActive: true,
        },
        {
          code: "ENTERPRISE_ULTIMA",
          name: "Enterprise Ultima",
          description:
            "Akses tanpa batas ke seluruh modul DigitaSuite untuk cabang tak terbatas.",
          priceMonthly: 399000,
          priceYearly: 3990000,
          maxOutlets: 99,
          maxStaff: 100,
          includedModules: [
            "DIGIPOS",
            "DIGISTOCK",
            "CASHDIGI",
            "DIGICRM",
            "DIGITAX",
            "DIGIHR",
          ],
          isPopular: false,
          isActive: true,
        },
      ];

      await this.planRepository.save(plans);
      this.logger.log(`🎉 [Seeder] 3 Paket Subskripsi berhasil di-seed.`);
    } catch (error: any) {
      this.logger.error(
        `❌ [Seeder] Gagal seeding paket subskripsi: ${error?.message}`,
      );
    }
  }

  async seedPromoCoupons() {
    try {
      const count = await this.promoRepository.count();
      if (count > 0) return;

      const coupons = [
        {
          code: "DIGILINKMERDEKA",
          title: "Promo Merdeka 50%",
          description: "Diskon 50% untuk pengusaha baru di seluruh Indonesia.",
          discountType: "PERCENTAGE",
          discountValue: 50,
          maxDiscountAmount: 200000,
          minPurchaseAmount: 100000,
          usageLimit: 500,
          usedCount: 12,
          startDate: new Date("2026-01-01"),
          endDate: new Date("2026-12-31"),
          isActive: true,
        },
        {
          code: "WELCOMEKOPI",
          title: "Diskon Spesial F&B",
          description: "Potongan Rp 50.000 khusus registrasi usaha sektor F&B.",
          discountType: "FIXED_AMOUNT",
          discountValue: 50000,
          maxDiscountAmount: 50000,
          minPurchaseAmount: 149000,
          usageLimit: 1000,
          usedCount: 45,
          startDate: new Date("2026-01-01"),
          endDate: new Date("2026-12-31"),
          isActive: true,
        },
      ];

      await this.promoRepository.save(coupons);
      this.logger.log(`🎉 [Seeder] 2 Kupon Promo berhasil di-seed.`);
    } catch (error: any) {
      this.logger.error(
        `❌ [Seeder] Gagal seeding kupon promo: ${error?.message}`,
      );
    }
  }

  async seedSupportTicketCategories() {
    try {
      const count = await this.ticketCatRepository.count();
      if (count > 0) return;

      const ticketCats = [
        {
          code: "POS_TERMINAL",
          name: "Masalah Mesin Kasir & Struk",
          description:
            "Kendala seputar transaksi kasir, printer thermal, laci kas, atau QRIS.",
          slaResponseHours: 1,
          isActive: true,
        },
        {
          code: "SUBSCRIPTION_BILLING",
          name: "Pembayaran Subskripsi & Invoice",
          description:
            "Pertanyaan seputar bukti bayar, perpanjangan paket, dan kode promo.",
          slaResponseHours: 4,
          isActive: true,
        },
        {
          code: "INVENTORY_STOCK",
          name: "Masalah Stok & Sync Produk",
          description:
            "Penyesuaian stok opname, barcode scanner, atau barang hilang.",
          slaResponseHours: 2,
          isActive: true,
        },
        {
          code: "ACCOUNT_SECURITY",
          name: "Akun, Otentikasi & Reset Password",
          description:
            "Gagal login, permintaan lupa password, atau kendala hak akses staf.",
          slaResponseHours: 1,
          isActive: true,
        },
        {
          code: "BUG_FEATURE_REQ",
          name: "Laporan Bug & Saran Fitur",
          description:
            "Umpan balik perbaikan sistem dan ide pengembangan modul.",
          slaResponseHours: 24,
          isActive: true,
        },
      ];

      await this.ticketCatRepository.save(ticketCats);
      this.logger.log(
        `🎉 [Support Ticket Seeder] 5 Kategori Tiket SLA berhasil di-seed.`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [Support Ticket Seeder] Gagal seeding kategori tiket: ${error?.message}`,
      );
    }
  }

  async seedSampleSupportTickets() {
    try {
      const count = await this.ticketRepository.count();
      if (count > 0) return;

      const tickets = [
        {
          ticketNumber: "TCK/2026/08/001",
          tenantId: "TNT-KOPI-01",
          tenantName: "Kopi Kenangan",
          createdById: "usr-owner-01",
          createdByName: "Budi Santoso",
          createdByEmail: "budi@kopikenangan.co.id",
          categoryCode: "POS_TERMINAL",
          categoryName: "Masalah Mesin Kasir & Struk",
          subject:
            "Printer Thermal 58mm Bluetooth Tidak Merespons Saat Cetak Struk",
          description:
            "Permisi min, pas kasir mau cetak struk dari POS Terminal indikator printer kedip merah terus. Mohon bantuan panduan setupnya.",
          status: "OPEN",
          priority: "HIGH",
          slaHours: 1,
          slaDeadline: new Date(Date.now() + 1 * 60 * 60 * 1000),
          isSlaBreached: false,
        },
        {
          ticketNumber: "TCK/2026/08/002",
          tenantId: "TNT-KOPI-01",
          tenantName: "Kopi Kenangan",
          createdById: "usr-owner-01",
          createdByName: "Budi Santoso",
          createdByEmail: "budi@kopikenangan.co.id",
          categoryCode: "SUBSCRIPTION_BILLING",
          categoryName: "Pembayaran Subskripsi & Invoice",
          subject: "Konfirmasi Pembayaran Paket Growth Pro via Bank Transfer",
          description:
            "Halo tim DigitaSuite, saya sudah melakukan transfer untuk perpanjangan paket Growth Pro cabang Bandung. Mohon verifikasi invoice INV/2026/DIGI-8821.",
          status: "RESOLVED",
          priority: "MEDIUM",
          slaHours: 4,
          slaDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000),
          isSlaBreached: false,
        },
      ];

      await this.ticketRepository.save(tickets);
      this.logger.log(
        `🎉 [Support Ticket Seeder] 2 Sampel Tiket Support berhasil di-seed.`,
      );
    } catch (error: any) {
      this.logger.error(
        `❌ [Support Ticket Seeder] Gagal seeding sampel tiket: ${error?.message}`,
      );
    }
  }

  async seedNotificationTemplates() {
    try {
      const templates = [
        {
          code: "STAFF_WELCOME_EMAIL",
          title: "Pesan Selamat Datang & Password Sementara Staf Baru",
          channel: "EMAIL",
          subject: "Selamat Datang! Login Portal Staf DigitaSuite",
          bodyTemplate: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Aktivasi Akun Staf Portal DigitaSuite</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <div style="max-width: 560px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); text-align: left;">
          
          <!-- Header Banner -->
          <div style="background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); padding: 30px 24px; text-align: center;">
            <h1 style="color: #ffffff !important; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">PT DigitaLink Global Integration Innovation</h1>
            <p style="color: rgba(255, 255, 255, 0.9) !important; margin: 6px 0 0 0; font-size: 13px; font-weight: 500;">Aktivasi Akun Staf Portal DigitaSuite</p>
          </div>

          <!-- Body Content -->
          <div style="padding: 32px 28px; font-size: 14px; line-height: 1.6; color: #334155;">
            <div style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px;">Halo, {{staffName}}!</div>
            <p style="color: #334155; margin: 0 0 16px 0;">Anda telah didaftarkan sebagai staf operasional di portal usaha <strong>DigitaSuite</strong> dengan peran sebagai <strong>{{role}}</strong>.</p>
            
            <p style="color: #334155; margin: 0 0 16px 0;">Berikut adalah informasi kredensial kata sandi sementara Anda untuk melakukan login pertama kali:</p>
            
            <!-- Credential Box -->
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0093E5; border-radius: 10px; padding: 18px; margin: 20px 0;">
              <div style="margin-bottom: 12px;">
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">Alamat Email Login</div>
                <div style="font-size: 15px; font-weight: 700; color: #0093E5; font-family: monospace; margin-top: 3px;">{{toEmail}}</div>
              </div>
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">Password Sementara</div>
                <div style="font-size: 16px; font-weight: 800; color: #b45309; font-family: monospace; background-color: #fef3c7; border: 1px solid #fde68a; display: inline-block; padding: 4px 10px; border-radius: 6px; margin-top: 4px;">{{tempPassword}}</div>
              </div>
            </div>
            
            <!-- Security Warning -->
            <div style="background-color: #fffbeb; border: 1px solid #fef3c7; color: #92400e; padding: 14px; border-radius: 10px; font-size: 13px; line-height: 1.5; margin: 20px 0;">
              📌 <strong>Perhatian Keamanan:</strong> Demi keamanan akun Anda, Anda diwajibkan untuk <strong>mengganti kata sandi sementara ini</strong> dengan kata sandi baru pilihan Anda begitu berhasil masuk ke sistem untuk pertama kali.
            </div>
            
            <!-- Button -->
            <div style="text-align: center; margin: 28px 0 12px 0;">
              <a href="{{portalUrl}}" style="display: inline-block; background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); background-color: #0093E5; color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 10px; font-weight: 800; font-size: 14px; box-shadow: 0 4px 14px rgba(0, 147, 229, 0.3);">Login ke Portal Staf Sekarang</a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; line-height: 1.6;">
            Email ini dikirim secara otomatis oleh Sistem Otentikasi DigitaSuite.<br>
            © 2026 PT DigitaLink Global Integration Innovation. All rights reserved.
          </div>

        </div>
      </td>
    </tr>
  </table>
</body>
</html>
          `.trim(),
          variables: [
            "staffName",
            "toEmail",
            "tempPassword",
            "role",
            "portalUrl",
          ],
          isActive: true,
        },
        {
          code: "WELCOME_OWNER_REGISTRATION",
          title: "Pesan Selamat Datang & Paket Trial 30 Hari Owner Baru",
          channel: "EMAIL",
          subject:
            "Selamat Datang di DigitaSuite - Akun Usaha {{tenantName}} & Paket Trial Anda Telah Aktif!",
          bodyTemplate: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Registrasi Akun Usaha DigitaSuite Berhasil</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <div style="max-width: 560px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); text-align: left;">
          
          <!-- Header Banner -->
          <div style="background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); padding: 30px 24px; text-align: center;">
            <h1 style="color: #ffffff !important; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">PT DigitaLink Global Integration Innovation</h1>
            <p style="color: rgba(255, 255, 255, 0.9) !important; margin: 6px 0 0 0; font-size: 13px; font-weight: 500;">Registrasi Akun Usaha DigitaSuite Berhasil</p>
          </div>

          <!-- Body Content -->
          <div style="padding: 32px 28px; font-size: 14px; line-height: 1.6; color: #334155;">
            <div style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px;">Selamat Datang, {{ownerName}}!</div>
            <p style="color: #334155; margin: 0 0 16px 0;">Terima kasih telah mendaftarkan usaha <strong>{{tenantName}}</strong> Anda di ekosistem platform <strong>DigitaSuite</strong>.</p>
            
            <!-- Trial Box (Light Sky Theme) -->
            <div style="background-color: #f0f9ff; border: 1px solid #bae6fd; border-radius: 12px; padding: 22px 20px; margin: 24px 0; text-align: center;">
              <span style="display: inline-block; background-color: #0093E5; color: #ffffff !important; font-weight: 800; font-size: 11px; padding: 5px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">Paket Trial {{trialDurationDays}} Hari Aktif</span>
              <div style="font-size: 17px; font-weight: 800; color: #0369a1; margin: 0 0 6px 0;">Seluruh Modul Bebas Diakses!</div>
              <p style="font-size: 13px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">Nikmati akses penuh tanpa batas untuk seluruh ekosistem DigitaSuite selama <strong>{{trialDurationDays}} hari pertama</strong>.</p>
              
              <!-- Module Items (Clean white card inside light box) -->
              <div style="text-align: left; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin: 0;">
                <div style="font-size: 13px; color: #1e293b; margin-bottom: 6px; font-weight: 500;">
                  <strong style="color: #0284c7;">✓ DigitaPoS:</strong> Kasir WA & Multi-Outlet
                </div>
                <div style="font-size: 13px; color: #1e293b; margin-bottom: 6px; font-weight: 500;">
                  <strong style="color: #0284c7;">✓ DigitaStock:</strong> AI Inventory & Manajemen Stok
                </div>
                <div style="font-size: 13px; color: #1e293b; margin-bottom: 0; font-weight: 500;">
                  <strong style="color: #0284c7;">✓ DigitaCash:</strong> Keuangan, Laporan & OCR Struk
                </div>
              </div>
            </div>
            
            <p style="color: #334155; margin: 0 0 20px 0; text-align: center;">Anda sudah dapat langsung login dan mulai mengelola operasional bisnis Anda sekarang:</p>
            
            <!-- Button -->
            <div style="text-align: center; margin: 20px 0 12px 0;">
              <a href="{{loginUrl}}" style="display: inline-block; background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); background-color: #0093E5; color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 10px; font-weight: 800; font-size: 14px; box-shadow: 0 4px 14px rgba(0, 147, 229, 0.3);">Login ke Dashboard Usaha Anda</a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; line-height: 1.6;">
            Email konfirmasi ini dikirim secara otomatis oleh Sistem DigitaSuite.<br>
            © 2026 PT DigitaLink Global Integration Innovation. All rights reserved.
          </div>

        </div>
      </td>
    </tr>
  </table>
</body>
</html>
          `.trim(),
          variables: [
            "ownerName",
            "tenantName",
            "ownerEmail",
            "loginUrl",
            "trialDurationDays",
          ],
          isActive: true,
        },
        {
          code: "WELCOME_TENANT",
          title: "Pesan Selamat Datang Owner Baru",
          channel: "WHATSAPP",
          subject: "Selamat Datang di DigitaSuite Platform!",
          bodyTemplate:
            "Halo {{ownerName}}, selamat datang di platform DigitaSuite! Akun usaha {{tenantName}} Anda berhasil diaktifkan. Silakan login di {{portalUrl}}.",
          variables: ["ownerName", "tenantName", "portalUrl"],
          isActive: true,
        },
        {
          code: "OWNER_EMAIL_VERIFICATION",
          title: "Verifikasi Alamat Email Pendaftaran Pemilik Usaha (Owner)",
          channel: "EMAIL",
          subject: "[DigitaSuite] Verifikasi Alamat Email Akun Usaha Anda",
          bodyTemplate: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verifikasi Alamat Email Akun Usaha DigitaSuite</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; margin: 0; padding: 32px 12px; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <div style="max-width: 560px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); text-align: left;">
          
          <!-- Header Banner -->
          <div style="background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); padding: 30px 24px; text-align: center;">
            <h1 style="color: #ffffff !important; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">PT DigitaLink Global Integration Innovation</h1>
            <p style="color: rgba(255, 255, 255, 0.9) !important; margin: 6px 0 0 0; font-size: 13px; font-weight: 500;">Verifikasi Alamat Email Akun Usaha DigitaSuite</p>
          </div>

          <!-- Body Content -->
          <div style="padding: 32px 28px; font-size: 14px; line-height: 1.6; color: #334155;">
            <div style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 12px;">Halo, {{ownerName}}!</div>
            <p style="color: #334155; margin: 0 0 16px 0;">Terima kasih telah mendaftarkan bisnis Anda di <strong>DigitaSuite</strong>. Untuk memastikan keamanan akun dan keaktifan alamat email Anda (<strong style="color: #0093E5;">{{toEmail}}</strong>), silakan lakukan verifikasi.</p>
            
            <!-- OTP Box -->
            <div style="background-color: #f0f9ff; border: 2px dashed #0093E5; border-radius: 14px; padding: 22px 18px; margin: 24px 0; text-align: center;">
              <div style="font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 1px;">Kode Verifikasi 6-Digit (OTP)</div>
              <div style="font-size: 36px; font-weight: 900; color: #0284c7; letter-spacing: 8px; margin: 10px 0; font-family: monospace, Courier, monospace;">{{verificationCode}}</div>
              <div style="font-size: 12px; color: #64748b; font-weight: 500;">Kode berlaku selama <strong>{{expiredInMinutes}} menit</strong></div>
            </div>
            
            <p style="text-align: center; color: #475569; font-size: 13px; margin: 20px 0 12px 0;">Atau klik tombol di bawah untuk verifikasi otomatis 1-klik:</p>
            
            <!-- Button -->
            <div style="text-align: center; margin: 16px 0 24px 0;">
              <a href="{{verificationUrl}}" style="display: inline-block; background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); background-color: #0093E5; color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 10px; font-weight: 800; font-size: 14px; box-shadow: 0 4px 14px rgba(0, 147, 229, 0.3);">Verifikasi Email Saya Sekarang</a>
            </div>
            
            <!-- Security Info Box -->
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 12px; color: #64748b; line-height: 1.5; margin-top: 10px;">
              🔒 <strong style="color: #334155;">Catatan Keamanan:</strong> Jangan berikan kode ini kepada siapa pun. Jika Anda merasa tidak pernah mendaftar di DigitaSuite, silakan abaikan email ini.
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; line-height: 1.6;">
            Email ini dikirim secara otomatis oleh Sistem Otentikasi DigitaSuite.<br>
            © 2026 PT DigitaLink Global Integration Innovation. All rights reserved.
          </div>

        </div>
      </td>
    </tr>
  </table>
</body>
</html>
          `.trim(),
          variables: [
            "ownerName",
            "toEmail",
            "verificationUrl",
            "verificationCode",
            "expiredInMinutes",
          ],
          isActive: true,
        },
      ];

      for (const tpl of templates) {
        let existing = await this.notificationTplRepository.findOne({
          where: { code: tpl.code },
        });
        if (!existing) {
          await this.notificationTplRepository.save(tpl);
          this.logger.log(
            `🎉 [Notification Template Seeder] Templat notifikasi '${tpl.code}' berhasil di-seed.`,
          );
        } else {
          // Auto-synchronize to updated Light Mode version and title/subject/variables
          existing.title = tpl.title;
          existing.subject = tpl.subject;
          existing.bodyTemplate = tpl.bodyTemplate;
          existing.variables = tpl.variables;
          existing.channel = tpl.channel as any;
          existing.isActive = true;
          await this.notificationTplRepository.save(existing);
          this.logger.log(
            `🔄 [Notification Template Seeder] Templat '${tpl.code}' berhasil disinkronkan ke versi Light Mode terbaru.`,
          );
        }
      }
    } catch (error: any) {
      this.logger.error(
        `❌ [Notification Template Seeder] Gagal seeding templat notifikasi: ${error?.message}`,
      );
    }
  }

  async seedDemoTenantAndSampleData() {
    try {
      // 1. Ensure Tenant 'Kopi Kenangan Nusantara' exists
      let tenant = await this.tenantRepository.findOne({
        where: [
          { slug: "kopi-kenangan-nusantara" },
          { ownerEmail: "demo.owner@digitasuite.id" },
          { ownerEmail: "demo.owner@digisuite.id" },
        ],
      });

      if (!tenant) {
        tenant = await this.tenantRepository.save(
          this.tenantRepository.create({
            name: "Kopi Kenangan Nusantara",
            slug: "kopi-kenangan-nusantara",
            businessCategory: "FNB",
            whatsappNumber: "081299998888",
            ownerName: "Budi Santoso",
            ownerEmail: "demo.owner@digitasuite.id",
            status: "ACTIVE",
          }),
        );
        this.logger.log(
          `🎉 [Demo Seeder] Tenant 'Kopi Kenangan Nusantara' (${tenant.id}) berhasil dibuat.`,
        );
      } else if (tenant.ownerEmail === "demo.owner@digisuite.id") {
        tenant.ownerEmail = "demo.owner@digitasuite.id";
        await this.tenantRepository.save(tenant);
      }

      // 2. Ensure Main Outlet exists
      let outlet = await this.outletRepository.findOne({
        where: { tenantId: tenant.id },
      });
      if (!outlet) {
        outlet = await this.outletRepository.save(
          this.outletRepository.create({
            tenantId: tenant.id,
            code: "OTL-001",
            name: "Kopi Kenangan - Outlet Senopati",
            address: "Jl. Senopati Raya No. 45, Kebayoran Baru",
            city: "Jakarta Selatan",
            phoneNumber: "081299998888",
            isMain: true,
            timezone: "WIB",
            isActive: true,
          }),
        );
        this.logger.log(
          `🎉 [Demo Seeder] Outlet Utama '${outlet.name}' berhasil dibuat.`,
        );
      }

      // 3. Ensure Demo Owner User exists
      const existingOwner = await this.userRepository.findOne({
        where: [
          { email: "demo.owner@digitasuite.id" },
          { email: "demo.owner@digisuite.id" },
        ],
      });

      let demoOwner = existingOwner;
      if (!existingOwner) {
        const hashedPassword = await bcrypt.hash("Demo_Owner_2026!", 12);
        demoOwner = await this.userRepository.save(
          this.userRepository.create({
            email: "demo.owner@digitasuite.id",
            password: hashedPassword,
            name: "Budi Santoso (Demo Owner)",
            phoneNumber: "081299998888",
            role: "OWNER",
            tenantId: tenant.id,
            primaryOutletId: outlet.id,
            assignedOutletIds: [outlet.id],
            assignedModules: ["DIGIPOS", "DIGISTOCK", "CASHDIGI"],
            isEmailVerified: true,
            mustChangePassword: false,
          }),
        );
        this.logger.log(
          `🎉 [Demo Seeder] Akun Demo Owner ('demo.owner@digitasuite.id' / 'Demo_Owner_2026!') berhasil di-seed!`,
        );
      } else {
        if (existingOwner.email === "demo.owner@digisuite.id") {
          existingOwner.email = "demo.owner@digitasuite.id";
        }
        if (
          !existingOwner.tenantId ||
          existingOwner.tenantId !== tenant.id ||
          !existingOwner.isEmailVerified
        ) {
          existingOwner.tenantId = tenant.id;
          existingOwner.primaryOutletId = outlet.id;
          existingOwner.assignedOutletIds = [outlet.id];
          existingOwner.isEmailVerified = true;
        }
        demoOwner = await this.userRepository.save(existingOwner);
      }

      // 4. Ensure Active Subscriptions for Demo Tenant
      const activeSubs = await this.tenantSubRepository.find({
        where: { tenantId: tenant.id },
      });
      if (activeSubs.length === 0) {
        const oneYearLater = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
        for (const modCode of ["DIGIPOS", "DIGISTOCK", "CASHDIGI"]) {
          await this.tenantSubRepository.save({
            tenantId: tenant.id,
            moduleCode: modCode as any,
            status: "ACTIVE",
            amountPaidIdr: 0,
            expiresAt: oneYearLater,
          });
        }
        this.logger.log(
          `🎉 [Demo Seeder] Subskripsi aktif (DIGIPOS, DIGISTOCK, CASHDIGI) berhasil diaktifkan untuk demo tenant.`,
        );
      }

      // 5. Seed POS Categories & Products for this Demo Tenant
      const prodCount = await this.posProdRepository.count({
        where: { tenantId: tenant.id },
      });
      if (prodCount === 0) {
        const catKopi = await this.posCatRepository.save(
          this.posCatRepository.create({
            tenantId: tenant.id,
            code: "CAT-KOPI",
            name: "Minuman Kopi",
            description:
              "Aneka olahan espresso, americano, dan kopi susu gula aren",
            icon: "Coffee",
            isActive: true,
          }),
        );

        const catNonKopi = await this.posCatRepository.save(
          this.posCatRepository.create({
            tenantId: tenant.id,
            code: "CAT-NONKOPI",
            name: "Non-Kopi & Milk Tea",
            description: "Matcha latte, earl grey tea, dan cokelat susu segar",
            icon: "CupSoda",
            isActive: true,
          }),
        );

        const catSnack = await this.posCatRepository.save(
          this.posCatRepository.create({
            tenantId: tenant.id,
            code: "CAT-SNACK",
            name: "Cemilan & Roti",
            description: "Croissant, toast bantal, brownies, dan camilan",
            icon: "Sandwich",
            isActive: true,
          }),
        );

        const sampleProducts = [
          {
            tenantId: tenant.id,
            categoryId: catKopi.id,
            sku: "SKU-KPG-001",
            name: "Kopi Kenangan Mantan (Gula Aren)",
            description:
              "Espresso blend khas dengan susu segar dan gula aren murni",
            price: 18000,
            costPrice: 7000,
            stock: 120,
            unit: "Cup",
            isActive: true,
          },
          {
            tenantId: tenant.id,
            categoryId: catKopi.id,
            sku: "SKU-KPG-002",
            name: "Americano Cold Brew",
            description: "Single origin espresso dengan es batu segar",
            price: 15000,
            costPrice: 5000,
            stock: 90,
            unit: "Cup",
            isActive: true,
          },
          {
            tenantId: tenant.id,
            categoryId: catKopi.id,
            sku: "SKU-KPG-003",
            name: "Caramel Macchiato Creamy",
            description: "Espresso dengan sirup karamel gurih dan susu lembut",
            price: 22000,
            costPrice: 9000,
            stock: 65,
            unit: "Cup",
            isActive: true,
          },
          {
            tenantId: tenant.id,
            categoryId: catNonKopi.id,
            sku: "SKU-TEA-001",
            name: "Matcha Green Tea Latte",
            description: "Matcha Jepang premium berpadu susu segar pilihan",
            price: 20000,
            costPrice: 8500,
            stock: 80,
            unit: "Cup",
            isActive: true,
          },
          {
            tenantId: tenant.id,
            categoryId: catNonKopi.id,
            sku: "SKU-TEA-002",
            name: "Earl Grey Milk Tea",
            description:
              "Seduhan teh earl grey wangi dengan creamer susu manis",
            price: 18000,
            costPrice: 7500,
            stock: 70,
            unit: "Cup",
            isActive: true,
          },
          {
            tenantId: tenant.id,
            categoryId: catSnack.id,
            sku: "SKU-SNK-001",
            name: "Roti Cokelat Keju Melt",
            description:
              "Roti bantal panggang lembut dengan isian lumer cokelat keju",
            price: 12000,
            costPrice: 5500,
            stock: 45,
            unit: "Porsi",
            isActive: true,
          },
        ];

        const savedProducts: PosProduct[] = [];
        for (const prod of sampleProducts) {
          const saved = await this.posProdRepository.save(
            this.posProdRepository.create(prod),
          );
          savedProducts.push(saved);

          // Seed OutletStock
          await this.outletStockRepository.save(
            this.outletStockRepository.create({
              tenantId: tenant.id,
              outletId: outlet.id,
              productId: saved.id,
              stock: prod.stock,
              minStock: 10,
              costPrice: prod.costPrice,
            }),
          );
        }

        // 6. Seed Sample Completed POS Orders
        const order1 = this.posOrderRepository.create({
          tenantId: tenant.id,
          outletId: outlet.id,
          orderNumber: `ORD-DEMO-001`,
          customerName: "Ahmad Faisal",
          orderType: "DINE_IN",
          tableName: "Meja 02",
          subtotal: 48000,
          taxAmount: 0,
          discountAmount: 0,
          totalAmount: 48000,
          cashAmount: 50000,
          changeAmount: 2000,
          paymentMethod: "CASH",
          paymentStatus: "PAID",
          orderStatus: "COMPLETED",
          createdById: demoOwner?.id,
          createdByName: demoOwner?.name || "Budi Santoso",
          items: [
            this.posOrderItemRepository.create({
              productId: savedProducts[0].id,
              productName: savedProducts[0].name,
              sku: savedProducts[0].sku,
              price: savedProducts[0].price,
              costPrice: savedProducts[0].costPrice,
              quantity: 2,
              subtotal: 36000,
            }),
            this.posOrderItemRepository.create({
              productId: savedProducts[5].id,
              productName: savedProducts[5].name,
              sku: savedProducts[5].sku,
              price: savedProducts[5].price,
              costPrice: savedProducts[5].costPrice,
              quantity: 1,
              subtotal: 12000,
            }),
          ],
        });
        await this.posOrderRepository.save(order1);

        const order2 = this.posOrderRepository.create({
          tenantId: tenant.id,
          outletId: outlet.id,
          orderNumber: `ORD-DEMO-002`,
          customerName: "Siti Nurhaliza",
          orderType: "TAKEAWAY",
          subtotal: 15000,
          taxAmount: 0,
          discountAmount: 0,
          totalAmount: 15000,
          cashAmount: 15000,
          changeAmount: 0,
          paymentMethod: "QRIS",
          paymentStatus: "PAID",
          orderStatus: "COMPLETED",
          createdById: demoOwner?.id,
          createdByName: demoOwner?.name || "Budi Santoso",
          items: [
            this.posOrderItemRepository.create({
              productId: savedProducts[1].id,
              productName: savedProducts[1].name,
              sku: savedProducts[1].sku,
              price: savedProducts[1].price,
              costPrice: savedProducts[1].costPrice,
              quantity: 1,
              subtotal: 15000,
            }),
          ],
        });
        await this.posOrderRepository.save(order2);

        // 7. Seed Initial Cash Entry in CashDigi
        await this.cashDigiRepository.save(
          this.cashDigiRepository.create({
            tenantId: tenant.id,
            outletId: outlet.id,
            type: "IN",
            category: "MODAL_AWAL",
            amount: 500000,
            paymentMethod: "CASH",
            description: "Modal Awal Kasir Harian",
            source: "MANUAL",
            createdByName: demoOwner?.name || "Budi Santoso",
          }),
        );

        this.logger.log(
          `🎉 [Demo Seeder] 3 Kategori, 6 Produk, Stok, Kas Awal & 2 Transaksi POS berhasil di-seed untuk tenant Demo!`,
        );
      }
    } catch (error: any) {
      this.logger.error(
        `❌ [Demo Seeder] Gagal seeding Demo Tenant: ${error?.message}`,
      );
    }
  }
}
