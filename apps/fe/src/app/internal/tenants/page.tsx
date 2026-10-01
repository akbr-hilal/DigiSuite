'use client';

import { useState, useEffect } from 'react';
import {
  Building,
  Mail,
  CheckCircle2,
  XCircle,
  Eye,
  PackageCheck,
  Users,
  Link2,
  Globe,
  Store,
  MapPin,
  Calendar,
  RotateCw,
  RefreshCw,
  Trash2,
  AlertTriangle,
  Info,
  ShieldCheck,
  AlertCircle,
  X,
} from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';
import { outletApi, OutletItem } from '@/services/api/outlet-api';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { SearchInput } from '@/components/ui/search-input';
import { SelectCombobox, ComboboxOption } from '@/components/ui/select-combobox';
import { EmptyState } from '@/components/ui/empty-state';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';

interface SyncToast {
  status: 'PAID' | 'PENDING' | 'FAILED' | 'TRIAL' | 'NO_INVOICE' | 'ERROR';
  message: string;
}

const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

export default function SuperAdminTenantsPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [allOutlets, setAllOutlets] = useState<OutletItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Selected Tenant for Pop-up Modal
  const [selectedTenant, setSelectedTenant] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'INFO' | 'OUTLETS' | 'SUBSCRIPTIONS' | 'STAFF'>('INFO');
  const [toggleLoadingId, setToggleLoadingId] = useState<string | null>(null);

  // Delete Tenants Modal State
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [deletingTenantId, setDeletingTenantId] = useState<string | null>(null);
  const [singleDeleteTarget, setSingleDeleteTarget] = useState<any | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [isSyncingModules, setIsSyncingModules] = useState(false);

  // Toast Notification for Gateway Expiry Sync Cross-Check
  const [syncToast, setSyncToast] = useState<SyncToast | null>(null);
  const [syncingTenantId, setSyncingTenantId] = useState<string | null>(null);

  const fetchTenants = async () => {
    setIsLoading(true);
    try {
      const [tenantsData, outletsData] = await Promise.all([
        superAdminApi.getAllTenants(),
        outletApi.getAllOutletsForSuperAdmin().catch(() => []),
      ]);
      setTenants(tenantsData);
      setAllOutlets(outletsData);
      setSelectedTenant((prev: any) => {
        if (!prev) return null;
        const updated = tenantsData.find((t: any) => t.id === prev.id);
        return updated || prev;
      });
    } catch (err) {
      console.error('Failed to fetch tenants:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleToggleStatus = async (tenantId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setToggleLoadingId(tenantId);

    try {
      await superAdminApi.toggleTenantStatus(tenantId, nextStatus);
      setTenants((prev) =>
        prev.map((t) => (t.id === tenantId ? { ...t, status: nextStatus } : t))
      );
      if (selectedTenant && selectedTenant.id === tenantId) {
        setSelectedTenant({ ...selectedTenant, status: nextStatus });
      }
    } catch (err) {
      console.error('Failed to toggle tenant status:', err);
    } finally {
      setToggleLoadingId(null);
    }
  };

  const handleSyncTenantModules = async (tenantId: string) => {
    setIsSyncingModules(true);
    setSuccessMessage('');
    try {
      const res = await superAdminApi.syncTenantModules(tenantId);
      setSuccessMessage(res.message || 'Berhasil menyinkronkan modul tenant dengan tanggal lisensi!');
      await fetchTenants();
    } catch (err: any) {
      console.error('Failed to sync tenant modules:', err);
    } finally {
      setIsSyncingModules(false);
    }
  };

  const handleSyncTenantExpiry = async (tenantId: string) => {
    setSyncingTenantId(tenantId);
    setSyncToast(null);
    try {
      const res = await superAdminApi.syncTenantExpiry(tenantId);
      setSyncToast({
        status: res.status || (res.success ? 'PAID' : 'ERROR'),
        message: res.message || 'Proses verifikasi dan sinkronisasi subskripsi selesai.',
      });
      await fetchTenants();
      setTimeout(() => {
        setSyncToast((curr) => (curr?.message === res.message ? null : curr));
      }, 9000);
    } catch (err: any) {
      console.error('Failed to sync tenant expiry:', err);
      setSyncToast({
        status: 'ERROR',
        message: err?.response?.data?.message || 'Gagal menghubungi server gateway pembayaran untuk sinkronisasi expired date.',
      });
    } finally {
      setSyncingTenantId(null);
    }
  };

  const handleConfirmDeleteAllTenants = async () => {
    setIsDeletingAll(true);
    try {
      const res = await superAdminApi.deleteAllTenants();
      setIsDeleteAllModalOpen(false);
      setSuccessMessage(res.message || 'Seluruh tenant berhasil dihapus dari database.');
      fetchTenants();
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to delete all tenants:', err);
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handleDeleteTenant = async (tenantId: string) => {
    setDeletingTenantId(tenantId);
    try {
      const res = await superAdminApi.deleteTenant(tenantId);
      setSuccessMessage(res.message || 'Tenant berhasil dihapus.');
      setSingleDeleteTarget(null);
      if (selectedTenant?.id === tenantId) {
        setSelectedTenant(null);
      }
      fetchTenants();
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Failed to delete tenant:', err);
    } finally {
      setDeletingTenantId(null);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.slug && t.slug.toLowerCase().includes(searchTerm.toLowerCase())) ||
      t.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.businessCategory.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ? true : t.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const statusOptions: ComboboxOption[] = [
    { value: 'ALL', label: 'Semua Status' },
    { value: 'ACTIVE', label: 'Aktif (ACTIVE)' },
    { value: 'INACTIVE', label: 'Nonaktif (INACTIVE)' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Building className="w-6 h-6 text-rose-500" /> Manajemen Tenant & Multi-Outlet Cabang
          </span>
        }
        description="Kelola seluruh tenant bisnis terdaftar, pantau alokasi kuota outlet/cabang aktif, dan kelola tim karyawan."
        action={
          <div className="flex items-center gap-2">
            {tenants.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-rose-600 border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-bold"
                onClick={() => setIsDeleteAllModalOpen(true)}
              >
                Hapus Seluruh Tenant ({tenants.length})
              </Button>
            )}

            <SelectCombobox
              options={statusOptions}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val)}
              placeholder="Filter Status..."
            />

            <SearchInput
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
              placeholder="Cari tenant / slug / owner..."
              className="sm:w-64"
            />
          </div>
        }
      />

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-between">
          <span>🎉 {successMessage}</span>
        </div>
      )}

      {/* Interactive Toast Notification for Gateway Expiry Cross-Check */}
      {syncToast && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-start justify-between gap-3 shadow-lg transition-all animate-in fade-in slide-in-from-top-2 duration-300 ${
            syncToast.status === 'PAID'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
              : syncToast.status === 'PENDING'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              : syncToast.status === 'FAILED' || syncToast.status === 'ERROR'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
              : 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-300'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {syncToast.status === 'PAID' && <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />}
            {syncToast.status === 'PENDING' && <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />}
            {(syncToast.status === 'FAILED' || syncToast.status === 'ERROR') && <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />}
            {(syncToast.status === 'TRIAL' || syncToast.status === 'NO_INVOICE') && <Info className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />}
            <div>
              <p className="font-extrabold uppercase text-[11px] tracking-wider mb-0.5">
                {syncToast.status === 'PAID' && 'Verifikasi Lunas (Gateway & Database)'}
                {syncToast.status === 'PENDING' && 'Status Tagihan: Menunggu Pembayaran'}
                {(syncToast.status === 'FAILED' || syncToast.status === 'ERROR') && 'Status Tagihan: Gagal / Kadaluwarsa'}
                {syncToast.status === 'TRIAL' && 'Status Subskripsi: Masa Uji Coba (Trial)'}
                {syncToast.status === 'NO_INVOICE' && 'Informasi Tagihan'}
              </p>
              <p className="font-medium text-xs leading-relaxed">{syncToast.message}</p>
            </div>
          </div>
          <button
            onClick={() => setSyncToast(null)}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            title="Tutup Notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tenants Table */}
      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs italic">
            Memuat data tenant dari database...
          </div>
        ) : filteredTenants.length === 0 ? (
          <EmptyState
            icon={Building}
            title="Tidak Ada Tenant Ditemukan"
            description="Tidak ada data tenant yang cocok dengan pencarian atau filter status."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Perusahaan & Slug</TableHead>
                <TableHead>Kategori Bisnis</TableHead>
                <TableHead>Pemilik (Owner)</TableHead>
                <TableHead>Kuota Cabang/Outlet</TableHead>
                <TableHead>Modul Subskripsi</TableHead>
                <TableHead>Status Sesi</TableHead>
                <TableHead className="text-right">Aksi SuperAdmin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTenants.map((t) => {
                const tenantSlug = t.slug || slugify(t.name);
                const tenantOutletsList = allOutlets.filter((o) => o.tenantId === t.id);
                const outletCount = tenantOutletsList.length || 1;
                const maxQuota = 5;

                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 font-black flex items-center justify-center text-xs">
                          {t.name.charAt(0)}
                        </div>
                        <div>
                          <span>{t.name}</span>
                          <p className="text-[10px] text-amber-500 font-mono font-bold flex items-center gap-1">
                            <Link2 className="w-3 h-3" /> slug: {tenantSlug}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-slate-600 dark:text-slate-400 font-medium">
                      {t.businessCategory}
                    </TableCell>

                    <TableCell>
                      <div className="font-bold text-slate-800 dark:text-slate-200">{t.ownerName}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                        <Mail className="w-3 h-3 text-rose-400" /> {t.ownerEmail}
                      </div>
                    </TableCell>

                    {/* Outlet Quota Indicator */}
                    <TableCell>
                      <div className="space-y-1 font-mono text-[11px]">
                        <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-amber-500" /> {outletCount} / {maxQuota} Cabang
                        </span>
                        <div className="w-24 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-amber-500 h-full rounded-full"
                            style={{ width: `${Math.min(100, (outletCount / maxQuota) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {t.subscribedModules?.map((mod: any) => {
                          const expDate = mod.expiresAt || '2027-08-01';
                          const daysLeft = Math.max(0, Math.ceil((new Date(expDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));
                          return (
                            <Badge key={mod.code || mod} variant="info" size="sm" className="font-mono text-[10px]">
                              {mod.code || mod} ({daysLeft}h)
                            </Badge>
                          );
                        })}
                      </div>
                    </TableCell>

                    <TableCell>
                      {t.status === 'ACTIVE' ? (
                        <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                          ACTIVE
                        </Badge>
                      ) : (
                        <Badge variant="danger" size="sm" icon={<XCircle className="w-3 h-3" />}>
                          INACTIVE
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-right space-x-2">
                      <Button
                        variant={t.status === 'ACTIVE' ? 'danger' : 'success'}
                        size="xs"
                        isLoading={toggleLoadingId === t.id}
                        onClick={() => handleToggleStatus(t.id, t.status)}
                      >
                        {t.status === 'ACTIVE' ? 'Set Inactive' : 'Set Active'}
                      </Button>

                      <Button
                        variant="outline"
                        size="xs"
                        className="border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/20 font-bold"
                        leftIcon={<RotateCw className={`w-3.5 h-3.5 ${syncingTenantId === t.id ? 'animate-spin text-amber-500' : 'text-amber-500'}`} />}
                        isLoading={syncingTenantId === t.id}
                        onClick={() => handleSyncTenantExpiry(t.id)}
                        title="Verifikasi tagihan database & gateway pembayaran untuk menyesuaikan masa aktif tenant"
                      >
                        Sync Expired (Gateway)
                      </Button>

                      <Button
                        variant="outline"
                        size="xs"
                        leftIcon={<Eye className="w-3.5 h-3.5 text-[#0093E5]" />}
                        onClick={() => {
                          setSelectedTenant(t);
                          setActiveTab('INFO');
                        }}
                      >
                        Detail Tenant
                      </Button>

                      <Button
                        variant="danger"
                        size="xs"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setSingleDeleteTarget(t)}
                      >
                        Hapus
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Interactive Pop-up Detail Modal (Using Base Modal Component) */}
      <Modal
        isOpen={!!selectedTenant}
        onClose={() => setSelectedTenant(null)}
        badge={
          selectedTenant && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-500 font-mono text-xs flex items-center gap-1">
                <Link2 className="w-3.5 h-3.5" /> slug: {selectedTenant.slug || slugify(selectedTenant.name)}
              </span>
              <span className="text-[10px] bg-rose-500/10 text-rose-500 border border-rose-500/20 px-2 py-0.5 rounded font-mono font-bold">
                TENANT ID: {selectedTenant.id}
              </span>
            </div>
          )
        }
        title={
          selectedTenant && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 font-black flex items-center justify-center text-sm">
                {selectedTenant.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{selectedTenant.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                  Kategori: <strong className="text-slate-700 dark:text-slate-200">{selectedTenant.businessCategory}</strong>
                </p>
              </div>
            </div>
          )
        }
        maxWidth="max-w-4xl"
      >
        {selectedTenant && (
          <div className="space-y-6">
            {/* Modal Tabs Navigation */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 gap-2">
              <button
                onClick={() => setActiveTab('INFO')}
                className={`pb-3 px-3 text-xs font-extrabold border-b-2 flex items-center gap-1.5 transition-all ${
                  activeTab === 'INFO'
                    ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Building className="w-4 h-4" /> Profil & Kontak Owner
              </button>

              <button
                onClick={() => setActiveTab('OUTLETS')}
                className={`pb-3 px-3 text-xs font-extrabold border-b-2 flex items-center gap-1.5 transition-all ${
                  activeTab === 'OUTLETS'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Store className="w-4 h-4" /> Multi-Outlet Cabang ({allOutlets.filter((o) => o.tenantId === selectedTenant.id).length})
              </button>

              <button
                onClick={() => setActiveTab('SUBSCRIPTIONS')}
                className={`pb-3 px-3 text-xs font-extrabold border-b-2 flex items-center gap-1.5 transition-all ${
                  activeTab === 'SUBSCRIPTIONS'
                    ? 'border-[#0093E5] text-[#0093E5]'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <PackageCheck className="w-4 h-4" /> Subskripsi Modul ({selectedTenant.subscribedModules?.length || 0})
              </button>

              <button
                onClick={() => setActiveTab('STAFF')}
                className={`pb-3 px-3 text-xs font-extrabold border-b-2 flex items-center gap-1.5 transition-all ${
                  activeTab === 'STAFF'
                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Users className="w-4 h-4" /> Karyawan & Hak Akses
              </button>
            </div>

            {/* Tab 1: Info & Profile */}
            {activeTab === 'INFO' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                    Informasi Bisnis
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">Nama Perusahaan:</span>
                      <p className="font-bold text-slate-800 dark:text-slate-200">{selectedTenant.name}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Kategori Bisnis:</span>
                      <p className="font-bold text-slate-800 dark:text-slate-200">{selectedTenant.businessCategory}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Slug Tenant:</span>
                      <p className="font-mono font-bold text-amber-500">{selectedTenant.slug || slugify(selectedTenant.name)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Status Operasional:</span>
                      <div className="mt-1">
                        <Badge variant={selectedTenant.status === 'ACTIVE' ? 'success' : 'danger'}>
                          {selectedTenant.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                    Kontak Pemilik (Owner)
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">Nama Lengkap:</span>
                      <p className="font-bold text-slate-800 dark:text-slate-200">{selectedTenant.ownerName}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Alamat Email:</span>
                      <p className="font-mono font-bold text-rose-500 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {selectedTenant.ownerEmail}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Nomor WhatsApp:</span>
                      <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{selectedTenant.ownerPhone || '-'}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Terdaftar Sejak:</span>
                      <p className="font-mono text-slate-500">{selectedTenant.createdAt ? selectedTenant.createdAt.split('T')[0] : '2026-01-01'}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Outlets List */}
            {activeTab === 'OUTLETS' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daftar seluruh outlet / cabang operasional milik tenant ini:
                  </p>
                  <Badge variant="warning" size="sm" className="font-mono">
                    Total: {allOutlets.filter((o) => o.tenantId === selectedTenant.id).length} Cabang
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                  {allOutlets.filter((o) => o.tenantId === selectedTenant.id).length === 0 ? (
                    <div className="col-span-2 p-8 text-center text-slate-400 text-xs italic">
                      Belum ada outlet terdaftar untuk tenant ini.
                    </div>
                  ) : (
                    allOutlets
                      .filter((o) => o.tenantId === selectedTenant.id)
                      .map((otl) => (
                        <div
                          key={otl.id}
                          className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold text-amber-500">{otl.code}</span>
                            {otl.isMain ? (
                              <Badge variant="info" size="sm">Cabang Utama</Badge>
                            ) : (
                              <Badge variant="neutral" size="sm">Cabang Tambahan</Badge>
                            )}
                          </div>
                          <h4 className="font-extrabold text-slate-900 dark:text-white text-xs">{otl.name}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-rose-500" /> {otl.city || 'Kota belum diisi'} • Zona: {otl.timezone}
                          </p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Subskripsi Modul */}
            {activeTab === 'SUBSCRIPTIONS' && (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-[#0093E5]/10 border border-amber-500/20">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-amber-500" /> Verifikasi Gateway & Penyesuaian Expired Date
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Cross-check invoice database ke Gateway Pembayaran untuk menyesuaikan masa aktif modul secara akumulatif.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      variant="primary"
                      size="xs"
                      isLoading={syncingTenantId === selectedTenant.id}
                      leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                      onClick={() => handleSyncTenantExpiry(selectedTenant.id)}
                      className="font-bold shadow-md"
                    >
                      Verifikasi & Sync Gateway
                    </Button>

                    <Button
                      variant="outline"
                      size="xs"
                      isLoading={isSyncingModules}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      onClick={() => handleSyncTenantModules(selectedTenant.id)}
                      title="Sinkronisasi tanggal modul lokal dengan tanggal paket aktif"
                    >
                      Sync Lokal
                    </Button>
                  </div>
                </div>

                {successMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {/* Toast Notification Inside Modal */}
                {syncToast && (
                  <div
                    className={`p-3.5 rounded-2xl border text-xs font-bold flex items-start justify-between gap-3 shadow-md transition-all ${
                      syncToast.status === 'PAID'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                        : syncToast.status === 'PENDING'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
                        : syncToast.status === 'FAILED' || syncToast.status === 'ERROR'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
                        : 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-300'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {syncToast.status === 'PAID' && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />}
                      {syncToast.status === 'PENDING' && <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
                      {(syncToast.status === 'FAILED' || syncToast.status === 'ERROR') && <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}
                      {(syncToast.status === 'TRIAL' || syncToast.status === 'NO_INVOICE') && <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />}
                      <div>
                        <p className="font-extrabold uppercase text-[10px] tracking-wider mb-0.5">
                          {syncToast.status === 'PAID' && 'Verifikasi Lunas (Gateway & Database)'}
                          {syncToast.status === 'PENDING' && 'Status Tagihan: Menunggu Pembayaran'}
                          {(syncToast.status === 'FAILED' || syncToast.status === 'ERROR') && 'Status Tagihan: Gagal / Kadaluwarsa'}
                          {syncToast.status === 'TRIAL' && 'Status Subskripsi: Masa Uji Coba (Trial)'}
                          {syncToast.status === 'NO_INVOICE' && 'Informasi Tagihan'}
                        </p>
                        <p className="font-medium text-xs leading-relaxed">{syncToast.message}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSyncToast(null)}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {selectedTenant.subscribedModules?.map((mod: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] flex items-center justify-center">
                          <PackageCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-xs">{mod.name || mod.code || mod}</h4>
                          <span className="text-[10px] text-[#0093E5] font-mono font-bold">
                            MODULE CODE: {mod.code || mod}
                          </span>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <Badge variant={mod.status === 'INACTIVE' ? 'danger' : 'success'} size="sm">
                          STATUS: {mod.status || 'ACTIVE'}
                        </Badge>
                        <p className="text-[11px] font-bold text-amber-500 font-mono flex items-center justify-end gap-1">
                          <Calendar className="w-3.5 h-3.5" /> Sisa {Math.max(0, Math.ceil((new Date(mod.expiresAt || '2027-08-01').getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} Hari Lagi
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          Expired: {mod.expiresAt || '2027-08-01'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 4: Daftar Karyawan & Role */}
            {activeTab === 'STAFF' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daftar seluruh tim karyawan terdaftar di tenant ini beserta perannya (RBAC):
                </p>

                <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama Karyawan</TableHead>
                        <TableHead>Email Login</TableHead>
                        <TableHead>Peran (Role)</TableHead>
                        <TableHead>No. WhatsApp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedTenant.employees?.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-slate-500 italic py-6">
                            Belum ada karyawan terdaftar selain Owner.
                          </TableCell>
                        </TableRow>
                      ) : (
                        selectedTenant.employees?.map((emp: any) => (
                          <TableRow key={emp.id}>
                            <TableCell className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                              <div className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold text-[10px]">
                                {emp.name.charAt(0)}
                              </div>
                              <span>{emp.name}</span>
                            </TableCell>
                            <TableCell className="text-slate-600 dark:text-slate-300 font-mono">{emp.email}</TableCell>
                            <TableCell>
                              <Badge
                                variant={emp.role === 'OWNER' ? 'danger' : emp.role === 'KASIR' ? 'info' : 'success'}
                                size="sm"
                              >
                                {emp.role}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-slate-400 font-mono">{emp.phoneNumber || '-'}</TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Confirmation Modal to Delete All Tenants */}
      <Modal
        isOpen={isDeleteAllModalOpen}
        onClose={() => setIsDeleteAllModalOpen(false)}
        title="Konfirmasi Hapus Seluruh Tenant"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
            <p className="font-bold text-sm">⚠️ PERHATIAN SANGAT PENTING (DATA LOSS):</p>
            <p className="leading-relaxed">
              Tindakan ini akan <strong>MENGHAPUS PERMANEN SELURUH ({tenants.length}) TENANT TERDAFTAR</strong> dari database beserta seluruh akun pengguna, subskripsi modul, dan tagihan invoice terkait.
            </p>
          </div>

          <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Apakah Anda yakin ingin mengosongkan seluruh data tenant di platform DigitaSuite?
          </p>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setIsDeleteAllModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isDeletingAll}
              onClick={handleConfirmDeleteAllTenants}
            >
              Ya, Hapus Seluruh Tenant
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmation Modal to Delete Single Tenant */}
      <Modal
        isOpen={!!singleDeleteTarget}
        onClose={() => setSingleDeleteTarget(null)}
        title={`Konfirmasi Hapus Tenant: ${singleDeleteTarget?.name || ''}`}
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
            <p className="font-bold text-sm">⚠️ KONFIRMASI HAPUS TENANT:</p>
            <p className="leading-relaxed">
              Anda akan menghapus tenant <strong>"{singleDeleteTarget?.name}"</strong> (ID:{' '}
              <code className="font-mono">{singleDeleteTarget?.id}</code>). Tindakan ini akan menghapus akun Owner, cabang, dan data subskripsi tenant ini secara permanen dari database.
            </p>
          </div>

          <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Apakah Anda yakin ingin menghapus tenant ini?
          </p>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setSingleDeleteTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={deletingTenantId === singleDeleteTarget?.id}
              onClick={() => singleDeleteTarget && handleDeleteTenant(singleDeleteTarget.id)}
            >
              Ya, Hapus Tenant Ini
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
