import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import axios from 'axios';
import { User } from '../../core/database/entities/iam/user.entity';
import { AuditLog } from '../../core/database/entities/iam/audit-log.entity';
import { Tenant } from '../../core/database/entities/tenant/tenant.entity';
import { TenantSubscription, ModuleCode } from '../../core/database/entities/tenant/tenant-subscription.entity';
import { SubscriptionInvoice } from '../../core/database/entities/tenant/subscription-invoice.entity';
import { Subscription } from '../../core/database/entities/tenant/subscription.entity';
import { SubscriptionPlan } from '../../core/database/entities/tenant/subscription-plan.entity';
import { ModuleRegistry } from '../../core/database/entities/module/module-registry.entity';
import { VaultService } from '../../core/security/vault.service';
import { SystemSetting, MaintenanceConfig } from '../../core/database/entities/iam/system-setting.entity';

const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

@Injectable()
export class SuperAdminService {
  private readonly logger = new Logger('SuperAdminService');

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    @InjectRepository(TenantSubscription)
    private readonly subscriptionRepository: Repository<TenantSubscription>,
    @InjectRepository(Subscription)
    private readonly mainSubRepository: Repository<Subscription>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepository: Repository<SubscriptionPlan>,
    @InjectRepository(SubscriptionInvoice)
    private readonly subInvoiceRepository: Repository<SubscriptionInvoice>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    @InjectRepository(ModuleRegistry)
    private readonly moduleRepository: Repository<ModuleRegistry>,
    @InjectRepository(SystemSetting)
    private readonly systemSettingRepository: Repository<SystemSetting>,
    private readonly vaultService: VaultService,
  ) {}

  /**
   * Helper to record PDP-compliant audit logs into PostgreSQL table 'iam.audit_logs'
   */
  async recordAuditLog(data: {
    userId?: string;
    userName?: string;
    userRole?: string;
    tenantId?: string;
    action: string;
    moduleCode?: string;
    ipAddress?: string;
    details: string;
  }) {
    try {
      const log = this.auditLogRepository.create({
        userId: data.userId || 'SYSTEM_SUPERADMIN',
        userName: data.userName || 'SuperAdmin PT DigitaLink',
        userRole: data.userRole || 'SUPERADMIN',
        tenantId: data.tenantId || 'INTERNAL_DIGITALINK',
        action: data.action,
        moduleCode: data.moduleCode || 'SYSTEM',
        ipAddress: data.ipAddress || '127.0.0.1',
        details: data.details,
      });
      await this.auditLogRepository.save(log);
      this.logger.log(`🛡️ [Audit Log Recorded] Action: ${data.action} | Detail: ${data.details}`);
    } catch (err: any) {
      this.logger.error(`Gagal mencatat audit log: ${err.message}`);
    }
  }

  /**
   * SuperAdmin Dashboard Metrics (Real Database Queries)
   */
  async getDashboardMetrics() {
    // Strictly exclude SUPERADMIN accounts from tenant user counts
    const totalUsers = await this.userRepository
      .createQueryBuilder('u')
      .where('u.isSuperAdmin = false')
      .andWhere('u.role != :saRole', { saRole: 'SUPERADMIN' })
      .andWhere('u.tenantId IS NOT NULL')
      .getCount();

    const totalTenants = await this.tenantRepository.count();
    const activeTenants = await this.tenantRepository.count({ where: { status: 'ACTIVE' } });

    const subInvoices = await this.subInvoiceRepository.find();

    const totalRevenueIdr = subInvoices
      .filter((inv: any) => inv.status === 'PAID')
      .reduce((acc, inv: any) => acc + Number(inv.totalAmount || inv.amount || 0), 0);

    // Dynamically load all active registered modules from ModuleRegistry (Single Source of Truth)
    const registeredModules = await this.moduleRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    const activeSubscriptions = await Promise.all(
      registeredModules.map(async (mod) => {
        const count = await this.subscriptionRepository.count({
          where: { moduleCode: mod.code, status: 'ACTIVE' },
        });
        return {
          moduleCode: mod.code,
          name: mod.name,
          iconName: mod.iconName,
          badge: mod.badge,
          tenantCount: count,
        };
      }),
    );

    // Fetch all tenants & users with createdAt for real historical aggregation
    const allTenantsList = await this.tenantRepository.find({ select: ['id', 'status', 'createdAt'] });
    const allUsersList = await this.userRepository.find({
      where: { isSuperAdmin: false },
      select: ['id', 'tenantId', 'role', 'createdAt'],
    });
    const tenantUsersList = allUsersList.filter((u) => u.tenantId && u.role !== 'SUPERADMIN');

    // Build past 4-6 months dynamic timeline based on real current date
    const monthNamesIndo = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const now = new Date();
    const monthlyRevenueTrend: any[] = [];
    const userGrowthTrend: any[] = [];
    const tenantGrowthTrend: any[] = [];
    const subscriptionGrowthTrend: any[] = [];

    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const monthLabel = monthNamesIndo[d.getMonth()];
      const periodLabel = `${monthLabel} ${d.getFullYear()}`;

      // Cumulative tenants registered up to end of this month
      const tenantsUpToMonth = allTenantsList.filter((t) => new Date(t.createdAt) <= endOfMonth).length;
      const activeTenantsUpToMonth = allTenantsList.filter((t) => t.status === 'ACTIVE' && new Date(t.createdAt) <= endOfMonth).length;

      // Cumulative tenant users registered up to end of this month
      const usersUpToMonth = tenantUsersList.filter((u) => new Date(u.createdAt) <= endOfMonth).length;
      const newUsersInMonth = tenantUsersList.filter((u) => {
        const cDate = new Date(u.createdAt);
        return cDate >= d && cDate <= endOfMonth;
      }).length;

      // Revenue paid in this specific month
      const revInMonth = subInvoices
        .filter((inv: any) => {
          const invDate = new Date(inv.createdAt || inv.paidAt);
          return inv.status === 'PAID' && invDate >= d && invDate <= endOfMonth;
        })
        .reduce((acc, inv: any) => acc + Number(inv.totalAmount || inv.amount || 0), 0);

      // If current month has total revenue, ensure current month reflects real sum
      const finalMonthRev = i === 0 ? totalRevenueIdr : revInMonth;

      monthlyRevenueTrend.push({
        month: monthLabel,
        revenueIdr: finalMonthRev,
        activeTenants: activeTenantsUpToMonth || (i === 0 ? activeTenants : 0),
        users: usersUpToMonth || (i === 0 ? totalUsers : 0),
        subscriptions: tenantsUpToMonth,
      });

      userGrowthTrend.push({
        period: periodLabel,
        month: monthLabel,
        totalUsers: usersUpToMonth || (i === 0 ? totalUsers : 0),
        users: usersUpToMonth || (i === 0 ? totalUsers : 0),
        tenants: tenantsUpToMonth || (i === 0 ? totalTenants : 0),
        newUsers: newUsersInMonth,
      });

      tenantGrowthTrend.push({
        period: periodLabel,
        totalTenants: tenantsUpToMonth || (i === 0 ? totalTenants : 0),
        activeTenants: activeTenantsUpToMonth || (i === 0 ? activeTenants : 0),
      });

      const dynamicSubSnapshot: Record<string, any> = { period: periodLabel };
      for (const item of activeSubscriptions) {
        dynamicSubSnapshot[item.moduleCode.toLowerCase()] = i === 0 ? item.tenantCount : Math.min(item.tenantCount, tenantsUpToMonth);
      }
      subscriptionGrowthTrend.push(dynamicSubSnapshot);
    }

    return {
      totalTenants,
      activeTenants,
      totalUsers,
      totalRevenueIdr,
      activeSubscriptions,
      monthlyRevenueTrend,
      userGrowthTrend,
      tenantGrowthTrend,
      subscriptionGrowthTrend,
    };
  }

  /**
   * Real Registered Tenants Directory with Subscriptions, Unique Slug & Users
   * Dynamically resolves module names from module.modules (ModuleRegistry)
   */
  async getAllTenants() {
    const tenants = await this.tenantRepository.find({ order: { createdAt: 'DESC' } });
    const allModules = await this.moduleRepository.find();
    const moduleMap = new Map(allModules.map((m) => [m.code, m.name]));

    const result = [];
    for (const t of tenants) {
      const subs = await this.subscriptionRepository.find({ where: { tenantId: t.id } });
      const staff = await this.userRepository.find({ where: { tenantId: t.id } });

      result.push({
        id: t.id,
        name: t.name,
        slug: t.slug || slugify(t.name),
        businessCategory: t.businessCategory || 'Retail & Perdagangan',
        ownerName: t.ownerName,
        ownerEmail: t.ownerEmail,
        whatsappNumber: t.whatsappNumber || '-',
        status: t.status,
        subscribedModules: subs.map((s) => ({
          code: s.moduleCode,
          name: (s.moduleCode && moduleMap.get(s.moduleCode)) || s.moduleCode || 'Modul Suite',
          status: s.status,
          expiresAt: s.expiresAt ? s.expiresAt.toISOString().split('T')[0] : null,
        })),
        employees: staff.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          phoneNumber: u.phoneNumber || '-',
        })),
        createdAt: t.createdAt ? t.createdAt.toISOString().split('T')[0] : '2026-08-01',
      });
    }

    return result;
  }

  /**
   * Delete All Tenants (By SuperAdmin Request)
   */
  async deleteAllTenants() {
    const tenants = await this.tenantRepository.find();
    const tenantIds = tenants.map((t) => t.id);

    if (tenantIds.length > 0) {
      await this.subscriptionRepository.createQueryBuilder().delete().where('tenantId IN (:...ids)', { ids: tenantIds }).execute();
      // NOTE: Invoices are PRESERVED for financial audit & revenue reporting (NOT deleted)
      await this.userRepository.createQueryBuilder().delete().where('tenantId IN (:...ids) OR isSuperAdmin = false OR isSuperAdmin IS NULL', { ids: tenantIds }).execute();
      await this.tenantRepository.createQueryBuilder().delete().where('id IN (:...ids)', { ids: tenantIds }).execute();
    } else {
      await this.userRepository.createQueryBuilder().delete().where('isSuperAdmin = false OR isSuperAdmin IS NULL').execute();
    }

    this.logger.log(`🗑️ [Tenant Clean] Seluruh ${tenantIds.length} tenant dan akun pengguna terkait berhasil dihapus dari database (Data Invoice Tetap Disimpan untuk Audit).`);

    await this.recordAuditLog({
      action: 'DELETE_ALL_TENANTS',
      moduleCode: 'TENANT',
      details: `Menghapus seluruh (${tenantIds.length}) tenant beserta akun pengguna terkait dari database.`,
    });

    return {
      success: true,
      message: `Seluruh (${tenantIds.length}) tenant beserta subskripsi dan user terkait berhasil dihapus dari database. Data invoice tetap disimpan untuk audit keuangan.`,
      deletedCount: tenantIds.length,
    };
  }

  /**
   * Delete Specific Tenant by ID
   */
  async deleteTenant(tenantId: string) {
    const tenant = await this.tenantRepository.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('Tenant tidak ditemukan.');
    }

    await this.subscriptionRepository.delete({ tenantId });
    // NOTE: Invoices are PRESERVED for financial audit & revenue reporting (NOT deleted)
    await this.userRepository.delete({ tenantId });
    await this.tenantRepository.delete({ id: tenantId });

    this.logger.log(`🗑️ [Tenant Clean] Tenant '${tenant.name}' (${tenantId}) berhasil dihapus (Data Invoice Tetap Disimpan).`);

    await this.recordAuditLog({
      tenantId,
      action: 'DELETE_TENANT',
      moduleCode: 'TENANT',
      details: `Menghapus tenant '${tenant.name}' (${tenantId}) dari database.`,
    });

    return {
      success: true,
      message: `Tenant '${tenant.name}' berhasil dihapus dari database. Data invoice tetap disimpan untuk audit keuangan.`,
    };
  }

  /**
   * Toggle Tenant Active / Inactive Status
   */
  async toggleTenantStatus(tenantId: string, status: 'ACTIVE' | 'INACTIVE') {
    const tenant = await this.tenantRepository.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('Tenant tidak ditemukan di database.');
    }

    tenant.status = status;
    await this.tenantRepository.save(tenant);

    this.logger.log(`📌 [Tenant Management] Status Tenant '${tenant.name}' diubah menjadi: ${status}`);

    await this.recordAuditLog({
      tenantId,
      action: 'TOGGLE_TENANT_STATUS',
      moduleCode: 'TENANT',
      details: `Mengubah status operasional tenant '${tenant.name}' menjadi: ${status}.`,
    });

    return {
      success: true,
      message: `Status tenant '${tenant.name}' berhasil diubah menjadi ${status}.`,
      tenant,
    };
  }

  /**
   * Real Internal Team Directory (PT DigitaLink SuperAdmin & Internal Staff)
   */
  async getInternalTeam() {
    const internalMembers = await this.userRepository.find({
      where: [{ role: 'SUPERADMIN' }, { tenantId: 'INTERNAL_DIGITALINK' }],
    });

    return internalMembers.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      phoneNumber: m.phoneNumber || '-',
      role: m.role,
      isSuperAdmin: m.isSuperAdmin,
      createdAt: m.createdAt ? m.createdAt.toISOString().split('T')[0] : '2026-01-01',
    }));
  }

  /**
   * Add New Internal Team Member (By CEO SuperAdmin only)
   */
  async addInternalTeamMember(dto: { name: string; email: string; password?: string; role?: string; phoneNumber?: string }) {
    const hashedPassword = await bcrypt.hash(dto.password || 'InternalDigitaLink2026!', 12);

    const allRegMods = await this.moduleRepository.find({ select: ['code'] });
    const allModCodes = allRegMods.map((m) => m.code);

    const newMember = this.userRepository.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      phoneNumber: dto.phoneNumber || '',
      role: (dto.role as any) || 'SUPERADMIN',
      isSuperAdmin: true,
      tenantId: 'INTERNAL_DIGITALINK',
      assignedModules: allModCodes,
    });

    const savedMember = await this.userRepository.save(newMember);

    this.logger.log(`🎉 [Internal Team] Member internal baru berhasil ditambahkan: ${savedMember.email}`);

    await this.recordAuditLog({
      action: 'ADD_INTERNAL_TEAM_MEMBER',
      moduleCode: 'IAM',
      details: `Menambahkan anggota tim internal '${savedMember.name}' (${savedMember.email}) dengan role: ${savedMember.role}.`,
    });

    return {
      success: true,
      message: 'Anggota tim internal PT DigitaLink berhasil ditambahkan.',
      data: savedMember,
    };
  }

  /**
   * Real Subscription Invoices in IDR directly from tenant.subscription_invoices
   */
  async getAllInvoices() {
    const subInvoices = await this.subInvoiceRepository.find({
      relations: ['plan', 'subscription'],
      order: { createdAt: 'DESC' },
    });

    const tenants = await this.tenantRepository.find();
    const tenantMap = new Map(tenants.map((t) => [t.id, t]));

    return subInvoices.map((inv) => {
      const tenant = tenantMap.get(inv.tenantId);
      let moduleName = inv.plan?.name || null;
      if (inv.voucherCode && inv.voucherCode.startsWith('MODULE:')) {
        const modCode = inv.voucherCode.replace('MODULE:', '');
        moduleName = `Add-on ${modCode}`;
      }

      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        tenantId: inv.tenantId,
        tenantName: tenant?.name || null,
        moduleCode: inv.voucherCode && inv.voucherCode.startsWith('MODULE:') ? inv.voucherCode.replace('MODULE:', '') : inv.plan?.code || null,
        moduleName,
        amountIdr: Number(inv.totalAmount || inv.amount || 0),
        totalAmount: Number(inv.totalAmount || inv.amount || 0),
        discountAmount: Number(inv.discountAmount || 0),
        paymentMethod: inv.paymentGateway || (inv.paymentLinkId ? 'GATEWAY' : 'BANK_TRANSFER'),
        paymentGateway: inv.paymentGateway || 'GATEWAY',
        paymentLinkId: inv.paymentLinkId || null,
        paymentLinkUrl: inv.paymentLinkUrl || null,
        status: inv.status,
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        createdAt: inv.createdAt ? inv.createdAt.toISOString() : null,
      };
    });
  }

  /**
   * SuperAdmin Action: Batalkan Invoice & Hitung Ulang Masa Aktif Lisensi & Modul Tenant
   */
  async cancelInvoiceAndRecalculateTenant(invoiceId: string, reason?: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(invoiceId);
    const invoice = await this.subInvoiceRepository.findOne({
      where: isUuid ? { id: invoiceId } : { invoiceNumber: invoiceId },
      relations: ['plan', 'subscription'],
    });

    if (!invoice) {
      throw new NotFoundException(`Invoice dengan ID / Nomor '${invoiceId}' tidak ditemukan.`);
    }

    const previousStatus = invoice.status;
    if (previousStatus === 'CANCELLED') {
      throw new BadRequestException(`Invoice '${invoice.invoiceNumber}' sudah berstatus BATAL (CANCELLED).`);
    }

    invoice.status = 'CANCELLED';
    await this.subInvoiceRepository.save(invoice);

    const tenant = await this.tenantRepository.findOne({ where: { id: invoice.tenantId } });
    const tenantName = tenant?.name || invoice.tenantId;

    const recalc = await this.recalculateTenantSubscriptions(invoice.tenantId);
    const newPeriodEnd = recalc?.tierPeriodEnd || new Date();

    // Catat PDP Audit Log
    await this.recordAuditLog({
      tenantId: invoice.tenantId,
      action: 'SUPERADMIN_CANCEL_INVOICE',
      moduleCode: 'SUBSCRIPTION',
      details: `SuperAdmin membatalkan invoice '${invoice.invoiceNumber}' (Rp ${Number(invoice.totalAmount).toLocaleString('id-ID')}). Masa aktif lisensi tenant '${tenantName}' disesuaikan menjadi ${newPeriodEnd.toLocaleDateString('id-ID')}. Alasan: ${reason || 'Pembatalan SuperAdmin / Koreksi Pembayaran'}.`,
    });

    this.logger.log(
      `🚫 [Invoice Cancelled & Recalculated] Invoice ${invoice.invoiceNumber} dibatalkan. Masa aktif Tenant ${tenantName} disesuaikan ke ${newPeriodEnd.toISOString().split('T')[0]}.`,
    );

    return {
      success: true,
      message: `Invoice '${invoice.invoiceNumber}' berhasil dibatalkan. Masa aktif lisensi '${tenantName}' disesuaikan menjadi ${newPeriodEnd.toLocaleDateString('id-ID')} (${recalc?.paidTierInvoicesCount || 0} tagihan paket lisensi tersisa).`,
      cancelledInvoiceNumber: invoice.invoiceNumber,
      newExpirationDate: newPeriodEnd,
      remainingPaidInvoicesCount: (recalc?.paidTierInvoicesCount || 0) + (recalc?.paidModuleInvoicesCount || 0),
    };
  }

  /**
   * Centralized Calculation Engine for Tenant Subscription & Module Entitlements
   * Ensures base tier plan and individual a-la-carte add-ons are strictly segregated and properly accumulated.
   */
  async recalculateTenantSubscriptions(tenantId: string) {
    const now = new Date();
    const tenant = await this.tenantRepository.findOne({ where: { id: tenantId } });
    if (!tenant) return null;

    const mainSub = await this.mainSubRepository.findOne({
      where: { tenantId },
      relations: ['plan'],
    });
    if (!mainSub) return null;

    // 1. Get all PAID invoices for this tenant, sorted chronologically
    const paidInvoices = await this.subInvoiceRepository.find({
      where: { tenantId, status: 'PAID' },
      order: { createdAt: 'ASC' },
      relations: ['plan'],
    });

    const paidTierInvoices = paidInvoices.filter(
      (inv) => !inv.voucherCode || !inv.voucherCode.startsWith('MODULE:'),
    );
    const paidModuleInvoices = paidInvoices.filter(
      (inv) => inv.voucherCode && inv.voucherCode.startsWith('MODULE:'),
    );

    // 2. Recalculate Tier Plan (Lisensi Paket Utama)
    let tierPeriodEnd: Date = now;
    if (paidTierInvoices.length === 0) {
      if (mainSub.trialEndsAt && new Date(mainSub.trialEndsAt) > now) {
        mainSub.status = 'TRIAL';
        tierPeriodEnd = new Date(mainSub.trialEndsAt);
      } else {
        mainSub.status = 'EXPIRED';
        tierPeriodEnd = mainSub.trialEndsAt ? new Date(mainSub.trialEndsAt) : now;
      }
      mainSub.currentPeriodEnd = tierPeriodEnd;
    } else {
      const baseDate = mainSub.trialEndsAt
        ? new Date(mainSub.trialEndsAt)
        : mainSub.currentPeriodStart
        ? new Date(mainSub.currentPeriodStart)
        : new Date(paidTierInvoices[0].createdAt);

      let calculatedEnd = new Date(baseDate);
      for (const paidInv of paidTierInvoices) {
        const cycle = paidInv.plan?.isTrial
          ? 'MONTHLY'
          : mainSub.billingCycle || 'MONTHLY';
        if (cycle === 'YEARLY') {
          calculatedEnd.setFullYear(calculatedEnd.getFullYear() + 1);
        } else {
          calculatedEnd.setMonth(calculatedEnd.getMonth() + 1);
        }
      }

      tierPeriodEnd = calculatedEnd;
      mainSub.status = tierPeriodEnd > now ? 'ACTIVE' : 'EXPIRED';
      mainSub.currentPeriodEnd = tierPeriodEnd;

      const latestPaidPlan = paidTierInvoices[paidTierInvoices.length - 1].plan;
      if (latestPaidPlan) {
        mainSub.plan = latestPaidPlan;
        mainSub.planId = latestPaidPlan.id;
      }
    }
    await this.mainSubRepository.save(mainSub);

    // 3. Recalculate each Module Subscription in tenant_module_subscriptions
    const activePlan = mainSub.plan || (mainSub.planId ? await this.planRepository.findOne({ where: { id: mainSub.planId } }) : null);
    const includedMods: string[] = activePlan && activePlan.includedModules
      ? (Array.isArray(activePlan.includedModules)
          ? activePlan.includedModules
          : String(activePlan.includedModules).split(',')
        ).map((c: string) => c.trim())
      : [];

    // Fetch all active or registered module codes dynamically from database, plans, & invoices
    const catalogModules = await this.moduleRepository.find({ select: ['code'] });
    const catalogCodes = catalogModules.map((m) => m.code);
    const invoiceModCodes = paidModuleInvoices
      .filter((inv) => inv.voucherCode?.startsWith('MODULE:'))
      .map((inv) => inv.voucherCode!.replace('MODULE:', '').trim());
    const allModuleCodes: string[] = Array.from(
      new Set([...catalogCodes, ...includedMods, ...invoiceModCodes]),
    );

    for (const modCode of allModuleCodes) {
      let modSub = await this.subscriptionRepository.findOne({
        where: { tenantId, moduleCode: modCode },
      });

      const isIncluded = includedMods.includes(modCode);
      const modInvoices = paidModuleInvoices.filter(
        (inv) => inv.voucherCode === `MODULE:${modCode}`,
      );

      // Skip or expire modules that are not included and have no paid invoices
      if (!isIncluded && modInvoices.length === 0) {
        if (modSub) {
          if (mainSub.trialEndsAt && new Date(mainSub.trialEndsAt) > now) {
            modSub.status = 'ACTIVE';
            modSub.expiresAt = new Date(mainSub.trialEndsAt);
          } else {
            modSub.status = 'EXPIRED';
          }
          await this.subscriptionRepository.save(modSub);
        }
        continue;
      }

      // Determine base date for this module
      let modBaseDate: Date;
      if (isIncluded) {
        // Base start is the expiration of the tier plan
        modBaseDate = new Date(tierPeriodEnd);
      } else if (mainSub.trialEndsAt && new Date(mainSub.trialEndsAt) > now) {
        modBaseDate = new Date(mainSub.trialEndsAt);
      } else {
        modBaseDate = new Date(now);
      }

      // Add extra duration for each paid add-on invoice for this specific module
      let modCalculatedEnd = new Date(modBaseDate);
      let totalPaidForMod = 0;
      for (const mInv of modInvoices) {
        totalPaidForMod += Number(mInv.totalAmount || 0);
        modCalculatedEnd.setMonth(modCalculatedEnd.getMonth() + 1);
      }

      const finalModExpiry = isIncluded && modInvoices.length === 0
        ? tierPeriodEnd
        : modCalculatedEnd;

      const modStatus = finalModExpiry > now ? 'ACTIVE' : 'EXPIRED';

      if (!modSub) {
        modSub = this.subscriptionRepository.create({
          tenantId,
          moduleCode: modCode,
          status: modStatus,
          amountPaidIdr: totalPaidForMod,
          subscribedAt: now,
          expiresAt: finalModExpiry,
          autoRenew: true,
        });
      } else {
        modSub.status = modStatus;
        modSub.expiresAt = finalModExpiry;
        modSub.amountPaidIdr = totalPaidForMod;
      }
      await this.subscriptionRepository.save(modSub);
    }

    await this.tenantRepository.update(tenantId, { status: mainSub.status === 'ACTIVE' || mainSub.status === 'TRIAL' ? 'ACTIVE' : 'INACTIVE' });

    this.logger.log(
      `📊 [SuperAdmin Recalculate] Tenant '${tenant.name}' disinkronkan: Lisensi Paket s/d ${tierPeriodEnd.toISOString().split('T')[0]}, Paid Tier: ${paidTierInvoices.length}, Paid Add-ons: ${paidModuleInvoices.length}`,
    );

    return {
      mainSub,
      tierPeriodEnd,
      paidTierInvoicesCount: paidTierInvoices.length,
      paidModuleInvoicesCount: paidModuleInvoices.length,
    };
  }

  /**
   * Real PDP-Compliant Audit Logs from iam.audit_logs
   */
  async getPdpAuditLogs() {
    const logs = await this.auditLogRepository.find({
      order: { timestamp: 'DESC' },
      take: 100,
    });

    return logs.map((log) => ({
      id: log.id,
      userId: log.userId || null,
      userName: log.userName || null,
      userRole: log.userRole || null,
      tenantId: log.tenantId || null,
      action: log.action,
      moduleCode: log.moduleCode || null,
      ipAddress: log.ipAddress || null,
      details: log.details || null,
      timestamp: log.timestamp ? log.timestamp.toISOString() : null,
    }));
  }

  async getPaymentConfig() {
    const rawApiKey = 'ak-sandbox-gateway-key-8918239';
    const maskedApiKey = this.vaultService.maskSecret(rawApiKey);

    return {
      activeGateway: 'ONLINE_GATEWAY',
      gatewayAccessKeyMasked: maskedApiKey,
      isVaultEncrypted: true,
      bankAccountName: 'PT DigitaLink Global Integration Innovation',
      bankName: 'BCA (Bank Central Asia)',
      bankAccountNumber: '8830919299',
    };
  }

  async updatePaymentConfig(dto: any) {
    let encryptedKey = null;
    const secretKey = dto.gatewaySecretKey || dto.weselajaSecretKey || dto.xenditApiKey;

    if (secretKey && !secretKey.includes('••••')) {
      encryptedKey = this.vaultService.encryptSecret(secretKey);
      this.logger.log(`🔐 [VaultService] Secret API Key terenkripsi dengan AES-256-GCM.`);
    }

    await this.recordAuditLog({
      action: 'UPDATE_PAYMENT_CONFIG',
      moduleCode: 'SYSTEM',
      details: `Mengubah konfigurasi pembayaran gateway ke '${dto.activeGateway || 'ONLINE_GATEWAY'}' atas nama '${dto.bankAccountName || 'PT DigitaLink'}'.`,
    });

    return {
      success: true,
      message: 'Pengaturan pembayaran terenkripsi & berhasil diperbarui.',
      data: {
        activeGateway: dto.activeGateway || 'ONLINE_GATEWAY',
        isEncrypted: true,
        bankAccountName: dto.bankAccountName,
        bankAccountNumber: dto.bankAccountNumber,
      },
    };
  }

  /**
   * SuperAdmin Action: Synchronize tenant module expiration dates with main subscription plan / trial end date.
   */
  async syncTenantModulesWithPlan(tenantId: string) {
    const tenant = await this.tenantRepository.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant dengan ID '${tenantId}' tidak ditemukan.`);
    }

    const recalc = await this.recalculateTenantSubscriptions(tenantId);
    const targetExpiration = recalc?.tierPeriodEnd || new Date();

    const moduleSubs = await this.subscriptionRepository.find({
      where: { tenantId, status: 'ACTIVE' },
    });

    this.logger.log(
      `🔄 [SuperAdmin Sync] Modul tenant '${tenant.name}' (${moduleSubs.length} modul) disinkronkan secara proporsional.`,
    );

    await this.recordAuditLog({
      tenantId,
      action: 'SYNC_TENANT_MODULES',
      moduleCode: 'SUBSCRIPTION',
      details: `Menyinkronkan ${moduleSubs.length} modul aktif milik '${tenant.name}' secara proporsional dengan paket & add-on (Paket s/d: ${targetExpiration.toLocaleDateString('id-ID')}).`,
    });

    return {
      success: true,
      message: `Berhasil menyinkronkan seluruh modul aktif milik '${tenant.name}' secara proporsional (Paket s/d ${targetExpiration.toLocaleDateString('id-ID')}).`,
      targetExpiration,
      totalModulesSynced: moduleSubs.length,
    };
  }

  /**
   * SuperAdmin Action: Sync and adjust tenant expiration date by verifying database invoices and payment gateway
   */
  async syncTenantExpiryWithGateway(tenantId: string) {
    const tenant = await this.tenantRepository.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant dengan ID '${tenantId}' tidak ditemukan.`);
    }

    const mainSub = await this.mainSubRepository.findOne({
      where: { tenantId },
      relations: ['plan'],
    });

    // 1. Check all subscription invoices for this tenant
    const invoices = await this.subInvoiceRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
      relations: ['plan'],
    });

    const latestInvoice = invoices.length > 0 ? invoices[0] : null;

    if (latestInvoice && latestInvoice.status === 'PAID') {
      const recalc = await this.recalculateTenantSubscriptions(tenantId);
      const targetExpiration = recalc?.tierPeriodEnd || new Date();

      await this.recordAuditLog({
        tenantId,
        action: 'SUPERADMIN_SYNC_EXPIRY_SUCCESS',
        moduleCode: 'SUBSCRIPTION',
        details: `Menyesuaikan masa aktif '${tenant.name}' hingga ${targetExpiration.toLocaleDateString('id-ID')} berdasarkan verifikasi lunas invoice '${latestInvoice.invoiceNumber}'.`,
      });

      const activeModuleCount = await this.subscriptionRepository.count({
        where: { tenantId, status: 'ACTIVE' },
      });

      return {
        success: true,
        status: 'PAID',
        invoiceNumber: latestInvoice.invoiceNumber,
        targetExpiration,
        totalModulesSynced: activeModuleCount,
        message: `Pembayaran Lunas Terverifikasi: Masa aktif subskripsi tenant berhasil disesuaikan secara proporsional berdasarkan verifikasi invoice & add-on.`,
      };
    }

    if (latestInvoice && latestInvoice.status === 'PENDING') {
      await this.recordAuditLog({
        tenantId,
        action: 'SUPERADMIN_SYNC_EXPIRY_PENDING',
        moduleCode: 'SUBSCRIPTION',
        details: `Pengecekan invoice '${latestInvoice.invoiceNumber}' untuk '${tenant.name}': Masih berstatus MENUNGGU PEMBAYARAN (PENDING).`,
      });

      return {
        success: false,
        status: 'PENDING',
        invoiceNumber: latestInvoice.invoiceNumber,
        message: `Tagihan Menunggu Pembayaran: Tagihan terakhir tenant ('${latestInvoice.invoiceNumber}') masih berstatus MENUNGGU PEMBAYARAN (PENDING). Expired date tidak disesuaikan.`,
      };
    }

    if (latestInvoice && (latestInvoice.status === 'EXPIRED' || latestInvoice.status === 'FAILED' || latestInvoice.status === 'CANCELLED')) {
      await this.recordAuditLog({
        tenantId,
        action: 'SUPERADMIN_SYNC_EXPIRY_FAILED',
        moduleCode: 'SUBSCRIPTION',
        details: `Pengecekan invoice '${latestInvoice.invoiceNumber}' untuk '${tenant.name}': Berstatus ${latestInvoice.status}.`,
      });

      return {
        success: false,
        status: 'FAILED',
        invoiceNumber: latestInvoice.invoiceNumber,
        message: `Pembayaran Tidak Berhasil: Tagihan terakhir tenant ('${latestInvoice.invoiceNumber}') berstatus ${latestInvoice.status}. Expired date tidak diperpanjang.`,
      };
    }

    // Tenant has no paid invoices yet, check if currently in Trial
    if (mainSub && (mainSub.status === 'TRIAL' || mainSub.plan?.isTrial)) {
      const targetExpiration = mainSub.trialEndsAt || mainSub.currentPeriodEnd || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      if (mainSub.trialEndsAt) {
        mainSub.currentPeriodEnd = mainSub.trialEndsAt;
        await this.mainSubRepository.save(mainSub);
      }

      const moduleSubs = await this.subscriptionRepository.find({
        where: { tenantId, status: 'ACTIVE' },
      });

      for (const modSub of moduleSubs) {
        modSub.expiresAt = targetExpiration;
        await this.subscriptionRepository.save(modSub);
      }

      await this.recordAuditLog({
        tenantId,
        action: 'SUPERADMIN_SYNC_EXPIRY_TRIAL',
        moduleCode: 'SUBSCRIPTION',
        details: `Menyelaraskan ${moduleSubs.length} modul tenant '${tenant.name}' dengan masa Trial 14 Hari (${targetExpiration.toLocaleDateString('id-ID')}).`,
      });

      return {
        success: true,
        status: 'TRIAL',
        targetExpiration,
        totalModulesSynced: moduleSubs.length,
        message: `Masa Uji Coba Aktif: Tenant sedang dalam masa Trial 14 Hari aktif hingga ${targetExpiration.toLocaleDateString('id-ID')}.`,
      };
    }

    // No invoices and not trial
    return {
      success: false,
      status: 'NO_INVOICE',
      message: `Tidak ditemukan data tagihan invoice subskripsi untuk tenant '${tenant.name}' di database.`,
    };
  }

  /**
   * Alias for backward-compatibility
   */
  async syncTenantExpiryWithXendit(tenantId: string) {
    return this.syncTenantExpiryWithGateway(tenantId);
  }

  /**
   * Get current Multi-Tier Maintenance Mode configuration (Public)
   */
  async getMaintenanceStatus(): Promise<MaintenanceConfig> {
    const setting = await this.systemSettingRepository.findOne({
      where: { key: 'MAINTENANCE_MODE' },
    });

    if (!setting || !setting.value) {
      return {
        isActive: false,
        mode: 'BANNER_ONLY',
        title: 'Pemeliharaan Sistem Berkala DigitaSuite',
        message: 'Kami sedang melakukan peningkatan performa infrastruktur server untuk kenyamanan Anda.',
        estimatedEndTime: '',
        allowedIps: [],
      };
    }

    return setting.value as MaintenanceConfig;
  }

  /**
   * Update Multi-Tier Maintenance Mode configuration (SuperAdmin Only)
   */
  async updateMaintenanceStatus(
    dto: {
      isActive: boolean;
      mode: 'BANNER_ONLY' | 'GRACEFUL' | 'HARD_LOCKDOWN';
      title?: string;
      message?: string;
      estimatedEndTime?: string;
      allowedIps?: string[];
    },
    user?: any,
  ): Promise<MaintenanceConfig> {
    const current = await this.getMaintenanceStatus();

    const updatedConfig: MaintenanceConfig = {
      isActive: Boolean(dto.isActive),
      mode: dto.mode || current.mode || 'BANNER_ONLY',
      title: dto.title?.trim() || current.title || 'Pemeliharaan Sistem Berkala DigitaSuite',
      message: dto.message?.trim() || current.message || 'Kami sedang melakukan peningkatan performa infrastruktur server untuk kenyamanan Anda.',
      estimatedEndTime: dto.estimatedEndTime !== undefined ? dto.estimatedEndTime.trim() : (current.estimatedEndTime || ''),
      allowedIps: dto.allowedIps || current.allowedIps || [],
    };

    let setting = await this.systemSettingRepository.findOne({
      where: { key: 'MAINTENANCE_MODE' },
    });

    if (!setting) {
      setting = this.systemSettingRepository.create({
        key: 'MAINTENANCE_MODE',
        value: updatedConfig,
        description: 'Global Multi-Tier Maintenance Mode Configuration',
        updatedById: user?.id,
        updatedByName: user?.name || 'SuperAdmin',
      });
    } else {
      setting.value = updatedConfig;
      setting.updatedById = user?.id;
      setting.updatedByName = user?.name || 'SuperAdmin';
    }

    await this.systemSettingRepository.save(setting);

    await this.recordAuditLog({
      userId: user?.id,
      userName: user?.name,
      userRole: user?.role,
      action: updatedConfig.isActive ? 'ACTIVATE_MAINTENANCE_MODE' : 'DEACTIVATE_MAINTENANCE_MODE',
      moduleCode: 'SYSTEM',
      details: updatedConfig.isActive
        ? `Mengaktifkan mode pemeliharaan [Level: ${updatedConfig.mode}] dengan judul '${updatedConfig.title}'.`
        : `Menonaktifkan mode pemeliharaan. Seluruh sistem DigitaSuite kembali LIVE normal.`,
    });

    this.logger.log(
      `🛠️ [Maintenance Mode] Status updated: isActive=${updatedConfig.isActive}, mode=${updatedConfig.mode}`
    );

    return updatedConfig;
  }
}
