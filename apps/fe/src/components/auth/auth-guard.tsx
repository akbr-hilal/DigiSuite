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
    const isPublicTenantAuth = pathname === '/login' || pathname === '/register' || pathname === '/register/tenant';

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

      // Verify if user/tenant still exists in database and sync real-time activeModules
      profileApi
        .getProfile()
        .then((profile) => {
          if (profile && profile.activeModules && tenantAuth.user) {
            const current = tenantAuth.user.activeModules || [];
            if (JSON.stringify(current) !== JSON.stringify(profile.activeModules)) {
              tenantAuth.setUser({
                ...tenantAuth.user,
                ...profile,
                activeModules: profile.activeModules,
              });
            }
          }
        })
        .catch(() => {
          tenantAuth.logout();
          router.replace('/login?reason=tenant_deleted');
        });
    }

    // 3. Auto-redirect from /login or /register if already logged in as Tenant
    if (isPublicTenantAuth && tenantAuth.user && tenantAuth.accessToken) {
      if (tenantAuth.user.role === 'SUPERADMIN') {
        router.replace('/internal/dashboard');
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
          <span>Memverifikasi Sesi Otentikasi DigiSuite...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
