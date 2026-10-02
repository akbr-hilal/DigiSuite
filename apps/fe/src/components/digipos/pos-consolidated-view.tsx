'use client';

import { useState } from 'react';
import {
  Building,
  Store,
  Clock,
  TrendingUp,
  ShoppingBag,
  Users,
  Award,
  ArrowUpRight,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Sparkles,
  CreditCard,
  QrCode,
  Layers,
  Receipt,
  Tag,
  DollarSign,
  Package,
  ChevronRight,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { PosConsolidatedOverview } from '@/services/api/digipos-api';

interface PosConsolidatedViewProps {
  data: PosConsolidatedOverview | null;
  isLoading: boolean;
  outlets: any[];
  onSelectOutlet: (outlet: any) => void;
  onRefresh: () => void;
}

export function PosConsolidatedView({
  data,
  isLoading,
  outlets,
  onSelectOutlet,
  onRefresh,
}: PosConsolidatedViewProps) {
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [searchOrder, setSearchOrder] = useState('');

  const summary = data?.summary || {
    totalOutlets: outlets.length,
    activeShiftsCount: 0,
    totalTenantRevenue: 0,
    totalTenantOrders: 0,
  };

  const avgBasket =
    summary.totalTenantOrders > 0
      ? Math.round(summary.totalTenantRevenue / summary.totalTenantOrders)
      : 0;

  const maxSoldQty = Math.max(
    ...(data?.topProducts?.map((p) => p.totalSold) || [1]),
    1
  );

  const filteredOrders = (data?.recentOrders || []).filter((ord) => {
    if (!searchOrder) return true;
    const q = searchOrder.toLowerCase();
    return (
      ord.orderNumber?.toLowerCase().includes(q) ||
      ord.customerName?.toLowerCase().includes(q) ||
      ord.outletName?.toLowerCase().includes(q) ||
      ord.cashierName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4 sm:space-y-6 w-full min-w-0 max-w-full overflow-hidden">
      {/* 1. GUIDANCE BANNER: CONSOLIDATED MODE ACTIVE */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-sky-50 via-slate-50 to-blue-50 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/40 p-3.5 sm:p-6 border border-[#0093E5]/25 dark:border-[#0093E5]/30 shadow-sm w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 min-w-0">
          <div className="flex items-start gap-3 sm:gap-3.5 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#0093E5]/10 border border-[#0093E5]/20 flex items-center justify-center text-[#0093E5] shrink-0 mt-0.5">
              <Building className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white">
                  Command Center Kasir: Mode Konsolidasi Multi-Cabang
                </h2>
                <Badge variant="info" className="text-[10px] shrink-0">
                  Semua Cabang
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                Menampilkan performa live seluruh cabang usaha. Untuk membuka layar mesin kasir atau laci kasir, silakan pilih salah satu cabang aktif di bawah:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              isLoading={isLoading}
              className="bg-white dark:bg-slate-900 text-xs font-semibold shadow-xs hover:border-[#0093E5]"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Segarkan Data
            </Button>
          </div>
        </div>

        {/* Quick Outlet Selector Chips */}
        <div className="mt-3.5 pt-3.5 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1 mr-1 shrink-0">
            <Store className="w-3.5 h-3.5 text-[#0093E5]" /> Pilih Cabang:
          </span>
          {outlets.map((otl) => {
            const shiftInfo = data?.activeShifts?.find((s) => s.outletId === otl.id);
            const isShiftOpen = shiftInfo?.hasActiveShift;

            return (
              <button
                key={otl.id}
                onClick={() => onSelectOutlet(otl)}
                className="group flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800/80 hover:bg-[#0093E5] hover:text-white dark:hover:bg-[#0093E5] border border-slate-200 dark:border-slate-700 hover:border-[#0093E5] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all duration-150 cursor-pointer shadow-xs max-w-full"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isShiftOpen ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span className="truncate max-w-[120px] sm:max-w-none">{otl.name}</span>
                {otl.isMain && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 group-hover:bg-white/20 group-hover:text-white font-mono font-bold shrink-0">
                    Pusat
                  </span>
                )}
                <ArrowUpRight className="w-3 h-3 opacity-50 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. KPI SUMMARY METRICS (4 CARDS) - 2 Kolom di Mobile, 4 di Desktop */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full min-w-0">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 w-full min-w-0">
          <StatCard
            title="Total Penjualan Semua Cabang"
            value={`Rp ${Number(summary.totalTenantRevenue || 0).toLocaleString('id-ID')}`}
            icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
            subtext={`Akumulasi ${summary.totalOutlets || outlets.length} cabang aktif`}
          />

          <StatCard
            title="Total Transaksi Kasir"
            value={`${Number(summary.totalTenantOrders || 0).toLocaleString('id-ID')} Trx`}
            icon={<Receipt className="w-5 h-5 text-[#0093E5]" />}
            subtext="Pesanan selesai di kasir"
          />

          <StatCard
            title="Total Katalog Produk"
            value={`${Number(summary.totalProducts || 0).toLocaleString('id-ID')} Item`}
            icon={<Package className="w-5 h-5 text-amber-500" />}
            subtext="Katalog aktif tenant"
          />

          <StatCard
            title="Total Pelanggan Terdaftar"
            value={`${Number(summary.totalCustomers || 0).toLocaleString('id-ID')} Orang`}
            icon={<Users className="w-5 h-5 text-purple-500" />}
            subtext="Basis data pelanggan"
          />
        </div>
      )}

      {/* 3. TWO-COLUMN ANALYTICS: BEST SELLERS & TOP CUSTOMERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 w-full min-w-0">
        {/* Left: Top Products (Paling Laku) */}
        <Card className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5 w-full min-w-0 overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Produk Paling Laku (Top 10)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono shrink-0">Semua Cabang</span>
          </div>

          {isLoading ? (
            <div className="space-y-3 py-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (data?.topProducts || []).length > 0 ? (
            <div className="space-y-2.5">
              {data!.topProducts.map((prod, idx) => {
                const percentage = Math.round((prod.totalSold / maxSoldQty) * 100);

                return (
                  <div
                    key={prod.productId || idx}
                    className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-1.5 w-full min-w-0 overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2 text-xs min-w-0">
                      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white min-w-0 flex-1">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono shrink-0 ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-900 shadow-xs'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-800'
                              : idx === 2
                              ? 'bg-amber-700/60 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate">{prod.productName}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-xs text-[#0093E5]">
                          Rp {Number(prod.totalRevenue).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                    {/* Visual Progress Bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-[#0093E5] h-full rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                        <span>{prod.totalSold} Terjual</span>
                        <span>{percentage}% dari produk teratas</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 italic">
              Belum ada riwayat penjualan produk yang tercatat.
            </div>
          )}
        </Card>

        {/* Right: Top Customers (Sering Belanja) */}
        <Card className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5 w-full min-w-0 overflow-hidden">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Pelanggan Paling Loyal (Top 10)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono shrink-0">Frekuensi Kunjungan</span>
          </div>

          {isLoading ? (
            <div className="space-y-3 py-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (data?.topCustomers || []).length > 0 ? (
            <div className="space-y-2.5">
              {data!.topCustomers.map((cust, idx) => (
                <div
                  key={cust.customerId || idx}
                  className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs w-full min-w-0 overflow-hidden"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-900 shadow-xs'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                          ? 'bg-amber-700/60 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{cust.customerName}</span>
                        {idx === 0 && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 font-mono font-bold shrink-0">
                            Top VIP
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 truncate block">
                        {cust.orderCount} transaksi di kasir
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-black text-xs text-emerald-600 dark:text-emerald-400">
                      Rp {Number(cust.totalSpent).toLocaleString('id-ID')}
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono">Total Akumulasi</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 italic">
              Belum ada data pelanggan terdaftar dengan transaksi berulang.
            </div>
          )}
        </Card>
      </div>

      {/* 4. SALES BREAKDOWN BY OUTLET */}
      <Card className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4 w-full min-w-0 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Store className="w-4 h-4 text-[#0093E5] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Rekapitulasi Penjualan per Cabang Toko
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono shrink-0">Performa Komparasi</span>
        </div>

        {/* 4a. Mobile Card View (< md): Bebas Horizontal Scroll Luas */}
        <div className="md:hidden space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : (data?.salesByOutlet || []).map((outlet) => {
            const totalRev = summary.totalTenantRevenue || 1;
            const sharePercent = Math.round((outlet.totalRevenue / totalRev) * 100);
            const outletMatch = outlets.find((o) => o.id === outlet.outletId);
            const shiftInfo = data?.activeShifts?.find((s) => s.outletId === outlet.outletId);

            return (
              <div
                key={outlet.outletId}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 w-full min-w-0 overflow-hidden"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                      {outlet.outletName}
                    </span>
                    {outlet.isMain && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 font-mono font-bold shrink-0">
                        Pusat
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-1.5 py-0.5 rounded shrink-0">
                    {outlet.outletCode}
                  </span>
                </div>

                <div className="flex items-center justify-between min-w-0">
                  <span className="text-[11px] text-slate-400 shrink-0">Status Shift:</span>
                  {shiftInfo?.hasActiveShift ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 truncate ml-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span className="truncate">Shift: {shiftInfo.cashierName}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400 shrink-0">Tutup</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Total Omset</span>
                    <span className="font-mono font-black text-sm text-[#0093E5]">
                      Rp {Number(outlet.totalRevenue).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">Transaksi</span>
                    <span className="font-mono font-bold text-xs text-slate-700 dark:text-slate-300">
                      {outlet.orderCount} trx
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>Kontribusi Omset</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{sharePercent}%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#0093E5] h-full rounded-full"
                      style={{ width: `${sharePercent}%` }}
                    />
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs font-bold hover:border-[#0093E5]"
                  onClick={() => {
                    if (outletMatch) onSelectOutlet(outletMatch);
                  }}
                  rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
                >
                  Pilih Cabang Ini
                </Button>
              </div>
            );
          })}
        </div>

        {/* 4b. Desktop Table View (>= md) */}
        <div className="hidden md:block w-full overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Cabang</TableHead>
                <TableHead>Kode</TableHead>
                <TableHead>Status Shift Kasir</TableHead>
                <TableHead className="text-right">Total Transaksi</TableHead>
                <TableHead className="text-right">Total Omset</TableHead>
                <TableHead className="text-right">Rata-rata Belanja</TableHead>
                <TableHead className="text-right">Kontribusi Omset</TableHead>
                <TableHead className="text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(3)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={8} className="py-4">
                      <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </TableCell>
                  </TableRow>
                ))
              ) : (data?.salesByOutlet || []).map((outlet) => {
                const totalRev = summary.totalTenantRevenue || 1;
                const sharePercent = Math.round((outlet.totalRevenue / totalRev) * 100);
                const outletMatch = outlets.find((o) => o.id === outlet.outletId);
                const shiftInfo = data?.activeShifts?.find((s) => s.outletId === outlet.outletId);

                return (
                  <TableRow key={outlet.outletId}>
                    <TableCell className="font-semibold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        {outlet.outletName}
                        {outlet.isMain && (
                          <Badge variant="info" className="text-[10px]">
                            Pusat
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {outlet.outletCode}
                    </TableCell>
                    <TableCell>
                      {shiftInfo?.hasActiveShift ? (
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                            Shift Aktif: {shiftInfo.cashierName}
                          </Badge>
                        </div>
                      ) : (
                        <Badge variant="neutral" size="sm" className="text-slate-400 bg-slate-100 dark:bg-slate-800">
                          Tutup
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {outlet.orderCount} trx
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-[#0093E5]">
                      Rp {Number(outlet.totalRevenue).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      Rp {Number(outlet.avgBasket).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-mono text-xs font-bold">{sharePercent}%</span>
                        <div className="w-16 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#0093E5] h-full rounded-full"
                            style={{ width: `${sharePercent}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant={shiftInfo?.hasActiveShift ? 'primary' : 'outline'}
                        size="xs"
                        className="text-xs"
                        onClick={() => {
                          if (outletMatch) onSelectOutlet(outletMatch);
                        }}
                        rightIcon={<ArrowUpRight className="w-3 h-3" />}
                      >
                        Pilih Cabang
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* 5. CONSOLIDATED SALES ORDER HISTORY WITH DETAILS */}
      <Card className="p-3.5 sm:p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4 w-full min-w-0 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Receipt className="w-4 h-4 text-[#0093E5] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Riwayat Transaksi Penjualan Lintas Cabang (20 Terakhir)
            </h3>
          </div>

          <div className="relative w-full sm:w-64 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari no struk, kasir, outlet..."
              value={searchOrder}
              onChange={(e) => setSearchOrder(e.target.value)}
              className="w-full pl-9 pr-3 py-2 sm:py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0093E5]"
            />
          </div>
        </div>

        {/* 5a. Mobile Card View (< sm) - Anti Overflow & Rapi */}
        <div className="sm:hidden space-y-2.5 w-full min-w-0">
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : filteredOrders.length > 0 ? (
            filteredOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2 w-full min-w-0 overflow-hidden"
              >
                {/* Baris 1: No. Struk & Status Bayar */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="font-mono font-bold text-xs text-[#0093E5] truncate min-w-0 flex-1">
                    {ord.orderNumber}
                  </span>
                  {ord.orderStatus === 'VOID' ? (
                    <Badge variant="danger" size="sm" className="shrink-0 text-[10px]">
                      VOID
                    </Badge>
                  ) : (
                    <Badge variant="success" size="sm" className="shrink-0 text-[10px]">
                      PAID
                    </Badge>
                  )}
                </div>

                {/* Baris 2: Nama Cabang Toko */}
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 min-w-0">
                  <Store className="w-3.5 h-3.5 text-[#0093E5] shrink-0" />
                  <span className="truncate font-medium">{ord.outletName || 'Cabang'}</span>
                </div>

                {/* Baris 3: Total Transaksi & Metode Bayar */}
                <div className="flex items-baseline justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60 min-w-0">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] text-slate-400 block font-medium">Total Transaksi</span>
                    <span className="text-sm font-black font-mono text-slate-900 dark:text-white truncate block">
                      Rp {Number(ord.totalAmount).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <Badge variant="info" className="text-[10px] shrink-0">
                    {ord.paymentMethod || 'CASH'}
                  </Badge>
                </div>

                {/* Baris 4: Kasir & Tombol Detail */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-500 min-w-0">
                  <span className="truncate flex-1 min-w-0 pr-2">
                    Kasir: <strong className="text-slate-700 dark:text-slate-300 font-semibold">{ord.cashierName || ord.createdByName || 'Kasir'}</strong>
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    className="shrink-0 text-xs font-semibold hover:border-[#0093E5]"
                    onClick={() => setSelectedOrder(ord)}
                    leftIcon={<Eye className="w-3 h-3 text-[#0093E5]" />}
                  >
                    Detail
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-6 text-center text-xs text-slate-400 italic font-mono">
              Tidak ada transaksi pesanan yang sesuai.
            </div>
          )}
        </div>

        {/* 5b. Desktop Table View (>= sm) */}
        <div className="hidden sm:block w-full overflow-x-auto">
          {filteredOrders.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Struk</TableHead>
                  <TableHead>Cabang</TableHead>
                  <TableHead>Kasir</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead className="text-right">Total Transaksi</TableHead>
                  <TableHead>Metode Bayar</TableHead>
                  <TableHead className="text-center">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  [...Array(4)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={8} className="py-4">
                        <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : filteredOrders.map((ord) => (
                  <TableRow key={ord.id}>
                    <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {ord.orderNumber}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      <span className="flex items-center gap-1.5">
                        <Store className="w-3 h-3 text-[#0093E5]" />
                        {ord.outletName || 'Cabang'}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                      {ord.cashierName || ord.createdByName || 'Kasir'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                      {ord.customerName || 'Pelanggan Umum'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {new Date(ord.createdAt).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-[#0093E5]">
                      Rp {Number(ord.totalAmount).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          ord.paymentMethod === 'QRIS'
                            ? 'info'
                            : ord.paymentMethod === 'DEBT'
                            ? 'warning'
                            : 'success'
                        }
                        className="text-[10px]"
                      >
                        {ord.paymentMethod}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setSelectedOrder(ord)}
                        leftIcon={<Eye className="w-3.5 h-3.5 text-[#0093E5]" />}
                      >
                        Detail
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 italic font-mono">
              Tidak ada transaksi pesanan yang sesuai dengan filter pencarian.
            </div>
          )}
        </div>
      </Card>

      {/* 7. ORDER DETAIL MODAL */}
      <Modal
        isOpen={!!selectedOrder}
        onClose={() => setSelectedOrder(null)}
        title="Rincian Struk & Detail Transaksi Penjualan"
        size="md"
      >
        {selectedOrder && (
          <div className="space-y-4">
            {/* Header info */}
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Order / Struk:</span>
                <strong className="font-mono font-bold text-slate-900 dark:text-white">
                  {selectedOrder.orderNumber}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cabang / Outlet:</span>
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {selectedOrder.outletName}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kasir:</span>
                <span className="text-slate-900 dark:text-white">
                  {selectedOrder.cashierName || selectedOrder.createdByName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pelanggan:</span>
                <span className="text-slate-900 dark:text-white">
                  {selectedOrder.customerName || 'Pelanggan Umum'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waktu Transaksi:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {new Date(selectedOrder.createdAt).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Pembayaran:</span>
                <Badge variant="info" className="text-[10px]">
                  {selectedOrder.paymentMethod}
                </Badge>
              </div>
            </div>

            {/* Items table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Item Produk yang Dipesan:
              </h4>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produk</TableHead>
                      <TableHead className="text-center">Qty</TableHead>
                      <TableHead className="text-right">Harga</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(selectedOrder.items || []).map((item: any, i: number) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs font-medium">
                          {item.productName}
                        </TableCell>
                        <TableCell className="text-xs text-center font-mono font-bold">
                          {item.quantity}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono">
                          Rp {Number(item.price).toLocaleString('id-ID')}
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono font-bold">
                          Rp {Number(item.subtotal || item.price * item.quantity).toLocaleString('id-ID')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Calculations Breakdown */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal:</span>
                <span>Rp {Number(selectedOrder.subtotal || 0).toLocaleString('id-ID')}</span>
              </div>
              {Number(selectedOrder.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Diskon Promo:</span>
                  <span>- Rp {Number(selectedOrder.discountAmount).toLocaleString('id-ID')}</span>
                </div>
              )}
              {Number(selectedOrder.taxAmount) > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Pajak (PB1/PPN):</span>
                  <span>+ Rp {Number(selectedOrder.taxAmount).toLocaleString('id-ID')}</span>
                </div>
              )}
              {Number(selectedOrder.serviceChargeAmount) > 0 && (
                <div className="flex justify-between text-slate-500">
                  <span>Service Charge:</span>
                  <span>+ Rp {Number(selectedOrder.serviceChargeAmount).toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t font-bold text-sm text-[#0093E5]">
                <span>Total Belanja:</span>
                <span>Rp {Number(selectedOrder.totalAmount || 0).toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
