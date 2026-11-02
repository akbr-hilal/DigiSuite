'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { outletApi } from '@/services/api/outlet-api';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { SelectCombobox, ComboboxOption } from '@/components/ui/select-combobox';
import { Building, Shield, User, Menu, HelpCircle } from 'lucide-react';
import { useMobileNavStore } from '@/store/mobile-nav-store';
import { UserGuideModal } from '@/components/layout/user-guide-modal';

export function Navbar() {
  const { user } = useAuthStore();
  const { outlets, activeOutlet, setOutlets, setActiveOutlet } = useOutletStore();
  const { toggleMobileNav } = useMobileNavStore();
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const isOwnerOrAdmin = user?.role === 'OWNER' || user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const isBranchLocked = !isOwnerOrAdmin && (user?.role === 'KASIR' || user?.role === 'GUDANG' || !!user?.primaryOutletId);

  // Load tenant outlets on mount
  useEffect(() => {
    if (user) {
      outletApi
        .getTenantOutlets()
        .then((res) => {
          if (res && res.outlets && res.outlets.length > 0) {
            setOutlets(res.outlets, res.maxOutlets);

            // 🚨 Non-owner/admin roles must strictly follow their assigned primary outlet
            if (!isOwnerOrAdmin) {
              const assigned = res.outlets.find((o) => o.id === user.primaryOutletId) || res.outlets[0];
              if (assigned) {
                setActiveOutlet(assigned);
              }
            } else if (!activeOutlet) {
              // Default owner/admin to ALL (consolidated) or Main outlet
              setActiveOutlet({
                id: 'ALL',
                tenantId: user.tenantId || '',
                code: 'ALL',
                name: 'Semua Cabang (Konsolidasi)',
                city: 'Konsolidasi Seluruh Outlet',
                timezone: 'WIB',
                isMain: false,
                isActive: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
            }
          }
        })
        .catch(() => {
          const mockOutlets = [
            {
              id: 'otl-01',
              tenantId: user.tenantId || 'TNT-KOPI-01',
              code: 'OTL-PUSAT',
              name: `${user.tenantName} - Cabang Pusat`,
              city: 'Jakarta Selatan',
              timezone: 'WIB',
              isMain: true,
              isActive: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ];
          setOutlets(mockOutlets, 5);
        });
    }
  }, [user, isOwnerOrAdmin]);

  if (!user) return null;

  const comboboxOptions: ComboboxOption[] = [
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
  ];

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-3 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-20 transition-colors duration-200 shadow-xs w-full max-w-full">
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        {/* Mobile Hamburger Toggle Button */}
        <button
          type="button"
          onClick={toggleMobileNav}
          className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-[#0093E5] hover:bg-[#0093E5]/10 border border-slate-200 dark:border-slate-800 transition-colors shrink-0"
          title="Buka Navigasi Menu"
          aria-label="Buka Navigasi Menu"
        >
          <Menu className="w-5 h-5 text-[#0093E5]" />
        </button>

        {/* Tenant Business Name */}
        <div className="flex items-center gap-2 min-w-0 shrink">
          <div className="w-8 h-8 rounded-xl bg-[#0093E5]/10 border border-[#0093E5]/20 flex items-center justify-center shrink-0">
            <Building className="w-4 h-4 text-[#0093E5]" />
          </div>
          <span className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate max-w-[140px] sm:max-w-[220px] md:max-w-none">
            {user.tenantName}
          </span>
        </div>

        <Separator orientation="vertical" className="h-6 hidden xl:block" />

        {/* Desktop Only (>= 1280px / xl) Searchable Outlet Combobox Dropdown */}
        <div className="hidden xl:block">
          <SelectCombobox
            options={comboboxOptions}
            value={activeOutlet?.id || (isOwnerOrAdmin ? 'ALL' : '')}
            onChange={(newId) => {
              if (newId === 'ALL') {
                setActiveOutlet({
                  id: 'ALL',
                  tenantId: user.tenantId || '',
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
            }}
            isLocked={isBranchLocked}
            searchPlaceholder="Cari nama cabang / kota..."
          />
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {/* User Guide Pop-up Modal Trigger */}
        <button
          type="button"
          onClick={() => setIsGuideOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/60 transition-all shadow-xs hover:border-emerald-500/40 active:scale-95 cursor-pointer"
          title="Panduan Penggunaan DigitaSuite"
        >
          <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden sm:inline">Panduan</span>
        </button>

        {/* Theme Toggle Button */}
        <ThemeToggle />

        {/* Shadcn UI User Role Badge */}
        <div className="hidden sm:flex items-center gap-1.5">
          <Badge variant="info" size="sm" icon={<Shield className="w-3.5 h-3.5" />}>
            {user.role}
          </Badge>
        </div>

        <Separator orientation="vertical" className="h-6 hidden sm:block" />

        {/* Shadcn UI User Profile Avatar */}
        <div className="flex items-center gap-2 text-xs">
          <Avatar size="sm">
            <AvatarFallback>{user.name ? user.name.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
          </Avatar>
          <div className="hidden md:block">
            <p className="font-bold text-slate-900 dark:text-slate-100 leading-tight">{user.name}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{user.email}</p>
          </div>
        </div>
      </div>

      {/* Interactive User Guide Modal */}
      <UserGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </header>
  );
}
