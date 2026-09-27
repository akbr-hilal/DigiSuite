'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi } from '@/services/api/digipos-api';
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
  Coffee,
  RefreshCw,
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

  const [greeting, setGreeting] = useState('Selamat Datang');
  const [catalogModules, setCatalogModules] = useState(DIGI_SUITE_MODULES);
  const [isSeedingSample, setIsSeedingSample] = useState(false);
  const [isDismissSeedBanner, setIsDismissSeedBanner] = useState(false);

  useEffect(() => {
    let isMounted = true;
    moduleCatalogApi.getActiveModules()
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

    // Fetch POS summary if outlet is selected
    fetchMetrics();
  }, [activeOutlet]);

  const fetchMetrics = () => {
    if (activeOutlet?.id) {
      digiPosApi
        .getDashboard(activeOutlet.id)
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
        .catch(() => {});
    }
  };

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
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight">
            {greeting}, <span className="text-[#FF9446]">{user.name}</span>! 👋
          </h1>
          <p className="text-slate-100 text-sm max-w-2xl leading-relaxed">
            Semua urusan kasir, pencatatan kas, dan stok barang toko Anda siap dikelola dengan mudah dalam satu aplikasi.
          </p>
        </div>
      </div>

      {/* 1.5. Onboarding Sample Data Banner (When Store Has 0 Products) */}
      {(user.role === 'OWNER' || user.role === 'ADMIN') && posMetrics.totalProducts === 0 && !isDismissSeedBanner && (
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

      {/* 2. Tombol Pintasan Aksi Utama (Quick Action Buttons) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#FF6B00]" />
            Aksi Cepat Paling Sering Digunakan
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
            Klik salah satu tombol untuk langsung bekerja
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Action 1: Mesin Kasir POS */}
          {user.activeModules?.includes('DIGIPOS') && (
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
          {user.activeModules?.includes('CASHDIGI') && (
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
          {user.activeModules?.includes('DIGISTOCK') && (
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
                  Pantau sisa barang toko & peringatan stok menipis.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Kelola Gudang</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}

          {/* Action 4: Kelola Tim */}
          {(user.role === 'OWNER' || user.role === 'ADMIN') && (
            <Link
              href="/team"
              className="group relative overflow-hidden p-5 rounded-2xl bg-gradient-to-br from-[#FF6B00] to-amber-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-black text-lg tracking-tight">Karyawan & Kasir</h3>
                <p className="text-xs text-amber-100 leading-snug">
                  Tambah staf toko baru & atur izin akses kasir.
                </p>
              </div>
              <div className="pt-4 flex items-center gap-1 text-xs font-bold text-white group-hover:underline">
                <span>Kelola Staf</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          )}
        </div>
      </div>

      {/* 3. Ringkasan Bisnis Hari Ini (Live KPI Cards) */}
      <div className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
          Ringkasan Toko Anda
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Penjualan di Kasir (POS)"
            value={`Rp ${posMetrics.totalOmset.toLocaleString('id-ID')}`}
            subtext={`${posMetrics.totalOrders} Transaksi Sukses`}
            icon={TrendingUp}
            iconBgColor="bg-emerald-500/10 border-emerald-500/20"
            iconTextColor="text-emerald-500"
          />

          <StatCard
            title="Total Produk Dagangan"
            value={`${posMetrics.totalProducts} Produk`}
            subtext="Tersedia di Menu Kasir"
            icon={ShoppingBag}
            iconBgColor="bg-[#0093E5]/10 border-[#0093E5]/20"
            iconTextColor="text-[#0093E5]"
          />

          <StatCard
            title="Pelanggan Terdaftar"
            value={`${posMetrics.totalCustomers} Orang`}
            subtext="Database Kontak Member"
            icon={Users}
            iconBgColor="bg-purple-500/10 border-purple-500/20"
            iconTextColor="text-purple-500"
          />

          <StatCard
            title="Cabang Toko Aktif"
            value={activeOutlet?.name || 'Cabang Utama'}
            subtext="Status: Operasional Buka"
            icon={Building}
            iconBgColor="bg-amber-500/10 border-amber-500/20"
            iconTextColor="text-amber-500"
          />
        </div>
      </div>

      {/* 4. Panduan Memulai 3 Langkah Mudah untuk Pemula (Onboarding Steps) */}
      <Card className="p-6 bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Panduan 3 Langkah Memulai Usaha di DigiSuite
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ikuti langkah sederhana ini untuk mempersiapkan toko Anda hingga siap berjualan.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 self-start sm:self-auto">
            Mudah & Praktis
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#0093E5] bg-[#0093E5]/10 px-2 py-0.5 rounded">
                  LANGKAH 1
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">Lengkapi Data Usaha</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Pastikan nama usaha, alamat cabang, dan nomor kontak toko sudah terisi dengan benar.
              </p>
            </div>
            <Link href="/tenant-settings">
              <Button variant="outline" size="sm" className="w-full text-xs">
                Atur Profil Toko
              </Button>
            </Link>
          </div>

          {/* Step 2 */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#FF6B00] bg-[#FF6B00]/10 px-2 py-0.5 rounded">
                  LANGKAH 2
                </span>
                <PlusCircle className="w-4 h-4 text-[#FF6B00]" />
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">Masukkan Produk / Menu</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Tambahkan barang yang Anda jual lengkap dengan harga jual dan jumlah stok awal.
              </p>
            </div>
            <Link href="/digipos/products">
              <Button variant="outline" size="sm" className="w-full text-xs">
                Tambah Produk Baru
              </Button>
            </Link>
          </div>

          {/* Step 3 */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded">
                  LANGKAH 3
                </span>
                <ShoppingBag className="w-4 h-4 text-emerald-500" />
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">Mulai Transaksi di Kasir</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Buka mesin kasir POS, pilih produk yang dibeli pelanggan, dan selesaikan pembayaran.
              </p>
            </div>
            <Link href="/digipos/terminal">
              <Button variant="primary" size="sm" className="w-full text-xs">
                Buka Mesin Kasir
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 5. Daftar Modul DigiSuite (Penjelasan Sederhana & Ramah) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Daftar Modul Aplikasi DigiSuite Anda
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Semua modul saling terhubung otomatis: penjualan kasir langsung mencatat keuangan dan memotong stok barang.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {catalogModules.map((mod) => {
            const isSubscribed = user.activeModules.includes(mod.code);
            const isAllowedRole = user.role === 'OWNER' || mod.allowedRoles.includes(user.role);

            return (
              <Card
                key={mod.code}
                className={`p-6 flex flex-col justify-between space-y-5 transition-all ${
                  isSubscribed
                    ? 'border-slate-200 dark:border-slate-800 hover:border-[#0093E5] shadow-sm'
                    : 'opacity-70 bg-slate-50/50 dark:bg-slate-900/40'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs px-2.5 py-1 rounded-lg bg-[#00507C]/10 text-[#00507C] dark:bg-[#0093E5]/20 dark:text-[#0093E5] font-mono">
                      {mod.code}
                    </span>
                    {isSubscribed ? (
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
                      <Shield className="w-3.5 h-3.5" /> Khusus Akun {mod.allowedRoles.join(', ')}
                    </span>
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

      {/* 6. Kotak Bantuan WhatsApp CS Resmi DigiSuite */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900/90 via-slate-900 to-[#00507C] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg border border-emerald-500/30">
        <div className="space-y-1 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-500/30">
            <MessageCircle className="w-3.5 h-3.5" />
            Layanan Pelanggan 24/7
          </div>
          <h3 className="font-bold text-lg text-white">Butuh Bantuan Menggunakan DigiSuite?</h3>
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
            href="https://wa.me/6281234567890?text=Halo%20DigiSuite%2C%20saya%20butuh%20bantuan%20untuk%20toko%20saya"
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
