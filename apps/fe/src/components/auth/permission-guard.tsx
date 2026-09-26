'use client';

import React from 'react';
import { usePermission } from '@/hooks/use-permission';

interface PermissionGuardProps {
  permission?: string;
  moduleCode?: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function PermissionGuard({
  permission,
  moduleCode,
  children,
  fallback = null,
}: PermissionGuardProps) {
  const { hasPermission, hasModule } = usePermission();

  let isAllowed = true;

  if (moduleCode && !hasModule(moduleCode)) {
    isAllowed = false;
  }

  if (permission && !hasPermission(permission)) {
    isAllowed = false;
  }

  if (!isAllowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
