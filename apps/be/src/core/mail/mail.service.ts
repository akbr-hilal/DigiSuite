import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import * as https from 'https';
import axios from 'axios';
import { NotificationTemplate } from '../database/entities/tenant/notification-template.entity';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger('MailService');
  private transporter: nodemailer.Transporter;
  private isConnected = false;
  private isHostingerApiActive = false;
  private hostingerApiToken = '';
  private hostingerMailboxId = '';
  private hostingerActiveEmail = '';

  private httpsAgent = new https.Agent({ family: 4, keepAlive: false });

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(NotificationTemplate)
    private readonly notificationTplRepository: Repository<NotificationTemplate>,
  ) {
    this.hostingerApiToken = (this.configService.get<string>('HOSTINGER_MAIL_API_TOKEN') || '').trim();
    this.hostingerMailboxId = (this.configService.get<string>('HOSTINGER_MAILBOX_RESOURCE_ID') || '').trim();

    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = Number(this.configService.get('SMTP_PORT')) || 587;
    const smtpSecure =
      this.configService.get('SMTP_SECURE') !== undefined
        ? String(this.configService.get('SMTP_SECURE')).toLowerCase() === 'true'
        : smtpPort === 465;
    const smtpUser = this.configService.get<string>('SMTP_USER') || '';
    const smtpPass = this.configService.get<string>('SMTP_PASS') || '';

    if (smtpUser && smtpPass) {
      this.transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        family: 4, // Force IPv4 to prevent Docker IPv6 network unreachable timeout
        tls: {
          rejectUnauthorized: false,
          servername: smtpHost,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      } as any);
    } else {
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  async onModuleInit() {
    // 1. Prioritas Utama: Hubungkan ke Hostinger Mail API via HTTPS (Port 443) jika Token dikonfigurasi
    if (this.hostingerApiToken) {
      try {
        const res = await axios.get('https://api.mail.hostinger.com/api/v1/me', {
          headers: {
            Authorization: `Bearer ${this.hostingerApiToken}`,
          },
          httpsAgent: this.httpsAgent,
          timeout: 10000,
        });

        const orderId = res.data?.data?.orderResourceId;
        const mailboxes = res.data?.data?.mailboxes || [];

        if (mailboxes.length > 0) {
          const fromSender =
            this.configService.get<string>('SMTP_FROM') || '"DigitaLink Suite" <no-reply@digitalink.id>';
          const parsed = this.parseSender(fromSender);

          const matched =
            mailboxes.find(
              (m: any) => m.address?.toLowerCase() === parsed.email.toLowerCase(),
            ) || mailboxes[0];

          if (!this.hostingerMailboxId) {
            this.hostingerMailboxId = matched.resourceId;
          }
          this.hostingerActiveEmail = matched.address;
          this.isHostingerApiActive = true;
          this.isConnected = true;

          this.logger.log(
            `✅ [MailService] 🚀 [Hostinger Mail API] Terhubung dengan SUKSES via HTTPS (Port 443)! Order: ${orderId}, Mailbox: ${this.hostingerActiveEmail} (Resource ID: ${this.hostingerMailboxId}). Seluruh pengiriman email aktif melalui jalur REST API resmi tanpa terpengaruh blokir firewall SMTP VPS.`,
          );
          return;
        } else {
          this.logger.warn(
            `⚠️ [MailService] Hostinger API terhubung tetapi tidak ada mailbox yang ditemukan untuk token ini. Mencoba fallback ke Transporter SMTP.`,
          );
        }
      } catch (err: any) {
        const errorDetail = err.response?.data?.error || err.response?.data?.message || err.message;
        this.logger.warn(
          `⚠️ [MailService] Gagal inisialisasi Hostinger Mail API (${errorDetail}). Mencoba fallback ke Transporter SMTP.`,
        );
      }
    }

    // 2. Jalur Sekunder: Verifikasi Transporter SMTP Nodemailer (Port 465 / 587)
    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = this.configService.get<number>('SMTP_PORT') || 587;
    const smtpUser = this.configService.get<string>('SMTP_USER') || '';
    const smtpPass = this.configService.get<string>('SMTP_PASS') || '';

    if (smtpUser && smtpPass) {
      this.transporter
        .verify()
        .then(() => {
          this.isConnected = true;
          this.logger.log(
            `✅ [MailService] 📧 [Mail Gateway] Terhubung dengan SUKSES! Transporter SMTP (${smtpHost}:${smtpPort}) siap digunakan untuk pengiriman email.`,
          );
        })
        .catch((err: any) => {
          this.logger.warn(
            `⚠️ [MailService] 📧 [Mail Gateway] Gagal verifikasi koneksi SMTP (${smtpHost}:${smtpPort}): ${err.message}. Menggunakan Dev Simulated Transporter.`,
          );
        });
    } else {
      this.isConnected = true;
      this.logger.log(
        `ℹ️ [MailService] 📧 [Mail Gateway] SMTP_USER / SMTP_PASS belum dikonfigurasi di .env. Transporter berjalan dalam mode Dev Simulated (Log-Only Mode).`,
      );
    }
  }

  /**
   * Helper untuk mengekstrak Nama Pengirim dan Alamat Email dari format "Display Name" <user@domain.com>
   */
  private parseSender(fromSender: string): { displayName: string; email: string } {
    const match = fromSender.match(/^(?:"?([^"]*)"?\s)?<?([^>]+)>?$/);
    if (match) {
      return {
        displayName: (match[1] || 'DigitaLink Suite').trim(),
        email: (match[2] || fromSender).trim(),
      };
    }
    return { displayName: 'DigitaLink Suite', email: fromSender };
  }

  /**
   * Helper terpusat untuk pengiriman email dengan failover otomatis:
   * Prioritas 1: Hostinger Mail API via HTTPS (Port 443)
   * Prioritas 2: Transporter Nodemailer (SMTP Port 465 / 587)
   */
  private async dispatchEmail(
    toEmail: string,
    subject: string,
    htmlContent: string,
    logContext: string,
  ): Promise<boolean> {
    const fromSender =
      this.configService.get<string>('SMTP_FROM') || '"DigitaLink Suite" <no-reply@digitalink.id>';
    const parsed = this.parseSender(fromSender);

    // Jalur Utama: Hostinger Mail API (HTTPS Port 443)
    if (this.isHostingerApiActive && this.hostingerMailboxId && this.hostingerApiToken) {
      try {
        const response = await axios.post(
          `https://api.mail.hostinger.com/api/v1/mailboxes/${this.hostingerMailboxId}/send`,
          {
            to: [toEmail],
            displayName: parsed.displayName,
            subject,
            html: htmlContent,
          },
          {
            headers: {
              Authorization: `Bearer ${this.hostingerApiToken}`,
              'Content-Type': 'application/json',
            },
            httpsAgent: this.httpsAgent,
            timeout: 15000,
          },
        );

        this.logger.log(
          `✅ [MailService] 🚀 ${logContext} BERHASIL dikirim via Hostinger Mail API (HTTPS 443) ke (${toEmail}) | Status: ${response.status} | Subjek: '${subject}'`,
        );
        return true;
      } catch (err: any) {
        const errMsg = err.response?.data?.error || err.response?.data?.message || err.message;
        this.logger.error(
          `❌ [MailService] Gagal kirim email via Hostinger Mail API ke (${toEmail}): ${errMsg}. Mencoba fallback ke SMTP Transporter...`,
        );
      }
    }

    // Jalur Fallback: Nodemailer Transporter (SMTP / Dev Log)
    try {
      const info = await this.transporter.sendMail({
        from: fromSender,
        to: toEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(
        `✉️ [MailService] ${logContext} BERHASIL dikirim via Nodemailer ke (${toEmail}) | Subjek: '${subject}' | MessageID: ${
          info.messageId || 'DEV-LOGGED'
        }`,
      );
      return true;
    } catch (err: any) {
      this.logger.error(`❌ [MailService] Gagal mengirim ${logContext} ke (${toEmail}):`, err.message);
      return false;
    }
  }

  /**
   * Send Welcome Email using Dynamic Notification Template from Database
   */
  /**
   * Helper to retrieve Frontend Base URL with safe fallback for production & staging
   */
  private getFrontendUrl(): string {
    const configuredUrl = this.configService.get<string>('FRONTEND_URL');
    if (configuredUrl && configuredUrl.trim() !== '') {
      return configuredUrl.trim().replace(/\/+$/, '');
    }
    const nodeEnv = this.configService.get<string>('NODE_ENV');
    if (nodeEnv === 'production') {
      return 'https://app.digitalinkglobal.id';
    }
    if (nodeEnv === 'staging') {
      return 'https://digisuite-staging.digitalinkglobal.id';
    }
    return 'http://localhost:3000';
  }

  async sendStaffWelcomeEmail(
    toEmail: string,
    staffName: string,
    tempPassword: string,
    role: string = 'KASIR',
  ): Promise<boolean> {
    const portalUrl = `${this.getFrontendUrl()}/login`;

    // 1. Fetch Dynamic Template from Database (Code: STAFF_WELCOME_EMAIL)
    const dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'STAFF_WELCOME_EMAIL', isActive: true },
    });

    let subject = '[DigitaSuite] Selamat Datang! Kata Sandi Sementara Login Portal Staf';
    let htmlContent = '';

    if (dbTemplate) {
      this.logger.log(`📌 [MailService] Menggunakan Templat Notifikasi Dinamis '${dbTemplate.title}' dari database (/internal/notification-templates).`);
      subject = dbTemplate.subject || subject;
      htmlContent = dbTemplate.bodyTemplate;
    } else {
      this.logger.warn(`⚠️ [MailService] Templat 'STAFF_WELCOME_EMAIL' tidak ditemukan di database. Menggunakan fallback template.`);
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; padding: 24px;">
          <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 24px;">
            <h2 style="color: #0f172a; margin-top: 0;">Halo, {{staffName}}!</h2>
            <p style="color: #334155;">Anda telah didaftarkan sebagai staf operasional <strong>{{role}}</strong> di DigitaSuite.</p>
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #0093E5; padding: 14px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 0 0 6px 0; font-size: 13px; color: #64748b;">Email: <strong style="color: #0093E5;">{{toEmail}}</strong></p>
              <p style="margin: 0; font-size: 13px; color: #64748b;">Password Sementara: <strong style="color: #b45309; background: #fef3c7; padding: 2px 6px; border-radius: 4px;">{{tempPassword}}</strong></p>
            </div>
            <p style="color: #334155;"><a href="{{portalUrl}}" style="background: #0093E5; color: #ffffff !important; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">Masuk ke Portal Staf</a></p>
          </div>
        </body>
        </html>
      `;
    }

    // 2. Replace Dynamic Template Variables
    htmlContent = htmlContent
      .replace(/{{staffName}}/g, staffName)
      .replace(/{{toEmail}}/g, toEmail)
      .replace(/{{tempPassword}}/g, tempPassword)
      .replace(/{{role}}/g, role)
      .replace(/{{portalUrl}}/g, portalUrl);

    return this.dispatchEmail(toEmail, subject, htmlContent, 'Email Kata Sandi Staf');
  }

  /**
   * Send Owner Welcome Email using Dynamic Notification Template from Database & Nodemailer Transporter
   */
  async sendOwnerWelcomeEmail(
    toEmail: string,
    ownerName: string,
    tenantName: string,
    trialDays: number = 14,
  ): Promise<boolean> {
    const loginUrl = `${this.getFrontendUrl()}/login`;

    // 1. Fetch Dynamic Template from Database
    const dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'WELCOME_OWNER_REGISTRATION' },
    });

    if (dbTemplate && dbTemplate.channel !== 'EMAIL') {
      dbTemplate.channel = 'EMAIL';
      await this.notificationTplRepository.save(dbTemplate);
    }

    let subject = `Selamat Datang di DigitaSuite - Akun Usaha ${tenantName} & Paket Trial Anda Telah Aktif!`;
    let htmlContent = '';

    if (dbTemplate) {
      this.logger.log(
        `📌 [MailService] Menggunakan Templat Notifikasi Dinamis '${dbTemplate.title}' dari database (/internal/notification-templates).`,
      );
      subject = (dbTemplate.subject || subject).replace(/\{\{tenantName\}\}/g, tenantName);
      htmlContent = dbTemplate.bodyTemplate;
    } else {
      this.logger.warn(
        `⚠️ [MailService] Templat 'WELCOME_OWNER_REGISTRATION' tidak ditemukan di database. Menggunakan fallback html template.`,
      );
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; padding: 24px;">
          <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 24px;">
            <h2 style="color: #0f172a; margin-top: 0;">Selamat Datang, ${ownerName}!</h2>
            <p style="color: #334155;">Terima kasih telah mendaftarkan usaha <strong>${tenantName}</strong> di platform <strong>DigitaSuite</strong>.</p>
            <p style="color: #334155;">Paket Trial <strong>${trialDays} Hari</strong> Anda telah resmi aktif dengan akses penuh ke seluruh modul.</p>
            <p style="margin-top: 20px;"><a href="${loginUrl}" style="background: #0093E5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">Login ke Dashboard Usaha Anda</a></p>
          </div>
        </body>
        </html>
      `;
    }

    // 2. Replace Dynamic Template Variables
    htmlContent = htmlContent
      .replace(/\{\{ownerName\}\}/g, ownerName)
      .replace(/\{\{tenantName\}\}/g, tenantName)
      .replace(/\{\{ownerEmail\}\}/g, toEmail)
      .replace(/\{\{loginUrl\}\}/g, loginUrl)
      .replace(/\{\{trialDurationDays\}\}/g, String(trialDays));

    return this.dispatchEmail(toEmail, subject, htmlContent, 'Email Welcome Owner');
  }

  /**
   * Send Email Verification to New Owner using Dynamic Notification Template from Database
   */
  async sendOwnerEmailVerification(
    toEmail: string,
    ownerName: string,
    token: string,
    code: string,
    expiredInMinutes: number = 1440,
  ): Promise<boolean> {
    const frontendUrl = this.getFrontendUrl();
    const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(toEmail)}`;

    // 1. Fetch Dynamic Template from Database (Code: OWNER_EMAIL_VERIFICATION)
    const dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'OWNER_EMAIL_VERIFICATION', isActive: true },
    });

    let subject = '[DigitaSuite] Verifikasi Alamat Email Akun Usaha Anda';
    let htmlContent = '';

    if (dbTemplate) {
      this.logger.log(`📌 [MailService] Menggunakan Templat '${dbTemplate.title}' dari database (/internal/notification-templates).`);
      subject = dbTemplate.subject || subject;
      htmlContent = dbTemplate.bodyTemplate;
    } else {
      this.logger.warn(`⚠️ [MailService] Templat 'OWNER_EMAIL_VERIFICATION' tidak ditemukan di database. Menggunakan fallback template.`);
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: Arial, sans-serif; background-color: #f1f5f9; color: #1e293b; padding: 24px;">
          <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 24px; text-align: center;">
            <h2 style="color: #0f172a; margin-top: 0;">Halo, ${ownerName}!</h2>
            <p style="color: #334155;">Terima kasih telah mendaftar di <strong>DigitaSuite</strong>. Untuk memverifikasi akun Anda, gunakan kode OTP berikut:</p>
            <div style="background: #f0f9ff; border: 2px dashed #0093E5; border-radius: 10px; padding: 16px; margin: 16px 0;">
              <div style="color: #0284c7; font-size: 32px; font-weight: 900; letter-spacing: 6px; font-family: monospace;">${code}</div>
              <div style="color: #64748b; font-size: 11px; margin-top: 4px;">Berlaku selama ${expiredInMinutes} menit</div>
            </div>
            <p style="margin-top: 20px;"><a href="${verificationUrl}" style="background: #0093E5; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">Verifikasi Email Sekarang</a></p>
          </div>
        </body>
        </html>
      `;
    }

    // 2. Replace Dynamic Template Variables
    htmlContent = htmlContent
      .replace(/\{\{ownerName\}\}/g, ownerName)
      .replace(/\{\{toEmail\}\}/g, toEmail)
      .replace(/\{\{verificationUrl\}\}/g, verificationUrl)
      .replace(/\{\{verificationCode\}\}/g, code)
      .replace(/\{\{expiredInMinutes\}\}/g, String(expiredInMinutes));

    return this.dispatchEmail(toEmail, subject, htmlContent, `Email Verifikasi Owner [OTP: ${code}]`);
  }
}
