'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useInternalAuthStore } from '@/store/internal-auth-store';
import { profileApi } from '@/services/api/profile-api';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const tenantAuth = useAuthStore();
  const internalAuth = useInternalAuthStore();

  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (!hasMounted) return;

    const isInternalRoute = pathname.startsWith('/internal');
    const isInternalLogin = pathname === '/internal/login';
    const isPublicTenantAuth =
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/register/tenant' ||
      pathname === '/verify-email';

    // 1. Guard for Internal SuperAdmin routes
    if (isInternalRoute) {
      if (!isInternalLogin) {
        if (!internalAuth.internalUser || internalAuth.internalUser.role !== 'SUPERADMIN') {
          router.replace('/internal/login');
          return;
        }
      } else {
        // Auto-redirect from /internal/login if already logged in as SuperAdmin
        if (internalAuth.internalUser && internalAuth.internalAccessToken) {
          router.replace('/internal/dashboard');
          return;
        }
      }
      return;
    }

    // 2. Guard for Real Tenant Dashboard routes
    if (!isPublicTenantAuth && !pathname.startsWith('/demo') && pathname !== '/') {
      if (!tenantAuth.user || !tenantAuth.accessToken) {
        router.replace('/login');
        return;
      }

      // Check email verification for OWNER before entering dashboard
      if (tenantAuth.user.role === 'OWNER' && tenantAuth.user.isEmailVerified === false) {
        router.replace(`/verify-email?email=${encodeURIComponent(tenantAuth.user.email || '')}`);
        return;
      }

      // Verify if user/tenant still exists in database and sync real-time activeModules & verification
      profileApi
        .getProfile()
        .then((profile) => {
          if (profile && tenantAuth.user) {
            const current = tenantAuth.user.activeModules || [];
            const modulesChanged = JSON.stringify(current) !== JSON.stringify(profile.activeModules);
            const verifiedChanged = tenantAuth.user.isEmailVerified !== profile.isEmailVerified;
            const subStatusChanged =
              tenantAuth.user.isSubscriptionExpired !== profile.isSubscriptionExpired ||
              tenantAuth.user.subscriptionStatus !== profile.subscriptionStatus ||
              tenantAuth.user.subscriptionPlanName !== profile.subscriptionPlanName;

            if (modulesChanged || verifiedChanged || subStatusChanged) {
              tenantAuth.setUser({
                ...tenantAuth.user,
                ...profile,
                activeModules: profile.activeModules || current,
                isEmailVerified: profile.isEmailVerified,
                subscriptionStatus: profile.subscriptionStatus,
                isSubscriptionExpired: profile.isSubscriptionExpired,
                subscriptionEndDate: profile.subscriptionEndDate,
                subscriptionPlanName: profile.subscriptionPlanName,
              });
            }

            if (tenantAuth.user.role === 'OWNER' && profile.isEmailVerified === false) {
              router.replace(`/verify-email?email=${encodeURIComponent(tenantAuth.user.email || '')}`);
            }
          }
        })
        .catch(() => {
          tenantAuth.logout();
          router.replace('/login?reason=tenant_deleted');
        });
    }

    // 3. Auto-redirect from /login or /register if already logged in as Tenant
    if (isPublicTenantAuth && pathname !== '/verify-email' && tenantAuth.user && tenantAuth.accessToken) {
      if (tenantAuth.user.role === 'SUPERADMIN') {
        router.replace('/internal/dashboard');
      } else if (tenantAuth.user.role === 'OWNER' && tenantAuth.user.isEmailVerified === false) {
        router.replace(`/verify-email?email=${encodeURIComponent(tenantAuth.user.email || '')}`);
      } else {
        router.replace('/dashboard');
      }
    }
  }, [hasMounted, tenantAuth.user, tenantAuth.accessToken, internalAuth.internalUser, internalAuth.internalAccessToken, pathname, router]);

  if (!hasMounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white font-mono text-xs">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-[#0093E5] animate-ping" />
          <span>Memverifikasi Sesi Otentikasi DigitaSuite...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
