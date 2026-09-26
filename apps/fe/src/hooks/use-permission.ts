'use client';

import { useAuthStore } from '@/store/auth-store';

export function usePermission() {
  const { user } = useAuthStore();

  const hasPermission = (permissionKey: string): boolean => {
    if (!user) return false;
    if (user.role === 'OWNER' || user.role === 'SUPERADMIN') return true;

    // Check module active status first if encoded in permission key (e.g. digipos:checkout -> DIGIPOS)
    const modulePrefix = permissionKey.split(':')[0]?.toUpperCase();
    if (modulePrefix && user.activeModules && !user.activeModules.includes(modulePrefix)) {
      return false;
    }

    // Check user permissions matrix dynamically
    const userPermissions = (user as any).permissions || [];
    if (userPermissions.length > 0) {
      const matched = userPermissions.find(
        (p: any) => (p.permissionKey || p) === permissionKey
      );
      if (matched) {
        return typeof matched === 'object' ? Boolean(matched.isAllowed) : true;
      }
    }

    // Default policy for non-owner roles:
    // Restricted features like voiding orders require explicit permission in matrix
    if (permissionKey === 'digipos:void_order') {
      return false;
    }

    return true;
  };

  const hasModule = (moduleCode: string): boolean => {
    if (!user || !user.activeModules) return false;
    return user.activeModules.includes(moduleCode.toUpperCase());
  };

  return {
    user,
    hasPermission,
    hasModule,
    role: user?.role,
  };
}
