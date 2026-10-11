import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { SuperAdminService } from '../../../modules/superadmin/superadmin.service';

@Injectable()
export class MaintenanceGuard implements CanActivate {
  constructor(private readonly superAdminService: SuperAdminService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const path: string = request.path || request.url || '';

    // 🛡️ CRITICAL BYPASS 1: SuperAdmin endpoints & status check
    if (
      path.includes('/superadmin') ||
      path.includes('/auth/superadmin') ||
      path.includes('/system/maintenance')
    ) {
      return true;
    }

    // 🛡️ CRITICAL BYPASS 2: Inbound Payment Webhooks (Must never be rejected)
    if (
      path.includes('/weselaja-webhook') ||
      path.includes('/webhook')
    ) {
      return true;
    }

    // 🛡️ CRITICAL BYPASS 3: Health checks & root ping
    if (
      path === '/' ||
      path === '/health' ||
      path === '/api/v1' ||
      path === '/api/v1/health'
    ) {
      return true;
    }

    const config = await this.superAdminService.getMaintenanceStatus();

    if (!config || !config.isActive) {
      return true;
    }

    // If user is SuperAdmin, allow access everywhere
    if (request.user?.isSuperAdmin || request.user?.role === 'SUPERADMIN') {
      return true;
    }

    // Level 1: BANNER_ONLY -> Allow all traffic (banner shown in FE)
    if (config.mode === 'BANNER_ONLY') {
      return true;
    }

    // Level 2: GRACEFUL -> Allow POS & reads, restrict structural admin operations
    if (config.mode === 'GRACEFUL') {
      const isMutation = request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE';
      const isStructural =
        path.includes('/subscription') ||
        path.includes('/outlets') ||
        path.includes('/team') ||
        path.includes('/tenant-settings');

      if (isMutation && isStructural) {
        throw new HttpException(
          {
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
            error: 'MaintenanceGraceful',
            message:
              'Sistem sedang dalam mode persiapan pemeliharaan (Graceful Lockdown). Penambahan cabang, staf, dan perubahan langganan dinonaktifkan sementara. Kasir dapat menyelesaikan transaksi & tutup shift.',
            maintenance: config,
          },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      return true;
    }

    // Level 3: HARD_LOCKDOWN -> Deny all tenant traffic with 503 Service Unavailable
    if (config.mode === 'HARD_LOCKDOWN') {
      throw new HttpException(
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          error: 'MaintenanceHardLockdown',
          message:
            config.message ||
            'Sistem DigitaSuite sedang dalam pemeliharaan berkala untuk peningkatan performa server.',
          maintenance: config,
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    return true;
  }
}
