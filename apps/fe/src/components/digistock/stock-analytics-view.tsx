'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  Package,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  Search,
  Sparkles,
  RefreshCw,
  Building,
  Store,
  Layers,
  ArrowUpRight,
  Flame,
  Award,
  AlertCircle,
  HelpCircle,
  Calendar,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import {
  digiStockApi,
  ProductMovementResponse,
  PoDeliveryPerformanceResponse,
  ProductMovementItem,
  PoDeliveryItem,
} from '@/services/api/digistock-api';

interface StockAnalyticsViewProps {
  effectiveOutletId?: string;
  currentOutletName?: string;
}

export function StockAnalyticsView({
  effectiveOutletId,
  currentOutletName,
}: StockAnalyticsViewProps) {
  const [movementData, setMovementData] = useState<ProductMovementResponse | null>(null);
  const [poData, setPoData] = useState<PoDeliveryPerformanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sub-section filter for Product Movement
  const [productFilter, setProductFilter] = useState<
    'ALL' | 'FAST_MOVING' | 'SLOW_MOVING' | 'DEAD_STOCK'
  >('ALL');
  const [searchProduct, setSearchProduct] = useState('');

  // Sub-section filter for PO SLA
  const [poFilter, setPoFilter] = useState<'ALL' | 'ON_TIME' | 'LATE' | 'OVERDUE' | 'ON_SCHEDULE'>(
    'ALL'
  );
  const [searchPo, setSearchPo] = useState('');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [movements, pos] = await Promise.all([
        digiStockApi.getProductMovement(effectiveOutletId).catch(() => null),
        digiStockApi.getPoDeliveryPerformance().catch(() => null),
      ]);
      setMovementData(movements);
      setPoData(pos);
    } catch (err) {
      console.error('Gagal mengambil data analitik pergerakan stok & PO SLA:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [effectiveOutletId]);

  // Filtering products
  const filteredProducts = (movementData?.items || []).filter((item) => {
    if (productFilter !== 'ALL' && item.classification !== productFilter) return false;
    if (!searchProduct) return true;
    const q = searchProduct.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.sku?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q)
    );
  });

  // Filtering POs
  const filteredPOs = (poData?.orders || []).filter((po) => {
    if (poFilter !== 'ALL' && po.deliveryStatus !== poFilter) return false;
    if (!searchPo) return true;
    const q = searchPo.toLowerCase();
    return (
      po.poNumber.toLowerCase().includes(q) ||
      po.supplierName.toLowerCase().includes(q) ||
      po.outletName?.toLowerCase().includes(q)
    );
  });

  const movSummary = movementData?.summary || {
    totalProducts: 0,
    fastMovingCount: 0,
    slowMovingCount: 0,
    deadStockCount: 0,
    deadStockCapital: 0,
    totalStockCapital: 0,
    deadStockPercentage: 0,
  };

  const poSummary = poData?.summary || {
    totalPOs: 0,
    onTimeCount: 0,
    lateCount: 0,
    overdueCount: 0,
    onScheduleCount: 0,
    overallOnTimeRate: 100,
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            Analisis Pergerakan Stok & SLA Pengadaan (PO)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cakupan Analisis: <strong className="text-purple-600 font-semibold">{currentOutletName}</strong>
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          isLoading={isLoading}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Segarkan Data
        </Button>
      </div>

      {/* ===================================================================== */}
      {/* SECTION 1: PRODUCT MOVEMENT VELOCITY & DEAD STOCK ANALYSIS */}
      {/* ===================================================================== */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-purple-600" />
            1. Analisis Perputaran Produk (Paling Laku, Kurang Laku & Barang Mati)
          </h3>
          <p className="text-xs text-slate-500">
            Klasifikasi kecepatan arus produk keluar (*turnover velocity*) serta perhitungan modal tertahan (*dead stock*).
          </p>
        </div>

        {/* 4 KPI Cards for Movement */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Nilai Modal Macet (Dead Stock)</span>
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
                Rp {Number(movSummary.deadStockCapital).toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {movSummary.deadStockPercentage}% dari total valuasi modal persediaan
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Barang Mati (Dead Stock)</span>
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
                {movSummary.deadStockCount} Produk
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Ada stok fisik, tapi 0 penjualan
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Paling Laku (Fast-Moving)</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {movSummary.fastMovingCount} Produk
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Perputaran tinggi (≥ 10 unit terjual)
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Kurang Laku (Slow-Moving)</span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
                {movSummary.slowMovingCount} Produk
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Perputaran rendah (1 - 9 unit terjual)
              </p>
            </div>
          </Card>
        </div>

        {/* Filter Chips & Table */}
        <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setProductFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  productFilter === 'ALL'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                Semua ({movSummary.totalProducts})
              </button>
              <button
                onClick={() => setProductFilter('DEAD_STOCK')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  productFilter === 'DEAD_STOCK'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40'
                }`}
              >
                🔴 Barang Mati ({movSummary.deadStockCount})
              </button>
              <button
                onClick={() => setProductFilter('FAST_MOVING')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  productFilter === 'FAST_MOVING'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40'
                }`}
              >
                🟢 Paling Laku ({movSummary.fastMovingCount})
              </button>
              <button
                onClick={() => setProductFilter('SLOW_MOVING')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  productFilter === 'SLOW_MOVING'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40'
                }`}
              >
                🟡 Kurang Laku ({movSummary.slowMovingCount})
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari SKU atau nama produk..."
                value={searchProduct}
                onChange={(e) => setSearchProduct(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Stok Fisik</TableHead>
                  <TableHead className="text-right">Modal Tertahan</TableHead>
                  <TableHead className="text-right">Total Terjual</TableHead>
                  <TableHead>Status Klasifikasi</TableHead>
                  <TableHead>Rekomendasi Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((p) => {
                  let badge = (
                    <Badge variant="neutral" className="text-slate-500">
                      Unsold
                    </Badge>
                  );
                  if (p.classification === 'DEAD_STOCK') {
                    badge = (
                      <Badge variant="danger" icon={<XCircle className="w-3 h-3" />}>
                        Barang Mati
                      </Badge>
                    );
                  } else if (p.classification === 'FAST_MOVING') {
                    badge = (
                      <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" />}>
                        Paling Laku
                      </Badge>
                    );
                  } else if (p.classification === 'SLOW_MOVING') {
                    badge = (
                      <Badge variant="warning" icon={<Clock className="w-3 h-3" />}>
                        Kurang Laku
                      </Badge>
                    );
                  }

                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-semibold text-xs text-slate-900 dark:text-white">
                          {p.name}
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">{p.sku}</span>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                        {p.category}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold text-xs">
                        {p.stock} unit
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                        Rp {Number(p.stockValue).toLocaleString('id-ID')}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs text-[#0093E5]">
                        {p.totalSold} unit
                      </TableCell>
                      <TableCell>{badge}</TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                        <span className="text-[11px]">{p.recommendation}</span>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-xs text-slate-400 italic">
                      Tidak ada produk yang sesuai dengan kriteria filter saat ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* ===================================================================== */}
      {/* SECTION 2: PURCHASE ORDER ON-TIME DELIVERY SLA ANALYSIS */}
      {/* ===================================================================== */}
      <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-purple-600" />
            2. Analisis Ketepatan Waktu Pengiriman Purchase Order (PO Delivery SLA)
          </h3>
          <p className="text-xs text-slate-500">
            Audit kepatuhan jadwal pengiriman pemasok berdasarkan estimasi tanggal tiba (*expected date*) vs tanggal aktual (*received date*).
          </p>
        </div>

        {/* 4 KPI Cards for PO SLA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Ketepatan Pengiriman (SLA)</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                {poSummary.overallOnTimeRate}% Tepat Waktu
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Persentase PO yang sampai sesuai atau lebih cepat dari estimasi
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">PO Tepat Waktu</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
                {poSummary.onTimeCount} Pesanan
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Diterima tepat waktu sesuai perjanjian
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">PO Terlambat / Overdue</span>
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
                {poSummary.lateCount + poSummary.overdueCount} Pesanan
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {poSummary.lateCount} diterima telat, {poSummary.overdueCount} lewat jatuh tempo
              </p>
            </div>
          </Card>

          <Card className="p-4 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Sedang Dikirim (On-Schedule)</span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-[#0093E5] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">
                {poSummary.onScheduleCount} Pesanan
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Dalam perjalanan, belum melewati batas jadwal
              </p>
            </div>
          </Card>
        </div>

        {/* Supplier SLA Scorecard */}
        {(poData?.supplierSLA || []).length > 0 && (
          <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Scorecard Keandalan Pengiriman per Pemasok (Supplier Ranking)
                </h4>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {poData?.supplierSLA.length} Pemasok
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {poData!.supplierSLA.map((s, idx) => (
                <div
                  key={s.supplierId || idx}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{s.supplierName}</span>
                    <Badge
                      variant={
                        s.reliabilityScore === 'EXCELLENT'
                          ? 'success'
                          : s.reliabilityScore === 'GOOD'
                          ? 'warning'
                          : 'danger'
                      }
                      className="text-[10px]"
                    >
                      {s.onTimeRate}% Tepat Waktu
                    </Badge>
                  </div>
                  <div className="pt-2 border-t border-slate-200/40 dark:border-slate-800 flex justify-between text-slate-500 text-[11px]">
                    <span>Total PO: {s.totalOrders}</span>
                    <span className="text-emerald-600 font-semibold">{s.onTimeCount} tepat</span>
                    {s.lateCount + s.overdueCount > 0 && (
                      <span className="text-rose-500 font-semibold">
                        {s.lateCount + s.overdueCount} telat
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* PO Delivery Detail Table */}
        <Card className="p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setPoFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  poFilter === 'ALL'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                Semua PO ({poSummary.totalPOs})
              </button>
              <button
                onClick={() => setPoFilter('ON_TIME')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  poFilter === 'ON_TIME'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/40'
                }`}
              >
                🟢 Tepat Waktu ({poSummary.onTimeCount})
              </button>
              <button
                onClick={() => setPoFilter('LATE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  poFilter === 'LATE'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-300 border border-rose-200 dark:border-rose-900/40'
                }`}
              >
                🔴 Diterima Terlambat ({poSummary.lateCount})
              </button>
              <button
                onClick={() => setPoFilter('OVERDUE')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  poFilter === 'OVERDUE'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-200 dark:border-amber-900/40'
                }`}
              >
                ⚠️ Lewat Jatuh Tempo ({poSummary.overdueCount})
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari no PO, pemasok, cabang..."
                value={searchPo}
                onChange={(e) => setSearchPo(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. PO</TableHead>
                  <TableHead>Pemasok</TableHead>
                  <TableHead>Cabang Tujuan</TableHead>
                  <TableHead>Tgl Pesan</TableHead>
                  <TableHead>Estimasi Sampai</TableHead>
                  <TableHead>Tgl Aktual Diterima</TableHead>
                  <TableHead>Status Delivery SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPOs.map((po) => {
                  let badge = (
                    <Badge variant="neutral" className="text-slate-500">
                      {po.statusLabel}
                    </Badge>
                  );

                  if (po.deliveryStatus === 'ON_TIME') {
                    badge = (
                      <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" />}>
                        {po.statusLabel}
                      </Badge>
                    );
                  } else if (po.deliveryStatus === 'LATE') {
                    badge = (
                      <Badge variant="danger" icon={<AlertTriangle className="w-3 h-3" />}>
                        {po.statusLabel}
                      </Badge>
                    );
                  } else if (po.deliveryStatus === 'OVERDUE') {
                    badge = (
                      <Badge variant="danger" className="animate-pulse" icon={<AlertCircle className="w-3 h-3" />}>
                        {po.statusLabel}
                      </Badge>
                    );
                  } else if (po.deliveryStatus === 'ON_SCHEDULE') {
                    badge = (
                      <Badge variant="info" icon={<Clock className="w-3 h-3" />}>
                        {po.statusLabel}
                      </Badge>
                    );
                  }

                  return (
                    <TableRow key={po.id}>
                      <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {po.poNumber}
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-900 dark:text-white">
                        {po.supplierName}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                        {po.outletName || 'Gudang Utama'}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {po.orderDate ? new Date(po.orderDate).toLocaleDateString('id-ID') : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                        {po.expectedDate ? new Date(po.expectedDate).toLocaleDateString('id-ID') : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {po.receivedDate ? new Date(po.receivedDate).toLocaleDateString('id-ID') : '-'}
                      </TableCell>
                      <TableCell>{badge}</TableCell>
                    </TableRow>
                  );
                })}
                {filteredPOs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-xs text-slate-400 italic">
                      Tidak ada data Purchase Order yang cocok dengan filter.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </div>
  );
}
