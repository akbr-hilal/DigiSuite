'use client';

import { useState, useEffect } from 'react';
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

      {/* Sub-Navigation Pills Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto no-scrollbar w-full max-w-full touch-pan-x">
        {navItems.map((item) => {
          const IconComp = item.icon;
          const buttonElement = (
            <Link key={item.href} href={item.href}>
              <Button
                variant={item.active ? 'gradient-tenant' : 'ghost'}
                size="sm"
                className={`text-xs font-semibold whitespace-nowrap transition-all ${
                  item.active
                    ? 'shadow-md font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                leftIcon={<IconComp className={`w-4 h-4 ${item.active ? 'text-white' : 'text-slate-500'}`} />}
              >
                {item.label}
              </Button>
            </Link>
          );

          if (item.permission) {
            return (
              <PermissionGuard key={item.href} permission={item.permission}>
                {buttonElement}
              </PermissionGuard>
            );
          }

          return buttonElement;
        })}
      </div>
    </div>
  );
}
