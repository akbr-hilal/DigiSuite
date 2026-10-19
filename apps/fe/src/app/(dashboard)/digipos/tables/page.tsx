'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi, PosTableItem } from '@/services/api/digipos-api';
import { profileApi } from '@/services/api/profile-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card, StatCard } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input, Select } from '@/components/ui/form-controls';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  ArrowLeft,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  LayoutDashboard,
  Terminal,
  Ticket,
  ArrowRightLeft,
} from 'lucide-react';

export default function PosTablesPage() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [tables, setTables] = useState<PosTableItem[]>([]);
  const [tenantCategory, setTenantCategory] = useState<string>('');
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
        catLower.includes('warung') ||
        catLower.includes('kopi'))
  );

  // Modal Create / Edit Table State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<PosTableItem | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [capacity, setCapacity] = useState<number | ''>(4);
  const [status, setStatus] = useState<'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING'>('AVAILABLE');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Move Table Modal State
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [fromTableId, setFromTableId] = useState('');
  const [toTableId, setToTableId] = useState('');
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState('');

  const fetchTables = async () => {
    setIsLoading(true);
    try {
      const [data, tenantProfile] = await Promise.all([
        digiPosApi.getTables(activeOutlet?.id).catch(() => []),
        profileApi.getTenantProfile().catch(() => null),
      ]);
      setTables(data);
      if (tenantProfile) {
        setTenantCategory(tenantProfile.businessCategory || '');
      }
    } catch (err) {
      console.error('Failed to fetch tables:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, [activeOutlet]);

  const handleOpenCreateModal = () => {
    setEditingTable(null);
    setTableNumber('');
    setCapacity(4);
    setStatus('AVAILABLE');
    setNotes('');
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (t: PosTableItem) => {
    setEditingTable(t);
    setTableNumber(t.tableNumber);
    setCapacity(t.capacity);
    setStatus(t.status);
    setNotes(t.notes || '');
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSaveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setIsSaving(true);

    try {
      const payload = {
        outletId: activeOutlet?.id,
        tableNumber,
        capacity: Number(capacity) || 4,
        status,
        notes,
      };

      if (editingTable) {
        await digiPosApi.updateTable(editingTable.id, payload);
      } else {
        await digiPosApi.createTable(payload);
      }

      setIsModalOpen(false);
      fetchTables();
    } catch (err: any) {
      setModalError(err.message || 'Gagal menyimpan data meja.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTable = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus meja ini?')) return;
    try {
      await digiPosApi.deleteTable(id);
      fetchTables();
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus meja.');
    }
  };

  const handleMoveTableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromTableId || !toTableId) return;
    setMoveError('');
    setIsMoving(true);

    try {
      await digiPosApi.moveTable(fromTableId, toTableId);
      setIsMoveModalOpen(false);
      setFromTableId('');
      setToTableId('');
      fetchTables();
    } catch (err: any) {
      setMoveError(err.message || 'Gagal memindahkan meja pesanan.');
    } finally {
      setIsMoving(false);
    }
  };

  const availableCount = tables.filter((t) => t.status === 'AVAILABLE').length;
  const occupiedCount = tables.filter((t) => t.status === 'OCCUPIED').length;
  const reservedCount = tables.filter((t) => t.status === 'RESERVED').length;

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top POS Navigation Bar */}
      <PosSubNav />

      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-amber-500" />
            Manajemen Meja Restoran & Denah Layout (F&B Table Control)
          </span>
        }
        description="Kelola denah meja restoran, status terisi (Open Tab), pindah meja (Move Table), dan kapasitas tempat duduk."
        action={
          isFnB ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<ArrowRightLeft className="w-4 h-4 text-[#0093E5]" />}
                onClick={() => setIsMoveModalOpen(true)}
              >
                Pindah Meja (Move Table)
              </Button>
              <PermissionGuard permission="digipos:checkout">
                <Button
                  variant="gradient-tenant"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={handleOpenCreateModal}
                >
                  Buat Meja Baru
                </Button>
              </PermissionGuard>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/digipos/terminal">
                <Button variant="gradient-tenant" size="sm" leftIcon={<Terminal className="w-4 h-4" />}>
                  Buka Layar Kasir Terminal
                </Button>
              </Link>
            </div>
          )
        }
      />

      {/* Non-F&B Notice Banner */}
      {!isFnB && tenantCategory && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-500" />
            <div>
              <p className="font-bold">Informasi Kategori Bisnis Tenant</p>
              <p className="mt-0.5">
                Fitur Manajemen Meja & Denah Layout dikhususkan untuk Tenant bertipe <strong>Food & Beverage (Restoran, Kafe, Bistro)</strong>. Kategori bisnis toko Anda saat ini: <strong>&quot;{tenantCategory}&quot;</strong>. Anda dapat memperbarui kategori di menu <Link href="/tenant-settings" className="underline font-bold">Pengaturan Tenant</Link>.
              </p>
            </div>
          </div>
          <Link href="/digipos/terminal">
            <Button variant="outline" size="xs" leftIcon={<Terminal className="w-3.5 h-3.5 text-[#0093E5]" />}>
              Ke Layar Kasir
            </Button>
          </Link>
        </div>
      )}

      {/* Quick Sub-Navigation Bar */}
      {/* <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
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
        <Link href="/digipos/tables">
          <Button variant="gradient-tenant" size="sm" leftIcon={<UtensilsCrossed className="w-4 h-4" />}>
            Denah Meja Restoran
          </Button>
        </Link>
        <Link href="/digipos/promos">
          <Button variant="outline" size="sm" leftIcon={<Ticket className="w-4 h-4 text-amber-500" />}>
            Promo & Voucher
          </Button>
        </Link>
      </div> */}

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          title="Total Meja Restoran"
          value={`${tables.length} Meja`}
          icon={<UtensilsCrossed className="w-5 h-5 text-[#0093E5]" />}
          subtext="Seluruh cabang aktif"
        />
        <StatCard
          title="Meja Kosong (Ready)"
          value={`${availableCount} Meja`}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
          subtext="Siap diduduki"
        />
        <StatCard
          title="Meja Terisi (Occupied)"
          value={`${occupiedCount} Meja`}
          icon={<Clock className="w-5 h-5 text-rose-500" />}
          subtext="Sedang makan / Open Tab"
        />
        <StatCard
          title="Meja Booking (Reserved)"
          value={`${reservedCount} Meja`}
          icon={<AlertCircle className="w-5 h-5 text-amber-500" />}
          subtext="Reservasi jam tertentu"
        />
      </div>

      {/* Visual Floor Plan Grid Layout */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <UtensilsCrossed className="w-5 h-5 text-amber-500" /> Denah Visual Layout Meja (Floor Plan)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Klik pada meja untuk melihat opsi status atau memperbarui informasi meja.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Available
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Occupied
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Reserved
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Cleaning
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400 font-mono italic">
            Memuat layout denah meja restoran...
          </div>
        ) : tables.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {tables.map((t) => {
              let badgeColor = 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30';
              let badgeLabel = 'KOSONG (READY)';
              if (t.status === 'OCCUPIED') {
                badgeColor = 'bg-rose-500/10 text-rose-600 border-rose-500/30';
                badgeLabel = 'TERISI (OPEN TAB)';
              } else if (t.status === 'RESERVED') {
                badgeColor = 'bg-amber-500/10 text-amber-600 border-amber-500/30';
                badgeLabel = 'RESERVED (BOOKING)';
              } else if (t.status === 'CLEANING') {
                badgeColor = 'bg-blue-500/10 text-blue-600 border-blue-500/30';
                badgeLabel = 'BERSIH (CLEANING)';
              }

              return (
                <div
                  key={t.id}
                  className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all ${t.status === 'OCCUPIED'
                      ? 'bg-rose-500/5 border-rose-500/30 dark:bg-rose-950/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-[#0093E5]'
                    }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                        <UtensilsCrossed className="w-4 h-4 text-amber-500" />
                        {t.tableNumber}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                        <Users className="w-3 h-3 text-slate-400" /> Kapasitas: {t.capacity} Orang
                      </p>
                    </div>

                    <span className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded-full border ${badgeColor}`}>
                      {badgeLabel}
                    </span>
                  </div>

                  {t.notes && <p className="text-[10px] text-slate-500 italic line-clamp-1">{t.notes}</p>}

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="xs"
                      leftIcon={<Edit2 className="w-3 h-3" />}
                      onClick={() => handleOpenEditModal(t)}
                    >
                      Edit
                    </Button>

                    <Button
                      variant="danger"
                      size="xs"
                      leftIcon={<Trash2 className="w-3 h-3" />}
                      onClick={() => handleDeleteTable(t.id)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs italic">
            Belum ada denah meja restoran yang dibuat. Klik <strong>Buat Meja Baru</strong> di atas.
          </div>
        )}
      </Card>

      {/* Modal Create / Edit Table */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTable ? 'Edit Data Meja Restoran' : 'Buat Meja Restoran Baru'}
        size="sm"
      >
        <form onSubmit={handleSaveTable} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {modalError}
            </div>
          )}

          <Input
            label="Nomor / Label Meja"
            required
            placeholder="misal: Meja 01, Meja 02, atau VIP 1"
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
          />

          <Input
            label="Kapasitas Kursi Pelanggan (Orang)"
            type="number"
            required
            placeholder="4"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Select
            label="Status Meja"
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
          >
            <option value="AVAILABLE">Available (Kosong)</option>
            <option value="OCCUPIED">Occupied (Terisi / Open Tab)</option>
            <option value="RESERVED">Reserved (Booking)</option>
            <option value="CLEANING">Cleaning (Sedang Dibersihkan)</option>
          </Select>

          <Input
            label="Catatan Meja (Opsional)"
            placeholder="misal: Area smoking, dekat jendela utama..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isSaving}>
              Simpan Data Meja
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Move Table */}
      <Modal
        isOpen={isMoveModalOpen}
        onClose={() => setIsMoveModalOpen(false)}
        title="Pindah Meja Pesanan (Move Table)"
        size="sm"
      >
        <form onSubmit={handleMoveTableSubmit} className="space-y-4">
          {moveError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {moveError}
            </div>
          )}

          <Select
            label="Pilih Meja Asal (Yang Terisi)"
            value={fromTableId}
            onChange={(e) => setFromTableId(e.target.value)}
            required
          >
            <option value="">Pilih Meja Asal...</option>
            {tables
              .filter((t) => t.status === 'OCCUPIED')
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tableNumber} (Terisi)
                </option>
              ))}
          </Select>

          <Select
            label="Pilih Meja Tujuan (Yang Kosong)"
            value={toTableId}
            onChange={(e) => setToTableId(e.target.value)}
            required
          >
            <option value="">Pilih Meja Tujuan...</option>
            {tables
              .filter((t) => t.status === 'AVAILABLE')
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tableNumber} (Kosong - Kapasitas {t.capacity})
                </option>
              ))}
          </Select>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsMoveModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isMoving}>
              Konfirmasi Pindah Meja
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
