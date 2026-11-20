import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import { EventEmitter2 } from "@nestjs/event-emitter";
import axios from "axios";
import { Subscription } from "../../core/database/entities/tenant/subscription.entity";
import { SubscriptionInvoice } from "../../core/database/entities/tenant/subscription-invoice.entity";
import { SubscriptionPlan } from "../../core/database/entities/tenant/subscription-plan.entity";
import { Tenant } from "../../core/database/entities/tenant/tenant.entity";
import {
  TenantSubscription,
  ModuleCode,
} from "../../core/database/entities/tenant/tenant-subscription.entity";
import { AuditLog } from "../../core/database/entities/iam/audit-log.entity";
import { ModuleRegistry } from "../../core/database/entities/module/module-registry.entity";
import { ReferralWallet } from "../../core/database/entities/tenant/referral-wallet.entity";
import { WeselAjaService } from "./weselaja.service";
import { PromoCouponService } from "../promo-coupon/promo-coupon.service";

@Injectable()
export class SubscriptionService implements OnModuleInit {
  private readonly logger = new Logger("SubscriptionService");

  constructor(
    @InjectRepository(Subscription)
    private readonly subRepo: Repository<Subscription>,
    @InjectRepository(SubscriptionInvoice)
    private readonly invoiceRepo: Repository<SubscriptionInvoice>,
    @InjectRepository(SubscriptionPlan)
    private readonly planRepo: Repository<SubscriptionPlan>,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(TenantSubscription)
    private readonly tenantSubRepo: Repository<TenantSubscription>,
    @InjectRepository(ModuleRegistry)
    private readonly moduleRepo: Repository<ModuleRegistry>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
    @InjectRepository(ReferralWallet)
    private readonly referralWalletRepo: Repository<ReferralWallet>,
    private readonly configService: ConfigService,
    private readonly weselajaService: WeselAjaService,
    private readonly promoCouponService: PromoCouponService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * NestJS Lifecycle Hook: Print WeselAja & Gateway Connection Status Log
   */
  async onModuleInit() {
    const weselKey = this.configService.get<string>("WESELAJA_ACCESS_KEY");
    if (
      weselKey &&
      weselKey.trim().length > 5 &&
      !weselKey.includes("sandbox-weselaja")
    ) {
      this.logger.log(
        "✅ [WeselAja Payment Gateway] Access Key terkonfigurasi & terhubung! Hosted Payment Links & Webhook Receiver SIAP.",
      );
    } else {
      this.logger.warn(
        "⚠️ [WeselAja Payment Gateway] WESELAJA_ACCESS_KEY belum di-set secara valid di .env. Menggunakan mode simulasi sandbox.",
      );
    }
  }

  /**
   * Get current subscription info for tenant. If none, initialize a 14-day TRIAL subscription.
   */
  async getCurrentSubscription(tenantId: string) {
    let sub = await this.subRepo.findOne({
      where: { tenantId },
      relations: ["plan"],
    });

    if (!sub) {
      let plan = await this.planRepo.findOne({
        where: { isTrial: true, isActive: true },
      });
      if (!plan) {
        plan = await this.planRepo.findOne({
          where: { isActive: true },
          order: { priceMonthly: "ASC" },
        });
      }

      const trialDays = plan?.durationDays || 14;
      const now = new Date();
      const trialEnd = new Date(
        now.getTime() + trialDays * 24 * 60 * 60 * 1000,
      );

      sub = this.subRepo.create({
        tenantId,
        planId: plan?.id,
        status: "TRIAL",
        billingCycle: "MONTHLY",
        trialEndsAt: trialEnd,
        currentPeriodStart: now,
        currentPeriodEnd: trialEnd,
      });
      sub = await this.subRepo.save(sub);
      sub.plan = plan as any;
    } else {
      if (sub.status === "TRIAL" && sub.trialEndsAt) {
        sub.currentPeriodEnd = sub.trialEndsAt;
      }
      const now = new Date();
      const effectiveEnd = sub.trialEndsAt || sub.currentPeriodEnd;
      if (
        (sub.status === "TRIAL" || sub.status === "ACTIVE") &&
        effectiveEnd &&
        new Date(effectiveEnd) <= now
      ) {
        sub.status = "EXPIRED";
        await this.subRepo.update(sub.id, { status: "EXPIRED" });
      }
    }

    return sub;
  }

  /**
   * Get active module subscriptions for tenant (A-la-Carte Addons)
   */
  async getActiveModuleSubscriptions(tenantId: string) {
    return this.tenantSubRepo.find({
      where: { tenantId, status: "ACTIVE" },
    });
  }

  /**
   * Get subscription invoices history for tenant
   */
  async getInvoices(tenantId: string) {
    return this.invoiceRepo.find({
      where: { tenantId },
      relations: ["plan"],
      order: { createdAt: "DESC" },
    });
  }

  private async generateInvoiceNumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().split("T")[0].replace(/-/g, "");
    const count = await this.invoiceRepo.count();
    const sequence = String(count + 1).padStart(4, "0");
    return `INV/SUB/${dateStr}/${sequence}`;
  }

  /**
   * Checkout Subscription (Supports Dual Models: TIER_PLAN & MODULE_ADDON)
   */
  async checkout(
    tenantId: string,
    userEmail: string,
    userName: string,
    dto: {
      checkoutType?: "TIER_PLAN" | "MODULE_ADDON" | "ADDON_OUTLET" | "ADDON_USER";
      planCode?: string;
      moduleCode?: string;
      quantity?: number;
      billingCycle: "MONTHLY" | "YEARLY";
      voucherCode?: string;
      useReferralBalance?: boolean;
    },
  ) {
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException("Tenant tidak ditemukan.");

    const checkoutType =
      dto.checkoutType || (dto.moduleCode ? "MODULE_ADDON" : "TIER_PLAN");
    let basePrice = 0;
    let itemName = "";
    let itemCategory = "Subscription";
    let targetPlan: SubscriptionPlan | null = null;
    let targetModule: ModuleRegistry | null = null;
    const quantity = Math.max(1, Number(dto.quantity) || 1);

    if (checkoutType === "ADDON_OUTLET") {
      basePrice = (dto.billingCycle === "YEARLY" ? 590000 : 59000) * quantity;
      itemName = `Add-on Kuota Cabang (${quantity} Outlet)`;
      itemCategory = "Quota Add-on";
    } else if (checkoutType === "ADDON_USER") {
      basePrice = (dto.billingCycle === "YEARLY" ? 100000 : 10000) * quantity;
      itemName = `Add-on Kuota Akun Staf (${quantity} Pengguna)`;
      itemCategory = "Quota Add-on";
    } else if (checkoutType === "MODULE_ADDON" && dto.moduleCode) {
      targetModule = await this.moduleRepo.findOne({
        where: { code: dto.moduleCode, isActive: true },
      });
      if (!targetModule)
        throw new NotFoundException(
          `Modul '${dto.moduleCode}' tidak ditemukan atau tidak aktif.`,
        );

      basePrice =
        dto.billingCycle === "YEARLY"
          ? Number(targetModule.priceIdrMonthly) * 10 // 2 months free for yearly
          : Number(targetModule.priceIdrMonthly);
      itemName = `Add-on Modul DigitaSuite ${targetModule.name}`;
      itemCategory = "Module Add-on";
    } else {
      const code = dto.planCode || "STARTER";
      targetPlan = await this.planRepo.findOne({
        where: { code, isActive: true },
      });
      if (!targetPlan)
        throw new NotFoundException("Paket subskripsi tidak ditemukan.");

      basePrice =
        dto.billingCycle === "YEARLY"
          ? Number(targetPlan.priceYearly)
          : Number(targetPlan.priceMonthly);
      itemName = `Paket Bundling Lisensi ${targetPlan.name}`;
      itemCategory = "Tier Plan";
    }

    let discountAmount = 0;
    if (dto.voucherCode && dto.voucherCode.trim()) {
      const code = dto.voucherCode.trim().toUpperCase();
      try {
        const validated = await this.promoCouponService.validateCoupon(
          code,
          basePrice,
          tenantId,
        );
        discountAmount = validated.calculatedDiscount;
        this.logger.log(
          `🎟️ [Checkout Voucher] Kode '${code}' valid: diskon Rp ${discountAmount.toLocaleString("id-ID")}`,
        );
      } catch (err: any) {
        if (err instanceof BadRequestException) {
          throw err;
        }

        // Fallback backward-compatibility check
        if (code === "DIGIPOS50" || code === "DISKON50") {
          discountAmount = Math.round(basePrice * 0.5);
        } else if (code === "HEMAT10") {
          discountAmount = Math.round(basePrice * 0.1);
        } else {
          throw new BadRequestException(
            err?.message ||
              `Kode voucher '${code}' tidak valid atau telah kedaluwarsa.`,
          );
        }
      }
    }

    const priceAfterVoucher = Math.max(0, basePrice - discountAmount);

    let referralDiscountAmount = 0;
    if (dto.useReferralBalance) {
      const wallet = await this.referralWalletRepo.findOne({ where: { tenantId } });
      const currentWalletBalance = Number(wallet?.balance || 0);
      if (currentWalletBalance > 0) {
        referralDiscountAmount = Math.min(currentWalletBalance, priceAfterVoucher);
        this.logger.log(
          `💳 [Checkout Referral] Tenant ${tenantId} menggunakan saldo referral Rp ${referralDiscountAmount.toLocaleString("id-ID")}`,
        );
      }
    }

    const finalPrice = Math.max(0, priceAfterVoucher - referralDiscountAmount);
    const invoiceNumber = await this.generateInvoiceNumber();

    // 1. Find or create Subscription record
    let sub = await this.subRepo.findOne({ where: { tenantId } });
    if (!sub) {
      sub = this.subRepo.create({
        tenantId,
        planId: targetPlan?.id,
        status: "TRIAL",
        billingCycle: dto.billingCycle,
      });
      sub = await this.subRepo.save(sub);
    }

    const now = new Date();
    const dueDate = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours to pay

    // Cumulative extension: Base date starts from the latest active expiration (trialEndsAt or currentPeriodEnd)
    let baseStartDate = now;
    if (checkoutType === "MODULE_ADDON" && dto.moduleCode) {
      const existingModSub = await this.tenantSubRepo.findOne({
        where: { tenantId, moduleCode: dto.moduleCode, status: "ACTIVE" },
      });
      const trialEnd = sub?.trialEndsAt ? new Date(sub.trialEndsAt) : null;
      const currentEnd = sub?.currentPeriodEnd
        ? new Date(sub.currentPeriodEnd)
        : null;
      const modEnd = existingModSub?.expiresAt
        ? new Date(existingModSub.expiresAt)
        : null;
      const maxExpiryTime = Math.max(
        now.getTime(),
        trialEnd && trialEnd > now ? trialEnd.getTime() : 0,
        currentEnd && currentEnd > now ? currentEnd.getTime() : 0,
        modEnd && modEnd > now ? modEnd.getTime() : 0,
      );
      baseStartDate = new Date(maxExpiryTime);
    } else {
      const trialEnd = sub?.trialEndsAt ? new Date(sub.trialEndsAt) : null;
      const currentEnd = sub?.currentPeriodEnd
        ? new Date(sub.currentPeriodEnd)
        : null;
      const maxExpiryTime = Math.max(
        now.getTime(),
        trialEnd && trialEnd > now ? trialEnd.getTime() : 0,
        currentEnd && currentEnd > now ? currentEnd.getTime() : 0,
      );
      baseStartDate = new Date(maxExpiryTime);
    }

    const periodEnd = new Date(baseStartDate);
    if (dto.billingCycle === "YEARLY") {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    // 2. Create Pending Subscription Invoice Record
    let storedVoucherCode = dto.voucherCode ? dto.voucherCode.trim().toUpperCase() : undefined;
    if (checkoutType === "ADDON_OUTLET") {
      storedVoucherCode = storedVoucherCode
        ? `ADDON_OUTLET:${quantity}|VOUCHER:${storedVoucherCode}`
        : `ADDON_OUTLET:${quantity}`;
    } else if (checkoutType === "ADDON_USER") {
      storedVoucherCode = storedVoucherCode
        ? `ADDON_USER:${quantity}|VOUCHER:${storedVoucherCode}`
        : `ADDON_USER:${quantity}`;
    } else if (dto.moduleCode) {
      storedVoucherCode = storedVoucherCode
        ? `MODULE:${dto.moduleCode}|VOUCHER:${storedVoucherCode}`
        : `MODULE:${dto.moduleCode}`;
    }

    const invoice = this.invoiceRepo.create({
      tenantId,
      subscriptionId: sub.id,
      planId: targetPlan?.id,
      invoiceNumber,
      amount: basePrice,
      discountAmount,
      referralDiscountAmount,
      totalAmount: finalPrice,
      itemType: checkoutType,
      itemQuantity: quantity,
      itemMetadata: {
        checkoutType,
        quantity,
        billingCycle: dto.billingCycle,
        moduleCode: dto.moduleCode,
        planCode: dto.planCode,
        useReferralBalance: !!dto.useReferralBalance,
        referralDiscountAmount,
      },
      status: "PENDING",
      dueDate,
      billingPeriodStart: baseStartDate,
      billingPeriodEnd: periodEnd,
      voucherCode: storedVoucherCode,
    });
    const savedInvoice = await this.invoiceRepo.save(invoice);

    // 3. Handle Free/Trial Items (finalPrice === 0) vs Paid Items via WeselAja API
    let paymentLinkId = `PL-${savedInvoice.id.slice(0, 8)}`;
    let paymentLinkUrl = `http://localhost:3000/subscriptions?status=success_free`;

    if (finalPrice === 0) {
      // Free Trial / 100% Discount / 100% Paid by Referral Balance -> Instant Auto-Activation without Gateway
      savedInvoice.status = "PAID";
      savedInvoice.paidAt = now;
      savedInvoice.paymentGateway = "WESELAJA";
      savedInvoice.paymentLinkId = "FREE_PLAN";
      savedInvoice.paymentLinkUrl = paymentLinkUrl;
      savedInvoice.paymentReferenceCode = invoiceNumber;
      savedInvoice.xenditInvoiceId = "FREE_PLAN";
      savedInvoice.xenditInvoiceUrl = paymentLinkUrl;
      await this.invoiceRepo.save(savedInvoice);

      // Potong saldo referral seketika jika tagihan ditutup dengan saldo referral
      if (referralDiscountAmount > 0) {
        this.eventEmitter.emit("referral.balance.deducted", {
          tenantId,
          deductAmount: referralDiscountAmount,
          invoiceId: savedInvoice.id,
        });
      }

      // Catat penggunaan voucher jika ada
      if (dto.voucherCode) {
        await this.promoCouponService.recordCouponUsage(dto.voucherCode.trim().toUpperCase(), tenantId);
      }

      if (checkoutType === "MODULE_ADDON") {
        await this.recalculateTenantSubscriptions(tenantId);
      } else {
        if (sub) {
          sub.status = "ACTIVE";
          sub.currentPeriodStart = now;
          sub.currentPeriodEnd = periodEnd;
          await this.subRepo.save(sub);
        }
        await this.recalculateTenantSubscriptions(tenantId);
      }
      await this.tenantRepo.update(tenantId, { status: "ACTIVE" });

      // Emit event subscription.invoice.paid untuk auto-activate dan trigger referral reward
      this.eventEmitter.emit("subscription.invoice.paid", {
        invoice: savedInvoice,
        tenantId,
        amount: basePrice,
      });

      this.logger.log(
        `🎉 [Plan Activated] Subskripsi '${itemName}' diaktifkan secara instan (Rp 0 - Kupon / Referral).`,
      );
    } else {
      // Call WeselAja / XenithPay Open API for Paid Items (finalPrice > 0)
      try {
        const waResult = await this.weselajaService.createPaymentLink({
          amount: finalPrice,
          referenceCode: invoiceNumber,
          customerReference: invoiceNumber,
          customerName: tenant.ownerName || userName || "Owner Usaha",
          customerEmail: tenant.ownerEmail || userEmail,
          customerPhoneNumber: tenant.whatsappNumber || "08123456789",
          description: `Pembayaran ${itemName} (${dto.billingCycle}) - ${tenant.name}`,
          expiryMinutes: 1440,
        });

        if (waResult && waResult.paymentLinkId && waResult.paymentLinkUrl) {
          paymentLinkId = waResult.paymentLinkId;
          paymentLinkUrl = waResult.paymentLinkUrl;
          this.logger.log(
            `✅ [WeselAja Gateway] Payment Link resmi '${invoiceNumber}' berhasil dibuat via WeselAja API. ID: ${paymentLinkId}`,
          );
        }
      } catch (err: any) {
        this.logger.warn(`⚠️ [WeselAja API Call Note] ${err?.message}`);
        paymentLinkUrl = `https://checkout.sandbox.xenithpay.com/pay/${paymentLinkId}?ref=${encodeURIComponent(invoiceNumber)}`;
      }

      savedInvoice.paymentGateway = "WESELAJA";
      savedInvoice.paymentLinkId = paymentLinkId;
      savedInvoice.paymentLinkUrl = paymentLinkUrl;
      savedInvoice.paymentReferenceCode = invoiceNumber;
      // Also populate legacy fields for complete backward compatibility
      savedInvoice.xenditInvoiceId = paymentLinkId;
      savedInvoice.xenditInvoiceUrl = paymentLinkUrl;
      await this.invoiceRepo.save(savedInvoice);
    }

    // Record PDP Audit Log for Subscription Checkout
    try {
      const auditEntry = this.auditLogRepo.create({
        userId: userEmail || tenant.ownerEmail,
        userName: userName || tenant.ownerName || "Owner Usaha",
        userRole: "OWNER",
        tenantId,
        action:
          finalPrice === 0 ? "ACTIVATE_FREE_TRIAL" : "CHECKOUT_SUBSCRIPTION",
        moduleCode: dto.moduleCode || "SUBSCRIPTION",
        ipAddress: "127.0.0.1",
        details: `Checkout ${itemName} (${dto.billingCycle}) senilai Rp ${finalPrice.toLocaleString("id-ID")} dengan No. Invoice '${invoiceNumber}' via Payment Gateway.`,
      });
      await this.auditLogRepo.save(auditEntry);
    } catch (err: any) {
      this.logger.warn(
        `⚠️ [Audit Log] Gagal mencatat log checkout subskripsi: ${err.message}`,
      );
    }

    return {
      invoiceId: savedInvoice.id,
      invoiceNumber: savedInvoice.invoiceNumber,
      itemName,
      billingCycle: dto.billingCycle,
      originalAmount: basePrice,
      discountAmount,
      totalAmount: finalPrice,
      dueDate,
      paymentUrl: paymentLinkUrl,
      paymentLinkId,
      paymentGateway: "WESELAJA",
    };
  }

  /**
   * Handle WeselAja (XenithPay) Webhook Callback for Payment Links
   */
  async handleWeselAjaWebhook(req: any, headers: any, body: any) {
    const signature =
      headers["x-xenith-signature"] || headers["X-Xenith-Signature"];
    const timestamp =
      headers["x-xenith-timestamp"] || headers["X-Xenith-Timestamp"];
    const rawBody = req?.rawBody || JSON.stringify(body);
    const urlPath =
      req?.originalUrl?.split("?")[0] ||
      "/api/v1/subscription/weselaja-webhook";

    const isVerified = this.weselajaService.verifyWebhookSignature(
      "POST",
      urlPath,
      rawBody,
      timestamp,
      signature,
    );

    const isProduction = process.env.NODE_ENV === "production";
    const secretConfigured = this.configService.get<string>(
      "WESELAJA_WEBHOOK_SECRET",
    );

    if (!isVerified) {
      if (
        isProduction ||
        (secretConfigured && !secretConfigured.includes("sandbox-weselaja"))
      ) {
        this.logger.warn(
          `🚫 [WeselAja Webhook Security] Invalid Webhook Signature! Sig: ${signature}`,
        );
        throw new ForbiddenException("Invalid WeselAja webhook signature.");
      } else {
        this.logger.warn(
          `⚠️ [WeselAja Webhook Sandbox] Verifikasi signature tidak lolos pada mode sandbox / local test. Melanjutkan pemrosesan event.`,
        );
      }
    }

    const referenceCode =
      body?.referenceCode ||
      body?.data?.referenceCode ||
      body?.customerReference ||
      body?.data?.customerReference ||
      body?.externalId ||
      body?.data?.externalId;

    const paymentLinkId =
      body?.paymentLinkId ||
      body?.data?.paymentLinkId ||
      body?.id ||
      body?.data?.id;

    const rawStatus = (
      body?.status ||
      body?.data?.status ||
      body?.event ||
      ""
    ).toUpperCase();

    this.logger.log(
      `📥 [WeselAja Webhook Received] Ref: ${referenceCode}, LinkId: ${paymentLinkId}, Status: ${rawStatus}`,
    );

    if (!referenceCode && !paymentLinkId) {
      return {
        success: false,
        message: "Missing referenceCode / paymentLinkId",
      };
    }

    if (referenceCode && referenceCode.startsWith("INV/DP/")) {
      this.logger.log(`📥 [WeselAja Webhook] Menerima pembayaran deposit DigitaPay: ${referenceCode}`);
      this.eventEmitter.emit("digitapay.deposit.webhook", {
        referenceCode,
        rawStatus,
        body,
      });
      return {
        success: true,
        message: "DigitaPay deposit webhook processed successfully.",
      };
    }

    const invoice = await this.invoiceRepo.findOne({
      where: [
        ...(referenceCode
          ? [
              { invoiceNumber: referenceCode },
              { paymentReferenceCode: referenceCode },
            ]
          : []),
        ...(paymentLinkId
          ? [{ paymentLinkId }, { xenditInvoiceId: paymentLinkId }]
          : []),
      ],
    });

    if (!invoice) {
      this.logger.warn(
        `⚠️ [WeselAja Webhook] Invoice tidak ditemukan untuk ref: ${referenceCode}, linkId: ${paymentLinkId}`,
      );
      return { success: false, message: "Invoice not found" };
    }

    const isSuccess =
      rawStatus === "COMPLETED" ||
      rawStatus === "PAID" ||
      rawStatus === "SUCCESS" ||
      rawStatus === "SETTLED" ||
      rawStatus.includes("SUCCESS") ||
      rawStatus.includes("COMPLETED") ||
      rawStatus.includes("SETTLED");

    const isFailed =
      rawStatus === "FAILED" ||
      rawStatus === "CANCELLED" ||
      rawStatus === "EXPIRED" ||
      rawStatus.includes("FAIL") ||
      rawStatus.includes("CANCEL") ||
      rawStatus.includes("EXPIRE");

    if (isSuccess) {
      await this.applyPaidInvoiceFulfillment(invoice);
      this.logger.log(
        `🎉 [WeselAja Payment Successful] Invoice ${invoice.invoiceNumber} LUNAS via WeselAja Webhook!`,
      );

      try {
        const auditEntry = this.auditLogRepo.create({
          tenantId: invoice.tenantId,
          action: "PAYMENT_SETTLED",
          moduleCode: "SUBSCRIPTION",
          ipAddress: "PAYMENT_GATEWAY_WEBHOOK",
          details: `Pembayaran invoice '${invoice.invoiceNumber}' senilai Rp ${Number(invoice.totalAmount).toLocaleString("id-ID")} telah LUNAS via Payment Gateway.`,
        });
        await this.auditLogRepo.save(auditEntry);
      } catch (e: any) {}
    } else if (isFailed) {
      invoice.status =
        rawStatus.includes("EXPIRE") || rawStatus === "EXPIRED"
          ? "EXPIRED"
          : "FAILED";
      await this.invoiceRepo.save(invoice);
      this.logger.log(
        `⚠️ [Gateway Payment Failed/Expired] Invoice ${invoice.invoiceNumber} diperbarui menjadi status ${invoice.status} via Webhook.`,
      );
    }

    return {
      success: true,
      message: "Webhook processed successfully.",
    };
  }

  /**
   * Centralized Calculation Engine for Tenant Subscription & Module Entitlements
   * Ensures base tier plan and individual a-la-carte add-ons are strictly segregated and properly accumulated.
   */
  async recalculateTenantSubscriptions(tenantId: string) {
    const now = new Date();
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    if (!tenant) return null;

    const mainSub = await this.subRepo.findOne({
      where: { tenantId },
      relations: ["plan"],
    });
    if (!mainSub) return null;

    // 1. Get all PAID invoices for this tenant, sorted chronologically
    const paidInvoices = await this.invoiceRepo.find({
      where: { tenantId, status: "PAID" },
      order: { createdAt: "ASC" },
      relations: ["plan"],
    });

    const paidTierInvoices = paidInvoices.filter(
      (inv) =>
        (!inv.voucherCode ||
          (!inv.voucherCode.startsWith("MODULE:") &&
            !inv.voucherCode.startsWith("ADDON_OUTLET:") &&
            !inv.voucherCode.startsWith("ADDON_USER:"))) &&
        (!inv.itemType || inv.itemType === "TIER_PLAN"),
    );
    const paidModuleInvoices = paidInvoices.filter(
      (inv) =>
        (inv.voucherCode && inv.voucherCode.startsWith("MODULE:")) ||
        inv.itemType === "MODULE_ADDON",
    );
    const paidOutletInvoices = paidInvoices.filter(
      (inv) =>
        (inv.voucherCode && inv.voucherCode.startsWith("ADDON_OUTLET:")) ||
        inv.itemType === "ADDON_OUTLET",
    );
    const paidUserInvoices = paidInvoices.filter(
      (inv) =>
        (inv.voucherCode && inv.voucherCode.startsWith("ADDON_USER:")) ||
        inv.itemType === "ADDON_USER",
    );

    // 2. Recalculate Tier Plan (Lisensi Paket Utama)
    let tierPeriodEnd: Date = now;
    if (paidTierInvoices.length === 0) {
      if (mainSub.trialEndsAt && new Date(mainSub.trialEndsAt) > now) {
        mainSub.status = "TRIAL";
        tierPeriodEnd = new Date(mainSub.trialEndsAt);
      } else {
        mainSub.status = "EXPIRED";
        tierPeriodEnd = mainSub.trialEndsAt
          ? new Date(mainSub.trialEndsAt)
          : now;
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
          ? "MONTHLY"
          : mainSub.billingCycle || "MONTHLY";
        if (cycle === "YEARLY") {
          calculatedEnd.setFullYear(calculatedEnd.getFullYear() + 1);
        } else {
          calculatedEnd.setMonth(calculatedEnd.getMonth() + 1);
        }
      }

      tierPeriodEnd = calculatedEnd;
      mainSub.status = tierPeriodEnd > now ? "ACTIVE" : "EXPIRED";
      mainSub.currentPeriodEnd = tierPeriodEnd;

      const latestPaidPlan = paidTierInvoices[paidTierInvoices.length - 1].plan;
      if (latestPaidPlan) {
        mainSub.plan = latestPaidPlan;
        mainSub.planId = latestPaidPlan.id;
      }
    }
    await this.subRepo.save(mainSub);

    // 3. Recalculate each Module Subscription in tenant_module_subscriptions
    const activePlan =
      mainSub.plan ||
      (mainSub.planId
        ? await this.planRepo.findOne({ where: { id: mainSub.planId } })
        : null);
    const includedMods: string[] =
      activePlan && activePlan.includedModules
        ? (Array.isArray(activePlan.includedModules)
            ? activePlan.includedModules
            : String(activePlan.includedModules).split(",")
          ).map((c: string) => c.trim())
        : [];

    // Fetch all active or registered module codes dynamically from database, plans, & invoices
    const catalogModules = await this.moduleRepo.find({ select: ["code"] });
    const catalogCodes = catalogModules.map((m) => m.code);
    const invoiceModCodes = paidModuleInvoices
      .filter((inv) => inv.voucherCode?.startsWith("MODULE:"))
      .map((inv) => inv.voucherCode!.split("|")[0].replace("MODULE:", "").trim());
    const allModuleCodes: string[] = Array.from(
      new Set([...catalogCodes, ...includedMods, ...invoiceModCodes]),
    );

    for (const modCode of allModuleCodes) {
      let modSub = await this.tenantSubRepo.findOne({
        where: { tenantId, moduleCode: modCode },
      });

      const isIncluded = includedMods.includes(modCode);
      const modInvoices = paidModuleInvoices.filter(
        (inv) => inv.voucherCode && inv.voucherCode.split("|")[0].trim() === `MODULE:${modCode}`,
      );

      // Skip or expire modules that are not included and have no paid invoices
      if (!isIncluded && modInvoices.length === 0) {
        if (modSub) {
          if (mainSub.trialEndsAt && new Date(mainSub.trialEndsAt) > now) {
            modSub.status = "ACTIVE";
            modSub.expiresAt = new Date(mainSub.trialEndsAt);
          } else {
            modSub.status = "EXPIRED";
          }
          await this.tenantSubRepo.save(modSub);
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

      const finalModExpiry =
        isIncluded && modInvoices.length === 0
          ? tierPeriodEnd
          : modCalculatedEnd;

      const modStatus = finalModExpiry > now ? "ACTIVE" : "EXPIRED";

      if (!modSub) {
        modSub = this.tenantSubRepo.create({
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
      await this.tenantSubRepo.save(modSub);
    }

    // 4. Calculate Add-On Quotas (Extra Outlets & Extra Users)
    let totalExtraOutlets = 0;
    for (const oInv of paidOutletInvoices) {
      const qty =
        oInv.itemQuantity ||
        (oInv.voucherCode
          ? parseInt(
              oInv.voucherCode.split("|")[0].replace("ADDON_OUTLET:", ""),
              10,
            )
          : 1) ||
        1;
      totalExtraOutlets += Number(qty);
    }

    let totalExtraUsers = 0;
    for (const uInv of paidUserInvoices) {
      const qty =
        uInv.itemQuantity ||
        (uInv.voucherCode
          ? parseInt(
              uInv.voucherCode.split("|")[0].replace("ADDON_USER:", ""),
              10,
            )
          : 1) ||
        1;
      totalExtraUsers += Number(qty);
    }

    mainSub.extraOutlets = totalExtraOutlets;
    mainSub.extraUsers = totalExtraUsers;
    await this.subRepo.save(mainSub);

    await this.tenantRepo.update(tenantId, {
      status:
        mainSub.status === "ACTIVE" || mainSub.status === "TRIAL"
          ? "ACTIVE"
          : "INACTIVE",
    });

    this.logger.log(
      `📊 [Recalculate Subscription] Tenant '${tenant.name}' disinkronkan: Lisensi Paket s/d ${tierPeriodEnd.toISOString().split("T")[0]}, Extra Outlets: +${totalExtraOutlets}, Extra Users: +${totalExtraUsers}`,
    );

    return {
      mainSub,
      tierPeriodEnd,
      paidTierInvoicesCount: paidTierInvoices.length,
      paidModuleInvoicesCount: paidModuleInvoices.length,
    };
  }

  /**
   * Helper to fulfill paid invoice with cumulative period extension (fair SaaS policy)
   */
  private async applyPaidInvoiceFulfillment(invoice: SubscriptionInvoice) {
    invoice.status = "PAID";
    invoice.paidAt = new Date();
    await this.invoiceRepo.save(invoice);

    // Potong saldo referral jika invoice menggunakan potongan saldo referral
    if (Number(invoice.referralDiscountAmount || 0) > 0) {
      this.eventEmitter.emit("referral.balance.deducted", {
        tenantId: invoice.tenantId,
        deductAmount: Number(invoice.referralDiscountAmount),
        invoiceId: invoice.id,
      });
    }

    // Catat penggunaan kupon promo setelah invoice terkonfirmasi LUNAS
    if (invoice.voucherCode) {
      let promoCode = invoice.voucherCode;
      if (promoCode.includes('|VOUCHER:')) {
        promoCode = promoCode.split('|VOUCHER:')[1].trim();
      } else if (promoCode.startsWith('MODULE:')) {
        promoCode = '';
      }
      if (promoCode) {
        await this.promoCouponService.recordCouponUsage(promoCode, invoice.tenantId);
      }
    }

    await this.recalculateTenantSubscriptions(invoice.tenantId);

    // Emit event subscription.invoice.paid agar referral reward & bonus hari referee terdistribusi
    this.eventEmitter.emit("subscription.invoice.paid", {
      invoice,
      tenantId: invoice.tenantId,
      amount: Number(invoice.amount || invoice.totalAmount || 0),
    });

    this.logger.log(
      `🎉 [Invoice Paid & Fulfilled] Invoice ${invoice.invoiceNumber} LUNAS & hak akses tenant ${invoice.tenantId} dikalkulasi ulang secara akurat.`,
    );
  }

  /**
   * Sync single invoice status directly from WeselAja (XenithPay) or legacy Xendit REST API
   */
  async syncInvoiceStatus(tenantId: string, invoiceId: string) {
    const invoice = await this.invoiceRepo.findOne({
      where: { id: invoiceId, tenantId },
      relations: ["plan"],
    });

    if (!invoice) throw new NotFoundException("Invoice tidak ditemukan.");

    if (invoice.status === "PAID") {
      return { success: true, status: "PAID", invoice };
    }

    // 1. WeselAja Payment Link Sync
    if (invoice.paymentLinkId && invoice.paymentLinkId !== "FREE_PLAN") {
      try {
        const waData = await this.weselajaService.getPaymentLinkStatus(
          invoice.paymentLinkId,
        );
        const linkStatus = (waData?.status || "").toUpperCase();

        // Ambil transaksi payin terkait di dalam payment link (XenithPay meletakkan detail transaksi pada payinIds)
        const payins: Array<{ id: string; status: string }> = Array.isArray(
          waData?.payinIds,
        )
          ? waData.payinIds
          : [];
        const latestPayin =
          payins.length > 0 ? payins[payins.length - 1] : null;
        const payinStatus = (latestPayin?.status || "").toUpperCase();

        const isSuccess =
          linkStatus === "COMPLETED" ||
          linkStatus === "PAID" ||
          linkStatus === "SETTLED" ||
          linkStatus === "SUCCESS" ||
          payinStatus === "SUCCESS" ||
          payinStatus === "COMPLETED" ||
          payinStatus === "SETTLED";

        const isFailed =
          linkStatus === "EXPIRED" ||
          linkStatus === "CANCELLED" ||
          linkStatus === "FAILED" ||
          payinStatus === "FAILED" ||
          payinStatus === "CANCELLED" ||
          payinStatus === "EXPIRED";

        if (isSuccess) {
          await this.applyPaidInvoiceFulfillment(invoice);
          this.logger.log(
            `🔄 [WeselAja Sync Success] Invoice ${invoice.invoiceNumber} dikonfirmasi LUNAS via WeselAja REST API!`,
          );
        } else if (isFailed) {
          invoice.status =
            linkStatus === "EXPIRED" || payinStatus === "EXPIRED"
              ? "EXPIRED"
              : "FAILED";
          await this.invoiceRepo.save(invoice);
          this.logger.log(
            `⚠️ [WeselAja Sync Update] Invoice ${invoice.invoiceNumber} diperbarui menjadi status ${invoice.status} (Payin: ${payinStatus || "-"}, Link: ${linkStatus}).`,
          );
        } else if (invoice.paymentLinkId.startsWith("PL-")) {
          // Sandbox Development Settle on manual "Cek Status Bayar" (hanya jika mock link offline PL-)
          await this.applyPaidInvoiceFulfillment(invoice);
          this.logger.log(
            `🧪 [WeselAja Sandbox Dev Settle] Tagihan test '${invoice.invoiceNumber}' disimulasikan LUNAS.`,
          );
        }
      } catch (err: any) {
        this.logger.warn(`⚠️ [WeselAja Sync Failed] ${err?.message}`);
      }
    }

    return { success: true, status: invoice.status, invoice };
  }

  /**
   * Cancel active subscription auto-renewal
   */
  async cancelSubscription(tenantId: string) {
    const sub = await this.subRepo.findOne({ where: { tenantId } });
    if (!sub) throw new NotFoundException("Subskripsi tenant tidak ditemukan.");

    sub.status = "CANCELLED";
    await this.subRepo.save(sub);
    this.logger.log(
      `🚫 [Subscription Cancelled] Subskripsi Tenant ${tenantId} dibatalkan.`,
    );
    return { success: true, message: "Subskripsi berhasil dibatalkan.", sub };
  }

  /**
   * Cancel pending subscription invoice
   */
  async cancelInvoice(tenantId: string, invoiceId: string) {
    const invoice = await this.invoiceRepo.findOne({
      where: { id: invoiceId, tenantId },
    });
    if (!invoice) throw new NotFoundException("Invoice tidak ditemukan.");

    if (invoice.status === "PAID") {
      throw new BadRequestException(
        "Invoice yang sudah LUNAS tidak dapat dibatalkan.",
      );
    }

    // Call XenithPay / WeselAja expire API if paymentLinkId exists
    if (invoice.paymentLinkId && !invoice.paymentLinkId.startsWith("PL-MOCK")) {
      try {
        await this.weselajaService.expirePaymentLink(invoice.paymentLinkId);
      } catch (err: any) {
        this.logger.warn(`⚠️ [WeselAja Expire Link Failed] ${err?.message}`);
        throw new Error("Gagal melakukan cancel invoice/pembayaran");
      }
    }

    invoice.status = "CANCELLED";
    await this.invoiceRepo.save(invoice);
    return { success: true, message: "Invoice berhasil dibatalkan.", invoice };
  }
}
