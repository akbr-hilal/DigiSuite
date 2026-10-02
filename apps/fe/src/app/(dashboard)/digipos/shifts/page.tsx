'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { usePosStore } from '@/store/pos-store';
import { digiPosApi, PosShiftLogItem } from '@/services/api/digipos-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card, StatCard } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import { Clock, DollarSign, CheckCircle2, AlertCircle, Play, Square, History, UserCheck, ArrowLeft, QrCode, CreditCard, FileText, ShoppingBag } from 'lucide-react';

export default function PosShiftPage() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();
  const { activeShift, setActiveShift } = usePosStore();

  const [shiftHistory, setShiftHistory] = useState<PosShiftLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Open Shift
  const [isOpenModalOpen, setIsOpenModalOpen] = useState(false);
  const [startingCashInput, setStartingCashInput] = useState<number | ''>(500000);
  const [openNotes, setOpenNotes] = useState('');
  const [isOpening, setIsOpening] = useState(false);

  // Modal Close Shift
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [targetShiftToClose, setTargetShiftToClose] = useState<PosShiftLogItem | null>(null);
  const [actualCashInput, setActualCashInput] = useState<number | ''>('');
  const [closeNotes, setCloseNotes] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchShiftData = async () => {
    setIsLoading(true);
    try {
      const historyData = await digiPosApi.getShiftHistory(activeOutlet?.id).catch(() => []);
      let shift = await digiPosApi.getActiveShift(activeOutlet?.id || '').catch(() => null);

      // Fallback: If activeShift is null but historyData has an OPEN shift, use it!
      if (!shift && historyData.length > 0) {
        const openShiftFromHistory = historyData.find((s) => s.status === 'OPEN');
        if (openShiftFromHistory) {
          shift = openShiftFromHistory;
        }
      }

      setActiveShift(shift);
      setShiftHistory(historyData);
    } catch (err) {
      console.error('Failed to fetch shift data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShiftData();
  }, [activeOutlet]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOutlet?.id) return;
    setModalError('');
    setIsOpening(true);

    try {
      const newShift = await digiPosApi.openShift({
        outletId: activeOutlet.id,
        startingCash: Number(startingCashInput) || 0,
        notes: openNotes,
      });

      setActiveShift(newShift);
      setIsOpenModalOpen(false);
      setStartingCashInput(500000);
      setOpenNotes('');
      fetchShiftData();
    } catch (err: any) {
      setModalError(err.message || 'Gagal membuka shift kasir.');
    } finally {
      setIsOpening(false);
    }
  };

  const openCloseShiftModal = (shiftToClose?: PosShiftLogItem) => {
    const shift = shiftToClose || activeShift;
    if (!shift) return;
    setTargetShiftToClose(shift);
    setIsCloseModalOpen(true);
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const shiftIdToClose = targetShiftToClose?.id || activeShift?.id;
    if (!shiftIdToClose) return;
    setModalError('');
    setIsClosing(true);

    try {
      await digiPosApi.closeShift(shiftIdToClose, {
        actualCash: Number(actualCashInput) || 0,
        notes: closeNotes,
      });

      setActiveShift(null);
      setTargetShiftToClose(null);
      setIsCloseModalOpen(false);
      setActualCashInput('');
      setCloseNotes('');
      fetchShiftData();
    } catch (err: any) {
      setModalError(err.message || 'Gagal menutup shift kasir.');
    } finally {
      setIsClosing(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top POS Navigation Bar */}
      <PosSubNav />

      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Clock className="w-6 h-6 text-amber-500" />
            Manajemen Sesi Shift Kasir (Shift Control & Audit Logs)
          </span>
        }
        description={`Kelola sesi shift kasir harian, modal kas awal, penutupan kas fisik, dan riwayat audit selisih kas. Cabang: ${activeOutlet?.name || 'Cabang Pusat'}`}
        action={
          <PermissionGuard permission="digipos:open_shift">
            {activeShift ? (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Square className="w-4 h-4" />}
                onClick={() => openCloseShiftModal(activeShift)}
              >
                Tutup Shift Kasir
              </Button>
            ) : (
              <Button
                variant="gradient-tenant"
                size="sm"
                leftIcon={<Play className="w-4 h-4" />}
                onClick={() => setIsOpenModalOpen(true)}
              >
                Buka Shift Kasir Baru
              </Button>
            )}
          </PermissionGuard>
        }
      />

      {/* Active Shift Status Overview */}
      {isLoading ? (
        <div className="p-8 text-center text-xs text-slate-400 font-mono italic bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          Memuat status shift kasir...
        </div>
      ) : activeShift ? (
        <Card className="p-6 space-y-6 border-emerald-500/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="success" size="sm">
                  SHIFT AKTIF (OPEN)
                </Badge>
                <span className="text-xs font-mono font-bold text-slate-400">ID: {activeShift.id}</span>
              </div>
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-500" /> Kasir Bertugas: {activeShift.cashierName || 'Kasir'}
              </h3>
              <p className="text-xs text-slate-500">
                Shift dibuka pada: {new Date(activeShift.openedAt).toLocaleString('id-ID')}
              </p>
            </div>

            <PermissionGuard permission="digipos:open_shift">
              <Button
                variant="danger"
                size="md"
                leftIcon={<Square className="w-4 h-4" />}
                onClick={() => openCloseShiftModal(activeShift)}
              >
                Tutup Shift (Close Cash)
              </Button>
            </PermissionGuard>
          </div>

          {/* Metric Cards Grid for Active Shift Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
            <StatCard
              title="Modal Kas Awal"
              value={`Rp ${Number(activeShift.startingCash || 0).toLocaleString('id-ID')}`}
              icon={<DollarSign className="w-4 h-4 text-emerald-500" />}
              subtext="Kas awal laci"
            />
            <StatCard
              title="Penjualan Tunai"
              value={`Rp ${Number(activeShift.totalCashSales || 0).toLocaleString('id-ID')}`}
              icon={<CheckCircle2 className="w-4 h-4 text-[#0093E5]" />}
              subtext="Uang masuk laci"
            />
            <StatCard
              title="Penjualan QRIS"
              value={`Rp ${Number(activeShift.totalQrisSales || 0).toLocaleString('id-ID')}`}
              icon={<QrCode className="w-4 h-4 text-purple-500" />}
              subtext="Non-tunai QRIS"
            />
            <StatCard
              title="Transfer / Kasbon"
              value={`Rp ${(Number(activeShift.totalBankSales || 0) + Number(activeShift.totalDebtSales || 0)).toLocaleString('id-ID')}`}
              icon={<CreditCard className="w-4 h-4 text-amber-500" />}
              subtext={`Bank: ${Number(activeShift.totalBankSales || 0).toLocaleString('id-ID')} | Kasbon: ${Number(activeShift.totalDebtSales || 0).toLocaleString('id-ID')}`}
            />
            <StatCard
              title="Perkiraan Kas Laci"
              value={`Rp ${Number(activeShift.expectedCash || (Number(activeShift.startingCash || 0) + Number(activeShift.totalCashSales || 0))).toLocaleString('id-ID')}`}
              icon={<Clock className="w-4 h-4 text-emerald-500" />}
              subtext="Total uang fisik laci"
            />
          </div>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Belum Ada Shift Kasir yang Aktif</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Silakan buka shift kasir baru dan masukkan modal awal kas untuk mulai melayani transaksi di Layar Kasir POS.
            </p>
          </div>
          <PermissionGuard permission="digipos:open_shift">
            <Button
              variant="gradient-tenant"
              size="md"
              leftIcon={<Play className="w-4 h-4" />}
              onClick={() => setIsOpenModalOpen(true)}
            >
              Buka Shift Kasir Sekarang
            </Button>
          </PermissionGuard>
        </Card>
      )}

      {/* Tabel Audit Riwayat Shift Kasir */}
      <Card className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-[#0093E5]" />
              Tabel Audit Riwayat Shift Kasir & Rekonsiliasi Kas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rekapitulasi riwayat sesi shift lampau, modal kas, rincian omset pembayaran, dan laporan selisih kas laci.
            </p>
          </div>

          <Badge variant="info" size="sm" className="self-start sm:self-auto">
            {shiftHistory.length} Log Terdaftar
          </Badge>
        </div>

        {/* Mobile View: Clean Touch Cards (No horizontal scroll!) */}
        <div className="lg:hidden space-y-3">
          {isLoading ? (
            <div className="p-6 text-center text-slate-400 text-xs italic">
              Memuat riwayat sesi shift kasir...
            </div>
          ) : shiftHistory.length > 0 ? (
            shiftHistory.map((s) => {
              const diff = Number(s.difference || 0);

              return (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">
                          {s.cashierName || 'Kasir'}
                        </span>
                        {s.status === 'OPEN' ? (
                          <Badge variant="success" size="sm">
                            OPEN
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            CLOSED
                          </Badge>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Buka: {new Date(s.openedAt).toLocaleString('id-ID')}
                      </p>
                      {s.closedAt && (
                        <p className="text-[10px] text-slate-400 font-mono">
                          Tutup: {new Date(s.closedAt).toLocaleString('id-ID')}
                        </p>
                      )}
                    </div>

                    <div>
                      {s.status === 'OPEN' ? (
                        <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          Aktif
                        </span>
                      ) : diff === 0 ? (
                        <Badge variant="success" size="sm">
                          PAS
                        </Badge>
                      ) : diff < 0 ? (
                        <Badge variant="danger" size="sm">
                          MINUS (Rp {Math.abs(diff).toLocaleString('id-ID')})
                        </Badge>
                      ) : (
                        <Badge variant="warning" size="sm">
                          LEBIH (+Rp {diff.toLocaleString('id-ID')})
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Shift Numbers Grid */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-[11px]">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Modal Awal</span>
                      <strong className="font-mono font-bold text-slate-700 dark:text-slate-300">
                        Rp {Number(s.startingCash || 0).toLocaleString('id-ID')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Penjualan Tunai</span>
                      <strong className="font-mono font-bold text-[#0093E5]">
                        Rp {Number(s.totalCashSales || 0).toLocaleString('id-ID')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Total Omset</span>
                      <strong className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        Rp {Number(s.totalSales || 0).toLocaleString('id-ID')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Kas Fisik Ending</span>
                      <strong className="font-mono font-bold text-slate-900 dark:text-white">
                        {s.status === 'CLOSED' ? `Rp ${Number(s.endingCash || 0).toLocaleString('id-ID')}` : '-'}
                      </strong>
                    </div>
                  </div>

                  {s.status === 'OPEN' && (
                    <div className="pt-1">
                      <PermissionGuard permission="digipos:open_shift">
                        <Button
                          variant="danger"
                          size="sm"
                          className="w-full"
                          leftIcon={<Square className="w-3.5 h-3.5" />}
                          onClick={() => openCloseShiftModal(s)}
                        >
                          Tutup Shift Kasir Sekarang
                        </Button>
                      </PermissionGuard>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-slate-400 text-xs italic">
              Belum ada riwayat sesi shift kasir.
            </div>
          )}
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden lg:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu Sesi (Buka / Tutup)</TableHead>
                <TableHead>Kasir Bertugas</TableHead>
                <TableHead className="text-right">Modal Awal</TableHead>
                <TableHead className="text-right">Penjualan Tunai</TableHead>
                <TableHead>Rincian Omset Pembayaran</TableHead>
                <TableHead className="text-right">Perkiraan Kas</TableHead>
                <TableHead className="text-right">Kas Fisik (Ending)</TableHead>
                <TableHead className="text-center">Selisih Kas</TableHead>
                <TableHead className="text-center">Status / Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-6 text-slate-400 text-xs italic">
                    Memuat riwayat sesi shift kasir...
                  </TableCell>
                </TableRow>
              ) : shiftHistory.length > 0 ? (
                shiftHistory.map((s) => {
                  const diff = Number(s.difference || 0);

                  return (
                    <TableRow key={s.id}>
                      <TableCell className="space-y-0.5">
                        <p className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                          {new Date(s.openedAt).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {s.closedAt ? `Tutup: ${new Date(s.closedAt).toLocaleTimeString('id-ID')}` : 'Masih Berlangsung'}
                        </p>
                      </TableCell>

                      <TableCell className="text-xs font-semibold text-slate-900 dark:text-white">
                        {s.cashierName || 'Kasir'}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs">
                        Rp {Number(s.startingCash || 0).toLocaleString('id-ID')}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs text-[#0093E5] font-bold">
                        Rp {Number(s.totalCashSales || 0).toLocaleString('id-ID')}
                      </TableCell>

                      <TableCell className="space-y-1">
                        <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 font-bold">
                            Cash: Rp {Number(s.totalCashSales || 0).toLocaleString('id-ID')}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-bold">
                            QRIS: Rp {Number(s.totalQrisSales || 0).toLocaleString('id-ID')}
                          </span>
                          {Number(s.totalBankSales || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 font-bold">
                              Bank: Rp {Number(s.totalBankSales || 0).toLocaleString('id-ID')}
                            </span>
                          )}
                          {Number(s.totalDebtSales || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 font-bold">
                              Kasbon: Rp {Number(s.totalDebtSales || 0).toLocaleString('id-ID')}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono">
                          Total Omset: <strong>Rp {Number(s.totalSales || 0).toLocaleString('id-ID')}</strong> ({s.totalOrdersCount || 0} Trx)
                        </p>
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs">
                        Rp {Number(s.expectedCash || 0).toLocaleString('id-ID')}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-extrabold text-slate-900 dark:text-white">
                        {s.status === 'CLOSED' ? `Rp ${Number(s.endingCash || 0).toLocaleString('id-ID')}` : '-'}
                      </TableCell>

                      <TableCell className="text-center font-mono text-xs font-bold">
                        {s.status === 'OPEN' ? (
                          <span className="text-slate-400">-</span>
                        ) : diff === 0 ? (
                          <Badge variant="success" size="sm">
                            PAS (Rp 0)
                          </Badge>
                        ) : diff < 0 ? (
                          <Badge variant="danger" size="sm">
                            MINUS (Rp {Math.abs(diff).toLocaleString('id-ID')})
                          </Badge>
                        ) : (
                          <Badge variant="warning" size="sm">
                            LEBIH (+Rp {diff.toLocaleString('id-ID')})
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-center">
                        {s.status === 'OPEN' ? (
                          <PermissionGuard permission="digipos:open_shift">
                            <Button
                              variant="danger"
                              size="xs"
                              leftIcon={<Square className="w-3.5 h-3.5" />}
                              onClick={() => openCloseShiftModal(s)}
                            >
                              Tutup Shift
                            </Button>
                          </PermissionGuard>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            CLOSED
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-6 text-slate-400 text-xs italic">
                    Belum ada riwayat sesi shift kasir.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Modal Buka Shift */}
      <Modal
        isOpen={isOpenModalOpen}
        onClose={() => setIsOpenModalOpen(false)}
        title="Buka Shift Kasir Baru (Open Shift)"
        size="sm"
      >
        <form onSubmit={handleOpenShift} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {modalError}
            </div>
          )}

          <Input
            label="Nominal Modal Kas Awal Laci (Rp)"
            type="number"
            required
            placeholder="Contoh: 500000"
            value={startingCashInput}
            onChange={(e) => setStartingCashInput(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Input
            label="Catatan Pembukaan Shift (Opsional)"
            placeholder="misal: Pecahan uang 50rb & 20rb lengkap..."
            value={openNotes}
            onChange={(e) => setOpenNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsOpenModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isOpening}>
              Konfirmasi Buka Shift
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tutup Shift (Close Shift) */}
      <Modal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        title="Tutup Shift Kasir (Rekonsiliasi Kas Laci)"
        size="md"
      >
        <form onSubmit={handleCloseShift} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {modalError}
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span>Modal Kas Awal:</span>
              <span>Rp {Number(targetShiftToClose?.startingCash || activeShift?.startingCash || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-[#0093E5] font-bold">
              <span>Penjualan Tunai (Cash):</span>
              <span>+ Rp {Number(targetShiftToClose?.totalCashSales || activeShift?.totalCashSales || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between text-purple-600 font-bold">
              <span>Penjualan QRIS:</span>
              <span>+ Rp {Number(targetShiftToClose?.totalQrisSales || activeShift?.totalQrisSales || 0).toLocaleString('id-ID')}</span>
            </div>
            <div className="flex justify-between pt-2 border-t text-sm font-extrabold text-amber-500">
              <span>Perkiraan Kas Laci (Expected):</span>
              <span>Rp {Number(targetShiftToClose?.expectedCash || activeShift?.expectedCash || 0).toLocaleString('id-ID')}</span>
            </div>
          </div>

          <Input
            label="Nominal Uang Tunai Fisik di Laci Kasir saat Tutup (Rp)"
            type="number"
            required
            placeholder="Hitung uang tunai fisik laci lalu masukkan di sini..."
            value={actualCashInput}
            onChange={(e) => setActualCashInput(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Input
            label="Catatan Rekonsiliasi Kas / Penjelasan Selisih"
            placeholder="misal: Pas 100%, atau selisih 5rb karena pecahan kembalian habis..."
            value={closeNotes}
            onChange={(e) => setCloseNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsCloseModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="danger" isLoading={isClosing}>
              Konfirmasi Tutup Shift Kasir
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
