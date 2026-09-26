'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/store/auth-store';
import { DIGI_SUITE_MODULES } from '@/lib/module-registry';
import { authApi } from '@/services/api/auth-api';
import {
  LayoutDashboard,
  ShoppingBag,
  Warehouse,
  Wallet,
  Store,
  Shield,
  Sparkles,
  Users,
  User,
  LogOut,
  Building2,
  LifeBuoy,
  FileText,
  UserCheck,
  Scale,
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  FileText,
  UserCheck,
  Scale,
  Store,
};

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, refreshToken, logout } = useAuthStore();
  const [catalogModules, setCatalogModules] = React.useState(DIGI_SUITE_MODULES);

  React.useEffect(() => {
    let isMounted = true;
    import('@/services/api/module-catalog-api')
      .then(({ moduleCatalogApi }) => moduleCatalogApi.getActiveModules())
      .then((items) => {
        if (!isMounted || !Array.isArray(items) || items.length === 0) return;
        const mapped = items.map((m) => {
          const fallback = DIGI_SUITE_MODULES.find((f) => f.code === m.code);
          return {
            code: m.code,
            name: m.name.split('(')[0].split('—')[0].trim(),
            description: m.description || fallback?.description || '',
            iconName: m.iconName || fallback?.iconName || 'Store',
            href: `/${m.code.toLowerCase()}`,
            allowedRoles: m.allowedRoles || fallback?.allowedRoles || ['OWNER', 'ADMIN'],
            colorGradient: fallback?.colorGradient || 'from-sky-500 to-blue-700',
            isAvailable: m.status === 'ACTIVE',
            badge: m.badge || (m.status === 'COMING_SOON' ? 'SEGERA HADIR' : undefined),
          };
        });
        setCatalogModules(mapped);
      })
      .catch((err) => {
        console.warn('Gagal memuat katalog modul dinamis, menggunakan fallback:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!user) return null;

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (err) {
      console.error('Failed to call logout API:', err);
    } finally {
      logout();
      router.push('/login');
    }
  };

  // Filter modules based on User Assigned / Active Modules (enforced by RBAC)
  const accessibleModules = catalogModules.filter((mod) => {
    return user.activeModules?.includes(mod.code);
  });

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen sticky top-0 transition-colors duration-200 shadow-sm z-30">
      {/* 1. Brand Header (Fixed at top) */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <Link href="/dashboard" className="flex items-center space-x-2">
          <Image
            src="/logo/logo-digisuite.png"
            alt="DigiSuite Logo"
            width={120}
            height={36}
            className="h-7 w-auto object-contain dark:brightness-0 dark:invert"
            priority
          />
          <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">
            Portal
          </span>
        </Link>
        <span className="text-[10px] bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20 px-1.5 py-0.5 rounded font-mono font-bold">
          v1.0
        </span>
      </div>

      {/* 2. Navigation Section (Scrollable for 1366x768 & small screens) */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Section 1: Utama */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Menu Utama
          </p>

          <Link
            href="/dashboard"
            className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              pathname === '/dashboard'
                ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 text-[#0093E5]" />
            <span>Beranda Dashboard</span>
          </Link>
        </div>

        {/* Section 2: Operasional Toko (Modul Aktif) */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Operasional Usaha ({accessibleModules.length})
          </p>

          {accessibleModules.length === 0 ? (
            <p className="px-3 py-1.5 text-xs text-slate-400 italic">
              Belum ada modul aktif untuk peran Anda.
            </p>
          ) : (
            accessibleModules.map((mod) => {
              const IconComponent = ICON_MAP[mod.iconName] || Store;
              const isActive = pathname.startsWith(mod.href);
              const isComingSoon = !mod.isAvailable || mod.badge === 'SEGERA HADIR';

              if (isComingSoon) {
                return (
                  <div
                    key={mod.code}
                    onClick={() => {
                      toast.info(`Modul ${mod.name} sedang dalam tahap pengembangan dan akan segera hadir.`);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        toast.info(`Modul ${mod.name} sedang dalam tahap pengembangan dan akan segera hadir.`);
                      }
                    }}
                    className="flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium cursor-not-allowed opacity-75 hover:opacity-100 transition-all select-none text-slate-400 dark:text-slate-500 hover:bg-slate-100/60 dark:hover:bg-slate-800/40"
                    title={`${mod.name} - Segera Hadir`}
                  >
                    <IconComponent className="w-5 h-5 text-slate-400 dark:text-slate-500 shrink-0" />
                    <span className="flex-1 truncate">{mod.name}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 tracking-tight shrink-0">
                      Segera Hadir
                    </span>
                  </div>
                );
              }

              return (
                <Link
                  key={mod.code}
                  href={mod.href}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <IconComponent className={`w-5 h-5 ${isActive ? 'text-white' : 'text-[#0093E5]'}`} />
                  <span className="flex-1">{mod.name}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm" />
                </Link>
              );
            })
          )}
        </div>

        {/* Section 3: Pengaturan & Tim */}
        {(user.role === 'OWNER' || user.role === 'ADMIN') && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Pengaturan & Tim
            </p>

            {/* Team Management */}
            <Link
              href="/team"
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname === '/team'
                  ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Users className="w-5 h-5 text-[#0093E5]" />
              <span>Karyawan & Kasir</span>
            </Link>

            {/* Tenant Settings */}
            <Link
              href="/tenant-settings"
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname === '/tenant-settings'
                  ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Building2 className="w-5 h-5 text-[#0093E5]" />
              <span>Profil Toko & Cabang</span>
            </Link>

            {/* DigiSuite Store */}
            <Link
              href="/subscriptions"
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                pathname === '/subscriptions'
                  ? 'bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/30 font-bold'
                  : 'text-[#FF6B00] bg-[#FF6B00]/5 border border-[#FF6B00]/20 hover:bg-[#FF6B00]/15'
              }`}
            >
              <Sparkles className="w-5 h-5 text-[#FF6B00] animate-pulse" />
              <div className="flex-1">
                <p className="font-bold">DigiSuite Store</p>
                <p className="text-[10px] text-[#FF6B00]/90 font-normal">Paket Langganan & Modul</p>
              </div>
            </Link>
          </div>
        )}

        {/* Section 4: Bantuan & Support */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Bantuan & CS
          </p>

          <Link
            href="/support"
            className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              pathname === '/support'
                ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <LifeBuoy className="w-5 h-5 text-amber-500" />
            <span>Pusat Bantuan & Tiket</span>
          </Link>
        </div>
      </nav>

      {/* 3. Bottom Footer Section: Fixed at bottom for guaranteed visibility */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 space-y-2 shrink-0">
        {/* User Profile */}
        <Link
          href="/profile"
          className={`flex items-center space-x-3 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            pathname === '/profile'
              ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
          }`}
        >
          <User className="w-4 h-4 text-[#0093E5]" />
          <div className="flex-1 min-w-0">
            <p className="font-bold truncate text-slate-900 dark:text-slate-100">{user.name}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          </div>
        </Link>

        {/* Action Button Logout */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-2.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-rose-500" />
          <span>Keluar Akun (Logout)</span>
        </button>

        <div className="flex items-center justify-between px-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-500">
          <div className="flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[#0093E5]" />
            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{user.role}</span>
          </div>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold">
            Protected
          </span>
        </div>
      </div>
    </aside>
  );
}
