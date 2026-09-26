'use client';

import { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle2,
  CreditCard,
  Building,
  Search,
  RefreshCw,
  XCircle,
  Clock,
  ExternalLink,
  Filter,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';

export default function SuperAdminInvoices() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Cancel State
  const [selectedInvoiceForCancel, setSelectedInvoiceForCancel] = useState<any | null>(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isProcessingCancel, setIsProcessingCancel] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');
  const [actionErrorMessage, setActionErrorMessage] = useState('');

  const fetchInvoices = async () => {
    setIsLoading(true);
    try {
      const data = await superAdminApi.getAllInvoices();
      setInvoices(data || []);
    } catch (err) {
      console.error('Failed to fetch internal invoices:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleOpenCancelModal = (inv: any) => {
    setSelectedInvoiceForCancel(inv);
    setCancelReason('');
    setActionErrorMessage('');
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancelInvoice = async () => {
    if (!selectedInvoiceForCancel) return;
    setIsProcessingCancel(true);
    setActionErrorMessage('');
    try {
      const res = await superAdminApi.cancelInvoice(
        selectedInvoiceForCancel.id || selectedInvoiceForCancel.invoiceNumber,
        cancelReason.trim() || undefined,
      );
      setActionSuccessMessage(
        res.message || `Invoice ${selectedInvoiceForCancel.invoiceNumber} berhasil dibatalkan dan masa aktif tenant disesuaikan.`,
      );
      setIsCancelModalOpen(false);
      await fetchInvoices();
    } catch (err: any) {
      setActionErrorMessage(err?.response?.data?.message || err?.message || 'Gagal membatalkan invoice.');
    } finally {
      setIsProcessingCancel(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const matchesSearch =
      (inv.invoiceNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.tenantName || inv.tenant?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (inv.moduleName || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || (inv.status || '').toUpperCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalRevenue = invoices
    .filter((inv) => inv.status === 'PAID')
    .reduce((acc, curr) => acc + Number(curr.amountIdr || curr.totalAmount || curr.amount || 0), 0);

  const totalPending = invoices
    .filter((inv) => inv.status === 'PENDING')
    .reduce((acc, curr) => acc + Number(curr.amountIdr || curr.totalAmount || curr.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header & Metrics Summary */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-amber-500" />
            Riwayat Invoice Subskripsi Modul (IDR)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pencatatan faktur pembayaran subskripsi modul dari seluruh tenant via Gateway Pembayaran Resmi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-xl text-right">
            <p className="text-[10px] text-amber-500 font-bold uppercase">Total Pendapatan Terbayar</p>
            <p className="text-lg font-black text-[#FF6B00]">Rp {totalRevenue.toLocaleString('id-ID')}</p>
          </div>

          <button
            onClick={fetchInvoices}
            disabled={isLoading}
            className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl transition-all shadow-sm flex items-center gap-1.5 text-xs font-bold"
            title="Refresh Data Invoice"
          >
            <RefreshCw className={`w-4 h-4 text-[#0093E5] ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {actionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center justify-between shadow-sm">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            {actionSuccessMessage}
          </span>
          <button
            onClick={() => setActionSuccessMessage('')}
            className="text-xs text-emerald-700 dark:text-emerald-300 underline font-semibold ml-4"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Invoices Table Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        {/* Filters Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/50 dark:bg-slate-950/50">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Daftar Invoice Terproses
            </span>
            <span className="text-[11px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-mono font-bold">
              {filteredInvoices.length} Total
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Status Filter */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1 text-xs">
              <Filter className="w-3 h-3 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-700 dark:text-slate-300 focus:outline-none text-xs cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="PAID">PAID (Lunas)</option>
                <option value="PENDING">PENDING (Menunggu)</option>
                <option value="CANCELLED">CANCELLED (Dibatalkan)</option>
                <option value="EXPIRED">EXPIRED (Kadaluwarsa)</option>
                <option value="FAILED">FAILED (Gagal)</option>
              </select>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Cari no invoice / tenant..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-amber-500 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100/70 dark:bg-slate-950 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">No. Invoice</th>
                <th className="p-4">Nama Tenant</th>
                <th className="p-4">Paket / Modul Subskripsi</th>
                <th className="p-4">Jumlah (IDR)</th>
                <th className="p-4">Metode Pembayaran</th>
                <th className="p-4">Waktu Transaksi</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((inv: any, idx: number) => {
                  const tenantName = inv.tenantName || inv.tenant?.name || '-';
                  const moduleName = inv.moduleName || '-';
                  const amount = Number(inv.amountIdr || inv.totalAmount || inv.amount || 0);

                  return (
                    <tr
                      key={inv.id || inv.invoiceNumber || idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="p-4">
                        <span className="font-mono font-bold text-[#0093E5] block">
                          {inv.invoiceNumber || '-'}
                        </span>
                        {inv.paymentLinkUrl && inv.status === 'PENDING' && (
                          <a
                            href={inv.paymentLinkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-amber-500 hover:underline flex items-center gap-0.5 mt-0.5"
                          >
                            Buka Link Bayar <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </td>
                      <td className="p-4 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{tenantName}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 font-medium">
                        <span className="bg-[#0093E5]/10 text-[#0093E5] px-2 py-0.5 rounded text-[11px] font-bold">
                          {moduleName}
                        </span>
                      </td>
                      <td className="p-4 font-extrabold text-slate-900 dark:text-white font-mono">
                        Rp {amount.toLocaleString('id-ID')}
                      </td>
                      <td className="p-4">
                        <span className="bg-blue-500/10 text-[#0093E5] border border-blue-500/20 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 w-fit">
                          <CreditCard className="w-3 h-3 text-[#0093E5]" />
                          {inv.paymentMethod || 'GATEWAY'}
                        </span>
                      </td>
                      <td className="p-4 text-slate-500 font-mono text-[11px]">
                        {inv.paidAt
                          ? new Date(inv.paidAt).toLocaleString('id-ID')
                          : inv.createdAt
                          ? new Date(inv.createdAt).toLocaleString('id-ID')
                          : '-'}
                      </td>
                      <td className="p-4">
                        {inv.status === 'PAID' ? (
                          <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 text-[10px] flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3.5 h-3.5" /> PAID
                          </span>
                        ) : inv.status === 'CANCELLED' ? (
                          <span className="text-rose-600 font-bold bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 text-[10px] flex items-center gap-1 w-fit">
                            <XCircle className="w-3.5 h-3.5" /> CANCELLED
                          </span>
                        ) : inv.status === 'EXPIRED' ? (
                          <span className="text-rose-500 font-bold bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 text-[10px] flex items-center gap-1 w-fit">
                            <XCircle className="w-3.5 h-3.5" /> EXPIRED
                          </span>
                        ) : inv.status === 'FAILED' ? (
                          <span className="text-red-600 font-bold bg-red-500/10 px-2.5 py-1 rounded-full border border-red-500/20 text-[10px] flex items-center gap-1 w-fit">
                            <XCircle className="w-3.5 h-3.5" /> FAILED
                          </span>
                        ) : (
                          <span className="text-amber-500 font-bold bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20 text-[10px] flex items-center gap-1 w-fit">
                            <Clock className="w-3.5 h-3.5" /> PENDING
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {inv.status === 'PAID' || inv.status === 'PENDING' ? (
                          <button
                            onClick={() => handleOpenCancelModal(inv)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1 shadow-sm"
                            title="Batalkan Invoice & Sesuaikan Masa Aktif Tenant"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Batalkan</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-mono italic">
                            -
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-xs text-slate-400">
                    <FileText className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                    <p className="font-bold text-slate-600 dark:text-slate-400">
                      Belum Ada Tagihan Invoice Subskripsi
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                      Invoice baru akan tercatat otomatis saat tenant melakukan checkout paket atau add-on modul.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal: Cancel Invoice & Recalculate Subscription Expiry */}
      <Modal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Konfirmasi Pembatalan Invoice & Penyesuaian Lisensi"
        size="md"
      >
        <div className="space-y-4">
          {actionErrorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {actionErrorMessage}
            </div>
          )}

          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/40 text-xs text-amber-900 dark:text-amber-300 space-y-2">
            <p className="font-bold flex items-center gap-1 text-sm text-amber-950 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" /> Perhatian SuperAdmin:
            </p>
            <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
              Membatalkan tagihan ini akan mengubah statusnya menjadi <strong className="font-bold text-amber-950 dark:text-amber-100">CANCELLED</strong>, mengurangi total pendapatan terbayar, dan <strong className="font-bold text-amber-950 dark:text-amber-100">secara otomatis menghitung ulang masa aktif lisensi tenant serta modul-modul terkait</strong> berdasarkan tagihan berbayar yang masih valid.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-500">No. Invoice:</span>
              <strong className="text-[#0093E5] font-bold">{selectedInvoiceForCancel?.invoiceNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nama Tenant:</span>
              <strong className="text-slate-900 dark:text-white font-bold">{selectedInvoiceForCancel?.tenantName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Paket / Modul:</span>
              <span className="text-slate-900 dark:text-white font-bold">{selectedInvoiceForCancel?.moduleName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nominal:</span>
              <span className="text-slate-900 dark:text-white font-bold">
                Rp {Number(selectedInvoiceForCancel?.amountIdr || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-2">
              <span className="text-slate-500">Status Saat Ini:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{selectedInvoiceForCancel?.status}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Alasan Pembatalan (Opsional):
            </label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Misal: Koreksi transaksi uji coba gateway..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setIsCancelModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isProcessingCancel}
              onClick={handleConfirmCancelInvoice}
            >
              Ya, Batalkan Invoice & Hitung Ulang Lisensi
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
