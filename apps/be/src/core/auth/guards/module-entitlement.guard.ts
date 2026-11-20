import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { MODULE_KEY } from '../decorators/require-module.decorator';
import { ModuleCode } from '../../database/entities/tenant/tenant-subscription.entity';

@Injectable()
export class ModuleEntitlementGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredModule = this.reflector.getAllAndOverride<string>(MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredModule) {
      return true; // No module required for this endpoint
    }

    const request = context.switchToHttp().getRequest();
    let user = request.user;

    // If user is not yet attached by JwtAuthGuard, decode token directly
    if (!user) {
      const authHeader = request.headers.authorization || request.headers.Authorization;
      if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        try {
          user = this.jwtService.decode(token);
          if (user) {
            request.user = {
              ...user,
              id: user.id || user.sub,
              activeModules: user.activeModules || [],
            };
          }
        } catch (e) {
          // Token decode fallback
        }
      }
    }

    if (!user) {
      throw new ForbiddenException('Akses ditolak. Sesi otentikasi pengguna tidak valid.');
    }

    // Platform SuperAdmin has unconditional system-level audit access
    if (user.role === 'SUPERADMIN') {
      return true;
    }

    const activeModules = Array.isArray(user.activeModules) ? user.activeModules : [];

    // All tenant roles (OWNER, ADMIN, KASIR, GUDANG, FINANCE) MUST have active license entitlement
    const hasModuleAccess = activeModules.includes(requiredModule);

    if (!hasModuleAccess) {
      throw new ForbiddenException(
        `Akses modul operasional [${requiredModule}] tidak aktif atau masa aktif lisensi akun telah berakhir. Silakan perpanjang lisensi paket di halaman Paket & Subskripsi.`
      );
    }

    return true;
  }
}
