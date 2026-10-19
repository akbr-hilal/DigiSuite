'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { profileApi } from '@/services/api/profile-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PermissionGuard } from '@/components/auth/permission-guard';
import {
  LayoutDashboard,
  Terminal,
  Package,
  Clock,
  UtensilsCrossed,
  Ticket,
  FileText,
  ArrowLeft,
  ShoppingBag,
  Store,
  Building,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
} from 'lucide-react';

export function PosSubNav({
  showBackToDashboard = true,
  showTerminalButton = true,
}: {
  showBackToDashboard?: boolean;
  showTerminalButton?: boolean;
}) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [tenantCategory, setTenantCategory] = useState<string>('');
  const [enableDebtPayment, setEnableDebtPayment] = useState<boolean>(true);

  // Scroll & Drag-to-Scroll State
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuDropdownRef = useRef<HTMLDivElement>(null);

  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasDraggedRef = useRef(false);

  useEffect(() => {
    profileApi
      .getTenantProfile()
      .then((profile) => {
        if (profile) {
          setTenantCategory(profile.businessCategory || '');
          setEnableDebtPayment(profile.enableDebtPayment ?? true);
        }
      })
      .catch(() => {});
  }, []);

  const catLower = (tenantCategory || '').toLowerCase();
  const isExplicitRetail = ['retail', 'perdagangan', 'toko', 'atk', 'fashion', 'minimarket', 'sembako', 'elektronik'].some((r) => catLower.includes(r));
  const isFnB = Boolean(
    !isExplicitRetail &&
      catLower &&
      (catLower.includes('f&b') ||
        catLower.includes('fnb') ||
        catLower.includes('makanan') ||
        catLower.includes('minuman') ||
        catLower.includes('restoran') ||
        catLower.includes('resto') ||
        catLower.includes('kafe') ||
        catLower.includes('cafe') ||
        catLower.includes('kuliner') ||
        catLower.includes('warung') ||
        catLower.includes('kopi'))
  );

  const isConsolidated = !activeOutlet || activeOutlet.id === 'ALL';

  const allNavItems = [
    {
      href: '/digipos',
      label: 'Dashboard POS',
      icon: LayoutDashboard,
      active: pathname === '/digipos',
      exact: true,
    },
    {
      href: '/digipos/terminal',
      label: 'Layar Kasir Terminal',
      icon: Terminal,
      active: pathname === '/digipos/terminal',
      permission: 'digipos:checkout',
      hideInConsolidated: true,
    },
    {
      href: '/digipos/products',
      label: 'Katalog Produk & Stok',
      icon: Package,
      active: pathname.startsWith('/digipos/products'),
    },
    {
      href: '/digipos/shifts',
      label: 'Control Shift Kasir',
      icon: Clock,
      active: pathname.startsWith('/digipos/shifts'),
      permission: 'digipos:open_shift',
      hideInConsolidated: true,
    },
    ...(isFnB
      ? [
          {
            href: '/digipos/tables',
            label: 'Denah Meja F&B',
            icon: UtensilsCrossed,
            active: pathname.startsWith('/digipos/tables'),
            hideInConsolidated: true,
          },
        ]
      : []),
    {
      href: '/digipos/promos',
      label: 'Promo & Voucher',
      icon: Ticket,
      active: pathname.startsWith('/digipos/promos'),
    },
    ...(enableDebtPayment
      ? [
          {
            href: '/digipos/debts',
            label: 'Kasbon & Piutang',
            icon: FileText,
            active: pathname.startsWith('/digipos/debts'),
            hideInConsolidated: true,
          },
        ]
      : []),
  ];

  const navItems = isConsolidated
    ? allNavItems.filter((item) => !item.hideInConsolidated)
    : allNavItems;

  const checkScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 6);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 6);
    }
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollContainerRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
    }
    window.addEventListener('resize', checkScroll);
    return () => {
      if (el) el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, navItems.length]);

  // Auto-scroll active tab into view
  useEffect(() => {
    if (scrollContainerRef.current) {
      const activeEl = scrollContainerRef.current.querySelector('[data-active="true"]') as HTMLElement | null;
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      setTimeout(checkScroll, 400);
    }
  }, [pathname, checkScroll]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuDropdownRef.current && !menuDropdownRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mouse Drag-to-scroll handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX - scrollContainerRef.current.offsetLeft;
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !scrollContainerRef.current) return;
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    if (Math.abs(walk) > 5) {
      hasDraggedRef.current = true;
    }
    scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walk;
    checkScroll();
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const scrollHorizontally = (offset: number) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
      setTimeout(checkScroll, 350);
    }
  };

  const activeItem = navItems.find((item) => item.active) || navItems[0];
  const ActiveIcon = activeItem?.icon || LayoutDashboard;

  if (!user) return null;

  return (
    <div className="space-y-3">
      {/* Top Action Bar (Back button, Terminal Kasir shortcut, and Outlet Badge) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {showBackToDashboard && pathname !== '/digipos' && (
            <Link href="/digipos">
              <Button
                variant="outline"
                size="sm"
                className="bg-white dark:bg-slate-900 shadow-sm text-xs font-semibold hover:border-[#0093E5]"
                leftIcon={<ArrowLeft className="w-4 h-4 text-slate-500" />}
              >
                Kembali ke Dashboard POS
              </Button>
            </Link>
          )}

          {showTerminalButton && !isConsolidated && pathname !== '/digipos/terminal' && (
            <PermissionGuard permission="digipos:checkout">
              <Link href="/digipos/terminal">
                <Button
                  variant="gradient-tenant"
                  size="sm"
                  className="shadow-sm text-xs font-bold"
                  leftIcon={<ShoppingBag className="w-4 h-4" />}
                >
                  Layar Mesin Kasir
                </Button>
              </Link>
            </PermissionGuard>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isConsolidated ? (
            <Badge variant="info" size="sm" icon={<Building className="w-3.5 h-3.5" />}>
              Mode: Semua Cabang (Konsolidasi)
            </Badge>
          ) : (
            <Badge variant="info" size="sm" icon={<Store className="w-3.5 h-3.5" />}>
              Cabang Aktif: {activeOutlet?.name || 'Cabang Pusat'}
            </Badge>
          )}
        </div>
      </div>

      {/* 1. DESKTOP VIEW (>= 1280px / xl): Tab Navigasi Lengkap Sejajar TANPA tombol kotak nyusun */}
      <div className="hidden xl:flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm w-full">
        {navItems.map((item) => {
          const IconComp = item.icon;
          const linkElement = (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all select-none ${
                item.active
                  ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <IconComp className={`w-4 h-4 shrink-0 ${item.active ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </Link>
          );

          if (item.permission) {
            return (
              <PermissionGuard key={item.href} permission={item.permission}>
                {linkElement}
              </PermissionGuard>
            );
          }

          return linkElement;
        })}
      </div>

      {/* 2. MOBILE & TABLET VIEW (< 1280px / xl:hidden):
          Hanya menampilkan tab aktif di sebelah kiri, dan tombol 'kotak nyusun' di sebelah kanan untuk mengganti tab */}
      <div ref={menuDropdownRef} className="relative xl:hidden w-full">
        <div className="flex items-center justify-between p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm w-full gap-2">
          {/* Active Tab Pill (Dapat ditekan langsung untuk membuka pilihan tab) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm min-w-0 text-left transition-all hover:opacity-95 cursor-pointer flex-1"
          >
            <ActiveIcon className="w-4 h-4 shrink-0 text-white" />
            <span className="text-xs font-bold truncate">{activeItem?.label || 'Menu Kasir'}</span>
            <span className="text-[10px] bg-white/20 text-white px-1.5 py-0.5 rounded-full font-semibold ml-auto shrink-0">
              Aktif
            </span>
          </button>

          {/* Kotak Nyusun Button (Dropdown Selector seperti gambar screenshot 2) */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0 ${
              isMobileMenuOpen
                ? 'bg-[#0093E5] text-white border-[#0093E5] shadow-md'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-[#0093E5] hover:border-[#0093E5] shadow-sm'
            }`}
            title="Ganti Tab Menu POS"
            aria-label="Ganti Tab Menu POS"
          >
            <Layers className="w-4 h-4" />
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isMobileMenuOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Dropdown Menu when Kotak Nyusun is clicked */}
        {isMobileMenuOpen && (
          <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 space-y-1 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800/80 mb-1">
              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#0093E5]" /> Pilih Halaman Menu POS
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {navItems.length} Tab
              </span>
            </div>
            {navItems.map((item) => {
              const IconC = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    item.active
                      ? 'bg-[#0093E5]/10 text-[#0093E5] font-bold border border-[#0093E5]/20'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <IconC className={`w-4 h-4 shrink-0 ${item.active ? 'text-[#0093E5]' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.active && (
                    <span className="text-[10px] font-bold text-[#0093E5] bg-[#0093E5]/10 px-2 py-0.5 rounded-full">
                      Sedang Aktif
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
