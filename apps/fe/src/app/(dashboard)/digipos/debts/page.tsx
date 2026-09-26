'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi, PosDebtItem } from '@/services/api/digipos-api';
import { profileApi } from '@/services/api/profile-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card, StatCard } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input, Select } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import { SearchInput } from '@/components/ui/search-input';
import {
  FileText,
  DollarSign,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Search,
  Plus,
  History,
  CreditCard,
  QrCode,
  Calendar,
  LayoutDashboard,
  Terminal,
  Package,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';

export default function PosDebtsPage() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [debts, setDebts] = useState<PosDebtItem[]>([]);
  const [tenantCategory, setTenantCategory] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNPAID' | 'PARTIAL' | 'PAID'>('ALL');

  // Pay Debt Modal State
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<PosDebtItem | null>(null);
  const [payAmountInput, setPayAmountInput] = useState<number | ''>('');
  const [payMethod, setPayMethod] = useState<'CASH' | 'QRIS' | 'TRANSFER'>('CASH');
  const [payNotes, setPayNotes] = useState('');
  const [isProcessingPay, setIsProcessingPay] = useState(false);
  const [payError, setPayError] = useState('');

  // Debt Payment History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyDebt, setHistoryDebt] = useState<PosDebtItem | null>(null);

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

  const fetchDebtsData = async () => {
    setIsLoading(true);
    try {
      const [debtsData, tenantProfile] = await Promise.all([
        digiPosApi.getDebts({ status: statusFilter !== 'ALL' ? statusFilter : undefined, search: searchQuery }).catch(() => []),
        profileApi.getTenantProfile().catch(() => null),
      ]);
      setDebts(debtsData);
      if (tenantProfile) {
        setTenantCategory(tenantProfile.businessCategory || '');
      }
    } catch (err) {
      console.error('Failed to fetch debts data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDebtsData();
  }, [statusFilter, searchQuery]);

  const handleOpenPayModal = (debt: PosDebtItem) => {
    setSelectedDebt(debt);
    setPayAmountInput(Number(debt.remainingAmount));
    setPayMethod('CASH');
    setPayNotes('');
    setPayError('');
    setIsPayModalOpen(true);
  };

  const handleOpenHistoryModal = async (debt: PosDebtItem) => {
    try {
      const fullDetail = await digiPosApi.getDebtDetail(debt.id);
      setHistoryDebt(fullDetail);
      setIsHistoryModalOpen(true);
    } catch (err) {
      console.error('Failed to fetch debt detail:', err);
    }
  };

  const handlePayDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt) return;
    setPayError('');

    const amount = Number(payAmountInput) || 0;
    if (amount <= 0) {
      setPayError('Nominal pembayaran harus lebih besar dari 0.');
      return;
    }

    setIsProcessingPay(true);
    try {
      await digiPosApi.payDebt(selectedDebt.id, {
        amount,
        method: payMethod,
        notes: payNotes,
      });

      setIsPayModalOpen(false);
      setSelectedDebt(null);
      fetchDebtsData();
    } catch (err: any) {
      setPayError(err.message || 'Gagal memproses pembayaran cicilan kasbon.');
    } finally {
      setIsProcessingPay(false);
    }
  };

  // Stat calculations
  const totalActiveRemaining = debts
    .filter((d) => d.status !== 'PAID')
    .reduce((sum, d) => sum + Number(d.remainingAmount), 0);

  const todayStr = new Date().toISOString().split('T')[0];
  const overdueCount = debts.filter((d) => d.status !== 'PAID' && d.dueDate && d.dueDate <= todayStr).length;
  const debtorCount = new Set(debts.filter((d) => d.status !== 'PAID').map((d) => d.customerId)).size;
  const settledCount = debts.filter((d) => d.status === 'PAID').length;

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top POS Navigation Bar */}
      <PosSubNav />

      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <FileText className="w-6 h-6 text-rose-500" />
            Manajemen Piutang & Kasbon Pelanggan (Accounts Receivable)
          </span>
        }
        description="Kelola tagihan kasbon pelanggan toko, histori DP/pencicilan, batas jatuh tempo, dan pelunasan piutang."
      />

      {/* Quick Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <Link href="/digipos">
          <Button variant="outline" size="sm" leftIcon={<LayoutDashboard className="w-4 h-4" />}>
            Dashboard POS
          </Button>
        </Link>
        <PermissionGuard permission="digipos:checkout">
          <Link href="/digipos/terminal">
            <Button variant="outline" size="sm" leftIcon={<Terminal className="w-4 h-4 text-[#0093E5]" />}>
              Layar Kasir Terminal
            </Button>
          </Link>
        </PermissionGuard>
        {isFnB && (
          <Link href="/digipos/tables">
            <Button variant="outline" size="sm" leftIcon={<UtensilsCrossed className="w-4 h-4 text-[#0093E5]" />}>
              Denah Meja F&B
            </Button>
          </Link>
        )}
        <Link href="/digipos/debts">
          <Button variant="gradient-tenant" size="sm" leftIcon={<FileText className="w-4 h-4" />}>
            Piutang & Kasbon Pelanggan
          </Button>
        </Link>
        <Link href="/digipos/promos">
          <Button variant="outline" size="sm" leftIcon={<Ticket className="w-4 h-4 text-amber-500" />}>
            Promo & Voucher
          </Button>
        </Link>
      </div>

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          title="Total Piutang Aktif"
          value={`Rp ${totalActiveRemaining.toLocaleString('id-ID')}`}
          icon={<DollarSign className="w-5 h-5 text-rose-500" />}
          subtext="Sisa kasbon durasi aktif"
        />
        <StatCard
          title="Jatuh Tempo Hari Ini"
          value={`${overdueCount} Tagihan`}
          icon={<AlertCircle className="w-5 h-5 text-amber-500" />}
          subtext="Perlu segera ditagih"
        />
        <StatCard
          title="Pelanggan Berhutang"
          value={`${debtorCount} Pelanggan`}
          icon={<Users className="w-5 h-5 text-[#0093E5]" />}
          subtext="Memiliki saldo kasbon"
        />
        <StatCard
          title="Kasbon Lunas (Paid)"
          value={`${settledCount} Record`}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
          subtext="Pelunasan selesai"
        />
      </div>

      {/* Main Table Card */}
      <Card className="p-6 space-y-4">
        {/* Filter Bar & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="w-full sm:w-72">
            <SearchInput
              value={searchQuery}
              onChange={(val) => setSearchQuery(val)}
              placeholder="Cari nama atau No HP pelanggan..."
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {[
              { id: 'ALL', label: 'Semua Status' },
              { id: 'UNPAID', label: 'Belum Bayar (Unpaid)' },
              { id: 'PARTIAL', label: 'Dicicil (Partial)' },
              { id: 'PAID', label: 'Lunas (Paid)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Debts Table */}
        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono italic">
            Memuat daftar piutang kasbon pelanggan...
          </div>
        ) : debts.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Jatuh Tempo</TableHead>
                <TableHead>Total Tagihan</TableHead>
                <TableHead>Sudah Dibayar</TableHead>
                <TableHead>Sisa Hutang</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debts.map((d) => {
                let statusBadge = (
                  <Badge variant="danger" size="sm">
                    🔴 BELUM BAYAR
                  </Badge>
                );
                if (d.status === 'PARTIAL') {
                  statusBadge = (
                    <Badge variant="warning" size="sm">
                      🟡 DICICIL (PARTIAL)
                    </Badge>
                  );
                } else if (d.status === 'PAID') {
                  statusBadge = (
                    <Badge variant="success" size="sm">
                      🟢 LUNAS
                    </Badge>
                  );
                }

                const isOverdue = d.status !== 'PAID' && d.dueDate && d.dueDate <= todayStr;

                return (
                  <TableRow key={d.id}>
                    <TableCell>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white text-xs">
                          {d.customer?.name || 'Pelanggan Umum'}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {d.customer?.phoneNumber || 'Tanpa No HP'}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <span className={`text-xs font-mono font-semibold ${isOverdue ? 'text-rose-500 font-bold' : ''}`}>
                        {d.dueDate ? d.dueDate : '—'}
                      </span>
                    </TableCell>

                    <TableCell className="font-mono text-xs text-slate-900 dark:text-white font-bold">
                      Rp {Number(d.totalAmount).toLocaleString('id-ID')}
                    </TableCell>

                    <TableCell className="font-mono text-xs text-emerald-600 font-bold">
                      Rp {Number(d.paidAmount).toLocaleString('id-ID')}
                    </TableCell>

                    <TableCell className="font-mono text-xs text-rose-500 font-bold">
                      Rp {Number(d.remainingAmount).toLocaleString('id-ID')}
                    </TableCell>

                    <TableCell>{statusBadge}</TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<History className="w-3.5 h-3.5 text-[#0093E5]" />}
                          onClick={() => handleOpenHistoryModal(d)}
                        >
                          Histori
                        </Button>
                        {d.status !== 'PAID' && (
                          <Button
                            variant="gradient-tenant"
                            size="xs"
                            leftIcon={<DollarSign className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenPayModal(d)}
                          >
                            Bayar / Cicil
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs italic">
            Belum ada record piutang kasbon pelanggan yang tercatat.
          </div>
        )}
      </Card>

      {/* Pay / Settle Debt Modal */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title="Pencatatan Bayar / Cicil Kasbon Pelanggan"
        size="sm"
      >
        <form onSubmit={handlePayDebtSubmit} className="space-y-4">
          {payError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {payError}
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs font-mono">
            <p>
              Pelanggan: <strong>{selectedDebt?.customer?.name || 'Pelanggan'}</strong>
            </p>
            <p>
              Sisa Hutang: <strong className="text-rose-500">Rp {Number(selectedDebt?.remainingAmount || 0).toLocaleString('id-ID')}</strong>
            </p>
          </div>

          <Input
            label="Nominal Pembayaran / Cicilan (Rp)"
            type="number"
            required
            placeholder="0"
            value={payAmountInput}
            onChange={(e) => setPayAmountInput(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Select
            label="Metode Pembayaran"
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as any)}
          >
            <option value="CASH">Tunai (Cash)</option>
            <option value="QRIS">QRIS / E-Wallet</option>
            <option value="TRANSFER">Transfer Bank</option>
          </Select>

          <Input
            label="Catatan Pembayaran (Opsional)"
            placeholder="misal: Cicilan ke-2, Lunas bayar tunai di toko..."
            value={payNotes}
            onChange={(e) => setPayNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsPayModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isProcessingPay}>
              Simpan Pembayaran
            </Button>
          </div>
        </form>
      </Modal>

      {/* Debt Payment History Modal */}
      <Modal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        title={`Histori Cicilan — ${historyDebt?.customer?.name || 'Pelanggan'}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs font-mono text-center">
            <div>
              <p className="text-[10px] text-slate-400">Total Tagihan</p>
              <p className="font-bold">Rp {Number(historyDebt?.totalAmount || 0).toLocaleString('id-ID')}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Sudah Dibayar</p>
              <p className="font-bold text-emerald-500">Rp {Number(historyDebt?.paidAmount || 0).toLocaleString('id-ID')}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Sisa Hutang</p>
              <p className="font-bold text-rose-500">Rp {Number(historyDebt?.remainingAmount || 0).toLocaleString('id-ID')}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-xs text-slate-900 dark:text-white">Riwayat Transaksi Masuk:</h4>
            {historyDebt?.payments && historyDebt.payments.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {historyDebt.payments.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-600">
                        + Rp {Number(p.amount).toLocaleString('id-ID')} ({p.method})
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {new Date(p.paidAt).toLocaleString('id-ID')} {p.notes ? `• ${p.notes}` : ''}
                      </p>
                    </div>
                    <Badge variant="success" size="sm">
                      Diterima
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">
                Belum ada histori pembayaran cicilan.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button variant="outline" onClick={() => setIsHistoryModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
