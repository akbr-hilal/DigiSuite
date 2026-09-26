import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class VaultService {
  private readonly logger = new Logger('VaultService');
  private readonly algorithm = 'aes-256-gcm';
  private readonly secretKey: Buffer;

  constructor(private readonly configService: ConfigService) {
    const rawKey = this.configService.get<string>(
      'MASTER_ENCRYPTION_KEY',
      'digisuite_super_secret_master_vault_key_32bytes!'
    );
    // Ensure 32-byte key for AES-256
    this.secretKey = crypto.scryptSync(rawKey, 'digisuite_salt_2026', 32);
  }

  /**
   * Encrypts confidential plain text (e.g., Xendit Secret API Key) using AES-256-GCM
   */
  encryptSecret(plainText: string): { encryptedData: string; iv: string; tag: string } {
    if (!plainText) return { encryptedData: '', iv: '', tag: '' };

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(this.algorithm, this.secretKey, iv);

    let encrypted = cipher.update(plainText, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag().toString('hex');

    return {
      encryptedData: encrypted,
      iv: iv.toString('hex'),
      tag,
    };
  }

  /**
   * Decrypts confidential data back to plain text for server-side processing only
   */
  decryptSecret(encryptedData: string, ivHex: string, tagHex: string): string {
    if (!encryptedData || !ivHex || !tagHex) return '';

    try {
      const iv = Buffer.from(ivHex, 'hex');
      const tag = Buffer.from(tagHex, 'hex');
      const decipher = crypto.createDecipheriv(this.algorithm, this.secretKey, iv);

      decipher.setAuthTag(tag);

      let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (err: any) {
      this.logger.error(`Gagal dekripsi vault data: ${err.message}`);
      return '';
    }
  }

  /**
   * Masks confidential API Keys before sending response to Frontend
   * Example: "xnd_development_SecretKey1238918239" -> "xnd_dev••••••••18239"
   */
  maskSecret(secret: string): string {
    if (!secret || secret.length < 8) return '••••••••';
    const prefix = secret.slice(0, 7);
    const suffix = secret.slice(-5);
    return `${prefix}••••••••${suffix}`;
  }
}
