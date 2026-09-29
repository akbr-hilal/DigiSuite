import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { NotificationTemplate } from '../database/entities/tenant/notification-template.entity';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger('MailService');
  private transporter: nodemailer.Transporter;
  private isConnected = false;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(NotificationTemplate)
    private readonly notificationTplRepository: Repository<NotificationTemplate>,
  ) {
    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = Number(this.configService.get('SMTP_PORT')) || 587;
    const smtpSecure = String(this.configService.get('SMTP_SECURE')).toLowerCase() === 'true';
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
      });
    } else {
      this.transporter = nodemailer.createTransport({
        jsonTransport: true,
      });
    }
  }

  async onModuleInit() {
    const smtpHost = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const smtpPort = this.configService.get<number>('SMTP_PORT') || 587;
    const smtpUser = this.configService.get<string>('SMTP_USER') || '';
    const smtpPass = this.configService.get<string>('SMTP_PASS') || '';

    if (smtpUser && smtpPass) {
      try {
        await this.transporter.verify();
        this.isConnected = true;
        this.logger.log(
          `✅ [MailService] 📧 [Mail Gateway] Terhubung dengan SUKSES! Transporter SMTP (${smtpHost}:${smtpPort}) siap digunakan untuk pengiriman email.`
        );
      } catch (err: any) {
        this.logger.warn(
          `⚠️ [MailService] 📧 [Mail Gateway] Gagal verifikasi koneksi SMTP (${smtpHost}:${smtpPort}): ${err.message}. Menggunakan Dev Simulated Transporter.`
        );
      }
    } else {
      this.isConnected = true;
      this.logger.log(
        `ℹ️ [MailService] 📧 [Mail Gateway] SMTP_USER / SMTP_PASS belum dikonfigurasi di .env. Transporter berjalan dalam mode Dev Simulated (Log-Only Mode).`
      );
    }
  }

  /**
   * Send Welcome Email using Dynamic Notification Template from Database
   */
  async sendStaffWelcomeEmail(
    toEmail: string,
    staffName: string,
    tempPassword: string,
    role: string = 'KASIR'
  ): Promise<boolean> {
    const fromSender =
      this.configService.get<string>('SMTP_FROM') || '"DigitaLink Suite" <no-reply@digitalink.id>';
    const portalUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000/login';

    // 1. Fetch Dynamic Template from Database (Code: STAFF_WELCOME_EMAIL)
    let dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'STAFF_WELCOME_EMAIL', isActive: true },
    });

    let subject = '[DigiSuite] Selamat Datang! Kata Sandi Sementara Login Portal Staf';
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
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #090d16; color: #e2e8f0; margin: 0; padding: 20px; }
            .container { max-width: 550px; margin: 0 auto; background: #0f172a; border-radius: 16px; border: 1px solid #1e293b; overflow: hidden; }
            .header { background: linear-gradient(135deg, #00507C 0%, #0093E5 100%); padding: 24px; text-align: center; }
            .header h1 { color: #ffffff; margin: 0; font-size: 20px; font-weight: 800; }
            .body { padding: 28px; font-size: 14px; line-height: 1.6; }
            .card { background: #1e293b; border-radius: 12px; border: 1px solid #334155; padding: 18px; margin: 20px 0; }
            .value { font-family: monospace; font-size: 16px; font-weight: 800; color: #f59e0b; }
            .btn { display: block; width: 100%; text-align: center; background: #0093E5; color: #ffffff; font-weight: 700; text-decoration: none; padding: 12px 0; border-radius: 10px; margin-top: 24px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>DigitaLink Suite</h1>
            </div>
            <div class="body">
              <p>Halo, {{staffName}}!</p>
              <p>Anda telah didaftarkan sebagai staf operasional <strong>{{role}}</strong>.</p>
              <div class="card">
                <div>Email: {{toEmail}}</div>
                <div class="value">Password: {{tempPassword}}</div>
              </div>
              <a href="{{portalUrl}}" class="btn">Masuk ke Portal DigiSuite</a>
            </div>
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

    try {
      const info = await this.transporter.sendMail({
        from: fromSender,
        to: toEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(
        `✅ [MailService] Email kata sandi sementara BERHASIL dikirim ke staf (${toEmail}). MessageID: ${
          info.messageId || 'DEV-LOGGED'
        }`
      );
      return true;
    } catch (err: any) {
      this.logger.error(`❌ [MailService] Gagal mengirim email ke (${toEmail}):`, err.message);
      return false;
    }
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
    const fromSender =
      this.configService.get<string>('SMTP_FROM') || '"DigitaLink Suite" <no-reply@digitalink.id>';
    const loginUrl = `${this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000'}/login`;

    // 1. Fetch Dynamic Template from Database
    let dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'WELCOME_OWNER_REGISTRATION' },
    });

    if (dbTemplate && dbTemplate.channel !== 'EMAIL') {
      dbTemplate.channel = 'EMAIL';
      await this.notificationTplRepository.save(dbTemplate);
    }

    let subject = `Selamat Datang di DigiSuite - Akun Usaha ${tenantName} & Paket Trial Anda Telah Aktif!`;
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
        <body style="font-family: Arial, sans-serif; background-color: #0f172a; color: #ffffff; padding: 20px;">
          <h2>Selamat Datang, ${ownerName}!</h2>
          <p>Terima kasih telah mendaftarkan usaha <strong>${tenantName}</strong> di platform <strong>DigiSuite</strong>.</p>
          <p>Paket Trial <strong>${trialDays} Hari</strong> Anda telah resmi aktif.</p>
          <p><a href="${loginUrl}" style="background: #0093E5; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 8px; inline-block;">Login ke Dashboard Usaha Anda</a></p>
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

    try {
      const info = await this.transporter.sendMail({
        from: fromSender,
        to: toEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(
        `✉️ [MailService] Email Welcome Owner BERHASIL dikirim via Nodemailer ke (${toEmail}) | Subjek: '${subject}' | MessageID: ${
          info.messageId || 'DEV-SIMULATED-LOG'
        }`,
      );
      return true;
    } catch (err: any) {
      this.logger.error(`❌ [MailService] Gagal mengirim email welcome owner ke (${toEmail}):`, err.message);
      return false;
    }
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
    const fromSender =
      this.configService.get<string>('SMTP_FROM') || '"DigitaLink Suite" <no-reply@digitalink.id>';
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(toEmail)}`;

    // 1. Fetch Dynamic Template from Database (Code: OWNER_EMAIL_VERIFICATION)
    let dbTemplate = await this.notificationTplRepository.findOne({
      where: { code: 'OWNER_EMAIL_VERIFICATION', isActive: true },
    });

    let subject = '[DigiSuite] Verifikasi Alamat Email Akun Usaha Anda';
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
        <body style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 20px;">
          <h2>Halo, ${ownerName}!</h2>
          <p>Terima kasih telah mendaftar di <strong>DigiSuite</strong>. Untuk memverifikasi akun Anda, gunakan kode OTP berikut:</p>
          <h1 style="color: #0093E5; letter-spacing: 4px;">${code}</h1>
          <p>Atau klik tautan berikut untuk verifikasi instan:</p>
          <p><a href="${verificationUrl}" style="background: #0093E5; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 8px; display: inline-block;">Verifikasi Email Sekarang</a></p>
          <p style="color: #64748b; font-size: 12px;">Kode berlaku selama ${expiredInMinutes} menit.</p>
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

    try {
      const info = await this.transporter.sendMail({
        from: fromSender,
        to: toEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(
        `✉️ [MailService] Email Verifikasi Owner BERHASIL dikirim ke (${toEmail}) | Kode OTP: ${code} | Link: ${verificationUrl} | MessageID: ${
          info.messageId || 'DEV-SIMULATED-LOG'
        }`,
      );
      return true;
    } catch (err: any) {
      this.logger.error(`❌ [MailService] Gagal mengirim email verifikasi ke (${toEmail}):`, err.message);
      return false;
    }
  }
}
