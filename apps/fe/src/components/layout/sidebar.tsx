'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { DIGI_SUITE_MODULES } from '@/lib/module-registry';
import { authApi } from '@/services/api/auth-api';
import { profileApi } from '@/services/api/profile-api';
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
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeft,
  Terminal,
  Clock,
  UtensilsCrossed,
  Ticket,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  ShoppingCart,
  X,
  Banknote,
  Calendar,
  Gift,
  Package,
  Layers,
  SlidersHorizontal,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { useMobileNavStore } from '@/store/mobile-nav-store';
import { SelectCombobox, ComboboxOption } from '@/components/ui/select-combobox';

const ICON_MAP: Record<string, any> = {
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  FileText,
  UserCheck,
  Scale,
  Store,
  Banknote,
};

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, refreshToken, logout } = useAuthStore();
  const { outlets, activeOutlet, setActiveOutlet } = useOutletStore();
  const { isOpen, closeMobileNav } = useMobileNavStore();

  const isOwnerOrAdmin = user?.role === 'OWNER' || user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const isBranchLocked = !isOwnerOrAdmin && (user?.role === 'KASIR' || user?.role === 'GUDANG' || !!user?.primaryOutletId);

  const [catalogModules, setCatalogModules] = useState(DIGI_SUITE_MODULES);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isFnB, setIsFnB] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    DIGIPOS: true,
    CASHDIGI: true,
    DIGISTOCK: true,
    DIGIPAY: true,
  });

  // Auto-close mobile drawer on route navigation
  useEffect(() => {
    closeMobileNav();
  }, [pathname, closeMobileNav]);

  // Restore Sidebar Collapsed state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('digitasuite_sidebar_collapsed_tenant') || localStorage.getItem('digisuite_sidebar_collapsed_tenant');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch (_) {}
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('digitasuite_sidebar_collapsed_tenant', String(next));
      } catch (_) {}
      return next;
    });
  };

  // Fetch Tenant Profile to detect business category (FnB vs Retail)
  useEffect(() => {
    profileApi
      .getTenantProfile()
      .then((profile) => {
        if (profile?.businessCategory) {
          const cat = profile.businessCategory.toLowerCase();
          const retailKeywords = ['retail', 'perdagangan', 'toko', 'atk', 'fashion', 'minimarket', 'sembako', 'elektronik'];
          const isExplicitRetail = retailKeywords.some((r) => cat.includes(r));

          const fnbKeywords = [
            'f&b',
            'fnb',
            'makanan',
            'minuman',
            'restoran',
            'resto',
            'kafe',
            'cafe',
            'kuliner',
            'warung',
            'kopi',
          ];
          setIsFnB(!isExplicitRetail && fnbKeywords.some((k) => cat.includes(k)));
        }
      })
      .catch(() => {});
  }, []);

  // Fetch active modules catalog
  useEffect(() => {
    let isMounted = true;
    import('@/services/api/module-catalog-api')
      .then(({ moduleCatalogApi }) => moduleCatalogApi.getActiveModules())
      .then((items) => {
        if (!isMounted || !Array.isArray(items) || items.length === 0) return;
        const mapped = items.map((m) => {
          const fallback = DIGI_SUITE_MODULES.find((f) => f.code === m.code);
          const targetHref = m.code === 'DIGIPAY' ? '/digipay' : (fallback?.href || `/${m.code.toLowerCase()}`);
          return {
            code: m.code,
            name: m.name.split('(')[0].split('—')[0].trim(),
            description: m.description || fallback?.description || '',
            iconName: m.iconName || fallback?.iconName || 'Store',
            href: targetHref,
            allowedRoles: m.allowedRoles || fallback?.allowedRoles || ['OWNER', 'ADMIN'],
            colorGradient: fallback?.colorGradient || 'from-sky-500 to-blue-700',
            isAvailable: ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(m.code) ? false : (m.status === 'ACTIVE'),
            badge: ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(m.code) ? 'SEGERA HADIR' : (m.badge || (m.status === 'COMING_SOON' ? 'SEGERA HADIR' : undefined)),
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

  // Auto-expand module accordion if current route is within that module
  useEffect(() => {
    if (pathname.startsWith('/digipos')) {
      setExpandedMenus((prev) => ({ ...prev, DIGIPOS: true }));
    } else if (pathname.startsWith('/cashdigi')) {
      setExpandedMenus((prev) => ({ ...prev, CASHDIGI: true }));
    } else if (pathname.startsWith('/digistock')) {
      setExpandedMenus((prev) => ({ ...prev, DIGISTOCK: true }));
    } else if (pathname.startsWith('/digipay')) {
      setExpandedMenus((prev) => ({ ...prev, DIGIPAY: true }));
    }
  }, [pathname]);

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

  const toggleSubmenu = (code: string) => {
    setExpandedMenus((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  const isConsolidated = !activeOutlet || activeOutlet.id === 'ALL';

  // Filter modules based on User Assigned / Active Modules (RBAC)
  const isDevelop =
    process.env.NEXT_PUBLIC_APP_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_APP_ENV !== 'staging' &&
    (typeof window === 'undefined' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const isLicenseExpired =
    user.isSubscriptionExpired === true ||
    user.subscriptionStatus === 'EXPIRED';

  const accessibleModules = catalogModules.filter((mod) => {
    if (mod.code === 'DIGIPAY' && !isDevelop) return false;
    if (isLicenseExpired) {
      return ['DIGIPOS', 'DIGISTOCK', 'CASHDIGI'].includes(mod.code) || user.activeModules?.includes(mod.code);
    }
    return user.activeModules?.includes(mod.code);
  });

  // Transactional Sub-menus configuration
  const getSubMenuItems = (modCode: string) => {
    switch (modCode) {
      case 'DIGIPOS':
        return [
          ...(!isConsolidated
            ? [
                {
                  href: '/digipos/terminal',
                  label: 'Layar Kasir Terminal',
                  icon: Terminal,
                  active: pathname === '/digipos/terminal',
                  badge: 'Kasir',
                },
                {
                  href: '/digipos/shifts',
                  label: 'Control Shift',
                  icon: Clock,
                  active: pathname.startsWith('/digipos/shifts'),
                },
              ]
            : []),
          {
            href: '/digipos/products',
            label: 'Katalog Menu Kasir (Lihat)',
            icon: Package,
            active: pathname.startsWith('/digipos/products'),
          },
          {
            href: '/digipos/promos',
            label: 'Promo & Voucher',
            icon: Ticket,
            active: pathname.startsWith('/digipos/promos'),
          },
          ...(isFnB && !isConsolidated
            ? [
                {
                  href: '/digipos/tables',
                  label: 'Pengaturan Meja',
                  icon: UtensilsCrossed,
                  active: pathname.startsWith('/digipos/tables'),
                  badge: 'FnB',
                },
              ]
            : []),
        ];

      case 'CASHDIGI':
        return [
          {
            href: '/cashdigi?type=IN',
            label: 'Catatan Uang Masuk',
            icon: ArrowDownLeft,
            active: pathname === '/cashdigi',
            badge: 'Masuk',
            badgeColor: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20',
          },
          {
            href: '/cashdigi?type=OUT',
            label: 'Catatan Uang Keluar',
            icon: ArrowUpRight,
            active: pathname === '/cashdigi',
            badge: 'Keluar',
            badgeColor: 'text-rose-600 bg-rose-500/10 border-rose-500/20',
          },
        ];

      case 'DIGISTOCK':
        return [
          {
            href: '/digistock?tab=CATEGORIES',
            label: 'Kategori Produk',
            icon: Layers,
            active: pathname === '/digistock' && searchParams?.get('tab') === 'CATEGORIES',
          },
          {
            href: '/digistock?tab=MODIFIERS',
            label: 'Modifier & Varian',
            icon: SlidersHorizontal,
            active: pathname === '/digistock' && searchParams?.get('tab') === 'MODIFIERS',
          },
          {
            href: '/digistock?tab=TRANSFERS',
            label: 'Transfer Antar Cabang',
            icon: Send,
            active: pathname === '/digistock' && searchParams?.get('tab') === 'TRANSFERS',
            badge: 'Mutasi',
          },
          {
            href: '/digistock?tab=PURCHASE_ORDERS',
            label: 'Pengadaan PO',
            icon: ShoppingCart,
            active: pathname === '/digistock' && searchParams?.get('tab') === 'PURCHASE_ORDERS',
            badge: 'PO',
          },
        ];

      case 'DIGIPAY':
        return [
          {
            href: '/digipay',
            label: 'Deposit & Payroll Vault',
            icon: Banknote,
            active: pathname === '/digipay' && !pathname.includes('tab='),
            badge: 'Vault',
          },
          {
            href: '/digipay?tab=PERIODS',
            label: 'Periode Payroll & Gaji',
            icon: Calendar,
            active: pathname.includes('tab=PERIODS'),
            badge: 'Payroll',
          },
          {
            href: '/digipay?tab=SCHEMES',
            label: 'Skema Gaji Karyawan',
            icon: Users,
            active: pathname.includes('tab=SCHEMES'),
            badge: 'Skema',
          },
        ];

      default:
        return [];
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={closeMobileNav}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 h-full w-72 max-w-[85vw] transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen lg:shrink-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } ${
          isCollapsed ? 'lg:w-20' : 'lg:w-64'
        } bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col select-none`}
      >
        {/* 1. Brand Header with Collapse Toggle & Mobile Close */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 h-16">
          {/* Header content: shown on mobile OR on desktop when not collapsed */}
          <div className={`flex items-center justify-between w-full ${isCollapsed ? 'lg:hidden' : ''}`}>
            <Link href="/dashboard" onClick={closeMobileNav} className="flex items-center space-x-2 overflow-hidden">
              <Image
                src="/logo/logo-digisuite.png"
                alt="DigitaSuite Logo"
                width={110}
                height={32}
                className="h-6 w-auto object-contain dark:brightness-0 dark:invert shrink-0"
                priority
              />
              <span className="font-extrabold text-xs text-slate-900 dark:text-white tracking-tight">
                Portal
              </span>
            </Link>
            <div className="flex items-center gap-1">
              <span className="text-[10px] bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20 px-1.5 py-0.5 rounded font-mono font-bold">
                v1.0
              </span>
              {/* Desktop Collapse Button */}
              <button
                type="button"
                onClick={toggleCollapse}
                className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Ciutkan Sidebar (Collapse)"
                aria-label="Ciutkan Sidebar"
              >
                <PanelLeftClose className="w-4 h-4 text-slate-500" />
              </button>
              {/* Mobile Close Button */}
              <button
                type="button"
                onClick={closeMobileNav}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Tutup Navigasi"
                aria-label="Tutup Navigasi"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
          </div>

          {/* Desktop Collapsed View Expand Button */}
          {isCollapsed && (
            <div className="hidden lg:flex w-full items-center justify-center">
              <button
                type="button"
                onClick={toggleCollapse}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#0093E5] hover:bg-[#0093E5]/10 transition-all shadow-sm"
                title="Bentangkan Sidebar (Expand)"
                aria-label="Bentangkan Sidebar"
              >
                <PanelLeft className="w-5 h-5 text-[#0093E5]" />
              </button>
            </div>
          )}
        </div>

        {/* Mobile & Tablet Cabang Usaha Switcher (< 1280px / xl:hidden) */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 xl:hidden">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-[#0093E5]" /> Cabang Usaha Aktif
            </span>
            {isBranchLocked ? (
              <span className="text-[9px] font-bold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                Terkunci
              </span>
            ) : (
              <span className="text-[9px] font-bold text-[#0093E5] bg-[#0093E5]/10 px-1.5 py-0.5 rounded border border-[#0093E5]/20">
                {outlets.length} Cabang
              </span>
            )}
          </div>
          <SelectCombobox
            options={[
              ...(isOwnerOrAdmin
                ? [
                    {
                      value: 'ALL',
                      label: 'Semua Cabang (Konsolidasi)',
                      description: `Konsolidasi seluruh (${outlets.length}) cabang toko`,
                      badge: 'Total',
                    },
                  ]
                : []),
              ...outlets.map((otl) => ({
                value: otl.id,
                label: otl.name,
                description: `${otl.city || 'Kota'} • Kode: ${otl.code}`,
                badge: otl.isMain ? 'Pusat' : undefined,
              })),
            ]}
            value={activeOutlet?.id || (isOwnerOrAdmin ? 'ALL' : '')}
            onChange={(newId) => {
              if (newId === 'ALL') {
                setActiveOutlet({
                  id: 'ALL',
                  tenantId: user?.tenantId || '',
                  code: 'ALL',
                  name: 'Semua Cabang (Konsolidasi)',
                  city: 'Konsolidasi Seluruh Outlet',
                  timezone: 'WIB',
                  isMain: false,
                  isActive: true,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                });
              } else {
                const found = outlets.find((o) => o.id === newId) || null;
                setActiveOutlet(found);
              }
              closeMobileNav();
            }}
            isLocked={isBranchLocked}
            className="w-full"
            searchPlaceholder="Pilih / cari cabang toko..."
          />
        </div>

      {/* 2. Navigation Section (Scrollable Area) */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
        {/* Section 1: Utama */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Menu Utama
            </p>
          )}

          <Link
            href="/dashboard"
            className={`flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
            } py-2.5 rounded-xl text-sm font-medium transition-all ${
              pathname === '/dashboard'
                ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
            title={isCollapsed ? 'Beranda Dashboard' : undefined}
          >
            <LayoutDashboard className="w-5 h-5 text-[#0093E5] shrink-0" />
            {!isCollapsed && <span>Beranda Dashboard</span>}
          </Link>
        </div>

        {/* Section 2: Operasional Usaha (Modul Aktif & Submenu Transaksional) */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Operasional Usaha ({accessibleModules.length})
            </p>
          )}

          {!isCollapsed && isLicenseExpired && (
            <div
              onClick={() => router.push('/subscriptions')}
              role="button"
              tabIndex={0}
              className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 cursor-pointer hover:bg-rose-500/20 transition-all mb-2"
            >
              <div className="flex items-center gap-1.5 font-bold text-[11px]">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Lisensi Kedaluwarsa</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Modul operasional terkunci. Klik untuk perpanjang di sini.
              </p>
            </div>
          )}

          {accessibleModules.length === 0 ? (
            !isCollapsed && (
              <p className="px-3 py-1.5 text-xs text-slate-400 italic">
                Belum ada modul aktif untuk peran Anda.
              </p>
            )
          ) : (
            accessibleModules.map((mod) => {
              const IconComponent = ICON_MAP[mod.iconName] || Store;
              const isBaseActive = pathname.startsWith(mod.href);
              const isComingSoon = !mod.isAvailable || mod.badge === 'SEGERA HADIR';
              const subItems = getSubMenuItems(mod.code);
              const hasSubmenu = subItems.length > 0;
              const isExpanded = expandedMenus[mod.code] ?? true;

              if (isComingSoon) {
                return (
                  <div
                    key={mod.code}
                    onClick={() => {
                      toast.info(`Modul ${mod.name} sedang dalam tahap pengembangan.`);
                    }}
                    role="button"
                    tabIndex={0}
                    className={`flex items-center ${
                      isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
                    } py-2.5 rounded-xl text-sm font-medium cursor-not-allowed opacity-60 text-slate-400 select-none`}
                    title={`${mod.name} - Segera Hadir`}
                  >
                    <IconComponent className="w-5 h-5 text-slate-400 shrink-0" />
                    {!isCollapsed && (
                      <>
                        <span className="flex-1 truncate">{mod.name}</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/25 shrink-0">
                          Nanti
                        </span>
                      </>
                    )}
                  </div>
                );
              }

              return (
                <div key={mod.code} className="space-y-1">
                  {/* Parent Menu Row: Clickable to main route + Chevron to toggle sub-menu */}
                  <div
                    className={`group flex items-center rounded-xl text-sm font-medium transition-all ${
                      isBaseActive
                        ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <Link
                      href={mod.href}
                      className={`flex-1 flex items-center ${
                        isCollapsed ? 'justify-center p-2.5' : 'space-x-3 px-3 py-2.5'
                      }`}
                      title={isCollapsed ? mod.name : undefined}
                    >
                      <IconComponent
                        className={`w-5 h-5 shrink-0 ${isBaseActive ? 'text-white' : 'text-[#0093E5]'}`}
                      />
                      {!isCollapsed && (
                        <div className="flex-1 flex items-center justify-between min-w-0 pr-1">
                          <span className="truncate">{mod.name}</span>
                          {isLicenseExpired && !user.activeModules?.includes(mod.code) && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-500 border border-rose-500/25 shrink-0 flex items-center gap-0.5 ml-1">
                              <Lock className="w-2.5 h-2.5" />
                              Terkunci
                            </span>
                          )}
                        </div>
                      )}
                    </Link>

                    {/* Chevron toggle button (Only when expanded & has sub-menu) */}
                    {!isCollapsed && hasSubmenu && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleSubmenu(mod.code);
                        }}
                        className={`p-2 mr-1 rounded-lg transition-colors ${
                          isBaseActive
                            ? 'text-white/80 hover:text-white hover:bg-white/10'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
                        }`}
                        title={isExpanded ? 'Tutup Sub-menu' : 'Buka Sub-menu'}
                        aria-label="Toggle sub-menu"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Sub-menu Items (Only when sidebar expanded and accordion active) */}
                  {!isCollapsed && hasSubmenu && isExpanded && (
                    <div className="ml-4 pl-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-1 pt-1 pb-1">
                      {subItems.map((sub) => {
                        const SubIcon = sub.icon;
                        const isSubActive =
                          pathname === sub.href ||
                          (sub.href.includes('?') && pathname === sub.href.split('?')[0]);

                        return (
                          <Link
                            key={sub.label}
                            href={sub.href}
                            className={`flex items-center space-x-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                              isSubActive
                                ? 'bg-[#0093E5]/15 text-[#00507C] dark:text-[#0093E5] font-bold border border-[#0093E5]/30'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <SubIcon className="w-3.5 h-3.5 shrink-0 text-[#0093E5]" />
                            <span className="flex-1 truncate">{sub.label}</span>
                            {sub.badge && (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                  sub.badgeColor ||
                                  'bg-[#0093E5]/10 text-[#0093E5] border-[#0093E5]/20'
                                }`}
                              >
                                {sub.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Section 3: Pengaturan & Tim */}
        {(user.role === 'OWNER' || user.role === 'ADMIN') && (
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Pengaturan & Tim
              </p>
            )}

            {/* Renamed: Manajemen Tim (formerly Karyawan & Kasir) */}
            <Link
              href="/team"
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
              } py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname === '/team'
                  ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
              title={isCollapsed ? 'Manajemen Tim' : undefined}
            >
              <Users className="w-5 h-5 text-[#0093E5] shrink-0" />
              {!isCollapsed && <span>Manajemen Tim</span>}
            </Link>

            {/* Tenant Settings */}
            <Link
              href="/tenant-settings"
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
              } py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname === '/tenant-settings'
                  ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
              title={isCollapsed ? 'Profil Toko & Cabang' : undefined}
            >
              <Building2 className="w-5 h-5 text-[#0093E5] shrink-0" />
              {!isCollapsed && <span>Profil Toko & Cabang</span>}
            </Link>

            {/* DigitaSuite Store */}
            <Link
              href="/subscriptions"
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
              } py-2.5 rounded-xl text-sm font-semibold transition-all ${
                pathname === '/subscriptions'
                  ? 'bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/30 font-bold'
                  : 'text-[#FF6B00] bg-[#FF6B00]/5 border border-[#FF6B00]/20 hover:bg-[#FF6B00]/15'
              }`}
              title={isCollapsed ? 'DigitaSuite Store' : undefined}
            >
              <Sparkles className="w-5 h-5 text-[#FF6B00] animate-pulse shrink-0" />
              {!isCollapsed && (
                <div className="flex-1">
                  <p className="font-bold">DigitaSuite Store</p>
                  <p className="text-[10px] text-[#FF6B00]/90 font-normal">Paket Langganan & Modul</p>
                </div>
              )}
            </Link>

            {/* Program Referral */}
            <Link
              href="/referral"
              className={`flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
              } py-2.5 rounded-xl text-sm font-semibold transition-all ${
                pathname === '/referral'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-bold'
                  : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 hover:bg-emerald-500/15'
              }`}
              title={isCollapsed ? 'Program Referral' : undefined}
            >
              <Gift className="w-5 h-5 text-emerald-500 shrink-0" />
              {!isCollapsed && (
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold">Program Referral</p>
                    <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      5% Komisi
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-normal">Undang Teman & Cuan</p>
                </div>
              )}
            </Link>
          </div>
        )}

        {/* Section 4: Bantuan & Support */}
        <div className="space-y-1">
          {!isCollapsed && (
            <p className="px-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Bantuan & CS
            </p>
          )}

          <Link
            href="/support"
            className={`flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'space-x-3 px-3'
            } py-2.5 rounded-xl text-sm font-medium transition-all ${
              pathname === '/support'
                ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
            title={isCollapsed ? 'Pusat Bantuan & Tiket' : undefined}
          >
            <LifeBuoy className="w-5 h-5 text-amber-500 shrink-0" />
            {!isCollapsed && <span>Pusat Bantuan & Tiket</span>}
          </Link>
        </div>
      </nav>

      {/* 3. Bottom Footer Section */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 space-y-2 shrink-0">
        {/* User Profile */}
        <Link
          href="/profile"
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'space-x-3 px-2.5'
          } py-1.5 rounded-xl text-xs font-semibold transition-all ${
            pathname === '/profile'
              ? 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30 font-bold'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
          }`}
          title={isCollapsed ? `${user.name} (${user.role})` : undefined}
        >
          <User className="w-4 h-4 text-[#0093E5] shrink-0" />
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate text-slate-900 dark:text-slate-100">{user.name}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            </div>
          )}
        </Link>

        {/* Action Button Logout */}
        <button
          onClick={handleLogout}
          className={`w-full flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'space-x-2.5 px-2.5'
          } py-1.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all cursor-pointer`}
          title={isCollapsed ? 'Keluar Akun (Logout)' : undefined}
        >
          <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
          {!isCollapsed && <span>Keluar Akun (Logout)</span>}
        </button>

        {!isCollapsed && (
          <div className="flex items-center justify-between px-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-500">
            <div className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-[#0093E5]" />
              <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{user.role}</span>
            </div>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold">
              Protected
            </span>
          </div>
        )}
      </div>
    </aside>
    </>
  );
}
