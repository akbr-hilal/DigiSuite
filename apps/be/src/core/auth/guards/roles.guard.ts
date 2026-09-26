import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../database/entities/iam/user.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { MODULE_KEY } from '../decorators/require-module.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new ForbiddenException('Akses ditolak: Identitas pengguna tidak ditemukan.');
    }

    // Owner, Superadmin, and Admin have universal tenant operational authority
    if (user.role === 'OWNER' || user.role === 'SUPERADMIN' || user.role === 'ADMIN') {
      return true;
    }

    const hasRole = requiredRoles.includes(user.role);

    // If endpoint belongs to a specific product module, check if staff was explicitly assigned that module
    const requiredModule = this.reflector.getAllAndOverride<string>(MODULE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const hasAssignedModule =
      requiredModule &&
      Array.isArray(user.activeModules) &&
      user.activeModules.includes(requiredModule);

    if (!hasRole && !hasAssignedModule) {
      throw new ForbiddenException(
        `Akses ditolak: Peran '${user.role}' tidak memiliki izin penugasan untuk mengakses resource ini.`
      );
    }

    return true;
  }
}
