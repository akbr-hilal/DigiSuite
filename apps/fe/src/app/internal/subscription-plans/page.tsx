'use client';

import { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  CheckCircle2,
  Edit2,
  Trash2,
  Save,
  AlertCircle,
  Store,
  Users,
  Package,
  Clock,
  Zap,
  Sparkles,
} from 'lucide-react';
import { subscriptionPlanApi, SubscriptionPlanItem } from '@/services/api/subscription-plan-api';
import { moduleCatalogApi, ModuleCatalogItem } from '@/services/api/module-catalog-api';
import { Modal } from '@/components/ui/modal';

export default function SuperAdminSubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>([]);
  const [moduleCatalog, setModuleCatalog] = useState<ModuleCatalogItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlanItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formPriceMonthly, setFormPriceMonthly] = useState<number>(99000);
  const [formPriceYearly, setFormPriceYearly] = useState<number>(990000);
  const [formIsTrial, setFormIsTrial] = useState<boolean>(false);
  const [formDurationDays, setFormDurationDays] = useState<number>(30);
  const [formGracePeriodDays, setFormGracePeriodDays] = useState<number>(3);
  const [formMaxOutlets, setFormMaxOutlets] = useState<number>(1);
  const [formMaxEmployees, setFormMaxEmployees] = useState<number>(3);
  const [formMaxProducts, setFormMaxProducts] = useState<number>(500);
  const [formIncludedModules, setFormIncludedModules] = useState<string[]>(['DIGIPOS']);
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [plansData, modulesData] = await Promise.all([
        subscriptionPlanApi.getAllPlans(),
        moduleCatalogApi.getAllModules(),
      ]);
      setPlans(plansData);
      setModuleCatalog(modulesData);
    } catch (err: any) {
      console.error('Failed to fetch subscription plans or module catalog:', err);
      setErrorMessage(err.message || 'Gagal memuat data paket subskripsi.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenAddModal = () => {
    setEditingPlan(null);
    setFormCode('');
    setFormName('');
    setFormPriceMonthly(99000);
    setFormPriceYearly(990000);
    setFormIsTrial(false);
    setFormDurationDays(30);
    setFormGracePeriodDays(3);
    setFormMaxOutlets(1);
    setFormMaxEmployees(3);
    setFormMaxProducts(500);
    setFormIncludedModules(['DIGIPOS']);
    setFormDescription('');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (plan: SubscriptionPlanItem) => {
    setEditingPlan(plan);
    setFormCode(plan.code);
    setFormName(plan.name);
    setFormPriceMonthly(Number(plan.priceMonthly) || 0);
    setFormPriceYearly(Number(plan.priceYearly) || 0);
    setFormIsTrial(plan.isTrial || false);
    setFormDurationDays(plan.durationDays || 30);
    setFormGracePeriodDays(plan.gracePeriodDays || 3);
    setFormMaxOutlets(plan.maxOutlets);
    setFormMaxEmployees(plan.maxEmployees);
    setFormMaxProducts(plan.maxProducts);
    setFormIncludedModules(plan.includedModules || []);
    setFormDescription(plan.description || '');
    setFormIsActive(plan.isActive);
    setIsModalOpen(true);
  };

  const handleModuleToggle = (modCode: string) => {
    setFormIncludedModules((prev) =>
      prev.includes(modCode) ? prev.filter((m) => m !== modCode) : [...prev, modCode]
    );
  };

  const handleApplyDurationPreset = (days: number, isTrialMode = false) => {
    setFormDurationDays(days);
    setFormIsTrial(isTrialMode);
    if (isTrialMode) {
      setFormPriceMonthly(0);
      setFormPriceYearly(0);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (editingPlan) {
        const updated = await subscriptionPlanApi.updatePlan(editingPlan.id, {
          name: formName,
          priceMonthly: formPriceMonthly,
          priceYearly: formPriceYearly,
          isTrial: formIsTrial,
          durationDays: formDurationDays,
          gracePeriodDays: formGracePeriodDays,
          maxOutlets: formMaxOutlets,
          maxEmployees: formMaxEmployees,
          maxProducts: formMaxProducts,
          includedModules: formIncludedModules,
          description: formDescription,
          isActive: formIsActive,
        });

        setPlans((prev) => prev.map((p) => (p.id === editingPlan.id ? updated : p)));
        setSuccessMessage(`Paket '${updated.name}' berhasil diperbarui!`);
      } else {
        const created = await subscriptionPlanApi.createPlan({
          code: formCode,
          name: formName,
          priceMonthly: formPriceMonthly,
          priceYearly: formPriceYearly,
          isTrial: formIsTrial,
          durationDays: formDurationDays,
          gracePeriodDays: formGracePeriodDays,
          maxOutlets: formMaxOutlets,
          maxEmployees: formMaxEmployees,
          maxProducts: formMaxProducts,
          includedModules: formIncludedModules,
          description: formDescription,
          isActive: formIsActive,
        });

        setPlans((prev) => [...prev, created]);
        setSuccessMessage(`Paket baru '${created.name}' berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan paket subskripsi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    try {
      await subscriptionPlanApi.deletePlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      setSuccessMessage('Paket subskripsi berhasil dihapus.');
      setDeleteTargetId(null);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menghapus paket subskripsi.');
    }
  };

  const filteredPlans = plans.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-rose-500" />
            Manajemen Paket Plan Subscribe
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur struktur harga, kustomisasi masa aktif (hari), flag, serta batasan kuota & modul resmi DigitaSuite.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari paket / kode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 font-medium text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Paket
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Plans Grid Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredPlans.map((plan) => (
          <div
            key={plan.id}
            className={`bg-white dark:bg-slate-900 border rounded-2xl p-6 space-y-4 shadow-sm relative overflow-hidden transition-all flex flex-col justify-between ${plan.isTrial
                ? 'border-purple-500/50 bg-purple-500/5 dark:bg-purple-500/5'
                : plan.code === 'PRO'
                  ? 'border-amber-500/50 dark:border-amber-500/40 ring-1 ring-amber-500/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
          >
            {plan.isTrial ? (
              <div className="absolute top-0 right-0 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase font-mono flex items-center gap-1 animate-pulse">
                <Sparkles className="w-3 h-3" /> FREE TRIAL FLAG
              </div>
            ) : plan.code === 'PRO' ? (
              <div className="absolute top-0 right-0 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase font-mono">
                POPULAR TIER
              </div>
            ) : null}

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-amber-500 font-mono font-bold uppercase">{plan.code}</span>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{plan.name}</h3>
                </div>
                {plan.isActive ? (
                  <span className="text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-[10px] font-bold">
                    ACTIVE
                  </span>
                ) : (
                  <span className="text-rose-500 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded text-[10px] font-bold">
                    INACTIVE
                  </span>
                )}
              </div>

              {/* Price & Custom Duration Indicator */}
              <div className="border-y border-slate-200 dark:border-slate-800 py-3 space-y-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-rose-500">
                    {Number(plan.priceMonthly) === 0 ? 'GRATIS (Rp 0)' : `Rp ${Number(plan.priceMonthly).toLocaleString('id-ID')}`}
                  </span>
                  <span className="text-[11px] text-slate-400">/ periode</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 font-mono text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400" /> Masa Aktif:
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {plan.durationDays || 30} Hari
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Grace Period:</span>
                    <span className="text-amber-500 font-bold">+{plan.gracePeriodDays || 3} Hari Lock</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Store className="w-4 h-4 text-[#0093E5]" />
                  <span>Maks. Outlet: <strong>{plan.maxOutlets >= 999 ? 'Unlimited' : `${plan.maxOutlets} Toko`}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Users className="w-4 h-4 text-emerald-500" />
                  <span>Maks. Karyawan: <strong>{plan.maxEmployees >= 999 ? 'Unlimited' : `${plan.maxEmployees} Akun`}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <Package className="w-4 h-4 text-amber-500" />
                  <span>Maks. SKU: <strong>{plan.maxProducts >= 99999 ? 'Unlimited' : plan.maxProducts.toLocaleString('id-ID')}</strong></span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Modul Termasuk:</span>
                <div className="flex gap-1.5 flex-wrap mt-1">
                  {plan.includedModules?.map((modCode) => {
                    const catalogMod = moduleCatalog.find((m) => m.code === modCode);
                    const isComing = catalogMod?.status === 'COMING_SOON';

                    return (
                      <span
                        key={modCode}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1 ${isComing
                            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40'
                            : 'bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20'
                          }`}
                      >
                        {modCode}
                        {isComing && (
                          <span className="text-[9px] font-sans font-bold bg-amber-500 text-slate-950 px-1 rounded">
                            Segera Hadir
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => handleOpenEditModal(plan)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] transition-all border border-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-amber-400" /> Edit
              </button>
              <button
                onClick={() => setDeleteTargetId(plan.id)}
                className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[11px] transition-all border border-rose-500/30 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Plan Modal (Using Base Modal Component) */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-rose-500" />
            {editingPlan ? 'Edit Paket Subskripsi & Custom Durasi' : 'Tambah Paket / Trial Subskripsi Baru'}
          </span>
        }
        size="xl"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          {/* Preset Buttons */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold flex items-center gap-1 font-mono">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> Quick Preset Custom Masa Aktif:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleApplyDurationPreset(14, true)}
                className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-600 dark:text-purple-300 border border-purple-500/40 text-xs font-bold font-mono transition-all cursor-pointer"
              >
                🚀 Trial 14 Hari (Gratis)
              </button>
              <button
                type="button"
                onClick={() => handleApplyDurationPreset(30, false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold font-mono transition-all cursor-pointer"
              >
                📅 30 Hari (Bulanan)
              </button>
              <button
                type="button"
                onClick={() => handleApplyDurationPreset(90, false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold font-mono transition-all cursor-pointer"
              >
                🗓️ 90 Hari (Triwulan)
              </button>
              <button
                type="button"
                onClick={() => handleApplyDurationPreset(365, false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold font-mono transition-all cursor-pointer"
              >
                ⭐ 365 Hari (Tahunan)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Paket</label>
              <input
                type="text"
                required
                placeholder="Paket Starter UMKM / Trial 14 Hari"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kode Paket (Unique)</label>
              <input
                type="text"
                required
                disabled={!!editingPlan}
                placeholder="TRIAL_14"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-amber-600 dark:text-amber-300 font-mono focus:outline-none focus:border-rose-500 disabled:opacity-50"
              />
            </div>

            {/* Custom Duration Days & Grace Period */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                <span>Durasi Masa Aktif (Hari)</span>
                <span className="text-[10px] text-amber-500 font-mono">*Custom Expiry Flag</span>
              </label>
              <input
                type="number"
                required
                min={1}
                value={formDurationDays}
                onChange={(e) => setFormDurationDays(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-amber-600 dark:text-amber-400 font-mono font-bold focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Grace Period Lock (Hari)</label>
              <input
                type="number"
                required
                min={0}
                value={formGracePeriodDays}
                onChange={(e) => setFormGracePeriodDays(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-rose-500 dark:text-rose-400 font-mono focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Harga Bulanan (Rp)</label>
              <input
                type="number"
                required
                value={formPriceMonthly}
                onChange={(e) => setFormPriceMonthly(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-rose-500 dark:text-rose-400 font-mono focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Harga Tahunan (Rp)</label>
              <input
                type="number"
                required
                value={formPriceYearly}
                onChange={(e) => setFormPriceYearly(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-rose-500 dark:text-rose-400 font-mono focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Maksimal Outlet / Cabang</label>
              <input
                type="number"
                required
                value={formMaxOutlets}
                onChange={(e) => setFormMaxOutlets(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Maksimal Akun Karyawan</label>
              <input
                type="number"
                required
                value={formMaxEmployees}
                onChange={(e) => setFormMaxEmployees(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Maksimal SKU Produk Gudang</label>
              <input
                type="number"
                required
                value={formMaxProducts}
                onChange={(e) => setFormMaxProducts(Number(e.target.value))}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          {/* Dynamic Module Catalog Selector with Coming Soon Status */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center justify-between">
              <span>Modul Resmi yang Termasuk (Dari Katalog):</span>
              <span className="text-[10px] text-amber-500 font-mono">*Status "Segera Hadir" Otomatis Tampil</span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {moduleCatalog.map((mod) => {
                const isSelected = formIncludedModules.includes(mod.code);
                const isComingSoon = mod.status === 'COMING_SOON';

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleModuleToggle(mod.code)}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer relative overflow-hidden ${isSelected
                        ? isComingSoon
                          ? 'bg-amber-500/20 border-amber-500 text-slate-900 dark:text-white'
                          : 'bg-[#0093E5]/20 border-[#0093E5] text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                  >
                    {isComingSoon && (
                      <span className="text-[8px] font-black uppercase bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded-bl-lg absolute top-0 right-0 font-mono">
                        Segera Hadir
                      </span>
                    )}

                    <p className={`text-[10px] font-mono font-bold ${isComingSoon ? 'text-amber-500' : 'text-[#0093E5]'}`}>
                      {mod.code}
                    </p>
                    <p className="text-xs truncate">{mod.name}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deskripsi Ringkas</label>
            <textarea
              rows={2}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs text-purple-600 dark:text-purple-300 cursor-pointer select-none font-bold">
              <input
                type="checkbox"
                checked={formIsTrial}
                onChange={(e) => setFormIsTrial(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-purple-500 focus:ring-0"
              />
              <span>Flag Sebagai Paket Uji Coba (Free Trial)</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-rose-500 focus:ring-0"
              />
              <span>Status Paket Aktif (Tampil di Store)</span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {isSubmitting ? 'Menyimpan...' : 'Simpan Paket & Flag Durasi'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal (Using Base Modal Component) */}
      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        size="sm"
        showCloseButton={false}
      >
        <div className="space-y-4 text-center py-2">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
            <Trash2 className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Hapus Paket Subskripsi</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Apakah Anda yakin ingin menghapus paket subskripsi ini dari database?
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => setDeleteTargetId(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={() => deleteTargetId && handleDeletePlan(deleteTargetId)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md cursor-pointer"
            >
              Ya, Hapus Paket
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
