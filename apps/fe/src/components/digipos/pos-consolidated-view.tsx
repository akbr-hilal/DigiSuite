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
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
    <div className="space-y-6">
      {/* 1. GUIDANCE BANNER: CONSOLIDATED MODE ACTIVE */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 p-5 border border-blue-500/30 shadow-lg text-white">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#0093E5]/20 border border-[#0093E5]/40 flex items-center justify-center text-[#0093E5] shrink-0 mt-0.5">
              <Building className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">
                  Command Center Kasir: Mode Konsolidasi Multi-Cabang
                </h2>
                <Badge variant="info" className="bg-[#0093E5]/20 text-[#0093E5] border-[#0093E5]/40 text-[10px]">
                  Semua Cabang
                </Badge>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Anda sedang melihat metrik performa langsung (*live*) dari seluruh cabang toko. Transaksi kasir fisik
                memerlukan pengikatan mesin ke cabang tertentu. Silakan pilih salah satu cabang di bawah ini untuk mulai bertransaksi:
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              isLoading={isLoading}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Segarkan Data
            </Button>
          </div>
        </div>

        {/* Quick Outlet Selector Chips */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mr-1">
            <Store className="w-3.5 h-3.5 text-[#0093E5]" /> Pilih Cabang Kasir:
          </span>
          {outlets.map((otl) => {
            const shiftInfo = data?.activeShifts?.find((s) => s.outletId === otl.id);
            const isShiftOpen = shiftInfo?.hasActiveShift;

            return (
              <button
                key={otl.id}
                onClick={() => onSelectOutlet(otl)}
                className="group flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#0093E5] border border-white/15 hover:border-[#0093E5] text-xs font-medium transition-all duration-200"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isShiftOpen ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>{otl.name}</span>
                {otl.isMain && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-200">
                    Pusat
                  </span>
                )}
                <ArrowUpRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. KPI SUMMARY METRICS (4 CARDS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Uang Penjualan dari Semua Cabang */}
        <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Penjualan Semua Cabang
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              Rp {Number(summary.totalTenantRevenue || 0).toLocaleString('id-ID')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Akumulasi omset dari {summary.totalOutlets || outlets.length} cabang aktif
            </p>
          </div>
        </Card>

        {/* Card 2: Total Transaksi dari Semua Cabang */}
        <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Transaksi Semua Cabang
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-[#0093E5] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
              {Number(summary.totalTenantOrders || 0).toLocaleString('id-ID')} Transaksi
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Pesanan selesai diproses di mesin kasir
            </p>
          </div>
        </Card>

        {/* Card 3: Total Katalog Product */}
        <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Katalog Produk
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
              {Number(summary.totalProducts || 0).toLocaleString('id-ID')} Produk
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Katalog SKU aktif terdaftar di sistem
            </p>
          </div>
        </Card>

        {/* Card 4: Total Pelanggan */}
        <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total Pelanggan
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
              {Number(summary.totalCustomers || 0).toLocaleString('id-ID')} Orang
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Pelanggan terdata di basis data tenant
            </p>
          </div>
        </Card>
      </div>

      {/* 4. TWO-COLUMN ANALYTICS: BEST SELLERS & TOP CUSTOMERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Top Products (Paling Laku) */}
        <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Produk Paling Laku (Top 10 Best Sellers)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Lintas Semua Cabang</span>
          </div>

          {(data?.topProducts || []).length > 0 ? (
            <div className="space-y-3">
              {data!.topProducts.map((prod, idx) => {
                const percentage = Math.round((prod.totalSold / maxSoldQty) * 100);

                return (
                  <div key={prod.productId || idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-900 shadow-sm'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-800'
                              : idx === 2
                              ? 'bg-amber-700/60 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate max-w-[200px] sm:max-w-xs">{prod.productName}</span>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <Badge variant="info" className="font-mono text-[11px] px-2 py-0.5">
                          {prod.totalSold} Terjual
                        </Badge>
                        <span className="font-mono font-bold text-[#0093E5]">
                          Rp {Number(prod.totalRevenue).toLocaleString('id-ID')}
                        </span>
                      </div>
                    </div>
                    {/* Visual Progress Bar */}
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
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
        <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pelanggan Paling Sering Belanja (Top Loyal Members)
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">Frekuensi Kunjungan</span>
          </div>

          {(data?.topCustomers || []).length > 0 ? (
            <div className="space-y-3">
              {data!.topCustomers.map((cust, idx) => (
                <div
                  key={cust.customerId || idx}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-900 shadow'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                          ? 'bg-amber-700/60 text-white'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {cust.customerName}
                        {idx === 0 && (
                          <span className="text-[10px] px-1.5 py-0 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 font-mono font-bold">
                            👑 Top VIP
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {cust.orderCount} kali berbelanja di kasir
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      Rp {Number(cust.totalSpent).toLocaleString('id-ID')}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">Total Akumulasi</span>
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

      {/* 5. SALES BREAKDOWN BY OUTLET */}
      <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-[#0093E5]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Rekapitulasi Penjualan per Cabang Toko
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">Performa Komparasi</span>
        </div>

        <div className="overflow-x-auto">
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
              {(data?.salesByOutlet || []).map((outlet) => {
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

      {/* 6. CONSOLIDATED SALES ORDER HISTORY WITH DETAILS */}
      <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#0093E5]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Riwayat Transaksi Penjualan Lintas Cabang (20 Terakhir)
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari no struk, kasir, outlet..."
              value={searchOrder}
              onChange={(e) => setSearchOrder(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0093E5]"
            />
          </div>
        </div>

        {filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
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
                {filteredOrders.map((ord) => (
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
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400 italic font-mono">
            Tidak ada transaksi pesanan yang sesuai dengan filter pencarian.
          </div>
        )}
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
