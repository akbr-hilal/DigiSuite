'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  ShieldCheck,
  Shield,
  Plus,
  Trash2,
  Save,
  Key,
  ShoppingBag,
  Warehouse,
  Wallet,
  Users,
  FileText,
  HeartHandshake,
  Store,
} from 'lucide-react';
import { roleApi, RoleItem } from '@/services/api/role-api';
import { moduleCatalogApi, ModuleCatalogItem } from '@/services/api/module-catalog-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/tooltip';
import { Input, Textarea } from '@/components/ui/form-controls';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';

const ICON_MAP: Record<string, any> = {
  DIGIPOS: ShoppingBag,
  DIGISTOCK: Warehouse,
  CASHDIGI: Wallet,
  DIGICRM: Users,
  DIGITAX: FileText,
  DIGIHR: HeartHandshake,
};

export default function SuperAdminRoleManagementPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [modules, setModules] = useState<ModuleCatalogItem[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Add Custom Role Modal State
  const [isAddRoleModalOpen, setIsAddRoleModalOpen] = useState(false);
  const [newRoleCode, setNewRoleCode] = useState('');
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [isCreatingRole, setIsCreatingRole] = useState(false);

  // Permission Matrix State for selected role
  const [permissionsState, setPermissionsState] = useState<
    Record<string, { moduleCode: string; permissionKey: string; isAllowed: boolean }>
  >({});

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [rolesData, modulesData] = await Promise.all([
        roleApi.getAllRoles(),
        moduleCatalogApi.getAllModules().catch(() => []),
      ]);
      setRoles(rolesData);
      setModules(modulesData);

      if (rolesData.length > 0) {
        handleSelectRole(rolesData[0], modulesData);
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data role dan katalog modul.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelectRole = (r: RoleItem, catalogModules: ModuleCatalogItem[] = modules) => {
    setSelectedRole(r);
    const existingMap: Record<string, { moduleCode: string; permissionKey: string; isAllowed: boolean }> = {};

    // Build all permissions dynamically from catalog modules manifest with strict key deduplication
    const permissionMap = new Map<string, { moduleCode: string; key: string; label: string; defaultRoles?: string[] }>();

    catalogModules.forEach((mod) => {
      const perms = mod.permissions && mod.permissions.length > 0
        ? mod.permissions
        : [
            { key: `${mod.code.toLowerCase()}:view`, label: `Lihat Dashboard & Fitur ${mod.name}` },
            { key: `${mod.code.toLowerCase()}:manage`, label: `Kelola Operasional & Transaksi ${mod.name}` },
          ];

      perms.forEach((p) => {
        if (!permissionMap.has(p.key)) {
          permissionMap.set(p.key, {
            moduleCode: mod.code,
            key: p.key,
            label: p.label,
            defaultRoles: ['OWNER', 'ADMIN', 'STORE_MANAGER'],
          });
        }
      });
    });

    const allManifestPermissions = Array.from(permissionMap.values());

    allManifestPermissions.forEach((fp) => {
      const foundInDb = r.permissions?.find((p) => p.permissionKey === fp.key);
      const isAllowed = foundInDb ? foundInDb.isAllowed : (fp.defaultRoles || ['OWNER', 'ADMIN']).includes(r.code);
      existingMap[fp.key] = {
        moduleCode: fp.moduleCode,
        permissionKey: fp.key,
        isAllowed,
      };
    });

    setPermissionsState(existingMap);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingRole(true);

    try {
      const created = await roleApi.createRole({
        code: newRoleCode,
        name: newRoleName,
        description: newRoleDesc,
      });

      setRoles((prev) => [...prev, created]);
      handleSelectRole(created, modules);
      setIsAddRoleModalOpen(false);
      setNewRoleCode('');
      setNewRoleName('');
      setNewRoleDesc('');
      toast.success(`Role baru '${created.name}' (${created.code}) berhasil ditambahkan ke database!`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal membuat role kustom.');
    } finally {
      setIsCreatingRole(false);
    }
  };

  const handleDeleteRole = async (r: RoleItem) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus role kustom '${r.name}'?`)) return;

    try {
      await roleApi.deleteRole(r.id);
      const filtered = roles.filter((item) => item.id !== r.id);
      setRoles(filtered);
      if (filtered.length > 0) {
        handleSelectRole(filtered[0], modules);
      }
      toast.success(`Role '${r.name}' berhasil dihapus.`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus role.');
    }
  };

  const handleTogglePermission = (key: string, nextValue: boolean) => {
    setPermissionsState((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        isAllowed: nextValue,
      },
    }));
  };

  const handleSavePermissions = async () => {
    if (!selectedRole) return;
    setIsSaving(true);

    try {
      const payload = Object.values(permissionsState);
      const updated = await roleApi.updateRolePermissions(selectedRole.id, payload);
      setRoles((prev) => prev.map((r) => (r.id === selectedRole.id ? updated : r)));
      setSelectedRole(updated);
      toast.success(`Matriks izin untuk Role '${selectedRole.name}' berhasil disimpan!`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan matriks izin.');
    } finally {
      setIsSaving(false);
    }
  };

  // Group permission state entries dynamically by moduleCode
  const groupedPermissions: Record<string, Array<{ key: string; label: string; moduleCode: string }>> = {};

  Object.entries(permissionsState).forEach(([key, val]) => {
    const modCode = val.moduleCode || 'GENERAL';
    if (!groupedPermissions[modCode]) {
      groupedPermissions[modCode] = [];
    }

    // Find label dynamically from catalog modules manifest with fallback
    let label = key;
    const catMod = modules.find((m) => m.code === modCode);
    const manifestItem = catMod?.permissions?.find((p) => p.key === key);
    if (manifestItem) {
      label = manifestItem.label;
    }

    // Ensure no duplicate key inside the same group
    if (!groupedPermissions[modCode].some((item) => item.key === key)) {
      groupedPermissions[modCode].push({
        key,
        label,
        moduleCode: modCode,
      });
    }
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-rose-500" />
            Manajemen Role & Matriks Izin Global (Dynamic RBAC Manifest)
          </span>
        }
        description="Tata kelola master role terpusat sistem DigitaSuite. Matriks izin terhubung secara dinamis dengan Katalog Modul."
        action={
          <Button
            variant="gradient-tenant"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddRoleModalOpen(true)}
          >
            Tambah Role Baru
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Roles Selection List */}
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase font-mono tracking-wider">
            Master System Roles ({roles.length})
          </p>

          <div className="space-y-2">
            {isLoading ? (
              <div className="p-6 text-center text-slate-400 text-xs italic">Memuat daftar role & katalog modul...</div>
            ) : (
              roles.map((r) => {
                const isSelected = selectedRole?.id === r.id;

                return (
                  <div
                    key={r.id}
                    onClick={() => handleSelectRole(r, modules)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 relative group ${
                      isSelected
                        ? 'bg-gradient-to-r from-slate-900 to-slate-950 dark:from-slate-900 dark:to-slate-900 border-rose-500 shadow-md text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className={`w-4 h-4 ${isSelected ? 'text-rose-400' : 'text-rose-500'}`} />
                        <span className="font-extrabold text-sm">{r.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20 px-1.5 py-0.5 rounded">
                          {r.code}
                        </span>
                        {!r.isSystemDefault && (
                          <IconButton
                            variant="danger"
                            size="xs"
                            tooltip="Hapus Role Kustom"
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRole(r);
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <p className={`text-xs leading-relaxed ${isSelected ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                      {r.description}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Dynamic Permission Matrix Editor */}
        <div className="lg:col-span-8">
          {selectedRole ? (
            <Card className="space-y-5 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Key className="w-5 h-5 text-amber-500" />
                    Matriks Izin Fitur: {selectedRole.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Aktifkan atau nonaktifkan izin tindakan spesifik untuk peran ini di seluruh portal tenant.
                  </p>
                </div>

                <Button
                  variant="gradient-tenant"
                  size="sm"
                  isLoading={isSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                  onClick={handleSavePermissions}
                >
                  Simpan Matriks Izin
                </Button>
              </div>

              {/* Dynamic Permission Items Grouped by Module */}
              <div className="space-y-4">
                {Object.keys(groupedPermissions).length === 0 ? (
                  <div className="p-8 text-center text-slate-400 italic text-xs">
                    Belum ada permission manifest terdaftar di Katalog Modul.
                  </div>
                ) : (
                  Object.entries(groupedPermissions).map(([modCode, featureItems]) => {
                    const IconComp = ICON_MAP[modCode] || Store;
                    const catMod = modules.find((m) => m.code === modCode);

                    return (
                      <div
                        key={modCode}
                        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-2">
                          <span className="text-xs font-extrabold text-[#0093E5] font-mono tracking-wider flex items-center gap-1.5">
                            <IconComp className="w-4 h-4 text-emerald-500" />
                            MODUL {catMod?.name ? `${catMod.name.toUpperCase()} (${modCode})` : modCode}
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge variant="info" size="sm">
                              {featureItems.length} Fitur Terdaftar
                            </Badge>
                            {catMod?.status === 'ACTIVE' && (
                              <span className="text-[10px] text-emerald-500 font-mono font-bold">
                                ACTIVE IN CATALOG
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          {featureItems.map((fp) => {
                            const stateItem = permissionsState[fp.key];
                            const isAllowed = stateItem ? stateItem.isAllowed : false;

                            return (
                              <div
                                key={fp.key}
                                className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                              >
                                <div className="space-y-0.5">
                                  <p className="font-bold text-slate-900 dark:text-white">{fp.label}</p>
                                  <p className="text-[10px] text-slate-400 font-mono">{fp.key}</p>
                                </div>

                                <Switch
                                  checked={isAllowed}
                                  onCheckedChange={(val) => handleTogglePermission(fp.key, val)}
                                  label={isAllowed ? 'IZINKAN' : 'BLOKIR'}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          ) : (
            <div className="p-12 text-center text-slate-400 italic">Pilih role di sebelah kiri untuk mengedit matriks izin.</div>
          )}
        </div>
      </div>

      {/* Add Custom Role Modal */}
      <Modal
        isOpen={isAddRoleModalOpen}
        onClose={() => setIsAddRoleModalOpen(false)}
        title="Tambah Role Sistem Baru (Custom Role)"
        size="md"
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <Input
            label="Kode Role (Huruf Kapital)"
            required
            placeholder="STORE_MANAGER"
            value={newRoleCode}
            onChange={(e) => setNewRoleCode(e.target.value.toUpperCase())}
          />

          <Input
            label="Nama Role"
            required
            placeholder="Kepala Toko / Store Manager"
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
          />

          <Textarea
            label="Deskripsi Peran & Tanggung Jawab"
            rows={3}
            placeholder="Supervisi transaksi kasir cabang, penyesuaian stok opname, dan pengawasan operasional harian..."
            value={newRoleDesc}
            onChange={(e) => setNewRoleDesc(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsAddRoleModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isCreatingRole}>
              Simpan Role Baru
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
