'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building,
  Store,
  Phone,
  Link2,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Lock,
  Unlock,
  Plus,
  Edit2,
  MapPin,
  Clock,
  Sparkles,
  Percent,
  Receipt,
  HelpCircle,
  FileText,
  Printer,
  Eye,
  Settings2,
  Trash2,
  RotateCw,
  AlertTriangle,
  Tag,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { profileApi, TenantReportSettings } from '@/services/api/profile-api';
import { toast } from 'react-toastify';
import { categoryApi, BusinessCategoryItem } from '@/services/api/category-api';
import { outletApi, OutletItem } from '@/services/api/outlet-api';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Select } from '@/components/ui/form-controls';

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

export default function TenantSettingsPage() {
  const { user, setUser } = useAuthStore();
  const { outlets, activeOutlet, maxOutlets, setOutlets } = useOutletStore();

  const [name, setName] = useState(user?.tenantName || '');
  const [slug, setSlug] = useState('');
  const [tenantCode, setTenantCode] = useState('');
  const [isSlugEditable, setIsSlugEditable] = useState(false);
  const [businessCategory, setBusinessCategory] = useState('Retail & Perdagangan');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [ownerEmail, setOwnerEmail] = useState(user?.email || '');

  // Tax & Service Charge POS Settings State
  const [enableTax, setEnableTax] = useState(true);
  const [taxPercentage, setTaxPercentage] = useState<number | ''>(11);
  const [enableServiceCharge, setEnableServiceCharge] = useState(false);
  const [serviceChargePercentage, setServiceChargePercentage] = useState<number | ''>(5);
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [enableDebtPayment, setEnableDebtPayment] = useState(true);

  // Document & Report Template Settings State
  const [companyHeaderName, setCompanyHeaderName] = useState('');
  const [documentTitle, setDocumentTitle] = useState('LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG');
  const [reportTagline, setReportTagline] = useState('Multi-Branch Inventory & Warehouse Management System');
  const [reportAddress, setReportAddress] = useState('');
  const [reportContact, setReportContact] = useState('');
  const [reportOrientation, setReportOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [reportShowValuation, setReportShowValuation] = useState(true);
  const [reportShowHealthScore, setReportShowHealthScore] = useState(true);
  const [preparedByTitle, setPreparedByTitle] = useState('Kepala Gudang / Logistik');
  const [preparedByName, setPreparedByName] = useState('Staff DigiStock WMS');
  const [approvedByTitle, setApprovedByTitle] = useState('Owner / Penanggung Jawab');
  const [approvedByName, setApprovedByName] = useState(user?.name || 'Pemilik Usaha');
  const [footerNotes, setFooterNotes] = useState(
    'Dokumen ini dicetak otomatis melalui sistem DigitaSuite Enterprise Cloud Platform dan sah secara internal operasional.'
  );

  // Dynamic Categories from Backend DB
  const [categoriesList, setCategoriesList] = useState<BusinessCategoryItem[]>([]);

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Outlet Modal State
  const [isOutletModalOpen, setIsOutletModalOpen] = useState(false);
  const [editingOutlet, setEditingOutlet] = useState<OutletItem | null>(null);
  const [formOutletCode, setFormOutletCode] = useState('');
  const [formOutletName, setFormOutletName] = useState('');
  const [formOutletAddress, setFormOutletAddress] = useState('');
  const [formOutletCity, setFormOutletCity] = useState('');
  const [formOutletPhone, setFormOutletPhone] = useState('');
  const [formOutletTimezone, setFormOutletTimezone] = useState('WIB');
  const [formOutletIsMain, setFormOutletIsMain] = useState(false);
  const [isSavingOutlet, setIsSavingOutlet] = useState(false);
  const [outletModalError, setOutletModalError] = useState('');

  // Delete & Restore Outlet Modal State
  const [isDeleteOutletModalOpen, setIsDeleteOutletModalOpen] = useState(false);
  const [outletToDelete, setOutletToDelete] = useState<OutletItem | null>(null);
  const [isDeletingOutlet, setIsDeletingOutlet] = useState(false);
  const [deleteOutletError, setDeleteOutletError] = useState('');

  // Reactivate Outlet Modal State
  const [isReactivateOutletModalOpen, setIsReactivateOutletModalOpen] = useState(false);
  const [outletToReactivate, setOutletToReactivate] = useState<OutletItem | null>(null);
  const [isReactivatingOutlet, setIsReactivatingOutlet] = useState(false);
  const [reactivateOutletError, setReactivateOutletError] = useState('');

  const fetchTenantData = async () => {
    setIsFetching(true);
    try {
      const [categoriesData, profileData, outletsData] = await Promise.all([
        categoryApi.getActiveCategories(),
        profileApi.getTenantProfile(),
        outletApi.getTenantOutlets(),
      ]);

      setCategoriesList(categoriesData);

      if (profileData) {
        setName(profileData.name || '');
        setSlug(profileData.slug || slugify(profileData.name || ''));
        setTenantCode(profileData.code || '');
        setBusinessCategory(profileData.businessCategory || 'Retail & Perdagangan');
        setWhatsappNumber(profileData.whatsappNumber || '');
        setOwnerName(profileData.ownerName || user?.name || '');
        setOwnerEmail(profileData.ownerEmail || user?.email || '');
        setEnableTax(profileData.enableTax ?? true);
        setTaxPercentage(profileData.taxPercentage ?? 11);
        setEnableServiceCharge(profileData.enableServiceCharge ?? false);
        setServiceChargePercentage(profileData.serviceChargePercentage ?? 5);
        setTaxInclusive(profileData.taxInclusive ?? false);
        setEnableDebtPayment(profileData.enableDebtPayment ?? true);

        if (profileData.reportSettings) {
          const rs = profileData.reportSettings;
          setCompanyHeaderName(rs.companyHeaderName || profileData.name || '');
          setDocumentTitle(rs.documentTitle || 'LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG');
          setReportTagline(rs.tagline || 'Multi-Branch Inventory & Warehouse Management System');
          setReportAddress(rs.companyAddress || '');
          setReportContact(rs.companyContact || profileData.whatsappNumber || '');
          setReportOrientation(rs.defaultOrientation || 'landscape');
          setReportShowValuation(rs.showValuation ?? true);
          setReportShowHealthScore(rs.showHealthScore ?? true);
          setPreparedByTitle(rs.preparedByTitle || 'Kepala Gudang / Logistik');
          setPreparedByName(rs.preparedByName || 'Staff DigiStock WMS');
          setApprovedByTitle(rs.approvedByTitle || 'Owner / Penanggung Jawab');
          setApprovedByName(rs.approvedByName || profileData.ownerName || user?.name || 'Pemilik Usaha');
          setFooterNotes(
            rs.footerNotes ||
              'Dokumen ini dicetak otomatis melalui sistem DigitaSuite Enterprise Cloud Platform dan sah secara internal operasional.'
          );
        } else {
          setCompanyHeaderName(profileData.name || '');
          setReportContact(profileData.whatsappNumber || '');
          setApprovedByName(profileData.ownerName || user?.name || 'Pemilik Usaha');
        }
      }

      if (outletsData && outletsData.outlets) {
        setOutlets(outletsData.outlets, outletsData.maxOutlets);
      }
    } catch (err: any) {
      console.error('Failed to fetch tenant profile or categories:', err);
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchTenantData();
  }, []);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!companyHeaderName || companyHeaderName === name) {
      setCompanyHeaderName(val);
    }
    if (!isSlugEditable) {
      setSlug(slugify(val));
    }
  };

  const handleSaveTenantSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const data = await profileApi.updateTenantProfile({
        name,
        slug: slug || slugify(name),
        businessCategory,
        whatsappNumber,
        enableTax,
        taxPercentage: Number(taxPercentage) || 0,
        enableServiceCharge,
        serviceChargePercentage: Number(serviceChargePercentage) || 0,
        taxInclusive,
        enableDebtPayment,
        reportSettings: {
          companyHeaderName: companyHeaderName || name,
          documentTitle,
          tagline: reportTagline,
          companyAddress: reportAddress,
          companyContact: reportContact || whatsappNumber,
          defaultOrientation: reportOrientation,
          showValuation: reportShowValuation,
          showHealthScore: reportShowHealthScore,
          preparedByTitle,
          preparedByName,
          approvedByTitle,
          approvedByName,
          footerNotes,
        },
      });

      if (user && data.tenant) {
        setUser({
          ...user,
          tenantName: data.tenant.name,
        });
      }
      toast.success('Pengaturan profil dan cabang berhasil disimpan!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal memperbarui profil tenant usaha.');
    } finally {
      setIsLoading(false);
    }
  };

  // Outlet CRUD Handlers
  const handleOpenAddOutletModal = () => {
    setEditingOutlet(null);
    setFormOutletCode(`OTL-00${outlets.length + 1}`);
    setFormOutletName('');
    setFormOutletAddress('');
    setFormOutletCity('');
    setFormOutletPhone('');
    setFormOutletTimezone('WIB');
    setFormOutletIsMain(outlets.length === 0);
    setOutletModalError('');
    setIsOutletModalOpen(true);
  };

  const handleOpenEditOutletModal = (otl: OutletItem) => {
    setEditingOutlet(otl);
    setFormOutletCode(otl.code);
    setFormOutletName(otl.name);
    setFormOutletAddress(otl.address || '');
    setFormOutletCity(otl.city || '');
    setFormOutletPhone(otl.phoneNumber || '');
    setFormOutletTimezone(otl.timezone || 'WIB');
    setFormOutletIsMain(otl.isMain);
    setOutletModalError('');
    setIsOutletModalOpen(true);
  };

  const handleSaveOutlet = async (e: React.FormEvent) => {
    e.preventDefault();
    setOutletModalError('');
    setIsSavingOutlet(true);

    try {
      if (editingOutlet) {
        const updated = await outletApi.updateOutlet(editingOutlet.id, {
          name: formOutletName,
          address: formOutletAddress,
          city: formOutletCity,
          phoneNumber: formOutletPhone,
          timezone: formOutletTimezone,
          isMain: formOutletIsMain,
        });

        const newOutletsList = outlets.map((o) =>
          o.id === editingOutlet.id ? updated : formOutletIsMain ? { ...o, isMain: false } : o
        );
        setOutlets(newOutletsList, maxOutlets);
        toast.success('Data cabang berhasil diperbarui!');
      } else {
        const created = await outletApi.createOutlet({
          code: formOutletCode,
          name: formOutletName,
          address: formOutletAddress,
          city: formOutletCity,
          phoneNumber: formOutletPhone,
          timezone: formOutletTimezone,
          isMain: formOutletIsMain,
        });

        const newOutletsList = formOutletIsMain
          ? outlets.map((o) => ({ ...o, isMain: false })).concat(created)
          : [...outlets, created];
        setOutlets(newOutletsList, maxOutlets);
        toast.success('Cabang baru berhasil ditambahkan!');
      }

      setIsOutletModalOpen(false);
    } catch (err: any) {
      setOutletModalError(err.message || 'Gagal menyimpan data cabang.');
      toast.error(err.message || 'Gagal menyimpan data cabang.');
    } finally {
      setIsSavingOutlet(false);
    }
  };

  const handleOpenDeleteOutletModal = (otl: OutletItem) => {
    setOutletToDelete(otl);
    setDeleteOutletError('');
    setIsDeleteOutletModalOpen(true);
  };

  const handleConfirmDeleteOutlet = async () => {
    if (!outletToDelete) return;
    setIsDeletingOutlet(true);
    setDeleteOutletError('');

    try {
      const res = await outletApi.deleteOutlet(outletToDelete.id);
      if (res.mode === 'HARD_DELETE') {
        toast.success(res.message || 'Cabang berhasil dihapus secara permanen.');
      } else {
        toast.info(res.message || 'Cabang berhasil dinonaktifkan (arsip).');
      }
      setIsDeleteOutletModalOpen(false);
      await fetchTenantData();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Gagal menghapus cabang.';
      setDeleteOutletError(msg);
      toast.error(msg);
    } finally {
      setIsDeletingOutlet(false);
    }
  };

  const handleOpenReactivateOutletModal = (otl: OutletItem) => {
    setOutletToReactivate(otl);
    setReactivateOutletError('');
    setIsReactivateOutletModalOpen(true);
  };

  const handleConfirmReactivateOutlet = async () => {
    if (!outletToReactivate) return;
    setIsReactivatingOutlet(true);
    setReactivateOutletError('');

    try {
      const res = await outletApi.restoreOutlet(outletToReactivate.id);
      toast.success(res.message || `Cabang '${outletToReactivate.name}' berhasil diaktifkan kembali!`);
      setIsReactivateOutletModalOpen(false);
      await fetchTenantData();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Gagal mengaktifkan cabang.';
      setReactivateOutletError(msg);
      toast.error(msg);
    } finally {
      setIsReactivatingOutlet(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl pb-12">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Building className="w-6 h-6 text-[#0093E5]" />
          Manajemen Tenant, Outlet & Pengaturan Pajak POS
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Kelola profil usaha, slug unik, cabang operasional, serta pengaturan persentase Pajak PPN (PB1) & Service Charge untuk modul DigiPoS.
        </p>
      </div>

      {/* Tenant Identity Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#00507C] via-slate-900 to-[#0093E5] text-white shadow-xl flex items-center justify-between border border-[#0093E5]/30">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0093E5] flex items-center justify-center font-black text-xl text-white shadow-md">
            {name ? name.charAt(0) : 'T'}
          </div>
          <div>
            <h2 className="text-lg font-black">{name || 'Nama Tenant Usaha'}</h2>
            <p className="text-xs text-amber-300 font-mono flex items-center gap-1">
              <Link2 className="w-3.5 h-3.5" /> slug: {slug || slugify(name || 'tenant')}
            </p>
            <span className="inline-block mt-1 text-[10px] bg-[#0093E5]/20 text-[#0093E5] border border-[#0093E5]/30 px-2 py-0.5 rounded font-mono font-bold uppercase">
              {businessCategory}
            </span>
          </div>
        </div>

        <div className="text-right space-y-1">
          <Badge variant="success" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
            Verified Active Tenant
          </Badge>
          <p className="text-[10px] text-slate-400">Database Tersinkronisasi</p>
        </div>
      </div>

      {/* SECTION 1: MANAJEMEN MULTI-OUTLET / CABANG */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2">
              <Store className="w-4 h-4 text-amber-500" /> Daftar Cabang / Outlet Operasional Usaha
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Cabang aktif digunakan sebagai konteks data di modul DigitaPoS, DigitaStock, & DigitaCash.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-xs font-bold font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
              Kuota: <strong className="text-amber-500">{outlets.filter((o) => o.isActive).length}</strong> / {maxOutlets} Cabang
            </span>

            <Button
              variant="gradient-tenant"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddOutletModal}
            >
              Tambah Cabang
            </Button>
          </div>
        </div>

        {outlets.filter((o) => o.isActive).length >= maxOutlets && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 flex-shrink-0 text-amber-500" />
              <span>
                Kuota cabang aktif Anda telah terpakai maksimal ({outlets.filter((o) => o.isActive).length}/{maxOutlets} Outlet). Beli Add-On Kuota Cabang (+Rp 59.000/bln) untuk menambah cabang baru.
              </span>
            </div>
            <Link href="/subscriptions">
              <Button size="xs" variant="gradient-tenant" className="whitespace-nowrap shadow-sm">
                Beli Add-On Cabang (+Rp 59rb)
              </Button>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {outlets.map((otl) => {
            const isActive = otl.isActive ?? true;
            const activeOutletsCount = outlets.filter((o) => o.isActive).length;

            return (
              <div
                key={otl.id}
                className={`p-5 rounded-2xl border transition-all space-y-3 relative overflow-hidden flex flex-col justify-between ${
                  otl.isMain
                    ? 'bg-[#0093E5]/5 border-[#0093E5]/40 shadow-sm'
                    : !isActive
                    ? 'opacity-70 bg-slate-100/50 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-amber-500">{otl.code}</span>
                    {otl.isMain ? (
                      <Badge variant="info" size="sm">
                        Cabang Utama (Pusat)
                      </Badge>
                    ) : !isActive ? (
                      <Badge variant="danger" size="sm">
                        🔴 Nonaktif / Ditutup
                      </Badge>
                    ) : (
                      <Badge variant="neutral" size="sm">
                        Cabang Cabang
                      </Badge>
                    )}
                  </div>

                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    {otl.name}
                    {!isActive && (
                      <span className="text-[10px] font-normal text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                        Diarsipkan
                      </span>
                    )}
                  </h4>

                  <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                      <span>{otl.city || 'Kota belum diisi'}</span>
                    </p>
                    {otl.address && <p className="text-[11px] line-clamp-1">{otl.address}</p>}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" /> Zona Waktu: {otl.timezone}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      leftIcon={<Edit2 className="w-3.5 h-3.5 text-amber-500" />}
                      onClick={() => handleOpenEditOutletModal(otl)}
                    >
                      Edit
                    </Button>

                    {!otl.isMain && (
                      isActive ? (
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                          className="text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 hover:bg-rose-500/10"
                          onClick={() => handleOpenDeleteOutletModal(otl)}
                          title="Hapus atau nonaktifkan cabang"
                        >
                          Hapus
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<RotateCw className="w-3.5 h-3.5 text-emerald-500" />}
                          className="text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50 hover:bg-emerald-500/10"
                          onClick={() => handleOpenReactivateOutletModal(otl)}
                          title="Aktifkan kembali cabang ini"
                        >
                          Aktifkan
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: TENANT SETTINGS FORM */}
      <form onSubmit={handleSaveTenantSettings} className="space-y-6">
        {/* INFORMASI USAHA */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center gap-2">
            <Building className="w-4 h-4 text-[#0093E5]" /> Informasi Profil Perusahaan Usaha
          </h3>

          {isFetching ? (
            <div className="p-6 text-center text-xs text-slate-400 font-mono">
              Memuat data tenant dari database...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input
                label="Nama Perusahaan / Toko Usaha"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Kopi Kenangan"
                leftIcon={<Building className="w-4 h-4 text-[#0093E5]" />}
              />

              <Select
                label="Kategori Sektor Bisnis"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value)}
              >
                {categoriesList.length === 0 ? (
                  <option value={businessCategory}>{businessCategory}</option>
                ) : (
                  categoriesList.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))
                )}
              </Select>

              {/* Dedicated Slug Unik & Kode Singkatan Tenant Fields */}
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Link2 className="w-3.5 h-3.5 text-amber-500" /> Slug Unik Tenant (URL Identifier)
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        const nextState = !isSlugEditable;
                        setIsSlugEditable(nextState);
                        if (!nextState) {
                          setSlug(slugify(name));
                        }
                      }}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 border shadow-sm cursor-pointer ${
                        isSlugEditable
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/40'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {isSlugEditable ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-amber-500" /> Mode Edit Manual (Kustom)
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-slate-400" /> Mode Terkunci (Auto-Sync)
                        </>
                      )}
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    readOnly={!isSlugEditable}
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="kopi-kenangan"
                    className={`w-full px-4 py-2.5 rounded-xl text-xs font-mono font-bold transition-all ${
                      !isSlugEditable
                        ? 'bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                        : 'bg-amber-500/10 border border-amber-500/50 text-amber-600 dark:text-amber-300 focus:outline-none focus:border-amber-500'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-cyan-500" /> Kode Tenant
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">Invoice Prefix</span>
                  </div>
                  <div>
                    <input
                      type="text"
                      readOnly
                      value={tenantCode || 'TEN'}
                      className="w-full px-4 py-2.5 rounded-xl text-xs font-mono font-extrabold uppercase bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400 cursor-default"
                    />
                  </div>
                </div>
              </div>

              <Input
                label="Nomor WhatsApp Resmi Usaha"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                leftIcon={<Phone className="w-4 h-4 text-emerald-500" />}
              />
            </div>
          )}
        </div>

        {/* SECTION 3: PENGATURAN PAJAK (PPN/PB1) & SERVICE CHARGE DIGIPOS */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#0093E5]" /> Pengaturan Pajak (PPN/PB1) & Biaya Layanan (Service Charge) POS
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Konfigurasi ini digunakan oleh modul DigiPoS untuk mengalkulasi tagihan transaksi kasir secara otomatis.
              </p>
            </div>
            <Badge variant="info" size="sm">
              Kasir Calculator Engine
            </Badge>
          </div>

          <div className="space-y-6">
            {/* PAJAK PPN / PB1 RESTORAN */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Percent className="w-4 h-4 text-emerald-500" /> Aktifkan Pajak PPN / PB1 Restoran
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tambahkan atau hitung pajak pertambahan nilai pada setiap transaksi kasir.
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableTax}
                    onChange={(e) => setEnableTax(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0093E5]"></div>
                </label>
              </div>

              {enableTax && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                  <Input
                    label="Persentase Pajak PPN / PB1 (%)"
                    type="number"
                    required
                    min={0}
                    max={100}
                    step={0.1}
                    placeholder="11"
                    value={taxPercentage}
                    onChange={(e) => setTaxPercentage(e.target.value === '' ? '' : Number(e.target.value))}
                    leftIcon={<Percent className="w-4 h-4 text-emerald-500" />}
                  />

                  <Select
                    label="Tipe Pengenaan Pajak"
                    value={taxInclusive ? 'INCLUSIVE' : 'EXCLUSIVE'}
                    onChange={(e) => setTaxInclusive(e.target.value === 'INCLUSIVE')}
                  >
                    <option value="EXCLUSIVE">Belum Termasuk Harga (Exclusive - Ditambahkan di Kasir)</option>
                    <option value="INCLUSIVE">Sudah Termasuk Harga (Inclusive - Di dalam Harga Menu)</option>
                  </Select>
                </div>
              )}
            </div>

            {/* SERVICE CHARGE (BIAYA LAYANAN F&B) */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" /> Aktifkan Service Charge (Biaya Layanan F&B)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Biasanya diterapkan oleh kafe & restoran (misal: 5% service charge).
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableServiceCharge}
                    onChange={(e) => setEnableServiceCharge(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>

              {enableServiceCharge && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
                  <Input
                    label="Persentase Service Charge (%)"
                    type="number"
                    required
                    min={0}
                    max={50}
                    step={0.1}
                    placeholder="5"
                    value={serviceChargePercentage}
                    onChange={(e) => setServiceChargePercentage(e.target.value === '' ? '' : Number(e.target.value))}
                    leftIcon={<Percent className="w-4 h-4 text-amber-500" />}
                  />
                </div>
              )}
            </div>

            {/* METODE PEMBAYARAN KASBON / PIUTANG PELANGGAN TOGGLE */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-rose-500" /> Aktifkan Pembayaran Kasbon / Piutang Pelanggan (Accounts Receivable)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tampilkan opsi metode bayar KASBON di Terminal POS & menu Manajemen Piutang (`/digipos/debts`). Biasanya diset <strong>ON</strong> untuk Retail/Minimarket/Jasa dan <strong>OFF</strong> untuk F&B Restoran.
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableDebtPayment}
                    onChange={(e) => setEnableDebtPayment(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-500"></div>
                </label>
              </div>
            </div>

            {/* PREVIEW KETERANGAN RINGKAS */}
            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs space-y-1">
              <p className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <HelpCircle className="w-4 h-4" /> Ringkasan Simulasi Kalkulasi POS:
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                • Pajak PPN: {enableTax ? <strong className="text-emerald-500">{taxPercentage}% ({taxInclusive ? 'Inclusive / Sudah di dalam harga' : 'Exclusive / Ditambah di kasir'})</strong> : <span className="text-slate-400">Nonaktif (0%)</span>}
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                • Biaya Layanan: {enableServiceCharge ? <strong className="text-amber-500">{serviceChargePercentage}% (Dihitung dari subtotal belanja)</strong> : <span className="text-slate-400">Nonaktif (0%)</span>}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 4: TEMPLATE & FORMAT LAPORAN DOKUMEN (REPORT TEMPLATE CUSTOMIZER) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <Printer className="w-4 h-4 text-purple-600" /> Pengaturan Template Kop Surat & Format Dokumen Laporan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kustomisasi kop surat resmi, penandatangan otorisasi, orientasi kertas, dan kerahasiaan nominal valuasi pada cetak PDF DigiStock & modul lainnya.
              </p>
            </div>
            <Badge variant="purple" className="border-purple-500/30 text-purple-600 dark:text-purple-400 font-mono text-[10px] w-fit">
              DigiStock & Multi-Branch Report
            </Badge>
          </div>

          {/* Sub-section 1: Kop Surat Perusahaan */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-purple-500" /> 1. Kop Surat & Identitas Perusahaan
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nama Perusahaan / Brand Resmi (Header Kop)"
                required
                value={companyHeaderName}
                onChange={(e) => setCompanyHeaderName(e.target.value)}
                placeholder="misal: PT INTEGRASI DISTRIBUSI NUSANTARA"
                leftIcon={<Building className="w-4 h-4 text-purple-500" />}
              />

              <Input
                label="Judul Dokumen Default"
                required
                value={documentTitle}
                onChange={(e) => setDocumentTitle(e.target.value)}
                placeholder="LAPORAN KONSOLIDASI & DETEKSI STOK MULTI-CABANG"
                leftIcon={<FileText className="w-4 h-4 text-purple-500" />}
              />

              <Input
                label="Sub-Judul / Tagline Kop Surat"
                value={reportTagline}
                onChange={(e) => setReportTagline(e.target.value)}
                placeholder="Multi-Branch Inventory & Warehouse Management System"
                leftIcon={<Sparkles className="w-4 h-4 text-purple-500" />}
              />

              <Input
                label="Nomor Telepon / Kontak Resmi di Kop"
                value={reportContact}
                onChange={(e) => setReportContact(e.target.value)}
                placeholder="0812-3456-7890 / operational@company.com"
                leftIcon={<Phone className="w-4 h-4 text-purple-500" />}
              />

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Alamat Kantor Pusat / Operasional (Kop Surat)
                </label>
                <textarea
                  rows={2}
                  placeholder="Gedung Cyber 2 Lantai 15, Jl. H.R. Rasuna Said Blok X-5 No. 13, Jakarta Selatan"
                  value={reportAddress}
                  onChange={(e) => setReportAddress(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Sub-section 2: Otorisasi & Tanda Tangan */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> 2. Kolom Pengesahan & Tanda Tangan Dokumen
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Pihak Pembuat / Pelapor (Kolom Kiri)
                </span>
                <Input
                  label="Jabatan Pembuat"
                  value={preparedByTitle}
                  onChange={(e) => setPreparedByTitle(e.target.value)}
                  placeholder="Kepala Gudang / Logistik"
                />
                <Input
                  label="Nama Petugas Pembuat"
                  value={preparedByName}
                  onChange={(e) => setPreparedByName(e.target.value)}
                  placeholder="Nama Staff / Kepala Gudang"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Pihak Penyetuju / Owner (Kolom Kanan)
                </span>
                <Input
                  label="Jabatan Penyetuju"
                  value={approvedByTitle}
                  onChange={(e) => setApprovedByTitle(e.target.value)}
                  placeholder="Owner / Direktur Operasional"
                />
                <Input
                  label="Nama Penyetuju"
                  value={approvedByName}
                  onChange={(e) => setApprovedByName(e.target.value)}
                  placeholder="Nama Pemilik Usaha"
                />
              </div>
            </div>
          </div>

          {/* Sub-section 3: Preferensi Format Kertas & Kerahasiaan Valuasi */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5 text-[#0093E5]" /> 3. Standar Format Cetak & Visibilitas Data
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Default Orientasi Kertas */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Orientasi Kertas Default untuk Laporan Matriks Cabang
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReportOrientation('landscape')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      reportOrientation === 'landscape'
                        ? 'bg-purple-500/10 border-purple-500 text-purple-700 dark:text-purple-300 font-bold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black">Landscape (A4)</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-600 font-mono">
                        Disarankan
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80 leading-snug">
                      Lebar maksimal. Cocok untuk matriks stok dengan banyak cabang toko agar kolom tidak terpotong.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportOrientation('portrait')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      reportOrientation === 'portrait'
                        ? 'bg-purple-500/10 border-purple-500 text-purple-700 dark:text-purple-300 font-bold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black">Portrait (A4)</span>
                    </div>
                    <p className="text-[11px] opacity-80 leading-snug">
                      Format tegak standar surat formal. Cocok bila cabang operasional sedikit (1-2 cabang).
                    </p>
                  </button>
                </div>
              </div>

              {/* Data Confidentiality Toggles */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Tampilkan Nilai Valuasi (HPP Rupiah)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Bila dinonaktifkan, kolom nilai rupiah aset disembunyikan (aman diberikan kepada operator gudang).
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reportShowValuation}
                      onChange={(e) => setReportShowValuation(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Tampilkan Skor Kesehatan Stok (%)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tampilkan persentase performa ketersediaan persediaan barang per cabang toko.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reportShowHealthScore}
                      onChange={(e) => setReportShowHealthScore(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>

              {/* Catatan Kaki / Legalitas */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Kaki Dokumen / Disclaimer Legalitas
                </label>
                <textarea
                  rows={2}
                  value={footerNotes}
                  onChange={(e) => setFooterNotes(e.target.value)}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Sub-section 4: Live Interactive Preview */}
          <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-amber-500" /> Pratinjau Tampilan Kop Surat & Format Dokumen (Live Preview)
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Ukuran Dokumen: {reportOrientation.toUpperCase()}
              </span>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-4">
              {/* Kop Surat Mockup */}
              <div className="border-b-2 border-slate-900 dark:border-slate-300 pb-3 flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-black text-xs">
                      {(companyHeaderName || name || 'DS').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                        {companyHeaderName || name || 'NAMA PERUSAHAAN ANDA'}
                      </h4>
                      <p className="text-[10px] text-slate-500 font-mono tracking-wider">
                        {reportTagline}
                      </p>
                    </div>
                  </div>
                  {reportAddress && (
                    <p className="text-[10px] text-slate-600 dark:text-slate-400 pt-1 max-w-md">
                      📍 {reportAddress}
                    </p>
                  )}
                  {reportContact && (
                    <p className="text-[10px] text-slate-500 font-mono">
                      📞 {reportContact}
                    </p>
                  )}
                </div>

                <div className="text-right text-[10px] space-y-0.5 text-slate-500 font-mono">
                  <p className="font-bold text-purple-700 dark:text-purple-400">{documentTitle}</p>
                  <p>Tanggal: {new Date().toLocaleDateString('id-ID', { dateStyle: 'medium' })}</p>
                  <p>Status: RESMI / INTERNAL USAHA</p>
                </div>
              </div>

              {/* Tanda Tangan Mockup */}
              <div className="pt-4 grid grid-cols-2 text-center text-xs text-slate-600 dark:text-slate-400">
                <div className="space-y-8">
                  <p className="text-[11px] font-medium">Dibuat oleh:</p>
                  <div>
                    <p className="font-bold underline text-slate-900 dark:text-white">
                      {preparedByName || 'Staff Pelapor'}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">{preparedByTitle}</p>
                  </div>
                </div>
                <div className="space-y-8">
                  <p className="text-[11px] font-medium">Disetujui oleh:</p>
                  <div>
                    <p className="font-bold underline text-slate-900 dark:text-white">
                      {approvedByName || 'Owner / Penanggung Jawab'}
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">{approvedByTitle}</p>
                  </div>
                </div>
              </div>

              {/* Footer Note Mockup */}
              <p className="text-[9px] text-slate-400 italic text-center pt-2 border-t border-slate-200 dark:border-slate-800">
                {footerNotes}
              </p>
            </div>
          </div>
        </div>

        {/* Read-Only Owner Reference */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Informasi Pemilik Usaha (Owner Registered Info)
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Nama Pemilik (Owner)</label>
              <input
                type="text"
                disabled
                value={ownerName}
                className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">Email Pemilik (Owner)</label>
              <input
                type="email"
                disabled
                value={ownerEmail}
                className="w-full px-4 py-2 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 font-mono cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="gradient-tenant"
            isLoading={isLoading}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Simpan Seluruh Pengaturan Tenant
          </Button>
        </div>
      </form>

      {/* Add / Edit Outlet Modal (Using Base Modal) */}
      <Modal
        isOpen={isOutletModalOpen}
        onClose={() => setIsOutletModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Store className="w-5 h-5 text-amber-500" />
            {editingOutlet ? 'Edit Cabang / Outlet' : 'Tambah Cabang / Outlet Baru'}
          </span>
        }
        size="md"
      >
        <form onSubmit={handleSaveOutlet} className="space-y-4">
          {outletModalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {outletModalError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kode Cabang (Unique)"
              required
              disabled={!!editingOutlet}
              placeholder="OTL-001"
              value={formOutletCode}
              onChange={(e) => setFormOutletCode(e.target.value.toUpperCase())}
            />

            <Select
              label="Zona Waktu Operasional"
              value={formOutletTimezone}
              onChange={(e) => setFormOutletTimezone(e.target.value)}
            >
              <option value="WIB">WIB (Waktu Indonesia Barat)</option>
              <option value="WITA">WITA (Waktu Indonesia Tengah)</option>
              <option value="WIT">WIT (Waktu Indonesia Timur)</option>
            </Select>
          </div>

          <Input
            label="Nama Cabang / Toko"
            required
            placeholder="misal: Kopi Kenangan - Cabang Bandara"
            value={formOutletName}
            onChange={(e) => setFormOutletName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Kota Lokasi"
              placeholder="Tangerang / Jakarta"
              value={formOutletCity}
              onChange={(e) => setFormOutletCity(e.target.value)}
            />

            <Input
              label="Nomor Telepon Kasir/Cabang"
              placeholder="08123456789"
              value={formOutletPhone}
              onChange={(e) => setFormOutletPhone(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Alamat Lengkap Cabang</label>
            <textarea
              rows={2}
              placeholder="Terminal 3 Bandara Soekarno Hatta..."
              value={formOutletAddress}
              onChange={(e) => setFormOutletAddress(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none font-bold">
              <input
                type="checkbox"
                checked={formOutletIsMain}
                onChange={(e) => setFormOutletIsMain(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-[#0093E5]"
              />
              <span>Jadikan Sebagai Cabang Utama (Main Branch)</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsOutletModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isSavingOutlet}>
              Simpan Cabang
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Cabang */}
      <Modal
        isOpen={isDeleteOutletModalOpen}
        onClose={() => setIsDeleteOutletModalOpen(false)}
        title="Konfirmasi Hapus / Tutup Cabang Usaha"
        size="md"
      >
        <div className="space-y-4">
          {deleteOutletError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {deleteOutletError}
            </div>
          )}

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Kode Cabang:</span>
              <strong className="text-xs font-mono font-bold text-amber-500">
                {outletToDelete?.code}
              </strong>
            </div>
            <h4 className="text-sm font-black text-slate-900 dark:text-white">
              {outletToDelete?.name}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {outletToDelete?.city || 'Kota belum diisi'} - {outletToDelete?.address || 'Alamat belum diisi'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-2">
            <p className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              Sistem Smart Hybrid Deletion:
            </p>
            <ul className="text-[11px] space-y-1 list-disc list-inside leading-relaxed text-slate-700 dark:text-slate-300">
              <li>
                <strong>Cabang Bersih (Tanpa Histori):</strong> Jika cabang ini baru dan belum pernah ada penjualan/stok, data akan dihapus permanen dari database.
              </li>
              <li>
                <strong>Cabang Berhistori:</strong> Jika cabang sudah memiliki riwayat transaksi atau stok, cabang akan diarsipkan (nonaktif). Laporan omzet dan pembukuan tetap aman, staf dialihkan ke Cabang Utama, dan <strong>kuota cabang aktif Anda langsung berkurang</strong>.
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsDeleteOutletModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isDeletingOutlet}
              leftIcon={<Trash2 className="w-4 h-4" />}
              onClick={handleConfirmDeleteOutlet}
            >
              Ya, Hapus / Tutup Cabang
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Aktifkan Kembali Cabang (Dual-State: Quota Check & Upsell) */}
      <Modal
        isOpen={isReactivateOutletModalOpen}
        onClose={() => setIsReactivateOutletModalOpen(false)}
        title={
          outlets.filter((o) => o.isActive).length >= maxOutlets
            ? 'Kuota Cabang Aktif Telah Penuh'
            : 'Konfirmasi Pengaktifan Kembali Cabang'
        }
        size="md"
      >
        <div className="space-y-4">
          {reactivateOutletError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold">
              {reactivateOutletError}
            </div>
          )}

          {/* Details Cabang */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Kode Cabang:</span>
              <strong className="text-xs font-mono font-bold text-amber-500">
                {outletToReactivate?.code}
              </strong>
            </div>
            <h4 className="text-sm font-black text-slate-900 dark:text-white">
              {outletToReactivate?.name}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {outletToReactivate?.city || 'Kota belum diisi'} - {outletToReactivate?.address || 'Alamat belum diisi'}
            </p>
          </div>

          {outlets.filter((o) => o.isActive).length >= maxOutlets ? (
            /* STATE A: Kuota Cabang Penuh -> Tampilkan Edukasi & Upsell ke Subscriptions */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                <p className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                  Kapasitas Paket Tercapai ({outlets.filter((o) => o.isActive).length} / {maxOutlets} Cabang Aktif)
                </p>
                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  Saat ini seluruh kuota cabang aktif pada paket langganan Anda sedang digunakan. Anda tidak dapat mengaktifkan cabang ini sebelum menambah kuota cabang atau menonaktifkan cabang lain yang sedang aktif.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-500/10 to-[#0093E5]/10 border border-[#0093E5]/20 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-[#0093E5] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <h5 className="font-black text-slate-900 dark:text-white">
                    Tambah Kuota Cabang Instan (+Rp 59rb/bln)
                  </h5>
                  <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                    Tingkatkan kapasitas cabang usaha Anda secara fleksibel menggunakan Add-On resmi DigitaSuite tanpa perlu mengganti paket utama.
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsReactivateOutletModalOpen(false)}
                >
                  Tutup
                </Button>
                <Link href="/subscriptions">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={<Sparkles className="w-4 h-4" />}
                  >
                    Beli Add-On Cabang
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            /* STATE B: Kuota Masih Tersedia -> Konfirmasi Aktifkan */
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-900 dark:text-emerald-200 space-y-2">
                <p className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                  Kuota Tersedia ({outlets.filter((o) => o.isActive).length} / {maxOutlets} Cabang Aktif)
                </p>
                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  Cabang ini akan diaktifkan kembali. Seluruh inventori, staf, dan akses operasional kasir (DigitaPoS) untuk cabang ini akan kembali berfungsi seperti semula.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsReactivateOutletModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isReactivatingOutlet}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  onClick={handleConfirmReactivateOutlet}
                >
                  Ya, Aktifkan Kembali
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
