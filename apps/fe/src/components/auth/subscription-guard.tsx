'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { LicenseExpiredView } from './license-expired-view';

interface SubscriptionGuardProps {
  children: React.ReactNode;
}

const OPERATIONAL_ROUTES: Array<{
  prefix: string;
  moduleCode: string;
  moduleName: string;
}> = [
  { prefix: '/digipos', moduleCode: 'DIGIPOS', moduleName: 'DigitaPoS (Kasir Cloud & Point of Sale)' },
  { prefix: '/digistock', moduleCode: 'DIGISTOCK', moduleName: 'DigitaStock (Manajemen Persediaan & Gudang Cabang)' },
  { prefix: '/cashdigi', moduleCode: 'CASHDIGI', moduleName: 'DigitaCash (Buku Kas & Keuangan Toko)' },
  { prefix: '/digipay', moduleCode: 'DIGIPAY', moduleName: 'DigitaPay (Payroll & Penggajian Karyawan)' },
];

export function SubscriptionGuard({ children }: SubscriptionGuardProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();

  // SuperAdmin has platform-wide unrestricted audit authority
  if (user?.role === 'SUPERADMIN') {
    return <>{children}</>;
  }

  // Find if current path is an operational module route
  const targetRoute = OPERATIONAL_ROUTES.find((route) => pathname.startsWith(route.prefix));

  // If this is not an operational route (e.g. /subscriptions, /profile, /tenant-settings, /dashboard, etc.)
  if (!targetRoute) {
    return <>{children}</>;
  }

  // Check license expiration flag or status
  const isExpired =
    user?.isSubscriptionExpired === true ||
    user?.subscriptionStatus === 'EXPIRED';

  if (isExpired) {
    return <LicenseExpiredView moduleName={targetRoute.moduleName} moduleCode={targetRoute.moduleCode} reason="EXPIRED" />;
  }

  // Check if tenant has entitlement for this specific module
  const activeModules = user?.activeModules || [];
  const hasModule = activeModules.includes(targetRoute.moduleCode);

  if (!hasModule) {
    return <LicenseExpiredView moduleName={targetRoute.moduleName} moduleCode={targetRoute.moduleCode} reason="NOT_SUBSCRIBED" />;
  }

  return <>{children}</>;
}
