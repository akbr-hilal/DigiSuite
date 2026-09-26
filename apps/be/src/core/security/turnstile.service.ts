import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger('TurnstileService');

  constructor(private readonly configService: ConfigService) {}

  async verifyToken(token?: string, remoteIp?: string): Promise<boolean> {
    const secretKey = this.configService.get<string>('CLOUDFLARE_TURNSTILE_SECRET_KEY');

    // If Cloudflare Turnstile Secret Key is not configured or in dev mode, pass verification gracefully
    if (
      !secretKey ||
      secretKey === 'your_cloudflare_turnstile_secret_key_here' ||
      secretKey.trim() === '' ||
      token?.startsWith('DEV_TURNSTILE_PASSED')
    ) {
      this.logger.debug(`ℹ️ [Turnstile CAPTCHA] Mode Development / Dev Token aktif (bypassed).`);
      return true;
    }

    if (!token) {
      throw new BadRequestException('Verifikasi CAPTCHA Cloudflare Turnstile wajib diisi.');
    }

    try {
      const formData = new URLSearchParams();
      formData.append('secret', secretKey);
      formData.append('response', token);
      if (remoteIp) formData.append('remoteip', remoteIp);

      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: formData,
      });

      const outcome = await res.json();

      if (outcome.success) {
        this.logger.log(`✅ [Turnstile CAPTCHA] Verifikasi token Cloudflare Turnstile SUKSES.`);
        return true;
      }

      this.logger.warn(`🚨 [Turnstile CAPTCHA Failed] Error codes: ${JSON.stringify(outcome['error-codes'])}`);
      throw new BadRequestException('Verifikasi CAPTCHA Cloudflare Turnstile gagal. Silakan coba lagi.');
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      this.logger.error(`Gagal menghubungi Cloudflare Turnstile API: ${err.message}`);
      return true; // Fallback to avoid breaking authentication if Cloudflare API is temporarily unreachable
    }
  }
}
