'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  Package,
  Plus,
  CheckCircle2,
  Edit2,
  Trash2,
  Save,
  Clock,
  Sparkles,
  ShieldCheck,
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  FileText,
  HeartHandshake,
  Store,
  Banknote,
  CreditCard,
} from 'lucide-react';
import { moduleCatalogApi, ModuleCatalogItem, ModulePermissionItem } from '@/services/api/module-catalog-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Input, Select, Textarea } from '@/components/ui/form-controls';
import { SearchInput } from '@/components/ui/search-input';
import { EmptyState } from '@/components/ui/empty-state';
import { Switch } from '@/components/ui/switch';

const ICON_MAP: Record<string, any> = {
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  FileText,
  HeartHandshake,
  Store,
  Banknote,
  CreditCard,
};

export default function SuperAdminModuleCatalogPage() {
  const [modules, setModules] = useState<ModuleCatalogItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<ModuleCatalogItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formIconName, setFormIconName] = useState('Store');
  const [formBadge, setFormBadge] = useState('CORE SUITE');
  const [formStatus, setFormStatus] = useState<'ACTIVE' | 'COMING_SOON' | 'MAINTENANCE' | 'INACTIVE'>('ACTIVE');
  const [formPriceMonthly, setFormPriceMonthly] = useState<number>(149000);
  const [formAllowedRoles, setFormAllowedRoles] = useState<string[]>(['OWNER', 'ADMIN']);
  const [formFeatureFlags, setFormFeatureFlags] = useState<Record<string, boolean>>({});
  const [newFlagKey, setNewFlagKey] = useState('');
  
  // Permissions Manifest Form State
  const [formPermissions, setFormPermissions] = useState<ModulePermissionItem[]>([]);
  const [newPermissionKey, setNewPermissionKey] = useState('');
  const [newPermissionLabel, setNewPermissionLabel] = useState('');

  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Confirm State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const fetchModules = async () => {
    setIsLoading(true);
    try {
      const data = await moduleCatalogApi.getAllModules();
      setModules(data);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat katalog modul suite.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const handleOpenAddModal = () => {
    setEditingModule(null);
    setFormCode('');
    setFormName('');
    setFormSubtitle('');
    setFormDescription('');
    setFormIconName('ShoppingBag');
    setFormBadge('NEW MODULE');
    setFormStatus('ACTIVE');
    setFormPriceMonthly(149000);
    setFormAllowedRoles(['OWNER', 'ADMIN']);
    setFormFeatureFlags({ defaultFeature: true });
    setFormPermissions([
      { key: 'default:read', label: 'Lihat Dashboard & Fitur Modul' },
      { key: 'default:write', label: 'Kelola & Simpan Transaksi Modul' },
    ]);
    setFormIsActive(true);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (mod: ModuleCatalogItem) => {
    setEditingModule(mod);
    setFormCode(mod.code);
    setFormName(mod.name);
    setFormSubtitle(mod.subtitle || '');
    setFormDescription(mod.description);
    setFormIconName(mod.iconName || 'Store');
    setFormBadge(mod.badge || '');
    setFormStatus(mod.status || 'ACTIVE');
    setFormPriceMonthly(Number(mod.priceIdrMonthly) || 0);
    setFormAllowedRoles(mod.allowedRoles || ['OWNER', 'ADMIN']);
    setFormFeatureFlags(mod.featureFlags || {});
    setFormPermissions(mod.permissions || []);
    setFormIsActive(mod.isActive);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleToggleFlag = (key: string) => {
    setFormFeatureFlags((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleAddFlag = () => {
    if (!newFlagKey.trim()) return;
    const formattedKey = newFlagKey.trim().replace(/\s+/g, '_');
    setFormFeatureFlags((prev) => ({
      ...prev,
      [formattedKey]: true,
    }));
    setNewFlagKey('');
  };

  const handleRemoveFlag = (key: string) => {
    setFormFeatureFlags((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  // Permission Manifest Handlers
  const handleAddPermission = () => {
    if (!newPermissionKey.trim() || !newPermissionLabel.trim()) {
      toast.warning('Key dan Label Izin Fitur wajib diisi.');
      return;
    }
    const key = newPermissionKey.trim().toLowerCase().replace(/\s+/g, '_');
    if (formPermissions.some((p) => p.key === key)) {
      toast.warning(`Key permission '${key}' sudah ada.`);
      return;
    }
    setFormPermissions((prev) => [
      ...prev,
      { key, label: newPermissionLabel.trim() },
    ]);
    setNewPermissionKey('');
    setNewPermissionLabel('');
  };

  const handleRemovePermission = (key: string) => {
    setFormPermissions((prev) => prev.filter((p) => p.key !== key));
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    try {
      if (editingModule) {
        const updated = await moduleCatalogApi.updateModule(editingModule.id, {
          name: formName,
          subtitle: formSubtitle,
          description: formDescription,
          iconName: formIconName,
          badge: formBadge,
          status: formStatus,
          priceIdrMonthly: formPriceMonthly,
          allowedRoles: formAllowedRoles,
          featureFlags: formFeatureFlags,
          permissions: formPermissions,
          isActive: formIsActive,
        });

        setModules((prev) => prev.map((m) => (m.id === editingModule.id ? updated : m)));
        toast.success(`Modul '${updated.name}' & RBAC Permissions Manifest berhasil diperbarui!`);
      } else {
        const created = await moduleCatalogApi.createModule({
          code: formCode,
          name: formName,
          subtitle: formSubtitle,
          description: formDescription,
          iconName: formIconName,
          badge: formBadge,
          status: formStatus,
          priceIdrMonthly: formPriceMonthly,
          allowedRoles: formAllowedRoles,
          featureFlags: formFeatureFlags,
          permissions: formPermissions,
          isActive: formIsActive,
        });

        setModules((prev) => [...prev, created]);
        toast.success(`Modul baru '${created.name}' berhasil ditambahkan ke katalog!`);
      }

      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan modul katalog.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteModule = async (id: string) => {
    try {
      await moduleCatalogApi.deleteModule(id);
      setModules((prev) => prev.filter((m) => m.id !== id));
      toast.success('Modul berhasil dihapus dari katalog.');
      setDeleteTargetId(null);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus modul.');
    }
  };

  const filteredModules = modules.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Package className="w-6 h-6 text-rose-500" />
            Katalog Modul Suite & Dynamic RBAC Manifest
          </span>
        }
        description="Kelola status operasional modul, saklar fitur (Feature Flags), dan daftarkan Manifest Izin Fitur (RBAC Permissions) yang terhubung dinamis ke Role Management."
        action={
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <SearchInput
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
              placeholder="Cari modul / kode..."
              className="sm:w-64"
            />

            <Button
              variant="gradient-tenant"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddModal}
            >
              Tambah Modul Baru
            </Button>
          </div>
        }
      />

      {/* Modules Grid Overview */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 italic text-xs">Memuat katalog modul suite...</div>
      ) : filteredModules.length === 0 ? (
        <EmptyState
          icon={Package}
          title="Tidak Ada Modul Ditemukan"
          description="Modul yang Anda cari tidak ada atau belum didaftarkan di katalog suite."
          actionLabel="Tambah Modul Baru"
          onAction={handleOpenAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredModules.map((mod) => {
            const IconComp = ICON_MAP[mod.iconName] || Store;
            const isComingSoon = mod.status === 'COMING_SOON';
            const permCount = mod.permissions?.length || 0;

            return (
              <Card
                key={mod.id}
                className={`p-6 space-y-4 relative overflow-hidden transition-all ${
                  isComingSoon ? 'border-amber-500/40 bg-amber-500/5 dark:bg-amber-500/5' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                        isComingSoon
                          ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                          : 'bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20'
                      }`}
                    >
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">{mod.name}</h3>
                      {mod.subtitle && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight mt-0.5">
                          {mod.subtitle}
                        </p>
                      )}
                      <span className="text-[10px] text-amber-500 font-mono font-bold">{mod.code}</span>
                    </div>
                  </div>

                  {/* Module Status Badge */}
                  {mod.status === 'ACTIVE' ? (
                    <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                      AKTIF
                    </Badge>
                  ) : isComingSoon ? (
                    <Badge variant="warning" size="sm" icon={<Clock className="w-3 h-3 text-amber-500" />}>
                      SEGERA HADIR
                    </Badge>
                  ) : (
                    <Badge variant="danger" size="sm">
                      {mod.status}
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{mod.description}</p>

                {/* RBAC Feature Permissions Count Indicator */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 font-mono text-[11px]">
                  <div className="flex items-center justify-between font-sans">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> RBAC Permissions Manifest
                    </span>
                    <Badge variant="info" size="sm">{permCount} Fitur</Badge>
                  </div>
                  {permCount === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-sans">Belum ada permission key terdaftar.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {mod.permissions?.slice(0, 3).map((p) => (
                        <span key={p.key} className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[10px] truncate max-w-[140px]">
                          {p.key}
                        </span>
                      ))}
                      {permCount > 3 && (
                        <span className="text-[10px] text-slate-400 self-center font-sans font-bold">
                          +{permCount - 3} lainnya
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Feature Flags Section */}
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-400" /> Feature Flags ({Object.keys(mod.featureFlags || {}).length})
                  </span>

                  <div className="space-y-1 font-mono text-[11px]">
                    {Object.entries(mod.featureFlags || {}).length === 0 ? (
                      <p className="text-[10px] text-slate-400 italic font-sans">Belum ada saklar fitur terdaftar.</p>
                    ) : (
                      Object.entries(mod.featureFlags || {}).map(([flagKey, isEnabled]) => (
                        <div
                          key={flagKey}
                          className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                        >
                          <span className="text-slate-700 dark:text-slate-300 font-medium truncate">{flagKey}</span>
                          {isEnabled ? (
                            <span className="text-emerald-500 text-[10px] font-bold">ON</span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">OFF</span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white font-mono">
                    Rp {Number(mod.priceIdrMonthly).toLocaleString('id-ID')}{' '}
                    <span className="text-[10px] text-slate-400 font-normal">/bln</span>
                  </span>

                  <div className="flex gap-1.5">
                    <IconButton
                      variant="outline"
                      size="xs"
                      tooltip="Edit Modul & Permissions Manifest"
                      icon={<Edit2 className="w-3.5 h-3.5 text-amber-500" />}
                      onClick={() => handleOpenEditModal(mod)}
                    />
                    <IconButton
                      variant="danger"
                      size="xs"
                      tooltip="Hapus Modul Dari Katalog"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => setDeleteTargetId(mod.id)}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Module Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingModule ? 'Edit Modul Suite & RBAC Permissions' : 'Tambah Modul Baru ke Katalog'}
        size="lg"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Kode Modul (Unique)"
              required
              disabled={!!editingModule}
              placeholder="DIGICRM"
              value={formCode}
              onChange={(e) => setFormCode(e.target.value.toUpperCase())}
            />

            <Input
              label="Nama Modul"
              required
              placeholder="DigiCRM"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />

            <div className="sm:col-span-2">
              <Input
                label="Sub-judul / Tagline Modul (Misal: Aplikasi Kasir & Penjualan)"
                placeholder="Aplikasi Kasir & Penjualan"
                value={formSubtitle}
                onChange={(e) => setFormSubtitle(e.target.value)}
              />
            </div>

            <Select
              label="Status Operasional Modul"
              value={formStatus}
              onChange={(e: any) => setFormStatus(e.target.value)}
            >
              <option value="ACTIVE">ACTIVE (Aktif Beroperasi)</option>
              <option value="COMING_SOON">COMING_SOON (Segera Hadir / In Dev)</option>
              <option value="MAINTENANCE">MAINTENANCE (Pemeliharaan Sistem)</option>
              <option value="INACTIVE">INACTIVE (Nonaktifkan Modul)</option>
            </Select>

            <Select
              label="Ikon Modul Visual"
              value={formIconName}
              onChange={(e: any) => setFormIconName(e.target.value)}
            >
              <option value="Banknote">Banknote (Uang/Payroll/Keuangan)</option>
              <option value="CreditCard">CreditCard (Kartu/Pembayaran)</option>
              <option value="ShoppingBag">ShoppingBag (Kasir/Penjualan)</option>
              <option value="Warehouse">Warehouse (Gudang/Inventaris)</option>
              <option value="Wallet">Wallet (Dompet/Arus Kas)</option>
              <option value="Users">Users (Karyawan/Pelanggan)</option>
              <option value="FileText">FileText (Laporan/Pajak)</option>
              <option value="HeartHandshake">HeartHandshake (HR/Kemitraan)</option>
              <option value="Store">Store (Toko/Outlet)</option>
            </Select>

            <Input
              label="Harga Add-on per Bulan (Rp)"
              type="number"
              required
              value={formPriceMonthly}
              onChange={(e) => setFormPriceMonthly(Number(e.target.value))}
            />
          </div>

          <Textarea
            label="Deskripsi Ringkas Modul"
            rows={2}
            required
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
          />

          {/* RBAC Feature Permissions Manifest Editor */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> Manifest Izin Fitur RBAC (Dynamic Permissions)
              </label>
              <span className="text-[10px] text-emerald-500 font-mono font-bold">Auto-Sync to Role Management</span>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Daftarkan izin fitur di bawah ini. Semua item izin di sini akan **otomatis tersinkronisasi sebagai saklar toggle IZINKAN / BLOKIR** di halaman Role Management.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5">
                <Input
                  placeholder="Key (misal: digicrm:send_broadcast)"
                  value={newPermissionKey}
                  onChange={(e) => setNewPermissionKey(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  placeholder="Label Fitur (misal: Kirim WA Massal)"
                  value={newPermissionLabel}
                  onChange={(e) => setNewPermissionLabel(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 flex items-end">
                <Button type="button" variant="gradient-tenant" size="sm" className="w-full" onClick={handleAddPermission}>
                  + Tambah
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-1 font-mono text-xs">
              {formPermissions.length === 0 ? (
                <p className="text-[10px] text-slate-400 italic">Belum ada permission key terdaftar untuk modul ini.</p>
              ) : (
                formPermissions.map((perm) => (
                  <div
                    key={perm.key}
                    className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="space-y-0.5">
                      <span className="text-emerald-500 font-bold text-xs">{perm.key}</span>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 font-sans font-medium">{perm.label}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePermission(perm.key)}
                      className="text-slate-400 hover:text-rose-500 text-xs font-bold px-2 py-1 cursor-pointer"
                    >
                      ✕ Hapus
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Feature Flags Editor */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" /> Saklar Sistem Feature Flags (Global Toggles)
              </label>
              <span className="text-[10px] text-slate-400 font-mono">System Flags</span>
            </div>

            <div className="flex items-center gap-2">
              <Input
                placeholder="nama_fitur_baru (misal: ai_analytics)"
                value={newFlagKey}
                onChange={(e) => setNewFlagKey(e.target.value)}
                className="flex-1 font-mono"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddFlag}>
                Tambah Flag
              </Button>
            </div>

            <div className="space-y-2 pt-1 font-mono text-xs">
              {Object.entries(formFeatureFlags).map(([flagKey, isEnabled]) => (
                <div
                  key={flagKey}
                  className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <span className="text-slate-700 dark:text-slate-300">{flagKey}</span>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={isEnabled}
                      onCheckedChange={() => handleToggleFlag(flagKey)}
                      label={isEnabled ? 'ON' : 'OFF'}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFlag(flagKey)}
                      className="text-slate-400 hover:text-rose-500 text-xs font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Switch
              checked={formIsActive}
              onCheckedChange={(val) => setFormIsActive(val)}
              label="Status Aktif di Katalog Sistem"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
              Simpan Katalog & Manifest
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        title="Hapus Modul dari Katalog"
        size="sm"
      >
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Apakah Anda yakin ingin menghapus modul ini dari katalog database?
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteTargetId(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => deleteTargetId && handleDeleteModule(deleteTargetId)}
            >
              Ya, Hapus Modul
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
