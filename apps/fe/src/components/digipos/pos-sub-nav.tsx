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

  const isFnB = Boolean(
    tenantCategory &&
      (tenantCategory.toLowerCase().includes('f&b') ||
        tenantCategory.toLowerCase().includes('fnb') ||
        tenantCategory.toLowerCase().includes('makanan') ||
        tenantCategory.toLowerCase().includes('minuman') ||
        tenantCategory.toLowerCase().includes('restoran') ||
        tenantCategory.toLowerCase().includes('resto') ||
        tenantCategory.toLowerCase().includes('kafe') ||
        tenantCategory.toLowerCase().includes('cafe') ||
        tenantCategory.toLowerCase().includes('kuliner') ||
        tenantCategory.toLowerCase().includes('warung'))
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

      {/* Sub-Navigation Pills Tabs with Scroll Controls & Quick Jump Dropdown */}
      <div className="relative flex items-center gap-1.5 w-full max-w-full">
        {/* Left Arrow Scroll Button */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollHorizontally(-180)}
            className="shrink-0 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer z-10"
            title="Geser Tab ke Kiri"
            aria-label="Geser Tab ke Kiri"
          >
            <ChevronLeft className="w-4 h-4 text-[#0093E5]" />
          </button>
        )}

        {/* Scrollable Nav Container */}
        <div
          ref={scrollContainerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="flex-1 flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto no-scrollbar scroll-smooth cursor-grab active:cursor-grabbing w-full min-w-0"
        >
          {navItems.map((item) => {
            const IconComp = item.icon;
            const linkElement = (
              <Link
                key={item.href}
                href={item.href}
                data-active={item.active ? 'true' : 'false'}
                onClick={(e) => {
                  if (hasDraggedRef.current) {
                    e.preventDefault();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 select-none ${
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

        {/* Right Arrow Scroll Button */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollHorizontally(180)}
            className="shrink-0 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer z-10 animate-pulse sm:animate-none"
            title="Geser Tab ke Kanan (Lihat Shift & Voucher)"
            aria-label="Geser Tab ke Kanan"
          >
            <ChevronRight className="w-4 h-4 text-[#0093E5]" />
          </button>
        )}

        {/* Quick Jump Dropdown Menu (Accessible on all screen sizes) */}
        <div ref={menuDropdownRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1 ${
              isMobileMenuOpen
                ? 'bg-[#0093E5] text-white border-[#0093E5] shadow-md'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-[#0093E5] hover:border-[#0093E5] shadow-sm'
            }`}
            title="Daftar Lengkap Tab Menu POS"
            aria-label="Daftar Lengkap Tab Menu POS"
          >
            <Layers className="w-4 h-4" />
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isMobileMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isMobileMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 space-y-1 animate-in fade-in zoom-in-95 duration-150">
              <p className="px-2.5 py-1 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Navigasi Cepat DigitaPoS
              </p>
              {navItems.map((item) => {
                const IconC = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      item.active
                        ? 'bg-[#0093E5]/10 text-[#0093E5] font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconC className={`w-4 h-4 shrink-0 ${item.active ? 'text-[#0093E5]' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
