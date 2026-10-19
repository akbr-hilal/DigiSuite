'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { useAuthStore } from '@/store/auth-store';
import { teamApi, TeamMemberItem } from '@/services/api/team-api';
import { outletApi, OutletItem } from '@/services/api/outlet-api';
import { roleApi, RoleItem } from '@/services/api/role-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Input, Select } from '@/components/ui/form-controls';
import {
  Users,
  UserPlus,
  Phone,
  Trash2,
  Edit2,
  CheckCircle2,
  Lock,
  Send,
  Store,
  ShieldAlert,
  ShoppingBag,
  Warehouse,
  Wallet,
  Check,
  ArrowRight,
  Shield,
  Sparkles,
} from 'lucide-react';

interface ModuleOption {
  code: string;
  name: string;
  description: string;
  badge: string;
}

const AVAILABLE_MODULES: ModuleOption[] = [
  {
    code: 'DIGIPOS',
    name: 'DigitaPoS',
    description: 'Sistem Kasir Cloud, Struk Thermal & Kirim PDF WhatsApp',
    badge: 'KASIR',
  },
  {
    code: 'CASHDIGI',
    name: 'DigitaCash',
    description: 'Buku Kas Keuangan, Arus Kas & Smart AI OCR Scan Nota',
    badge: 'KEUANGAN',
  },
  {
    code: 'DIGISTOCK',
    name: 'DigitaStock',
    description: 'Manajemen Persediaan Gudang, Mutasi & Stock Opname',
    badge: 'INVENTORI',
  },
  {
    code: 'DIGICRM',
    name: 'DigitaCRM',
    description: 'Program Poin Loyalitas Pelanggan & WhatsApp Automation',
    badge: 'LOYALITAS',
  },
  {
    code: 'DIGIHR',
    name: 'DigitaHR',
    description: 'Presensi Selfie/GPS, Shift Kasir & Perhitungan Komisi',
    badge: 'HR / GAJI',
  },
];

export default function TenantTeamManagementPage() {
  const { user } = useAuthStore();
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [maxUsers, setMaxUsers] = useState<number>(3);
  const [outlets, setOutlets] = useState<OutletItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add Member Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<string>('KASIR');
  const [selectedPrimaryOutletId, setSelectedPrimaryOutletId] = useState('');
  const [newAssignedModules, setNewAssignedModules] = useState<string[]>(['DIGIPOS']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addError, setAddError] = useState('');

  // Edit Member Modal State
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState<string>('KASIR');
  const [editPrimaryOutletId, setEditPrimaryOutletId] = useState('');
  const [editAssignedModules, setEditAssignedModules] = useState<string[]>(['DIGIPOS']);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  // Email Sent Confirmation Modal State
  const [emailSentModal, setEmailSentModal] = useState<{
    isOpen: boolean;
    name: string;
    email: string;
  }>({
    isOpen: false,
    name: '',
    email: '',
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [membersRes, outletsRes, rolesData] = await Promise.all([
        teamApi.getTeamMembers(),
        outletApi.getTenantOutlets().catch(() => ({ outlets: [] })),
        roleApi.getAllRoles().catch(() => []),
      ]);
      const membersList = (membersRes as any).members || (Array.isArray(membersRes) ? membersRes : []);
      const userLimit = (membersRes as any).maxUsers || 3;
      setMembers(membersList);
      setMaxUsers(userLimit);
      setOutlets(outletsRes.outlets || []);
      setRoles(rolesData);
      if (outletsRes.outlets && outletsRes.outlets.length > 0) {
        setSelectedPrimaryOutletId(outletsRes.outlets[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch team data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && (user.role === 'OWNER' || user.role === 'ADMIN' || user.role === 'SUPERADMIN')) {
      fetchData();
    }
  }, [user]);

  // Handle default modules when Role dropdown changes in Add Modal
  const handleRoleChangeForAdd = (role: string) => {
    setNewRole(role);
    if (role === 'KASIR') {
      setNewAssignedModules(['DIGIPOS']);
    } else if (role === 'GUDANG') {
      setNewAssignedModules(['DIGISTOCK']);
    } else if (role === 'FINANCE') {
      setNewAssignedModules(['CASHDIGI']);
    } else if (role === 'ADMIN') {
      setNewAssignedModules(['DIGIPOS', 'CASHDIGI', 'DIGISTOCK', 'DIGICRM']);
    }
  };

  const toggleModuleSelection = (
    moduleCode: string,
    currentList: string[],
    setter: (val: string[]) => void
  ) => {
    if (currentList.includes(moduleCode)) {
      // Minimal 1 modul harus dipilih
      if (currentList.length <= 1) {
        toast.warn('Setiap staf minimal harus memiliki 1 modul aktif.');
        return;
      }
      setter(currentList.filter((m) => m !== moduleCode));
    } else {
      setter([...currentList, moduleCode]);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    setIsSubmitting(true);

    try {
      const res = await teamApi.addTeamMember({
        name: newName,
        email: newEmail,
        phoneNumber: newPhone,
        role: newRole,
        primaryOutletId: selectedPrimaryOutletId || undefined,
        assignedOutletIds: selectedPrimaryOutletId ? [selectedPrimaryOutletId] : [],
        assignedModules: newAssignedModules,
      });

      setIsAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewAssignedModules(['DIGIPOS']);

      // Open Success Email Sent Modal
      setEmailSentModal({
        isOpen: true,
        name: res.user.name,
        email: res.user.email,
      });

      fetchData();
    } catch (err: any) {
      setAddError(err.message || 'Gagal menambahkan anggota tim.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = (m: TeamMemberItem) => {
    setEditingMember(m);
    setEditName(m.name);
    setEditPhone(m.phoneNumber || '');
    setEditRole(m.role);
    setEditPrimaryOutletId(m.primaryOutletId || outlets[0]?.id || '');
    setEditAssignedModules(
      Array.isArray(m.assignedModules) && m.assignedModules.length > 0
        ? m.assignedModules
        : ['DIGIPOS']
    );
    setEditError('');
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditError('');
    setIsUpdating(true);

    try {
      const updated = await teamApi.updateTeamMember(editingMember.id, {
        name: editName,
        phoneNumber: editPhone,
        role: editRole,
        primaryOutletId: editPrimaryOutletId || undefined,
        assignedOutletIds: editPrimaryOutletId ? [editPrimaryOutletId] : [],
        assignedModules: editAssignedModules,
      });

      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingMember.id
            ? {
                ...m,
                name: updated.user.name,
                phoneNumber: editPhone,
                role: updated.user.role as any,
                primaryOutletId: updated.user.primaryOutletId,
                assignedModules: updated.user.assignedModules || editAssignedModules,
              }
            : m
        )
      );

      toast.success(
        `Profil staf '${updated.user.name}' berhasil diperbarui! Modul & mutasi cabang tersimpan.`
      );
      setEditingMember(null);
    } catch (err: any) {
      setEditError(err.message || 'Gagal memperbarui profil staf.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteMember = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus staf '${name}' dari tim?`)) return;

    try {
      await teamApi.deleteTeamMember(id);
      setMembers(members.filter((m) => m.id !== id));
      toast.success(`Staf '${name}' berhasil dihapus.`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus anggota tim.');
    }
  };

  if (!user) return null;

  // 🚨 RBAC Guard: Restrict non-Owner / non-Admin users
  if (user.role !== 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center border border-amber-500/20 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Akses Halaman Dibatasi (RBAC)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
            Halaman Manajemen Tim, Penugasan Staf & Mutasi Cabang hanya dapat diakses oleh Pemilik Usaha (<strong>OWNER</strong>) atau Pengelola (<strong>ADMIN</strong>).
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-[#0093E5] hover:bg-[#0080c7] text-white font-bold text-xs transition-all flex items-center gap-1.5 shadow-md shadow-[#0093E5]/20"
          >
            Kembali ke Dashboard <ArrowRight className="w-4 h-4" />
          </Link>
          {user.activeModules?.includes('DIGIPOS') && (
            <Link
              href="/digipos"
              className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              Buka Kasir DigiPoS
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Users className="w-6 h-6 text-[#0093E5]" />
            Manajemen Tim & Penugasan Modul Staf Usaha
          </span>
        }
        description="Atur staf operasional tenant, mutasi cabang penugasan (Pusat ➔ Cabang A), tentukan hak akses modul yang ditugaskan, dan kelola akun login."
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-mono font-bold bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl text-slate-700 dark:text-slate-300">
              Kapasitas: <strong className={members.length >= maxUsers ? "text-rose-500" : "text-amber-500"}>{members.length}</strong> / {maxUsers} Pengguna
            </span>
            <Button
              variant="gradient-tenant"
              size="sm"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={() => {
                setAddError('');
                setIsAddModalOpen(true);
              }}
            >
              Tambah Staf / Kasir Baru
            </Button>
          </div>
        }
      />

      {/* Quota Limit Reached Alert Banner */}
      {members.length >= maxUsers && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 flex-shrink-0 text-amber-500" />
            <span>
              Batas kuota akun staf Anda telah tercapai ({members.length}/{maxUsers} Pengguna). Beli Add-On Akun Staf (+Rp 10.000/staf/bln) untuk menambah kasir atau persiapan karyawan DigitaHR.
            </span>
          </div>
          <Link href="/subscriptions">
            <Button size="xs" variant="gradient-tenant" className="whitespace-nowrap shadow-sm">
              Beli Add-On Staf (+Rp 10rb)
            </Button>
          </Link>
        </div>
      )}

      {/* Team Members List Table */}
      <Card className="p-0 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Staf</TableHead>
              <TableHead>Email Login & No. WhatsApp</TableHead>
              <TableHead>Peran (Role RBAC)</TableHead>
              <TableHead>Cabang Penugasan Utama</TableHead>
              <TableHead>Modul Ditugaskan</TableHead>
              <TableHead>Status Akun</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-400 italic">
                  Memuat daftar anggota tim & penugasan modul dari database...
                </TableCell>
              </TableRow>
            ) : members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-400 italic">
                  Belum ada staf terdaftar selain Owner. Klik Tambah Staf Baru untuk menambahkan!
                </TableCell>
              </TableRow>
            ) : (
              members.map((m) => {
                const assignedOutlet = outlets.find((o) => o.id === m.primaryOutletId);
                const assignedMods = Array.isArray(m.assignedModules) && m.assignedModules.length > 0
                  ? m.assignedModules
                  : ['DIGIPOS'];

                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] font-bold flex items-center justify-center text-xs">
                          {m.name.charAt(0)}
                        </div>
                        <span>{m.name}</span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-slate-800 dark:text-slate-200 font-medium">{m.email}</div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Phone className="w-3 h-3 text-emerald-500" /> {m.phoneNumber || '-'}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={
                          m.role === 'OWNER'
                            ? 'danger'
                            : m.role === 'ADMIN'
                            ? 'warning'
                            : m.role === 'KASIR'
                            ? 'info'
                            : 'success'
                        }
                        size="sm"
                      >
                        {m.role}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {m.role === 'OWNER' || m.role === 'ADMIN' ? (
                        <span className="text-[11px] font-bold text-amber-500 font-mono bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded flex items-center gap-1 w-fit">
                          <Store className="w-3 h-3" /> Semua Cabang
                        </span>
                      ) : assignedOutlet ? (
                        <span className="text-[11px] font-bold text-[#0093E5] font-mono bg-[#0093E5]/10 border border-[#0093E5]/20 px-2 py-0.5 rounded flex items-center gap-1 w-fit">
                          <Store className="w-3 h-3" /> {assignedOutlet.name}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs italic">-</span>
                      )}
                    </TableCell>

                    {/* Modul Ditugaskan Column */}
                    <TableCell>
                      <div className="flex gap-1.5 flex-wrap">
                        {assignedMods.map((modCode) => {
                          const isPos = modCode === 'DIGIPOS';
                          const isCash = modCode === 'CASHDIGI';
                          const isStock = modCode === 'DIGISTOCK';

                          const colorClass = isPos
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : isCash
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20'
                            : isStock
                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

                          return (
                            <span
                              key={modCode}
                              className={`border font-bold px-2 py-0.5 rounded-md text-[10px] font-mono flex items-center gap-1 ${colorClass}`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {modCode}
                            </span>
                          );
                        })}
                      </div>
                    </TableCell>

                    <TableCell>
                      {m.mustChangePassword ? (
                        <Badge variant="warning" size="sm" icon={<Lock className="w-3 h-3" />}>
                          Wajib Ganti Pass
                        </Badge>
                      ) : (
                        <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                          Aktif
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="text-right">
                      {m.role !== 'OWNER' && (
                        <div className="flex justify-end gap-1.5">
                          <IconButton
                            variant="outline"
                            size="xs"
                            tooltip="Edit Profil, Modul & Mutasi Cabang"
                            icon={<Edit2 className="w-3.5 h-3.5 text-amber-500" />}
                            onClick={() => handleOpenEditModal(m)}
                          />
                          <IconButton
                            variant="danger"
                            size="xs"
                            tooltip="Hapus Staf Dari Tim"
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={() => handleDeleteMember(m.id, m.name)}
                          />
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add Member Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Tambah Anggota Tim & Penugasan Modul"
        size="lg"
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          {addError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {addError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nama Lengkap Staf"
              required
              placeholder="e.g. Ahmad Kasir"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />

            <Input
              label="Email Login Staf"
              type="email"
              required
              placeholder="e.g. ahmad@kopikenangan.id"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Nomor WhatsApp Staf"
              placeholder="e.g. 081234567890"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />

            <Select
              label="Peran Staf (RBAC Role)"
              value={newRole}
              onChange={(e: any) => handleRoleChangeForAdd(e.target.value)}
            >
              {roles.length === 0 ? (
                <>
                  <option value="KASIR">KASIR (Front Office)</option>
                  <option value="GUDANG">GUDANG (Logistik Stok)</option>
                  <option value="FINANCE">FINANCE (Buku Kas & Keuangan)</option>
                  <option value="ADMIN">ADMIN TENANT (Pengelola)</option>
                </>
              ) : (
                roles
                  .filter((r) => r.code !== 'SUPERADMIN' && r.code !== 'OWNER')
                  .map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))
              )}
            </Select>

            <Select
              label="Cabang Penugasan Utama"
              value={selectedPrimaryOutletId}
              onChange={(e) => setSelectedPrimaryOutletId(e.target.value)}
            >
              {outlets.length === 0 ? (
                <option value="">Cabang Utama (Pusat)</option>
              ) : (
                outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} {o.isMain ? '(Pusat)' : ''}
                  </option>
                ))
              )}
            </Select>
          </div>

          {/* Multi-Select Checkboxes: Modul Ditugaskan */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Penugasan Hak Akses Modul (Bisa Pilih Lebih Dari Satu)
              </label>
              <span className="text-[11px] text-[#0093E5] font-semibold">
                {newAssignedModules.length} Modul Terpilih
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AVAILABLE_MODULES.map((mod) => {
                const isSelected = newAssignedModules.includes(mod.code);
                return (
                  <div
                    key={mod.code}
                    onClick={() =>
                      toggleModuleSelection(mod.code, newAssignedModules, setNewAssignedModules)
                    }
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      isSelected
                        ? 'bg-[#0093E5]/10 border-[#0093E5] dark:bg-[#0093E5]/20 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-[#0093E5] border-[#0093E5] text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-transparent'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {mod.name}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                          {mod.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="gradient-tenant"
              isLoading={isSubmitting}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Simpan & Kirim Email Password
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Member Modal (Branch Transfer, Role & Module Assignment) */}
      <Modal
        isOpen={!!editingMember}
        onClose={() => setEditingMember(null)}
        title="Edit Profil, Modul & Mutasi Cabang Staf"
        size="lg"
      >
        <form onSubmit={handleUpdateMember} className="space-y-4">
          {editError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {editError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Nama Lengkap Staf"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />

            <Input
              label="Email Login Staf (Read Only)"
              disabled
              value={editingMember?.email || ''}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Nomor WhatsApp Staf"
              placeholder="e.g. 081234567890"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
            />

            <Select
              label="Peran Staf (RBAC Role)"
              value={editRole}
              onChange={(e: any) => setEditRole(e.target.value)}
            >
              {roles.length === 0 ? (
                <>
                  <option value="KASIR">KASIR (Front Office)</option>
                  <option value="GUDANG">GUDANG (Logistik Stok)</option>
                  <option value="FINANCE">FINANCE (Buku Kas & Keuangan)</option>
                  <option value="ADMIN">ADMIN TENANT (Pengelola)</option>
                </>
              ) : (
                roles
                  .filter((r) => r.code !== 'SUPERADMIN' && r.code !== 'OWNER')
                  .map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))
              )}
            </Select>

            <Select
              label="Mutasi Cabang Penugasan"
              value={editPrimaryOutletId}
              onChange={(e) => setEditPrimaryOutletId(e.target.value)}
            >
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} {o.isMain ? '(Pusat)' : ''}
                </option>
              ))}
            </Select>
          </div>

          {/* Multi-Select Checkboxes: Modul Ditugaskan */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Pengaturan Modul yang Ditugaskan ke Staf Ini
              </label>
              <span className="text-[11px] text-[#0093E5] font-semibold">
                {editAssignedModules.length} Modul Aktif
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {AVAILABLE_MODULES.map((mod) => {
                const isSelected = editAssignedModules.includes(mod.code);
                return (
                  <div
                    key={mod.code}
                    onClick={() =>
                      toggleModuleSelection(mod.code, editAssignedModules, setEditAssignedModules)
                    }
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                      isSelected
                        ? 'bg-[#0093E5]/10 border-[#0093E5] dark:bg-[#0093E5]/20 shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-[#0093E5] border-[#0093E5] text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-transparent'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {mod.name}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                          {mod.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingMember(null)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isUpdating}>
              Simpan Perubahan & Mutasi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Email Sent Confirmation Modal */}
      <Modal
        isOpen={emailSentModal.isOpen}
        onClose={() => setEmailSentModal({ ...emailSentModal, isOpen: false })}
        title={
          <span className="flex items-center gap-2 text-emerald-500">
            <Send className="w-5 h-5 text-emerald-500" />
            Email Instruksi Password Sementara Terkirim!
          </span>
        }
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs space-y-2">
            <p className="font-bold text-sm text-slate-900 dark:text-white">
              Staf {emailSentModal.name} Berhasil Ditambahkan
            </p>
            <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Email berisi kata sandi acak sementara dan instruksi login telah dikirimkan secara otomatis ke alamat email:{' '}
              <strong className="text-[#0093E5] font-mono">{emailSentModal.email}</strong>.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <p className="font-bold text-slate-700 dark:text-slate-300">📌 Informasi Keamanan Akun Staf:</p>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Demi keamanan, kata sandi sementara tidak ditampilkan di layar Owner.</li>
              <li>Staf <strong>wajib mengganti kata sandi tersebut</strong> saat pertama kali melakukan login.</li>
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <Button
              variant="gradient-tenant"
              size="sm"
              onClick={() => setEmailSentModal({ ...emailSentModal, isOpen: false })}
            >
              Selesai & Tutup
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
