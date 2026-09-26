import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true; // No permission restrictions on this endpoint
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role) {
      throw new ForbiddenException('Akses ditolak: Identitas pengguna tidak ditemukan.');
    }

    // Owner and Superadmin roles have full access to all features by default
    if (user.role === 'OWNER' || user.role === 'SUPERADMIN') {
      return true;
    }

    // Evaluate user permissions matrix
    const userPermissions = user.permissions;

    const hasAllPermissions = requiredPermissions.every((perm) => {
      // 1. If explicit permissions array is attached to request/JWT
      if (Array.isArray(userPermissions) && userPermissions.length > 0) {
        const matched = userPermissions.find(
          (p: any) => (p.permissionKey || p) === perm
        );
        if (matched) {
          return typeof matched === 'object' ? Boolean(matched.isAllowed) : true;
        }
      }

      // 2. Default policy for unlisted / fallback permissions:
      // Sensitive/restricted features (like voiding orders) require explicit permission in matrix
      if (perm === 'digipos:void_order') {
        return false;
      }

      // Operational features (open_shift, checkout, etc.) are allowed for active module users
      return true;
    });

    if (!hasAllPermissions) {
      throw new ForbiddenException(
        `Akses ditolak: Fitur ini dibatasi untuk peran '${user.role}' oleh Matriks RBAC Sistem.`
      );
    }

    return true;
  }
}
