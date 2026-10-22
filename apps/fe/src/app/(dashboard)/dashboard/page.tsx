'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi } from '@/services/api/digipos-api';
import { cashDigiApi, CashDigiOverviewResponse } from '@/services/api/cashdigi-api';
import { digiStockApi, DigiStockSummaryResponse } from '@/services/api/digistock-api';
import { DIGI_SUITE_MODULES } from '@/lib/module-registry';
import { moduleCatalogApi } from '@/services/api/module-catalog-api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import {
  ShoppingBag,
  Wallet,
  Warehouse,
  Users,
  Store,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Building,
  Shield,
  MessageCircle,
  PlusCircle,
  TrendingUp,
  TrendingDown,
  Coffee,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  AlertTriangle,
  Send,
  ShoppingCart,
  DollarSign,
  Activity,
} from 'lucide-react';
import { toast } from 'react-toastify';

export default function DashboardOverview() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [posMetrics, setPosMetrics] = useState<{
    totalOmset: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
  }>({
    totalOmset: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCustomers: 0,
  });

  const [cashMetrics, setCashMetrics] = useState<CashDigiOverviewResponse | null>(null);
  const [stockMetrics, setStockMetrics] = useState<DigiStockSummaryResponse | null>(null);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(false);

  const [greeting, setGreeting] = useState('Selamat Datang');
  const [catalogModules, setCatalogModules] = useState(DIGI_SUITE_MODULES);
  const [isSeedingSample, setIsSeedingSample] = useState(false);
  const [isDismissSeedBanner, setIsDismissSeedBanner] = useState(false);

  // Production Environment Detection (Hide sample seed banner on production)
  const [isProduction, setIsProduction] = useState<boolean>(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') return true;
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging' || process.env.NEXT_PUBLIC_APP_ENV === 'development') return false;
    return false;
  });

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') {
      setIsProduction(true);
      return;
    }
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging' || process.env.NEXT_PUBLIC_APP_ENV === 'development') {
      setIsProduction(false);
      return;
    }
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isStaging =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('staging') ||
        hostname.includes('sandbox') ||
        hostname.includes('cloudjkt02');
      setIsProduction(!isStaging);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    moduleCatalogApi
      .getActiveModules()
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
            isAvailable: ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(m.code) ? false : (m.status === 'ACTIVE'),
            badge: ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(m.code) ? 'SEGERA HADIR' : (m.badge || (m.status === 'COMING_SOON' ? 'SEGERA HADIR' : undefined)),
          };
        });
        setCatalogModules(mapped);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) setGreeting('Selamat Pagi');
    else if (hour >= 11 && hour < 15) setGreeting('Selamat Siang');
    else if (hour >= 15 && hour < 18) setGreeting('Selamat Sore');
    else setGreeting('Selamat Malam');

    fetchMetrics();
  }, [activeOutlet]);

  const activeModules = user?.activeModules || [];
  const hasPos = activeModules.includes('DIGIPOS');
  const hasCash = activeModules.includes('CASHDIGI');
  const hasStock = activeModules.includes('DIGISTOCK');

  const fetchMetrics = useCallback(async () => {
    const outletId = activeOutlet?.id || 'ALL';
    setIsLoadingMetrics(true);

    try {
      const promises: Promise<any>[] = [];

      // 1. DigiPoS Metrics
      if (hasPos) {
        promises.push(
          digiPosApi
            .getDashboard(outletId)
            .then((res) => {
              if (res) {
                setPosMetrics({
                  totalOmset: Number(res.totalOmset) || 0,
                  totalOrders: Number(res.totalOrders) || 0,
                  totalProducts: Number(res.totalProducts) || 0,
                  totalCustomers: Number(res.totalCustomers) || 0,
                });
              }
            })
            .catch(() => {})
        );
      }

      // 2. CashDigi Metrics
      if (hasCash) {
        promises.push(
          cashDigiApi
            .getOverview(outletId)
            .then((res) => {
              if (res) setCashMetrics(res);
            })
            .catch(() => {})
        );
      }

      // 3. DigiStock Metrics
      if (hasStock) {
        promises.push(
          digiStockApi
            .getSummary(outletId)
            .then((res) => {
              if (res) setStockMetrics(res);
            })
            .catch(() => {})
        );
      }

      await Promise.all(promises);
    } finally {
      setIsLoadingMetrics(false);
    }
  }, [activeOutlet, hasPos, hasCash, hasStock]);

  const handleSeedSampleData = async () => {
    setIsSeedingSample(true);
    try {
      const res = await digiPosApi.seedSampleData(activeOutlet?.id);
      toast.success(res.message || 'Data contoh berhasil dimuat!');
      fetchMetrics();
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data contoh.');
    } finally {
      setIsSeedingSample(false);
    }
  };

  if (!user) return null;

  const roleLabel =
    user.role === 'OWNER'
      ? 'Pemilik Usaha (Owner)'
      : user.role === 'ADMIN'
      ? 'Administrator Toko'
      : user.role === 'KASIR'
      ? 'Kasir / Staf Toko'
      : user.role;

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* 1. Header Sambutan Ramah (Hero Banner) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#00507C] via-[#0093E5] to-[#FF6B00] p-7 sm:p-9 text-white shadow-xl">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-bold shadow-sm">
              <Store className="w-3.5 h-3.5 text-[#FF9446]" />
              {user.tenantName || 'Usaha Anda'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/20 text-white text-xs font-medium">
              <Shield className="w-3 h-3 text-emerald-400" />
              {roleLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/20 text-white text-xs font-medium">
              <Building className="w-3 h-3 text-amber-300" />
              {activeOutlet?.name || 'Semua Cabang'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight">
            {greeting}, <span className="text-[#FF9446]">{user.name}</span>! 👋
          </h1>
          <p className="text-slate-100 text-sm max-w-2xl leading-relaxed">
            Semua analitik operasional kasir, pencatatan kas, dan persediaan stok toko Anda tersinkronisasi dalam satu dashboard terpadu.
          </p>
        </div>
      </div>

      {/* 1.5. Onboarding Sample Data Banner (When Store Has 0 Products) */}
      {!isProduction && (user.role === 'OWNER' || user.role === 'ADMIN') && posMetrics.totalProducts === 0 && !isDismissSeedBanner && hasPos && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/15 border-2 border-amber-500/30 text-slate-800 dark:text-slate-100 shadow-md relative overflow-hidden animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Coffee className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                    Mulai Cepat Toko Baru
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Katalog Masih Kosong
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Ingin langsung mencoba mesin kasir dengan Data Contoh?
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                  Muat <strong>6 menu F&amp;B (Kopi &amp; Roti), stok awal gudang, modal kasir harian, dan 2 transaksi simulasi</strong> dalam 1 klik agar dashboard dan mesin kasir Anda langsung siap dipakai uji coba.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => setIsDismissSeedBanner(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-all cursor-pointer"
              >
                Nanti Saja
              </button>
              <button
                type="button"
                disabled={isSeedingSample}
                onClick={handleSeedSampleData}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-[#FF6B00] hover:from-amber-600 hover:to-[#e05e00] text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
              >
                {isSeedingSample ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Memuat Data...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>⚡ Muat Data Contoh (1 Klik)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Ringkasan Eksekutif Terpadu (Cross-Module KPI Summary) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#0093E5]" />
            Ringkasan Analitik Seluruh Modul Terdaftar
          </h2>
          <Button
            variant="outline"
            size="xs"
            onClick={fetchMetrics}
            isLoading={isLoadingMetrics}
            leftIcon={<RefreshCw className="w-3 h-3 text-[#0093E5]" />}
          >
            Refresh Analitik
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Omset Penjualan (DigiPoS) */}
          <StatCard
            title="Penjualan Kasir (POS)"
            value={formatRupiah(posMetrics.totalOmset)}
            subtext={hasPos ? `${posMetrics.totalOrders} Transaksi Berhasil` : 'Modul Belum Aktif'}
            icon={TrendingUp}
            iconBgColor="bg-emerald-500/10 border-emerald-500/20"
            iconTextColor="text-emerald-500"
          />

          {/* Card 2: Saldo Kas Operasional (CashDigi) */}
          <StatCard
            title="Saldo Kas Operasional"
            value={formatRupiah(cashMetrics?.currentBalance ?? 0)}
            subtext={
              hasCash
                ? `Net: ${formatRupiah(cashMetrics?.netCashFlow ?? 0)}`
                : 'Modul DigitaCash'
            }
            icon={Wallet}
            iconBgColor="bg-[#0093E5]/10 border-[#0093E5]/20"
            iconTextColor="text-[#0093E5]"
          />

          {/* Card 3: Valuasi Aset Stok (DigitaStock) */}
          <StatCard
            title="Valuasi Stok Barang"
            value={formatRupiah(stockMetrics?.stats?.totalAssetValue ?? 0)}
            subtext={
              hasStock
                ? `${stockMetrics?.stats?.totalItems ?? 0} SKU Total Persediaan`
                : 'Modul DigitaStock'
            }
            icon={Warehouse}
            iconBgColor="bg-purple-500/10 border-purple-500/20"
            iconTextColor="text-purple-500"
          />

          {/* Card 4: Pelanggan / Outlet Status */}
          <StatCard
            title="Cabang & Pelanggan"
            value={`${posMetrics.totalCustomers} Member`}
            subtext={`Cabang: ${activeOutlet?.name || 'Semua Cabang'}`}
            icon={Users}
            iconBgColor="bg-amber-500/10 border-amber-500/20"
            iconTextColor="text-amber-500"
          />
        </div>
      </div>

      {/* 3. Panel Analitik Rinci Per Modul (Detailed Module Breakdowns) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Breakdown 1: DigiPoS Terminal & Transaksi */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">DigitaPoS Kasir</h3>
                  <p className="text-[11px] text-slate-400">Analitik Penjualan Toko</p>
                </div>
              </div>
              <Badge variant={hasPos ? 'success' : 'neutral'} size="sm">
                {hasPos ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Total Omset Kasir:</span>
                <span className="font-bold text-slate-900 dark:text-white">{formatRupiah(posMetrics.totalOmset)}</span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Jumlah Transaksi:</span>
                <span className="font-bold text-slate-900 dark:text-white">{posMetrics.totalOrders} Struk</span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Rata-rata Transaksi (AOV):</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatRupiah(posMetrics.totalOrders > 0 ? Math.round(posMetrics.totalOmset / posMetrics.totalOrders) : 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Katalog Menu Kasir:</span>
                <span className="font-bold text-slate-900 dark:text-white">{posMetrics.totalProducts} Produk</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <Link href="/digipos/terminal" className="flex-1">
              <Button variant="primary" size="xs" className="w-full text-xs">
                Buka Layar Kasir
              </Button>
            </Link>
            <Link href="/digipos">
              <Button variant="outline" size="xs" className="text-xs">
                Dashboard POS
              </Button>
            </Link>
          </div>
        </Card>

        {/* Breakdown 2: DigitaCash Buku Kas & Uang Masuk/Keluar */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center font-bold">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">DigitaCash Keuangan</h3>
                  <p className="text-[11px] text-slate-400">Arus Kas Masuk & Keluar</p>
                </div>
              </div>
              <Badge variant={hasCash ? 'info' : 'neutral'} size="sm">
                {hasCash ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500 flex items-center gap-1">
                  <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-500" /> Uang Masuk (Hari Ini):
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(cashMetrics?.todayIn ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" /> Uang Keluar (Hari Ini):
                </span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {formatRupiah(cashMetrics?.todayOut ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Uang Masuk (Bulan Ini):</span>
                <span className="font-bold text-slate-900 dark:text-white">{formatRupiah(cashMetrics?.monthIn ?? 0)}</span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Saldo Kas Bersih:</span>
                <span className="font-bold text-[#0093E5]">{formatRupiah(cashMetrics?.currentBalance ?? 0)}</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <Link href="/cashdigi?type=IN" className="flex-1">
              <Button variant="outline" size="xs" className="w-full text-xs text-emerald-600 border-emerald-500/30 hover:bg-emerald-50">
                + Uang Masuk
              </Button>
            </Link>
            <Link href="/cashdigi?type=OUT" className="flex-1">
              <Button variant="outline" size="xs" className="w-full text-xs text-rose-600 border-rose-500/30 hover:bg-rose-50">
                - Uang Keluar
              </Button>
            </Link>
          </div>
        </Card>

        {/* Breakdown 3: DigitaStock Persediaan & Mutasi */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
                  <Warehouse className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">DigitaStock Gudang</h3>
                  <p className="text-[11px] text-slate-400">Status Persediaan & Logistik</p>
                </div>
              </div>
              <Badge variant={hasStock ? 'warning' : 'neutral'} size="sm">
                {hasStock ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Total Valuasi Aset Stok:</span>
                <span className="font-bold text-purple-600 dark:text-purple-400">
                  {formatRupiah(stockMetrics?.stats?.totalAssetValue ?? 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Stok Berstatus Aman:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {stockMetrics?.stats?.safeStockItems ?? 0} Item
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-amber-500" /> Stok Menipis:
                </span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {stockMetrics?.stats?.lowStockItems ?? 0} Item
                </span>
              </div>
              <div className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900">
                <span className="text-slate-500">Stok Habis / Kosong:</span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  {stockMetrics?.stats?.outOfStockItems ?? 0} Item
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <Link href="/digistock?tab=TRANSFERS" className="flex-1">
              <Button variant="outline" size="xs" className="w-full text-xs">
                Transfer Cabang
              </Button>
            </Link>
            <Link href="/digistock?tab=PURCHASE_ORDERS" className="flex-1">
              <Button variant="outline" size="xs" className="w-full text-xs">
                Pengadaan PO
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* 4. Aksi Cepat Paling Sering Digunakan */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FF6B00]" />
            Aksi Cepat Paling Sering Digunakan
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
            Klik tombol untuk langsung menuju fitur operasional
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Action 1: Mesin Kasir POS */}
          {hasPos && (
            <Link
              href="/digipos/terminal"
              className="group relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-black text-lg tracking-tight">Buka Mesin Kasir</h3>
                <p className="text-xs text-emerald-100 leading-snug">
                  Mulai layani transaksi pembeli, cetak struk, & QRIS.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Masuk Layar Kasir</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}

          {/* Action 2: Buku Kas CashDigi */}
          {hasCash && (
            <Link
              href="/cashdigi"
              className="group relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#00507C] to-[#0093E5] text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-black text-lg tracking-tight">Buku Kas & Uang</h3>
                <p className="text-xs text-blue-100 leading-snug">
                  Catat pengeluaran belanja harian & cek keuntungan.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Buka Buku Kas</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}

          {/* Action 3: Stok Barang */}
          {hasStock && (
            <Link
              href="/digistock"
              className="group relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-800 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Warehouse className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-black text-lg tracking-tight">Cek Stok Barang</h3>
                <p className="text-xs text-purple-100 leading-snug">
                  Pantau sisa barang toko & mutasi stok antar cabang.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Kelola Gudang</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}

          {/* Action 4: Manajemen Tim (formerly Karyawan & Kasir) */}
          {(user.role === 'OWNER' || user.role === 'ADMIN') && (
            <Link
              href="/team"
              className="group relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#FF6B00] to-amber-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-black text-lg tracking-tight">Manajemen Tim</h3>
                <p className="text-xs text-amber-100 leading-snug">
                  Kelola hak akses staf, kasir operasional, & izin cabang.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Kelola Tim Staf</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}
        </div>
      </div>

      {/* 5. Daftar Katalog Seluruh Modul DigitaSuite */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Daftar Modul Aplikasi DigitaSuite Anda
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Semua modul saling terhubung otomatis: transaksi kasir langsung mencatat buku kas dan memotong stok barang secara real-time.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {catalogModules.filter((mod) => {
            if (mod.code === 'DIGIPAY') {
              const isDevelop = !isProduction && (
                process.env.NEXT_PUBLIC_APP_ENV === 'development' ||
                (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
              );
              return isDevelop;
            }
            return true;
          }).map((mod) => {
            const isComingSoon = !mod.isAvailable || mod.badge === 'SEGERA HADIR' || ['DIGICRM', 'DIGITAX', 'DIGIHR'].includes(mod.code);
            const isSubscribed = Boolean(activeModules.includes(mod.code)) && !isComingSoon;
            const isAllowedRole = user?.role === 'OWNER' || Boolean(mod.allowedRoles?.includes(user?.role || ''));

            return (
              <Card
                key={mod.code}
                className={`p-6 flex flex-col justify-between space-y-5 transition-all ${
                  isSubscribed
                    ? 'border-slate-200 dark:border-slate-800 hover:border-[#0093E5] shadow-sm'
                    : isComingSoon
                    ? 'opacity-80 bg-slate-50/60 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-slate-800'
                    : 'opacity-70 bg-slate-50/50 dark:bg-slate-900/40'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs px-2.5 py-1 rounded-lg bg-[#00507C]/10 text-[#00507C] dark:bg-[#0093E5]/20 dark:text-[#0093E5] font-mono">
                      {mod.code}
                    </span>
                    {isComingSoon ? (
                      <Badge variant="warning" size="sm" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 font-bold">
                        Segera Hadir
                      </Badge>
                    ) : isSubscribed ? (
                      <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                        Siap Digunakan
                      </Badge>
                    ) : (
                      <Badge variant="neutral" size="sm">
                        Belum Diaktifkan
                      </Badge>
                    )}
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{mod.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  {!isAllowedRole ? (
                    <span className="text-xs text-rose-500 font-medium flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" /> Khusus Akun {(mod.allowedRoles || []).join(', ')}
                    </span>
                  ) : isComingSoon ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toast.info(`Modul ${mod.name} sedang dalam tahap pengembangan.`)}
                      className="w-full text-xs opacity-75 bg-slate-100/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed"
                    >
                      Segera Hadir
                    </Button>
                  ) : isSubscribed ? (
                    <Link href={mod.href} className="w-full">
                      <Button variant="secondary" size="sm" className="w-full text-xs justify-between" rightIcon={<ArrowRight className="w-4 h-4" />}>
                        Buka {mod.name}
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/subscriptions" className="w-full">
                      <Button variant="outline" size="sm" className="w-full text-xs">
                        Aktifkan di Store
                      </Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* 6. Kotak Bantuan WhatsApp CS Resmi DigitaSuite */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900/90 via-slate-900 to-[#00507C] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg border border-emerald-500/30">
        <div className="space-y-1 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-500/30">
            <MessageCircle className="w-3.5 h-3.5" />
            Layanan Pelanggan 24/7
          </div>
          <h3 className="font-bold text-lg text-white">Butuh Bantuan Menggunakan DigitaSuite?</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Jika ada kendala saat transaksi, printer bluetooth tidak terhubung, atau ingin bertanya cara pakai fitur, tim kami siap membantu Anda kapan saja.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link href="/support">
            <Button variant="outline" size="sm" className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs">
              Pusat Panduan
            </Button>
          </Link>
          <a
            href="https://wa.me/6281234567890?text=Halo%20DigitaSuite%2C%20saya%20butuh%20bantuan%20untuk%20toko%20saya"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button
              variant="primary"
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md"
              leftIcon={<MessageCircle className="w-4 h-4" />}
            >
              Chat WhatsApp CS
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
