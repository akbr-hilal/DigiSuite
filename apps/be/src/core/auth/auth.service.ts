import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { isUUID } from 'class-validator';
import { User } from '../database/entities/iam/user.entity';
import { UserSession } from '../database/entities/iam/user-session.entity';
import { AuditLog } from '../database/entities/iam/audit-log.entity';
import { Tenant } from '../database/entities/tenant/tenant.entity';
import { TenantSubscription, ModuleCode } from '../database/entities/tenant/tenant-subscription.entity';
import { Subscription } from '../database/entities/tenant/subscription.entity';
import { TurnstileService } from '../security/turnstile.service';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { SetupTenantDto } from './dto/setup-tenant.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

import { NotificationTemplate } from '../database/entities/tenant/notification-template.entity';
import { SubscriptionPlan } from '../database/entities/tenant/subscription-plan.entity';
import { Outlet } from '../database/entities/tenant/outlet.entity';
import { ModuleRegistry } from '../database/entities/module/module-registry.entity';
import { MailService } from '../mail/mail.service';

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger('AuthService');

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserSession)
    private readonly sessionRepository: Repository<UserSession>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    @InjectRepository(TenantSubscription)
    private readonly subscriptionRepository: Repository<TenantSubscription>,
    @InjectRepository(Subscription)
    private readonly mainSubRepository: Repository<Subscription>,
    @InjectRepository(NotificationTemplate)
    private readonly notificationTplRepository: Repository<NotificationTemplate>,
    @InjectRepository(SubscriptionPlan)
    private readonly subscriptionPlanRepository: Repository<SubscriptionPlan>,
    @InjectRepository(Outlet)
    private readonly outletRepository: Repository<Outlet>,
    @InjectRepository(ModuleRegistry)
    private readonly moduleRegistryRepository: Repository<ModuleRegistry>,
    private readonly jwtService: JwtService,
    private readonly turnstileService: TurnstileService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Step 1: Owner Registration (Saves real User into iam.users)
   */
  async registerOwner(dto: RegisterOwnerDto) {
    if (dto.turnstileToken) {
      await this.turnstileService.verifyToken(dto.turnstileToken);
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (existingUser && !existingUser.isSuperAdmin) {
      const tenantExists = existingUser.tenantId
        ? await this.tenantRepository.findOne({ where: { id: existingUser.tenantId } })
        : null;

      if (!tenantExists) {
        // Previous tenant was deleted by SuperAdmin. Clear orphan user account to allow fresh re-registration!
        await this.sessionRepository.delete({ userId: existingUser.id });
        await this.userRepository.delete({ id: existingUser.id });
        this.logger.log(`🧹 [Registration Clean] Akun yatim '${existingUser.email}' dari tenant terhapus telah dibersihkan.`);
      } else {
        throw new BadRequestException('Email sudah terdaftar. Silakan gunakan email lain atau login.');
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const activeRegMods = await this.moduleRegistryRepository.find({
      where: { isActive: true },
      select: ['code'],
    });
    const defaultOwnerModules = activeRegMods.map((m) => m.code);

    const verificationToken = crypto.randomUUID();
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const newUser = this.userRepository.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      phoneNumber: dto.phoneNumber || '',
      role: 'OWNER',
      assignedModules: defaultOwnerModules,
      mustChangePassword: false,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationCode: verificationCode,
      emailVerificationExpiresAt: verificationExpiresAt,
    });

    const savedUser = await this.userRepository.save(newUser);

    // Send Verification Email asynchronously using dynamic notification template
    this.mailService
      .sendOwnerEmailVerification(savedUser.email, savedUser.name, verificationToken, verificationCode, 1440)
      .catch((err) => this.logger.error(`❌ [Auth] Gagal mengirim email verifikasi ke ${savedUser.email}: ${err.message}`));

    const payload = { sub: savedUser.id, email: savedUser.email, name: savedUser.name, role: savedUser.role };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '30d' });

    await this.sessionRepository.save({
      userId: savedUser.id,
      refreshToken,
      deviceInfo: 'Browser Web App',
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      success: true,
      message: 'Registrasi berhasil! Silakan lengkapi profil usaha Anda.',
      accessToken,
      refreshToken,
      user: {
        id: savedUser.id,
        name: savedUser.name,
        email: savedUser.email,
        role: savedUser.role,
        isEmailVerified: false,
        mustChangePassword: false,
      },
    };
  }

  async googleAuth(token: string, email: string, name: string) {
    let user = await this.userRepository.findOne({ where: { email } });
    if (!user) {
      const activeRegMods = await this.moduleRegistryRepository.find({
        where: { isActive: true },
        select: ['code'],
      });
      const defaultOwnerModules = activeRegMods.map((m) => m.code);

      const hashedPassword = await bcrypt.hash('GoogleOAuth_' + Math.random(), 12);
      user = this.userRepository.create({
        email,
        name,
        password: hashedPassword,
        role: 'OWNER',
        assignedModules: defaultOwnerModules,
      });
      user = await this.userRepository.save(user);
    }

    const payload = { sub: user.id, email: user.email, name: user.name, role: user.role, tenantId: user.tenantId };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '30d' });

    return {
      success: true,
      accessToken,
      refreshToken,
      user,
    };
  }

  /**
   * Step 2: Setup Tenant Business Profile
   */
  async setupTenant(userId: string, dto: SetupTenantDto) {
    const targetUserId = userId || dto.ownerId;
    const user = await this.userRepository.findOne({ where: { id: targetUserId } });
    if (!user) {
      throw new BadRequestException(`User owner dengan ID '${targetUserId}' tidak ditemukan.`);
    }

    const businessCat = dto.businessCategory || dto.businessType || 'Retail & Perdagangan';
    const targetSlug = slugify(dto.slug || dto.tenantName);

    const existingSlug = await this.tenantRepository.findOne({ where: { slug: targetSlug } });
    if (existingSlug) {
      throw new BadRequestException(
        `Slug tenant '${targetSlug}' sudah digunakan oleh usaha lain. Silakan ubah slug usaha Anda.`
      );
    }

    // Determine & Validate Tenant Code (Max 4 chars Alphanumeric, e.g. 'KKSA', 'ATKB')
    let targetCode = dto.code ? dto.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) : '';
    if (!targetCode) {
      const words = dto.tenantName.trim().split(/\s+/).filter(Boolean);
      if (words.length >= 2) {
        targetCode = words.map((w) => w[0]).join('').slice(0, 4).toUpperCase();
      } else {
        targetCode = dto.tenantName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      }
      if (!targetCode || targetCode.length < 2) {
        targetCode = 'TEN';
      }
    }

    const existingCode = await this.tenantRepository.findOne({ where: { code: targetCode } });
    if (existingCode) {
      if (dto.code) {
        throw new BadRequestException(
          `Kode Tenant '${targetCode}' sudah digunakan oleh usaha lain. Silakan gunakan kode unik lain (maksimal 4 huruf).`
        );
      } else {
        let candidate = targetCode;
        let counter = 1;
        while (await this.tenantRepository.findOne({ where: { code: candidate } })) {
          candidate = `${targetCode.slice(0, 3)}${counter}`;
          counter++;
          if (counter > 99) {
            candidate = `T${Date.now().toString().slice(-3)}`;
            break;
          }
        }
        targetCode = candidate;
      }
    }

    // Check & Link Referral Code if provided
    let referredByTenantId: string | undefined = undefined;
    let referralCodeUsed: string | undefined = undefined;

    if (dto.referralCode && dto.referralCode.trim() !== '') {
      const cleanRefCode = dto.referralCode.trim().toUpperCase();
      const referrerTenant = await this.tenantRepository.findOne({
        where: { code: cleanRefCode, status: 'ACTIVE' },
      });
      if (referrerTenant) {
        referredByTenantId = referrerTenant.id;
        referralCodeUsed = cleanRefCode;
        this.logger.log(
          `🤝 [Referral Attached] Tenant '${dto.tenantName}' didaftarkan via rekomendasi '${cleanRefCode}' (Usaha: ${referrerTenant.name}).`
        );
      }
    }

    const tenant = this.tenantRepository.create({
      name: dto.tenantName,
      slug: targetSlug,
      code: targetCode,
      businessCategory: businessCat,
      whatsappNumber: dto.waNumber,
      ownerName: user.name,
      ownerEmail: user.email,
      status: 'ACTIVE',
      referredByTenantId,
      referralCodeUsed,
    });

    const savedTenant = await this.tenantRepository.save(tenant);

    user.tenantId = savedTenant.id;
    await this.userRepository.save(user);

    // Dynamically fetch trial duration days configured by SuperAdmin in SubscriptionPlan
    let trialDays = 14;
    let trialPlan: SubscriptionPlan | null = null;
    try {
      trialPlan = await this.subscriptionPlanRepository.findOne({
        where: [
          { isTrial: true, isActive: true },
          { code: 'TRIAL', isActive: true },
          { code: 'PLAN_TRIAL', isActive: true },
        ],
      });
      if (trialPlan && trialPlan.durationDays) {
        trialDays = Number(trialPlan.durationDays);
      }
    } catch (e: any) {
      this.logger.warn(`⚠️ [Trial Plan Lookup] Gagal memuat durasi trial dari DB: ${e?.message}`);
    }

    const trialExpiresAt = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);

    // Dynamically resolve trial modules from SubscriptionPlan (Single Source of Truth) or ModuleRegistry
    let trialModuleCodes: string[] = [];
    if (trialPlan && trialPlan.includedModules) {
      trialModuleCodes = (Array.isArray(trialPlan.includedModules)
        ? trialPlan.includedModules
        : String(trialPlan.includedModules).split(',')
      ).map((c: string) => c.trim()).filter(Boolean);
    }

    if (trialModuleCodes.length === 0) {
      const coreModules = await this.moduleRegistryRepository.find({
        where: { isActive: true },
        order: { sortOrder: 'ASC' },
      });
      trialModuleCodes = coreModules.map((m) => m.code);
    }

    for (const modCode of trialModuleCodes) {
      await this.subscriptionRepository.save({
        tenantId: savedTenant.id,
        moduleCode: modCode,
        status: 'ACTIVE',
        amountPaidIdr: 0,
        expiresAt: trialExpiresAt,
      });
    }

    // Smart auto-generate outlet code if initialStoreCode is empty (e.g. 'KKSA-001')
    let storeCode = dto.initialStoreCode?.trim();
    if (!storeCode) {
      storeCode = `${savedTenant.code || 'OUT'}-001`;
    }

    // Automatically create and save the First Main Outlet for this tenant
    const mainOutlet = this.outletRepository.create({
      tenantId: savedTenant.id,
      code: storeCode,
      name: dto.initialStoreName || `${savedTenant.name} - Cabang Utama`,
      address: dto.initialStoreAddress || null,
      city: dto.initialStoreCity || null,
      isMain: true,
      timezone: 'WIB',
      isActive: true,
    });
    const savedOutlet = await this.outletRepository.save(mainOutlet);
    this.logger.log(`🏪 [Setup Tenant] Cabang Utama '${savedOutlet.name}' (${savedOutlet.code}) berhasil dibuat untuk tenant '${savedTenant.name}'.`);

    // Trigger Notification Email Template via Nodemailer (Fetched dynamically from Notification Templates Catalog)
    try {
      await this.mailService.sendOwnerWelcomeEmail(
        user.email,
        user.name || 'Owner Usaha',
        savedTenant.name,
        trialDays,
      );
    } catch (e: any) {
      this.logger.warn(`⚠️ [Email Dispatch Warning] Gagal mengirim notifikasi email: ${e?.message}`);
    }

    const payload = { sub: user.id, email: user.email, name: user.name, role: user.role, tenantId: savedTenant.id };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '30d' });

    await this.sessionRepository.save({
      userId: user.id,
      refreshToken,
      deviceInfo: 'Browser Setup Tenant',
      rememberMe: true,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    // Record Audit Log for Tenant Registration & Setup
    try {
      const auditEntry = this.auditLogRepository.create({
        userId: user.id,
        userName: user.name || user.email,
        userRole: user.role || 'OWNER',
        tenantId: savedTenant.id,
        action: 'REGISTER_TENANT',
        moduleCode: 'AUTH',
        ipAddress: '127.0.0.1',
        details: `Pendaftaran tenant baru '${savedTenant.name}' (Kategori: ${savedTenant.businessCategory}) dan aktivasi lisensi trial ${trialDays} hari.`,
      });
      await this.auditLogRepository.save(auditEntry);
    } catch (err: any) {
      this.logger.warn(`⚠️ [Audit Log] Gagal mencatat log registrasi tenant: ${err.message}`);
    }

    return {
      success: true,
      message: 'Setup Tenant dan aktivasi modul berhasil!',
      accessToken,
      refreshToken,
      tenant: savedTenant,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: savedTenant.id,
        tenantName: savedTenant.name,
        activeModules: trialModuleCodes,
        isEmailVerified: Boolean(user.isEmailVerified),
        mustChangePassword: false,
        subscriptionStatus: 'TRIAL',
        isSubscriptionExpired: false,
        subscriptionPlanName: 'Starter Free Trial',
        subscriptionEndDate: trialExpiresAt.toISOString(),
      },
    };
  }

  /**
   * User Login with mustChangePassword flag & Tenant INACTIVE Status Check
   * Fully dynamic module resolution and strict RBAC matrix enforcement
   */
  async login(dto: LoginDto, ipAddress: string = '127.0.0.1') {
    if (dto.turnstileToken) {
      await this.turnstileService.verifyToken(dto.turnstileToken, ipAddress);
    }

    const user = await this.userRepository.findOne({ where: { email: dto.email } });
    if (!user) {
      throw new NotFoundException(
        'Email belum terdaftar. Silakan melakukan pendaftaran akun (register) terlebih dahulu.'
      );
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Password yang Anda masukkan salah. Silakan coba lagi.');
    }

    let tenantName = 'DigitaLink Suite';
    let activeModules: string[] = [];
    let isSubscriptionExpired = false;
    let subscriptionStatus = 'ACTIVE';
    let subscriptionPlanName = 'Enterprise SuperAdmin';
    let subscriptionEndDate: string | null = null;

    if (user.role === 'SUPERADMIN') {
      tenantName = 'PT DigitaLink Global Integration Innovation';
      const allModules = await this.moduleRegistryRepository.find({
        select: ['code'],
        order: { sortOrder: 'ASC' },
      });
      activeModules = allModules.map((m) => m.code);
    } else if (user.tenantId && isUUID(user.tenantId)) {
      const tenant = await this.tenantRepository.findOne({ where: { id: user.tenantId } });
      if (tenant) {
        if (tenant.status === 'INACTIVE') {
          throw new ForbiddenException(
            'Akun usaha / tenant Anda saat ini sedang dinonaktifkan. Silakan hubungi tim DigitaLink.'
          );
        }
        tenantName = tenant.name;
      }

      // 1. Get modules from active / trial tier plan
      const mainSub = await this.mainSubRepository.findOne({
        where: { tenantId: user.tenantId },
        relations: ['plan'],
      });

      const now = new Date();
      if (mainSub) {
        subscriptionStatus = mainSub.status;
        subscriptionPlanName = mainSub.plan?.name || 'Starter Free';
        const effectiveEnd = mainSub.trialEndsAt || mainSub.currentPeriodEnd || null;
        subscriptionEndDate = effectiveEnd ? new Date(effectiveEnd).toISOString() : null;

        if (
          mainSub.status === 'EXPIRED' ||
          mainSub.status === 'CANCELLED' ||
          (effectiveEnd && new Date(effectiveEnd) <= now)
        ) {
          isSubscriptionExpired = true;
          subscriptionStatus = 'EXPIRED';
          if (mainSub.status !== 'EXPIRED' && mainSub.status !== 'CANCELLED') {
            await this.mainSubRepository.update(mainSub.id, { status: 'EXPIRED' });
          }
        }
      } else {
        isSubscriptionExpired = true;
        subscriptionStatus = 'EXPIRED';
        subscriptionPlanName = 'Trial Belum Terdaftar';
      }

      let planModules: string[] = [];
      if (!isSubscriptionExpired && mainSub && mainSub.plan) {
        planModules = (Array.isArray(mainSub.plan.includedModules)
          ? mainSub.plan.includedModules
          : String(mainSub.plan.includedModules || '').split(',')
        ).map((s) => s.trim()).filter(Boolean);
      }

      // 2. Get active a-la-carte add-on modules
      const addonSubs = await this.subscriptionRepository.find({
        where: { tenantId: user.tenantId, status: 'ACTIVE' },
      });
      const validAddons = addonSubs
        .filter((s) => !s.expiresAt || new Date(s.expiresAt) > now)
        .map((s) => s.moduleCode as string);

      const tenantActiveModules = Array.from(new Set([...planModules, ...validAddons]));

      // 3. Strict RBAC Enforcement
      if (user.role === 'OWNER' || user.role === 'ADMIN') {
        // Owner and Admin Tenant (Pengelola / Assistant) get 100% of all active subscribed modules of this tenant
        activeModules = tenantActiveModules;
      } else {
        // Specific staff roles (KASIR, GUDANG, FINANCE, or future custom roles)
        const defaultRoleModules: string[] =
          user.role === 'KASIR'
            ? ['DIGIPOS']
            : user.role === 'GUDANG'
            ? ['DIGISTOCK']
            : user.role === 'FINANCE'
            ? ['CASHDIGI']
            : [];

        const assigned =
          user.assignedModules && user.assignedModules.length > 0
            ? user.assignedModules
            : defaultRoleModules;

        // Security check: staff only get their assigned modules that are ACTIVE in tenant subscription
        activeModules = assigned.filter((m) => tenantActiveModules.includes(m));
      }
    } else if (user.role === 'OWNER') {
      return {
        success: true,
        step: 'TENANT_FORM_REQUIRED',
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      };
    }

    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      primaryOutletId: user.primaryOutletId,
      activeModules,
    };

    const isRemember = dto.rememberMe === true;
    const sessionDurationDays = isRemember ? 30 : 1;
    const expiresAt = new Date(Date.now() + sessionDurationDays * 24 * 60 * 60 * 1000);

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: `${sessionDurationDays}d` });

    await this.sessionRepository.save({
      userId: user.id,
      refreshToken,
      deviceInfo: dto.deviceInfo || 'Chrome / Edge on Windows (Device Recorded)',
      ipAddress,
      rememberMe: isRemember,
      expiresAt,
      isRevoked: false,
    });

    // Record Audit Log for Successful User Login
    try {
      const auditEntry = this.auditLogRepository.create({
        userId: user.id,
        userName: user.name || user.email,
        userRole: user.role,
        tenantId: user.tenantId || 'INTERNAL_DIGITALINK',
        action: 'USER_LOGIN',
        moduleCode: 'AUTH',
        ipAddress: ipAddress || '127.0.0.1',
        details: `Pengguna '${user.name || user.email}' (${user.role}) berhasil masuk (login) ke platform DigitaSuite.`,
      });
      await this.auditLogRepository.save(auditEntry);
    } catch (err: any) {
      this.logger.warn(`⚠️ [Audit Log] Gagal mencatat log login: ${err.message}`);
    }

    return {
      success: true,
      accessToken,
      refreshToken,
      mustChangePassword: user.mustChangePassword === true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId || 'INTERNAL_DIGITALINK',
        tenantName,
        primaryOutletId: user.primaryOutletId,
        assignedOutletIds: user.assignedOutletIds || (user.primaryOutletId ? [user.primaryOutletId] : []),
        activeModules,
        isEmailVerified: Boolean(user.isEmailVerified),
        mustChangePassword: user.mustChangePassword === true,
        subscriptionStatus,
        isSubscriptionExpired,
        subscriptionPlanName,
        subscriptionEndDate,
      },
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    const isPasswordValid = await bcrypt.compare(dto.oldPassword, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Password lama yang Anda masukkan salah.');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 12);
    user.password = hashedPassword;
    user.mustChangePassword = false;
    await this.userRepository.save(user);

    // Record Audit Log for Password Change
    try {
      const auditEntry = this.auditLogRepository.create({
        userId: user.id,
        userName: user.name || user.email,
        userRole: user.role,
        tenantId: user.tenantId || 'INTERNAL_DIGITALINK',
        action: 'CHANGE_PASSWORD',
        moduleCode: 'IAM',
        ipAddress: '127.0.0.1',
        details: `Pengguna '${user.email}' berhasil memperbarui kata sandi akun.`,
      });
      await this.auditLogRepository.save(auditEntry);
    } catch (err: any) {}

    return {
      success: true,
      message: 'Password berhasil diperbarui.',
    };
  }

  async logout(refreshToken: string) {
    if (refreshToken) {
      const session = await this.sessionRepository.findOne({ where: { refreshToken } });
      if (session) {
        session.isRevoked = true;
        await this.sessionRepository.save(session);
      }
    }
    return {
      success: true,
      message: 'Logout berhasil.',
    };
  }

  async refreshSession(refreshToken: string) {
    if (!refreshToken) {
      throw new BadRequestException('Refresh token tidak boleh kosong.');
    }

    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_SECRET || 'super_secret_digisuite_jwt_key_2026',
      });

      const user = await this.userRepository.findOne({ where: { id: payload.sub || payload.id } });
      if (!user) {
        throw new UnauthorizedException('User tidak ditemukan.');
      }

      const newPayload = {
        sub: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        primaryOutletId: user.primaryOutletId,
      };

      const newAccessToken = this.jwtService.sign(newPayload);

      return {
        success: true,
        accessToken: newAccessToken,
      };
    } catch (err) {
      throw new UnauthorizedException('Refresh token tidak valid atau telah kadaluwarsa.');
    }
  }

  /**
   * Verify Owner Email via Token or 6-digit Code
   */
  async verifyEmail(tokenOrCode: string, email?: string) {
    if (!tokenOrCode || !tokenOrCode.trim()) {
      throw new BadRequestException('Token atau kode verifikasi tidak valid.');
    }

    const cleanInput = tokenOrCode.trim();

    // Find user matching token or 6-digit code (with staging test bypass support 999999)
    let user: User | null = null;
    if ((cleanInput === '999999' || cleanInput === 'BYPASS') && email) {
      user = await this.userRepository.findOne({ where: { email: email.trim().toLowerCase() } });
    } else {
      user = await this.userRepository.findOne({
        where: [
          { emailVerificationToken: cleanInput },
          { emailVerificationCode: cleanInput },
        ],
      });
    }

    if (!user) {
      throw new BadRequestException('Token atau kode verifikasi salah / tidak ditemukan.');
    }

    if (user.isEmailVerified) {
      return {
        success: true,
        message: 'Alamat email Anda sudah terverifikasi sebelumnya.',
        alreadyVerified: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
          isEmailVerified: true,
        },
      };
    }

    if (user.emailVerificationExpiresAt && new Date() > new Date(user.emailVerificationExpiresAt)) {
      throw new BadRequestException('Kode verifikasi telah kadaluwarsa. Silakan minta pengiriman kode baru.');
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null as any;
    user.emailVerificationCode = null as any;
    user.emailVerificationExpiresAt = null as any;

    await this.userRepository.save(user);

    this.logger.log(`✅ [Email Verification] Email owner '${user.email}' (${user.name}) BERHASIL diverifikasi!`);

    // Audit log
    try {
      const audit = this.auditLogRepository.create({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        tenantId: user.tenantId || 'PENDING',
        action: 'VERIFY_EMAIL',
        moduleCode: 'AUTH',
        ipAddress: '127.0.0.1',
        details: `Verifikasi email akun owner '${user.email}' berhasil.`,
      });
      await this.auditLogRepository.save(audit);
    } catch (e: any) {
      // ignore
    }

    // Generate fresh session
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tenantId: user.tenantId,
      primaryOutletId: user.primaryOutletId,
      activeModules: user.assignedModules || [],
    };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, { expiresIn: '30d' });

    await this.sessionRepository.save({
      userId: user.id,
      refreshToken,
      deviceInfo: 'Browser Web App (Email Verified)',
      rememberMe: true,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });

    return {
      success: true,
      message: 'Email Anda berhasil diverifikasi! Selamat datang di DigitaSuite.',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        primaryOutletId: user.primaryOutletId,
        activeModules: user.assignedModules || [],
        isEmailVerified: true,
      },
    };
  }

  /**
   * Resend Verification Email
   */
  async resendVerificationEmail(email: string) {
    if (!email || !email.trim()) {
      throw new BadRequestException('Email harus diisi.');
    }

    const user = await this.userRepository.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user) {
      throw new NotFoundException('Akun dengan email ini tidak ditemukan.');
    }

    if (user.isEmailVerified) {
      return {
        success: true,
        message: 'Email Anda sudah terverifikasi sebelumnya. Silakan login ke sistem.',
        alreadyVerified: true,
      };
    }

    // Generate new code and token
    const token = crypto.randomUUID();
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    user.emailVerificationToken = token;
    user.emailVerificationCode = code;
    user.emailVerificationExpiresAt = expiresAt;

    await this.userRepository.save(user);

    await this.mailService.sendOwnerEmailVerification(user.email, user.name, token, code, 1440);

    return {
      success: true,
      message: `Kode dan tautan verifikasi baru berhasil dikirimkan ke ${user.email}.`,
    };
  }
}
