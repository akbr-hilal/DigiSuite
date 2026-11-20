import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as bcrypt from "bcryptjs";
import { User } from "../../core/database/entities/iam/user.entity";
import { Tenant } from "../../core/database/entities/tenant/tenant.entity";
import { Subscription } from "../../core/database/entities/tenant/subscription.entity";
import { TenantSubscription } from "../../core/database/entities/tenant/tenant-subscription.entity";
import { ModuleRegistry } from "../../core/database/entities/module/module-registry.entity";

const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
};

@Injectable()
export class ProfileService {
  private readonly logger = new Logger("ProfileService");

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    @InjectRepository(Subscription)
    private readonly mainSubRepository: Repository<Subscription>,
    @InjectRepository(TenantSubscription)
    private readonly subscriptionRepository: Repository<TenantSubscription>,
    @InjectRepository(ModuleRegistry)
    private readonly moduleRegistryRepository: Repository<ModuleRegistry>,
  ) {}

  private async findUser(user: any, dto?: any) {
    const userId = user?.sub || user?.id || dto?.id;
    const userEmail = user?.email || dto?.email;

    if (userId) {
      const foundById = await this.userRepository.findOne({
        where: { id: userId },
      });
      if (foundById) return foundById;
    }

    if (userEmail) {
      const foundByEmail = await this.userRepository.findOne({
        where: { email: userEmail },
      });
      if (foundByEmail) return foundByEmail;
    }

    // Fallback for SuperAdmin CEO
    // if (user?.role === 'SUPERADMIN' || userEmail === 'ceo@digitalink.id') {
    //   const superAdmin = await this.userRepository.findOne({ where: { role: 'SUPERADMIN' } });
    //   if (superAdmin) return superAdmin;
    // }

    return null;
  }

  async getProfile(user: any) {
    const dbUser = await this.findUser(user);
    if (!dbUser) {
      throw new NotFoundException(
        "Akun pengguna atau tenant Anda tidak ditemukan di database (telah dihapus).",
      );
    }

    let activeModules: string[] = [];
    let isSubscriptionExpired = false;
    let subscriptionStatus = "ACTIVE";
    let subscriptionPlanName = "Enterprise SuperAdmin";
    let subscriptionEndDate: string | null = null;

    if (dbUser.role === "SUPERADMIN") {
      const allModules = await this.moduleRegistryRepository.find({
        select: ["code"],
        order: { sortOrder: "ASC" },
      });
      activeModules = allModules.map((m) => m.code);
    } else if (dbUser.tenantId) {
      const mainSub = await this.mainSubRepository.findOne({
        where: { tenantId: dbUser.tenantId },
        relations: ["plan"],
      });

      const now = new Date();
      if (mainSub) {
        subscriptionStatus = mainSub.status;
        subscriptionPlanName = mainSub.plan?.name || "Starter Free";
        const effectiveEnd = mainSub.trialEndsAt || mainSub.currentPeriodEnd || null;
        subscriptionEndDate = effectiveEnd ? new Date(effectiveEnd).toISOString() : null;

        if (
          mainSub.status === "EXPIRED" ||
          mainSub.status === "CANCELLED" ||
          (effectiveEnd && new Date(effectiveEnd) <= now)
        ) {
          isSubscriptionExpired = true;
          subscriptionStatus = "EXPIRED";
          if (mainSub.status !== "EXPIRED" && mainSub.status !== "CANCELLED") {
            await this.mainSubRepository.update(mainSub.id, { status: "EXPIRED" });
          }
        }
      } else {
        isSubscriptionExpired = true;
        subscriptionStatus = "EXPIRED";
        subscriptionPlanName = "Trial Belum Terdaftar";
      }

      let planModules: string[] = [];
      if (!isSubscriptionExpired && mainSub && mainSub.plan) {
        planModules = (
          Array.isArray(mainSub.plan.includedModules)
            ? mainSub.plan.includedModules
            : String(mainSub.plan.includedModules || "").split(",")
        )
          .map((s) => s.trim())
          .filter(Boolean);
      }

      const addonSubs = await this.subscriptionRepository.find({
        where: { tenantId: dbUser.tenantId, status: "ACTIVE" },
      });
      const validAddons = addonSubs
        .filter((s) => !s.expiresAt || new Date(s.expiresAt) > now)
        .map((s) => s.moduleCode as string);

      const tenantActiveModules = Array.from(
        new Set([...planModules, ...validAddons]),
      );

      if (dbUser.role === "OWNER" || dbUser.role === "ADMIN") {
        // Owner and Admin Tenant have full access to currently active subscribed modules of this tenant
        activeModules = tenantActiveModules;
      } else {
        // Specific staff roles (KASIR, GUDANG, FINANCE, or future custom roles)
        const defaultRoleModules: string[] =
          dbUser.role === "KASIR"
            ? ["DIGIPOS"]
            : dbUser.role === "GUDANG"
              ? ["DIGISTOCK"]
              : dbUser.role === "FINANCE"
                ? ["CASHDIGI"]
                : [];

        const assigned =
          dbUser.assignedModules && dbUser.assignedModules.length > 0
            ? dbUser.assignedModules
            : defaultRoleModules;

        activeModules = assigned.filter((m) => tenantActiveModules.includes(m));
      }
    }

    return {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      phoneNumber: dbUser.phoneNumber || "",
      role: dbUser.role,
      tenantId: dbUser.tenantId,
      activeModules,
      isEmailVerified: Boolean(dbUser.isEmailVerified),
      subscriptionStatus,
      isSubscriptionExpired,
      subscriptionPlanName,
      subscriptionEndDate,
    };
  }

  async updateProfile(user: any, dto: any) {
    const dbUser = await this.findUser(user, dto);

    if (!dbUser) {
      throw new NotFoundException(
        "Data pengguna tidak ditemukan di database iam.users.",
      );
    }

    if (dto.name) dbUser.name = dto.name;
    if (dto.email) dbUser.email = dto.email;
    if (dto.phoneNumber !== undefined) dbUser.phoneNumber = dto.phoneNumber;

    // Password Update & Hashing
    if (dto.password && dto.password.trim().length > 0) {
      const pwd = dto.password.trim();
      const hasMinLength = pwd.length >= 8;
      const hasUpper = /[A-Z]/.test(pwd);
      const hasLower = /[a-z]/.test(pwd);
      const hasNumber = /[0-9]/.test(pwd);
      const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd);

      if (
        !hasMinLength ||
        !hasUpper ||
        !hasLower ||
        !hasNumber ||
        !hasSpecial
      ) {
        throw new BadRequestException(
          "Password harus memiliki minimal 8 karakter, 1 huruf besar, 1 huruf kecil, 1 angka, dan 1 simbol khusus.",
        );
      }

      dbUser.password = await bcrypt.hash(pwd, 12);
      this.logger.log(
        `🔐 [Profile Password Hashing] Password user ${dbUser.email} di-hash dengan bcrypt (cost 12) & diperbarui.`,
      );
    }

    const updatedUser = await this.userRepository.save(dbUser);

    this.logger.log(
      `✅ [Profile Database Persistence] Profil user ${updatedUser.email} (ID: ${updatedUser.id}) tersimpan di PostgreSQL 'iam.users'.`,
    );

    return {
      success: true,
      message: "Profil pengguna & password berhasil diperbarui di database.",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        phoneNumber: updatedUser.phoneNumber,
        role: updatedUser.role,
        tenantId: updatedUser.tenantId,
      },
    };
  }

  /**
   * Get Tenant Profile & Unique Slug for Logged-In Owner
   */
  async getTenantProfile(userPayload: any) {
    const dbUser = await this.findUser(userPayload);
    if (!dbUser || !dbUser.tenantId) {
      throw new NotFoundException(
        "Data tenant usaha tidak ditemukan untuk akun ini.",
      );
    }

    const tenant = await this.tenantRepository.findOne({
      where: { id: dbUser.tenantId },
    });
    if (!tenant) {
      throw new NotFoundException("Tenant tidak ditemukan di database.");
    }

    const defaultReportSettings = {
      companyHeaderName: tenant.name || "PERUSAHAAN RETAIL",
      documentTitle: "LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG",
      tagline: "Multi-Branch Inventory & Warehouse Management System",
      companyAddress: "",
      companyContact: tenant.whatsappNumber || "",
      logoUrl: "",
      defaultOrientation: "landscape",
      showValuation: true,
      showHealthScore: true,
      preparedByTitle: "Kepala Gudang / Logistik",
      preparedByName: "Staff DigiStock WMS",
      approvedByTitle: "Owner / Penanggung Jawab",
      approvedByName: tenant.ownerName || "Pemilik Usaha",
      footerNotes:
        "Dokumen ini dicetak otomatis melalui sistem DigitaSuite Enterprise Cloud Platform dan sah secara internal operasional.",
    };

    return {
      id: tenant.id,
      name: tenant.name,
      code: tenant.code || '',
      slug: tenant.slug || slugify(tenant.name),
      businessCategory: tenant.businessCategory || "Retail & Perdagangan",
      whatsappNumber: tenant.whatsappNumber || "",
      ownerName: tenant.ownerName,
      ownerEmail: tenant.ownerEmail,
      status: tenant.status,
      enableTax: tenant.enableTax ?? true,
      taxPercentage: Number(tenant.taxPercentage ?? 11),
      enableServiceCharge: tenant.enableServiceCharge ?? false,
      serviceChargePercentage: Number(tenant.serviceChargePercentage ?? 0),
      taxInclusive: tenant.taxInclusive ?? false,
      enableDebtPayment: tenant.enableDebtPayment ?? true,
      reportSettings: tenant.reportSettings
        ? { ...defaultReportSettings, ...tenant.reportSettings }
        : defaultReportSettings,
      createdAt: tenant.createdAt
        ? tenant.createdAt.toISOString().split("T")[0]
        : "2026-08-01",
    };
  }

  /**
   * Update Tenant Profile & Unique Slug with Database Uniqueness Check
   */
  async updateTenantProfile(
    userPayload: any,
    dto: {
      name?: string;
      slug?: string;
      businessCategory?: string;
      whatsappNumber?: string;
      enableTax?: boolean;
      taxPercentage?: number;
      enableServiceCharge?: boolean;
      serviceChargePercentage?: number;
      taxInclusive?: boolean;
      enableDebtPayment?: boolean;
      reportSettings?: any;
    },
  ) {
    const dbUser = await this.findUser(userPayload);
    if (!dbUser || !dbUser.tenantId) {
      throw new NotFoundException(
        "Data tenant usaha tidak ditemukan untuk akun ini.",
      );
    }

    const tenant = await this.tenantRepository.findOne({
      where: { id: dbUser.tenantId },
    });
    if (!tenant) {
      throw new NotFoundException("Tenant tidak ditemukan di database.");
    }

    if (dto.name && dto.name.trim()) {
      tenant.name = dto.name.trim();
    }

    if (dto.slug && dto.slug.trim()) {
      const newSlug = slugify(dto.slug.trim());
      if (newSlug !== tenant.slug) {
        const existing = await this.tenantRepository.findOne({
          where: { slug: newSlug },
        });
        if (existing && existing.id !== tenant.id) {
          throw new BadRequestException(
            `Slug tenant '${newSlug}' sudah digunakan oleh usaha lain. Silakan pilih slug lain.`,
          );
        }
        tenant.slug = newSlug;
      }
    } else if (dto.name && !tenant.slug) {
      tenant.slug = slugify(dto.name);
    }

    if (dto.businessCategory) tenant.businessCategory = dto.businessCategory;
    if (dto.whatsappNumber !== undefined)
      tenant.whatsappNumber = dto.whatsappNumber;

    if (dto.enableTax !== undefined) tenant.enableTax = dto.enableTax;
    if (dto.taxPercentage !== undefined)
      tenant.taxPercentage = Number(dto.taxPercentage);
    if (dto.enableServiceCharge !== undefined)
      tenant.enableServiceCharge = dto.enableServiceCharge;
    if (dto.serviceChargePercentage !== undefined)
      tenant.serviceChargePercentage = Number(dto.serviceChargePercentage);
    if (dto.taxInclusive !== undefined) tenant.taxInclusive = dto.taxInclusive;
    if (dto.enableDebtPayment !== undefined)
      tenant.enableDebtPayment = dto.enableDebtPayment;
    if (dto.reportSettings !== undefined)
      tenant.reportSettings = dto.reportSettings;

    const updatedTenant = await this.tenantRepository.save(tenant);

    this.logger.log(
      `✅ [Tenant Profile Persistence] Data tenant '${updatedTenant.name}' (slug: ${updatedTenant.slug}) berhasil diperbarui di PostgreSQL 'tenant.tenants'.`,
    );

    return {
      success: true,
      message:
        "Profil tenant & pengaturan laporan/pajak berhasil diperbarui di database.",
      tenant: {
        id: updatedTenant.id,
        name: updatedTenant.name,
        slug: updatedTenant.slug,
        businessCategory: updatedTenant.businessCategory,
        whatsappNumber: updatedTenant.whatsappNumber,
        ownerName: updatedTenant.ownerName,
        ownerEmail: updatedTenant.ownerEmail,
        status: updatedTenant.status,
        enableTax: updatedTenant.enableTax,
        taxPercentage: Number(updatedTenant.taxPercentage),
        enableServiceCharge: updatedTenant.enableServiceCharge,
        serviceChargePercentage: Number(updatedTenant.serviceChargePercentage),
        taxInclusive: updatedTenant.taxInclusive,
        enableDebtPayment: updatedTenant.enableDebtPayment,
        reportSettings: updatedTenant.reportSettings,
      },
    };
  }
}
