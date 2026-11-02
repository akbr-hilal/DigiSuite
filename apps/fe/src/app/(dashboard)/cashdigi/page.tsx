'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { cashDigiApi, CashDigiOverviewResponse, CashDigiTransactionItem } from '@/services/api/cashdigi-api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/ui/stat-card';
import { Modal } from '@/components/ui/modal';
import { Input, Select, Textarea } from '@/components/ui/form-controls';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';
import { toast } from 'react-toastify';
import {
  Wallet,
  ShieldAlert,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Plus,
  Minus,
  Receipt,
  FileText,
  ArrowUpRight,
  ArrowDownLeft,
  Trash2,
  RefreshCw,
  Clock,
  Check,
  CreditCard,
  Building,
  Store,
  MapPin,
  Layers,
  Tag,
} from 'lucide-react';

export default function CashDigiModulePage() {
  const searchParams = useSearchParams();
  const queryType = searchParams ? searchParams.get('type') : null;
  const { user } = useAuthStore();
  const { outlets, activeOutlet } = useOutletStore();

  // Branch / Outlet Scope: Synchronized with top navbar global selector
  const isOwnerOrAdmin = user?.role === 'OWNER' || user?.role === 'ADMIN' || user?.role === 'SUPERADMIN';
  const effectiveOutletId = isOwnerOrAdmin
    ? (activeOutlet?.id || 'ALL')
    : (user?.primaryOutletId || activeOutlet?.id || outlets[0]?.id || '');
  const isAllSelected = effectiveOutletId === 'ALL';
  const currentOutletName = isAllSelected
    ? 'Semua Cabang (Konsolidasi)'
    : (activeOutlet?.name || outlets.find((o) => o.id === effectiveOutletId)?.name || 'Cabang');

  // Overview & Data State
  const [overview, setOverview] = useState<CashDigiOverviewResponse | null>(null);
  const [transactions, setTransactions] = useState<CashDigiTransactionItem[]>([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [isLoadingTx, setIsLoadingTx] = useState(true);

  // Filters State
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'IN' | 'OUT'>(
    queryType === 'IN' || queryType === 'OUT' ? queryType : 'ALL'
  );

  useEffect(() => {
    if (queryType === 'IN' || queryType === 'OUT') {
      setTypeFilter(queryType);
    }
  }, [queryType]);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [totalCount, setTotalCount] = useState(0);

  // Manual Transaction Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [txType, setTxType] = useState<'IN' | 'OUT'>('IN');
  const [txAmount, setTxAmount] = useState<number | ''>('');
  const [txCategory, setTxCategory] = useState('Penjualan Langsung');
  const [txPaymentMethod, setTxPaymentMethod] = useState('CASH');
  const [txOutletId, setTxOutletId] = useState<string>('');
  const [txDescription, setTxDescription] = useState('');
  const [isSavingTx, setIsSavingTx] = useState(false);
  const [txError, setTxError] = useState('');

  // Fetch Overview Data
  const fetchOverview = useCallback(async () => {
    setIsLoadingOverview(true);
    try {
      const data = await cashDigiApi.getOverview(effectiveOutletId);
      setOverview(data);
    } catch (err) {
      console.error('Failed to fetch CashDigi overview:', err);
    } finally {
      setIsLoadingOverview(false);
    }
  }, [effectiveOutletId]);

  // Fetch Transactions Data
  const fetchTransactions = useCallback(async () => {
    setIsLoadingTx(true);
    try {
      const res = await cashDigiApi.getTransactions({
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        outletId: effectiveOutletId !== 'ALL' ? effectiveOutletId : undefined,
        search: searchQuery.trim() || undefined,
        limit: 50,
      });
      if (res && res.items) {
        setTransactions(res.items);
        setTotalCount(res.total || res.items.length);
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setIsLoadingTx(false);
    }
  }, [effectiveOutletId, typeFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    fetchOverview();
    fetchTransactions();
  }, [fetchOverview, fetchTransactions]);

  if (!user) return null;

  const isSubscribed = user.activeModules?.includes('CASHDIGI');
  const isRoleAllowed =
    user.role === 'OWNER' || user.role === 'ADMIN' || user.role === 'FINANCE' || user.role === 'SUPERADMIN';

  if (!isSubscribed) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-xl">
        <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Modul DigitaCash Belum Diaktifkan</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Toko Anda belum mengaktifkan modul DigitaCash. Silakan aktifkan modul ini di menu DigitaSuite Store.
        </p>
      </div>
    );
  }

  if (!isRoleAllowed) {
    return (
      <div className="max-w-2xl mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-xl">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Akses Dibatasi Peran</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Peran akun Anda ({user.role}) tidak memiliki izin mengakses laporan buku kas keuangan.
        </p>
      </div>
    );
  }

  // Handle Save Manual Transaction
  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txAmount || Number(txAmount) <= 0) {
      setTxError('Nominal uang harus lebih besar dari 0.');
      return;
    }

    setTxError('');
    setIsSavingTx(true);

    try {
      await cashDigiApi.createTransaction({
        type: txType,
        category: txCategory,
        amount: Number(txAmount),
        paymentMethod: txPaymentMethod,
        outletId: txOutletId || (effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || undefined)),
        description: txDescription || (txType === 'IN' ? 'Pemasukan Kas Manual' : 'Pengeluaran Kas Manual'),
      });

      setIsModalOpen(false);
      setTxAmount('');
      setTxDescription('');
      toast.success('Transaksi kas berhasil dicatat!');
      fetchOverview();
      fetchTransactions();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Gagal menyimpan transaksi ke buku kas.';
      setTxError(msg);
      toast.error(msg);
    } finally {
      setIsSavingTx(false);
    }
  };

  // Handle Delete Transaction
  const handleDeleteTransaction = async (id: string) => {
    if (!confirm('Yakin ingin menghapus catatan transaksi kas manual ini?')) return;
    try {
      await cashDigiApi.deleteTransaction(id);
      toast.success('Catatan transaksi kas berhasil dihapus!');
      fetchOverview();
      fetchTransactions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menghapus transaksi.');
    }
  };

  const stats = overview?.stats || {
    totalIncome: 0,
    totalExpense: 0,
    netProfit: 0,
    totalTax: 0,
    todayTax: 0,
    todayIncome: 0,
    todayExpense: 0,
    transactionCount: 0,
  };

  if (user && !user.activeModules?.includes('CASHDIGI') && user.role !== 'OWNER' && user.role !== 'SUPERADMIN') {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center border border-amber-500/20 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Akses Modul Dibatasi (RBAC)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
            Akun Anda tidak memiliki penugasan izin untuk mengakses modul <strong>DigitaCash (Buku Kas & Keuangan)</strong>. Silakan hubungi Owner toko Anda untuk mengatur penugasan modul.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-[#0093E5] hover:bg-[#0080c7] text-white font-bold text-xs transition-all shadow-md shadow-[#0093E5]/20"
          >
            Kembali ke Dashboard
          </Link>
          {user.activeModules?.includes('DIGIPOS') && (
            <Link
              href="/digipos"
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              Buka Kasir DigitaPoS
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* 1. Header Halaman */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0093E5] bg-[#0093E5]/10 px-2.5 py-0.5 rounded-full">
              <Wallet className="w-3.5 h-3.5" />
              Pembukuan Kas Otomatis Real-time
            </div>
            {isAllSelected ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300/50 dark:border-emerald-800/50 px-2.5 py-0.5 rounded-full">
                <Building className="w-3.5 h-3.5 text-emerald-500" />
                Mode Konsolidasi: Semua Cabang Toko ({outlets.length} Outlet)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-300/50 dark:border-blue-800/50 px-2.5 py-0.5 rounded-full">
                <Store className="w-3.5 h-3.5 text-blue-500" />
                Cabang: {currentOutletName}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            DigitaCash - Buku Kas & Keuangan Toko
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Catat dan pantau seluruh pemasukan, pengeluaran harian, serta laba bersih toko Anda secara real-time. Pilihan cabang dikendalikan langsung melalui selector cabang di navigasi atas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchOverview();
              fetchTransactions();
            }}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            className="text-xs"
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setTxType('IN');
              setTxCategory('Penjualan Langsung');
              setTxOutletId(effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || ''));
              setTxError('');
              setIsModalOpen(true);
            }}
          >
            Catat Uang Masuk
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-rose-300 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 font-bold text-xs"
            leftIcon={<Minus className="w-4 h-4" />}
            onClick={() => {
              setTxType('OUT');
              setTxCategory('Belanja Bahan Baku');
              setTxOutletId(effectiveOutletId !== 'ALL' ? effectiveOutletId : (outlets[0]?.id || ''));
              setTxError('');
              setIsModalOpen(true);
            }}
          >
            Catat Uang Keluar
          </Button>
        </div>
      </div>

      {/* 2. Kartu Ringkasan Arus Kas Dinamis */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title={`Total Uang Masuk (${isAllSelected ? 'Semua Cabang' : currentOutletName})`}
          value={`Rp ${stats.totalIncome.toLocaleString('id-ID')}`}
          subtext="Otomatis dari penjualan kasir POS & kas manual"
          icon={TrendingUp}
          iconBgColor="bg-emerald-500/10 border-emerald-500/20"
          iconTextColor="text-emerald-500"
          trend={{ value: `Hari Ini: Rp ${stats.todayIncome.toLocaleString('id-ID')}`, isUp: true }}
        />
        <StatCard
          title={`Total Uang Keluar (${isAllSelected ? 'Semua Cabang' : currentOutletName})`}
          value={`Rp ${stats.totalExpense.toLocaleString('id-ID')}`}
          subtext="Belanja bahan baku, operasional, & void kasir"
          icon={TrendingDown}
          iconBgColor="bg-rose-500/10 border-rose-500/20"
          iconTextColor="text-rose-500"
          trend={{ value: `Hari Ini: Rp ${stats.todayExpense.toLocaleString('id-ID')}`, isUp: false }}
        />
        <StatCard
          title={`Laba Bersih (${isAllSelected ? 'Konsolidasi' : currentOutletName})`}
          value={`Rp ${stats.netProfit.toLocaleString('id-ID')}`}
          subtext="Selisih total uang masuk dikurangi pengeluaran"
          icon={DollarSign}
          iconBgColor={stats.netProfit >= 0 ? 'bg-[#0093E5]/10 border-[#0093E5]/20' : 'bg-rose-500/10 border-rose-500/20'}
          iconTextColor={stats.netProfit >= 0 ? 'text-[#0093E5]' : 'text-rose-500'}
          trend={{ value: stats.netProfit >= 0 ? 'SURPLUS (LABA)' : 'DEFISIT', isUp: stats.netProfit >= 0 }}
        />
        <StatCard
          title={`Pajak Penjualan (PPN POS)`}
          value={`Rp ${(stats.totalTax || 0).toLocaleString('id-ID')}`}
          subtext="Total pajak terhimpun dari transaksi kasir POS"
          icon={Receipt}
          iconBgColor="bg-amber-500/10 border-amber-500/20"
          iconTextColor="text-amber-500"
          trend={{ value: `Hari Ini: Rp ${(stats.todayTax || 0).toLocaleString('id-ID')}`, isUp: true }}
        />
      </div>

      {/* 3. Riwayat Mutasi Buku Kas Real-time */}
      <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0093E5]" />
              Catatan Transaksi Buku Kas ({totalCount} Transaksi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aliran kas masuk dan keluar yang tercatat secara kronologis langsung dari database toko Anda.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setTypeFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${typeFilter === 'ALL'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Semua
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('IN')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${typeFilter === 'IN'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Uang Masuk (+)
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('OUT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${typeFilter === 'OUT'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Uang Keluar (-)
              </button>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="max-w-md">
          <SearchInput
            placeholder="Cari deskripsi, kategori, atau metode bayar..."
            value={searchQuery}
            onChange={(val: any) => setSearchQuery(typeof val === 'string' ? val : val?.target?.value || '')}
          />
        </div>

        {/* Transaction List */}
        {isLoadingTx ? (
          <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-[#0093E5]" />
            Memuat catatan buku kas...
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            title="Belum Ada Transaksi Kas"
            description="Belum ada catatan arus kas masuk atau keluar yang sesuai dengan filter pencarian Anda."
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((tx) => {
              const formattedDate = new Date(tx.transactionDate || tx.createdAt).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-900/30 px-2 rounded-xl transition-colors">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tx.type === 'IN'
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                        }`}
                    >
                      {tx.type === 'IN' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{tx.category}</p>
                        {tx.outletName && (
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-slate-400" />
                            {tx.outletName}
                          </span>
                        )}
                        {tx.source === 'POS_ORDER' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                            POS Kasir
                          </span>
                        )}
                        {tx.source === 'POS_VOID' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                            Void Kasir
                          </span>
                        )}
                        {tx.source === 'POS_DEBT_PAYMENT' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                            Pelunasan Kasbon
                          </span>
                        )}
                        {tx.source === 'PURCHASE_ORDER' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                            Pengadaan PO
                          </span>
                        )}
                        {tx.source === 'OCR_SCAN' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                            Scan Nota OCR
                          </span>
                        )}
                        {tx.source === 'STOCK_INITIAL' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                            Modal Stok Awal
                          </span>
                        )}
                        {tx.source === 'DIGIPAY_VAULT' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            Deposit DigitaPay
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tx.description} • <span className="font-mono text-[10px] text-slate-400">{formattedDate}</span>
                        {tx.paymentMethod && (
                          <span className="ml-2 font-mono text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">
                            [{tx.paymentMethod}]
                          </span>
                        )}
                      </p>
                      {Number(tx.taxAmount || 0) > 0 && (
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60">
                            <Receipt className="w-3 h-3 text-amber-500" />
                            Pajak (PPN): Rp {Number(tx.taxAmount).toLocaleString('id-ID')}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            (Dasar Pengenaan Pajak: Rp {(Number(tx.amount || 0) - Number(tx.taxAmount || 0)).toLocaleString('id-ID')})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <span
                        className={`font-black text-xs sm:text-sm font-mono ${tx.type === 'IN' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                      >
                        {tx.type === 'IN' ? '+' : '-'} Rp {Number(tx.amount || 0).toLocaleString('id-ID')}
                      </span>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">{tx.type === 'IN' ? 'Uang Masuk' : 'Uang Keluar'}</p>
                      {Number(tx.taxAmount || 0) > 0 && (
                        <p className="text-[9px] text-amber-600 dark:text-amber-400 font-semibold">
                          Termasuk Pajak Rp {Number(tx.taxAmount).toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>

                    {tx.source === 'MANUAL' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors"
                        title="Hapus transaksi manual ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modal Tambah Transaksi Kas Manual */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={txType === 'IN' ? 'Catat Uang Masuk Toko' : 'Catat Uang Keluar Toko'}
      >
        <form onSubmit={handleSaveTransaction} className="space-y-4">
          {txError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400">
              {txError}
            </div>
          )}

          {/* Pilih Cabang */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Cabang Toko *
            </label>
            <Select
              value={txOutletId}
              onChange={(e) => setTxOutletId(e.target.value)}
              required
            >
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} {o.isMain ? '(Pusat)' : ''}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nominal Uang (Rp) *
            </label>
            <Input
              type="number"
              min="100"
              placeholder="Contoh: 50000"
              value={txAmount}
              onChange={(e) => setTxAmount(Number(e.target.value))}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kategori Transaksi
              </label>
              <Select value={txCategory} onChange={(e) => setTxCategory(e.target.value)}>
                {txType === 'IN' ? (
                  <>
                    <option value="Penjualan Langsung">Penjualan Langsung</option>
                    <option value="Modal Tambahan">Modal Tambahan</option>
                    <option value="Pendapatan Sewa/Jasa">Pendapatan Jasa / Komisi</option>
                    <option value="Pendapatan Lain-lain">Pendapatan Lain-lain</option>
                  </>
                ) : (
                  <>
                    <option value="Belanja Bahan Baku">Belanja Bahan Baku</option>
                    <option value="Operasional Toko">Operasional (Listrik/Air/Gas)</option>
                    <option value="Gaji Karyawan">Gaji & Uang Makan Staf</option>
                    <option value="Sewa Tempat">Sewa Tempat / Ruko</option>
                    <option value="Perbaikan & Servis">Perbaikan Alat / Servis</option>
                    <option value="Pengeluaran Lain-lain">Pengeluaran Lain-lain</option>
                  </>
                )}
              </Select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Metode Bayar
              </label>
              <Select value={txPaymentMethod} onChange={(e) => setTxPaymentMethod(e.target.value)}>
                <option value="CASH">Tunai (Cash)</option>
                <option value="BANK_TRANSFER">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Catatan / Keterangan (Opsional)
            </label>
            <Textarea
              placeholder="Contoh: Beli telur 2kg di pasar tradisional"
              value={txDescription}
              onChange={(e) => setTxDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="ghost" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              isLoading={isSavingTx}
              className={txType === 'IN' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-rose-600 hover:bg-rose-500 text-white'}
            >
              Simpan ke Buku Kas
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
