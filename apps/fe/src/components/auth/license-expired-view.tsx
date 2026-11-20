'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import {
  Lock,
  ShieldAlert,
  CreditCard,
  Clock,
  MessageCircle,
  CheckCircle2,
  Database,
  Store,
  ShoppingBag,
  Warehouse,
  Wallet,
  Banknote,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface LicenseExpiredViewProps {
  moduleName?: string;
  moduleCode?: string;
  reason?: 'EXPIRED' | 'NOT_SUBSCRIBED';
}

const SIDEBAR_MODULE_REGISTRY = [
  {
    code: 'DIGIPOS',
    name: 'DigitaPoS',
    roleLabel: 'Kasir Cloud',
    icon: ShoppingBag,
  },
  {
    code: 'DIGISTOCK',
    name: 'DigitaStock',
    roleLabel: 'Stok & Gudang',
    icon: Warehouse,
  },
  {
    code: 'CASHDIGI',
    name: 'DigitaCash',
    roleLabel: 'Buku Kas & Keuangan',
    icon: Wallet,
  },
  {
    code: 'DIGIPAY',
    name: 'DigitaPay',
    roleLabel: 'Payroll & Gaji',
    icon: Banknote,
  },
];

export function LicenseExpiredView({
  moduleName,
  moduleCode,
  reason = 'EXPIRED',
}: LicenseExpiredViewProps) {
  const router = useRouter();
  const { user } = useAuthStore();

  const formattedEndDate = user?.subscriptionEndDate
    ? new Date(user.subscriptionEndDate).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Sebelumnya';

  const planName = user?.subscriptionPlanName || 'Starter Free Trial';

  // Resolusi modul operasional yang di-subscribe toko secara dinamis mengikuti sidebar menu
  const activeModuleCodes =
    Array.isArray(user?.activeModules) && user.activeModules.length > 0
      ? user.activeModules
      : ['DIGIPOS', 'DIGISTOCK', 'CASHDIGI'];

  // Filter modul operasional sidebar yang relevan dengan toko
  const lockedModules = SIDEBAR_MODULE_REGISTRY.filter(
    (m) =>
      activeModuleCodes.includes(m.code) ||
      ['DIGIPOS', 'DIGISTOCK', 'CASHDIGI'].includes(m.code)
  );

  // Buat teks nama modul yang dinamis dan elegan (e.g. "DigitaPoS, DigitaStock, dan DigitaCash")
  const moduleNamesList = lockedModules.map((m) => m.name);
  const formattedModulesText =
    moduleNamesList.length > 1
      ? `${moduleNamesList.slice(0, -1).join(', ')}, dan ${moduleNamesList[moduleNamesList.length - 1]}`
      : moduleNamesList[0] || 'DigitaPoS, DigitaStock, dan DigitaCash';

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4 sm:p-6 w-full max-w-4xl mx-auto">
      <Card className="w-full bg-white dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/50 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-0 right-0 h-2.5 bg-gradient-to-r from-rose-500 via-amber-500 to-rose-600" />
        <div className="absolute -top-24 -right-24 w-60 h-60 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center space-y-6">
          {/* Lock Icon with Pulsing Halo */}
          <div className="relative">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-800/60 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-lg">
              <Lock className="w-10 h-10 sm:w-12 sm:h-12 animate-pulse" />
            </div>
            <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-1.5 rounded-full shadow-md">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          {/* Status Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-black tracking-wide uppercase">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Status Lisensi: Kedaluwarsa (Expired)
          </div>

          {/* Main Headline & Subtitle */}
          <div className="space-y-3 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              Masa Aktif Lisensi Akun Tidak Aktif
            </h1>
            <p className="text-base sm:text-lg font-bold text-rose-600 dark:text-rose-400">
              Akses Modul Operasional Toko Terkunci Sementara
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
              Masa aktif paket lisensi atau periode trial ({planName}) untuk usaha Anda{' '}
              <strong className="text-slate-900 dark:text-slate-200">
                {user?.tenantName ? `"${user.tenantName}"` : ''}
              </strong>{' '}
              telah berakhir pada{' '}
              <strong className="text-rose-600 dark:text-rose-400 font-semibold underline decoration-rose-300 underline-offset-4">
                {formattedEndDate}
              </strong>
              . Seluruh modul operasional bisnis (
              <strong className="text-slate-900 dark:text-slate-200 font-bold">
                {formattedModulesText}
              </strong>
              ) dinonaktifkan sementara hingga lisensi diperpanjang.
            </p>

            {/* Dynamic Module Badges (Synced with Sidebar Menu) */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {lockedModules.map((m) => {
                const Icon = m.icon;
                const isCurrent = m.code === moduleCode;
                return (
                  <div
                    key={m.code}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                      isCurrent
                        ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 shadow-sm ring-2 ring-rose-500/20'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                    title={`${m.name} - ${m.roleLabel} (Terkunci)`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{m.name}</span>
                    <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                      ({m.roleLabel})
                    </span>
                    <Lock className="w-3 h-3 text-rose-500 shrink-0 ml-0.5" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cloud Data Safety Assurance Card */}
          <div className="w-full max-w-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-2xl p-4 sm:p-5 text-left flex items-start gap-3.5 shadow-sm">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5">
              <Database className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Data Toko & Transaksi Anda Tetap Aman di Cloud
              </h4>
              <p className="text-xs text-emerald-800/90 dark:text-emerald-300/80 leading-relaxed">
                Seluruh katalog produk, sisa stok gudang cabang, riwayat penjualan kasir, dan catatan keuangan buku kas tersimpan utuh dan terenkripsi aman di cloud DigitaSuite. Seluruh data akan langsung aktif kembali begitu lisensi diperpanjang.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-lg pt-2">
            <Button
              variant="gradient-tenant"
              size="lg"
              className="w-full sm:w-auto flex-1 font-bold shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 text-sm"
              onClick={() => router.push('/subscriptions')}
            >
              <CreditCard className="w-4 h-4" />
              <span>Buka Halaman Paket & Subskripsi</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-slate-700 dark:text-slate-200 text-sm flex items-center justify-center gap-2"
              onClick={() => {
                const text = encodeURIComponent(
                  `Halo tim Support DigitaSuite, saya ingin menanyakan perpanjangan lisensi untuk toko saya (${user?.tenantName || user?.email}).`
                );
                window.open(`https://wa.me/6281234567890?text=${text}`, '_blank');
              }}
            >
              <MessageCircle className="w-4 h-4 text-emerald-500" />
              <span>Bantuan CS WhatsApp</span>
            </Button>
          </div>

          {/* Quick Return to Dashboard Link */}
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#0093E5] hover:underline transition-colors flex items-center gap-1.5 font-medium pt-1"
          >
            <Store className="w-3.5 h-3.5" />
            Kembali ke Beranda Dashboard Utama
          </button>
        </div>
      </Card>
    </div>
  );
}
