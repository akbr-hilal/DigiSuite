'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi, PosOrder, PosConsolidatedOverview } from '@/services/api/digipos-api';
import { profileApi } from '@/services/api/profile-api';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import { PosThermalReceipt } from '@/components/digipos/pos-thermal-receipt';
import { PosConsolidatedView } from '@/components/digipos/pos-consolidated-view';
import {
  ShoppingBag,
  DollarSign,
  Package,
  Users,
  Clock,
  ArrowRight,
  Receipt,
  Eye,
  Printer,
  Ban,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

export default function DigiPosDashboardPage() {
  const { user } = useAuthStore();
  const { activeOutlet, setActiveOutlet, outlets } = useOutletStore();

  const isConsolidated = !activeOutlet || activeOutlet.id === 'ALL';

  const [metrics, setMetrics] = useState<any>({
    totalOmset: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalCustomers: 0,
    recentOrders: [],
  });
  const [consolidatedData, setConsolidatedData] = useState<PosConsolidatedOverview | null>(null);
  const [isLoadingConsolidated, setIsLoadingConsolidated] = useState(false);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [tenantProfile, setTenantProfile] = useState<any>(null);
  const [tenantCategory, setTenantCategory] = useState<string>('');
  const [enableDebtPayment, setEnableDebtPayment] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState(true);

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
        catLower.includes('warung'))
  );

  // Status Filter State for Transactions Table ('ALL' | 'COMPLETED' | 'VOID')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'VOID'>('ALL');

  // Detail Order Modal State
  const [selectedOrder, setSelectedOrder] = useState<PosOrder | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Void Order Modal State
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [voidReason, setVoidReason] = useState('');
  const [isProcessingVoid, setIsProcessingVoid] = useState(false);
  const [voidError, setVoidError] = useState('');

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      if (isConsolidated) {
        setIsLoadingConsolidated(true);
        const [consData, profileData] = await Promise.all([
          digiPosApi.getConsolidatedOverview(),
          profileApi.getTenantProfile().catch(() => null),
        ]);
        setConsolidatedData(consData);
        if (profileData) {
          setTenantProfile(profileData);
          setTenantCategory(profileData.businessCategory || '');
          setEnableDebtPayment(profileData.enableDebtPayment ?? true);
        }
      } else {
        const [dashData, shiftData, profileData] = await Promise.all([
          digiPosApi.getDashboard(activeOutlet?.id),
          activeOutlet?.id ? digiPosApi.getActiveShift(activeOutlet.id).catch(() => null) : Promise.resolve(null),
          profileApi.getTenantProfile().catch(() => null),
        ]);
        setMetrics(dashData);
        setActiveShift(shiftData);
        if (profileData) {
          setTenantProfile(profileData);
          setTenantCategory(profileData.businessCategory || '');
          setEnableDebtPayment(profileData.enableDebtPayment ?? true);
        }
      }
    } catch (err) {
      console.error('Failed to fetch POS dashboard metrics:', err);
    } finally {
      setIsLoading(false);
      setIsLoadingConsolidated(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [activeOutlet]);

  const handleOpenDetailModal = (ord: PosOrder) => {
    setSelectedOrder(ord);
    setIsDetailModalOpen(true);
  };

  const handleConfirmVoidOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setVoidError('');
    setIsProcessingVoid(true);

    try {
      await digiPosApi.voidOrder(selectedOrder.id, voidReason);
      setIsVoidModalOpen(false);
      setIsDetailModalOpen(false);
      setSelectedOrder(null);
      setVoidReason('');
      fetchDashboardData();
    } catch (err: any) {
      setVoidError(err.message || 'Gagal membatalkan / void transaksi.');
    } finally {
      setIsProcessingVoid(false);
    }
  };

  // Filtered Orders for Recent Transactions Table
  const filteredOrders = (metrics.recentOrders || []).filter((ord: PosOrder) => {
    if (statusFilter === 'COMPLETED') return ord.orderStatus !== 'VOID';
    if (statusFilter === 'VOID') return ord.orderStatus === 'VOID';
    return true;
  });

  if (!user) return null;

  if (user && !user.activeModules?.includes('DIGIPOS') && user.role !== 'OWNER' && user.role !== 'SUPERADMIN') {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center border border-amber-500/20 shadow-sm">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Akses Modul Dibatasi (RBAC)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
            Akun Anda tidak memiliki penugasan izin untuk mengakses modul <strong>DigitaPoS (Kasir Cloud)</strong>. Silakan hubungi Owner toko Anda untuk mengatur penugasan modul.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-[#0093E5] hover:bg-[#0080c7] text-white font-bold text-xs transition-all shadow-md shadow-[#0093E5]/20"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-12 w-full min-w-0">
      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#0093E5]" />
            DigitaPoS - Kasir Cloud AI & Point of Sale
          </span>
        }
        description={
          isConsolidated
            ? 'Ringkasan eksekutif konsolidasi seluruh cabang: performa penjualan, katalog produk, dan rekapitulasi multi-outlet.'
            : `Modul POS terintegrasi real-time. Konteks cabang aktif: ${activeOutlet?.name || 'Cabang Pusat'}`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {!isConsolidated && (
              <PermissionGuard permission="digipos:open_shift">
                <Link href="/digipos/shifts">
                  <Button
                    variant={activeShift ? 'success' : 'warning'}
                    size="sm"
                    leftIcon={<Clock className="w-4 h-4" />}
                  >
                    {activeShift ? `Shift Aktif: ${activeShift.cashierName}` : 'Buka Shift Kasir'}
                  </Button>
                </Link>
              </PermissionGuard>
            )}

            {!isConsolidated && (
              <PermissionGuard permission="digipos:checkout">
                <Link href="/digipos/terminal">
                  <Button
                    variant="gradient-tenant"
                    size="sm"
                    leftIcon={<ShoppingBag className="w-4 h-4" />}
                  >
                    Layar Kasir POS
                  </Button>
                </Link>
              </PermissionGuard>
            )}

            {isConsolidated && (
              <Button
                variant="outline"
                size="sm"
                onClick={fetchDashboardData}
                isLoading={isLoadingConsolidated}
                className="bg-white dark:bg-slate-900 shadow-sm text-xs font-semibold"
                leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Segarkan Metrik
              </Button>
            )}
          </div>
        }
      />

      {/* Quick Sub-Navigation Bar */}
      <PosSubNav showBackToDashboard={false} showTerminalButton={false} />

      {isConsolidated ? (
        <PosConsolidatedView
          data={consolidatedData}
          isLoading={isLoadingConsolidated}
          outlets={outlets}
          onSelectOutlet={(otl) => setActiveOutlet(otl)}
          onRefresh={fetchDashboardData}
        />
      ) : (
        <>
          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <StatCard
              title="Total Omset Penjualan"
              value={`Rp ${(metrics.totalOmset || 0).toLocaleString('id-ID')}`}
              icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
              change={12.5}
              changeType="increase"
              subtext="Hari ini"
            />

            <StatCard
              title="Total Transaksi Kasir"
              value={`${metrics.totalOrders || 0} Trx`}
              icon={<Receipt className="w-5 h-5 text-[#0093E5]" />}
              change={8.2}
              changeType="increase"
              subtext="Transaksi completed"
            />

            <StatCard
              title="Katalog Produk POS"
              value={`${metrics.totalProducts || 0} Item`}
              icon={<Package className="w-5 h-5 text-amber-500" />}
              subtext="Produk aktif dijual"
            />

            <StatCard
              title="Total Pelanggan"
              value={`${metrics.totalCustomers || 0} Orang`}
              icon={<Users className="w-5 h-5 text-purple-500" />}
              subtext="Pelanggan terdaftar"
            />
          </div>

          {/* Quick Action Shortcuts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-6">
            <PermissionGuard permission="digipos:checkout">
              <Card className="p-4 sm:p-6 space-y-3 sm:space-y-4 hover:border-[#0093E5]/50 transition-all cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] flex items-center justify-center font-bold">
                    <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <Badge variant="info" size="sm">
                    Real-Time POS
                  </Badge>
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">Layar Kasir Terminal</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    Buka layar kasir transaksi cepat dengan dukungan pencarian SKU, barcode, dan bayar QRIS.
                  </p>
                </div>
                <Link href="/digipos/terminal" className="inline-block pt-1 sm:pt-2">
                  <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Buka Kasir Sekarang
                  </Button>
                </Link>
              </Card>
            </PermissionGuard>

            <PermissionGuard permission="digipos:open_shift">
              <Card className="p-4 sm:p-6 space-y-3 sm:space-y-4 hover:border-emerald-500/50 transition-all cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <Badge variant="success" size="sm">
                    Laci Kasir
                  </Badge>
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">Manajemen Shift Kasir</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    Kelola modal awal laci kasir, rekap selisih uang tunai, dan rekonsiliasi penutupan shift harian.
                  </p>
                </div>
                <Link href="/digipos/shifts" className="inline-block pt-1 sm:pt-2">
                  <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Kelola Shift Kasir
                  </Button>
                </Link>
              </Card>
            </PermissionGuard>

            <Card className="p-4 sm:p-6 space-y-3 sm:space-y-4 hover:border-purple-500/50 transition-all cursor-pointer">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-500 flex items-center justify-center font-bold">
                  <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <Badge variant="purple" size="sm">
                  Manajemen Produk
                </Badge>
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">Katalog & Stok Kasir</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                  Atur daftar harga jual, kategori menu, diskon barang, dan variasi opsi rasa/ukuran produk.
                </p>
              </div>
              <Link href="/digipos/products" className="inline-block pt-1 sm:pt-2">
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Atur Produk POS
                </Button>
              </Link>
            </Card>
          </div>

          {/* Recent Transactions Table with Status Filter Tabs */}
          <Card className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-[#0093E5]" />
                  Riwayat & Audit Transaksi Kasir
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daftar transaksi pesanan completed dan pembatalan void dari laci kasir cabang.
                </p>
              </div>

              {/* Status Filter Tabs (Semua, Completed, Void) */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs overflow-x-auto no-scrollbar max-w-full">
                <button
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${statusFilter === 'ALL'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                >
                  Semua ({metrics.recentOrders?.length || 0})
                </button>
                <button
                  onClick={() => setStatusFilter('COMPLETED')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${statusFilter === 'COMPLETED'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : 'text-slate-500 hover:text-emerald-500'
                    }`}
                >
                  Paid ({(metrics.recentOrders || []).filter((o: any) => o.orderStatus !== 'VOID').length})
                </button>
                <button
                  onClick={() => setStatusFilter('VOID')}
                  className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap ${statusFilter === 'VOID'
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-slate-500 hover:text-rose-500'
                    }`}
                >
                  Void ({(metrics.recentOrders || []).filter((o: any) => o.orderStatus === 'VOID').length})
                </button>
              </div>
            </div>

            {/* Mobile View: Clean Touch Cards (No horizontal scroll needed!) */}
            <div className="sm:hidden space-y-2.5">
              {isLoading ? (
                <div className="p-6 text-center text-slate-400 text-xs italic">
                  Memuat riwayat transaksi POS...
                </div>
              ) : filteredOrders.length > 0 ? (
                filteredOrders.map((ord: PosOrder) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-xs text-[#0093E5]">
                        {ord.orderNumber || ord.id}
                      </span>
                      {ord.orderStatus === 'VOID' ? (
                        <Badge variant="danger" size="sm">
                          VOID
                        </Badge>
                      ) : (
                        <Badge variant="success" size="sm">
                          PAID
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[10px] text-slate-400 font-medium">Total Transaksi</p>
                        <p className="text-base font-black text-slate-900 dark:text-white">
                          Rp {Number(ord.totalAmount || 0).toLocaleString('id-ID')}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        {ord.paymentMethod || 'CASH'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                      <div className="truncate">
                        <span>Kasir: </span>
                        <strong className="text-slate-700 dark:text-slate-300 font-semibold">
                          {ord.createdByName || ord.cashierName || 'Kasir'}
                        </strong>
                        <span className="text-[10px] text-slate-400 block font-mono">
                          {ord.createdAt ? new Date(ord.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="xs"
                        leftIcon={<Eye className="w-3.5 h-3.5 text-[#0093E5]" />}
                        onClick={() => handleOpenDetailModal(ord)}
                      >
                        Detail Struk
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-slate-400 text-xs italic">
                  {statusFilter === 'VOID'
                    ? 'Tidak ada transaksi yang dibatalkan (VOID).'
                    : 'Belum ada transaksi kasir pada kategori ini.'}
                </div>
              )}
            </div>

            {/* Desktop View: Full Table */}
            <div className="hidden sm:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Invoice / Order</TableHead>
                    <TableHead>Waktu Transaksi</TableHead>
                    <TableHead>Kasir Bertugas</TableHead>
                    <TableHead>Metode Pembayaran</TableHead>
                    <TableHead className="text-right">Total Tagihan</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-slate-400 text-xs italic">
                        Memuat riwayat transaksi POS...
                      </TableCell>
                    </TableRow>
                  ) : filteredOrders.length > 0 ? (
                    filteredOrders.map((ord: PosOrder) => (
                      <TableRow key={ord.id}>
                        <TableCell className="font-mono font-bold text-xs text-[#0093E5]">
                          {ord.orderNumber || ord.id}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {ord.createdAt ? new Date(ord.createdAt).toLocaleString('id-ID') : 'Baru Saja'}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-900 dark:text-white">
                          {ord.createdByName || ord.cashierName || 'Kasir'}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-bold text-emerald-600">
                          {ord.paymentMethod || 'CASH'}
                        </TableCell>
                        <TableCell className="text-right font-extrabold text-xs">
                          Rp {Number(ord.totalAmount || 0).toLocaleString('id-ID')}
                        </TableCell>
                        <TableCell className="text-center">
                          {ord.orderStatus === 'VOID' ? (
                            <Badge variant="danger" size="sm">
                              VOID / CANCELLED
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              PAID / COMPLETED
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="outline"
                            size="xs"
                            leftIcon={<Eye className="w-3.5 h-3.5 text-[#0093E5]" />}
                            onClick={() => handleOpenDetailModal(ord)}
                          >
                            Detail Struk
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-6 text-slate-400 text-xs italic">
                        {statusFilter === 'VOID'
                          ? 'Tidak ada transaksi yang dibatalkan (VOID).'
                          : 'Belum ada transaksi kasir pada kategori ini.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
      </>
      )}

      {/* Modal Detail Struk Transaksi */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#0093E5]" />
            Detail Struk Transaksi POS (#{selectedOrder?.orderNumber || ''})
          </span>
        }
        size="md"
      >
        {selectedOrder && (
          <div className="space-y-4">
            {/* Warning Banner if Order is VOID */}
            {selectedOrder.orderStatus === 'VOID' && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-1">
                <div className="flex items-center gap-1 font-bold">
                  <AlertCircle className="w-4 h-4" />
                  <span>TRANSAKSI DIBATALKAN / VOID ORDER</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Alasan Void: <strong>"{selectedOrder.notes || 'Dibatalkan oleh supervisor/kasir'}"</strong>
                </p>
              </div>
            )}

            {/* Header Struk & Status Badge */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-400 font-mono">No Struk Invoice:</p>
                <h4 className="font-mono font-extrabold text-sm text-[#0093E5]">{selectedOrder.orderNumber}</h4>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Waktu: {new Date(selectedOrder.createdAt).toLocaleString('id-ID')}
                </p>
              </div>

              {selectedOrder.orderStatus === 'VOID' ? (
                <Badge variant="danger" size="sm">
                  STATUS: VOID / DIBATALKAN
                </Badge>
              ) : (
                <Badge variant="success" size="sm">
                  STATUS: PAID / COMPLETED
                </Badge>
              )}
            </div>

            {/* Info Kasir & Pelanggan */}
            <div className="grid grid-cols-2 gap-4 text-xs font-mono p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div>
                <span className="text-slate-400 block text-[10px]">Kasir Bertugas:</span>
                <strong className="text-slate-900 dark:text-white">{selectedOrder.createdByName || 'Kasir'}</strong>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px]">Pelanggan Pembeli:</span>
                <strong className="text-slate-900 dark:text-white">{selectedOrder.customerName || 'Pelanggan Umum'}</strong>
              </div>
            </div>

            {/* Rincian Item Barang */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Rincian Item Belanjaan:</h4>
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item Produk</TableHead>
                      <TableHead className="text-center">Qty</TableHead>
                      <TableHead className="text-right">Harga</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items && selectedOrder.items.length > 0 ? (
                      selectedOrder.items.map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="text-xs font-bold text-slate-900 dark:text-white">
                            <div>
                              <span>{item.productName}</span>
                              {item.sku && <span className="block text-[10px] text-slate-400 font-mono">{item.sku}</span>}

                              {/* Selected Modifiers / Variants */}
                              {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1 font-normal">
                                  {item.selectedModifiers.map((mod: any, mIdx: number) => (
                                    <span
                                      key={mIdx}
                                      className="inline-flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                    >
                                      <span>{mod.name}</span>
                                      {Number(mod.priceDelta) > 0 && (
                                        <span className="font-bold">+Rp {Number(mod.priceDelta).toLocaleString('id-ID')}</span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* Item Special Notes */}
                              {item.notes && (
                                <p className="text-[10px] text-amber-600 dark:text-amber-400 italic mt-0.5 font-normal">
                                  Catatan: &quot;{item.notes}&quot;
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs">{item.quantity}</TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            Rp {Number(item.price).toLocaleString('id-ID')}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold">
                            Rp {Number(item.subtotal).toLocaleString('id-ID')}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-slate-400 text-xs py-4">
                          Detail item produk tidak tersedia.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Rincian Tagihan Finansial */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal Produk:</span>
                <span>Rp {Number(selectedOrder.subtotal).toLocaleString('id-ID')}</span>
              </div>

              {Number(selectedOrder.discountAmount) > 0 && (
                <div className="flex justify-between text-amber-500">
                  <span>Diskon Toko:</span>
                  <span>- Rp {Number(selectedOrder.discountAmount).toLocaleString('id-ID')}</span>
                </div>
              )}

              {Number(selectedOrder.serviceChargeAmount) > 0 && (
                <div className="flex justify-between text-amber-500">
                  <span>Service Charge:</span>
                  <span>+ Rp {Number(selectedOrder.serviceChargeAmount).toLocaleString('id-ID')}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-500">
                <span>Pajak PPN / PB1:</span>
                <span>+ Rp {Number(selectedOrder.taxAmount).toLocaleString('id-ID')}</span>
              </div>

              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-sm font-extrabold text-slate-900 dark:text-white">
                <span>TOTAL TAGIHAN:</span>
                <span className="text-[#0093E5]">Rp {Number(selectedOrder.totalAmount).toLocaleString('id-ID')}</span>
              </div>

              <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 text-slate-500">
                <span>Metode Pembayaran:</span>
                <span className="font-bold text-emerald-600">{selectedOrder.paymentMethod}</span>
              </div>

              {selectedOrder.paymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between text-slate-500">
                    <span>Uang Diterima:</span>
                    <span>Rp {Number(selectedOrder.cashAmount).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Uang Kembalian:</span>
                    <span>Rp {Number(selectedOrder.changeAmount).toLocaleString('id-ID')}</span>
                  </div>
                </>
              )}
            </div>

            {/* Action Footer Buttons */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-between gap-2">
              <PermissionGuard permission="digipos:void_order">
                {selectedOrder.orderStatus !== 'VOID' && (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<Ban className="w-4 h-4" />}
                    onClick={() => setIsVoidModalOpen(true)}
                  >
                    Void Transaksi
                  </Button>
                )}
              </PermissionGuard>

              <div className="flex items-center gap-2 ml-auto">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Printer className="w-4 h-4 text-[#0093E5]" />}
                  onClick={() => {
                    setIsDetailModalOpen(false);
                    setIsReceiptModalOpen(true);
                  }}
                >
                  Cetak Ulang Struk POS
                </Button>

                <Button variant="gradient-tenant" size="sm" onClick={() => setIsDetailModalOpen(false)}>
                  Tutup
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cetak Ulang Struk Kasir Thermal */}
      <Modal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        title={
          selectedOrder ? (
            <span className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#0093E5]" />
              Struk Transaksi Kasir #{selectedOrder.orderNumber}
            </span>
          ) : (
            'Struk Transaksi Kasir'
          )
        }
        size="md"
      >
        {selectedOrder && (
          <PosThermalReceipt
            order={selectedOrder}
            tenantName={tenantProfile?.name || 'Kopi Kenangan'}
            outletName={activeOutlet?.name || 'Cabang Utama'}
            outletAddress={activeOutlet?.address}
            outletPhone={activeOutlet?.phoneNumber}
            onClose={() => setIsReceiptModalOpen(false)}
          />
        )}
      </Modal>

      {/* Modal Konfirmasi Void Transaksi */}
      <Modal
        isOpen={isVoidModalOpen}
        onClose={() => setIsVoidModalOpen(false)}
        title={`Konfirmasi Void / Pembatalan Struk (#${selectedOrder?.orderNumber || ''})`}
        size="sm"
      >
        <form onSubmit={handleConfirmVoidOrder} className="space-y-4">
          {voidError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {voidError}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-1">
            <p className="font-bold flex items-center gap-1">
              <AlertCircle className="w-4 h-4" /> Perhatian Pengabaian Transaksi:
            </p>
            <p className="text-[11px] leading-relaxed">
              Tindakan Void akan mengubah status transaksi menjadi <strong>VOID / CANCELLED</strong>, mengembalikan stok barang ke katalog, dan mengecualikan transaksi dari total omset kasir.
            </p>
          </div>

          <Input
            label="Alasan Pembatalan / Void Struk"
            required
            placeholder="misal: Salah input menu, pelanggan membatalkan pesanan..."
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsVoidModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="danger" isLoading={isProcessingVoid}>
              Konfirmasi Void Transaksi
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
