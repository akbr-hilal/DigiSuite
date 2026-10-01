'use client';

import { useState, useEffect } from 'react';
import {
  Tag,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  X,
  Save,
  AlertCircle,
  Percent,
  DollarSign,
  Calendar,
  Ticket,
} from 'lucide-react';
import { promoCouponApi, PromoCouponItem } from '@/services/api/promo-api';

export default function SuperAdminPromoCouponsPage() {
  const [coupons, setCoupons] = useState<PromoCouponItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<PromoCouponItem | null>(null);

  // Form State
  const [formCode, setFormCode] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDiscountType, setFormDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [formDiscountValue, setFormDiscountValue] = useState<number>(50);
  const [formMinTransaction, setFormMinTransaction] = useState<number>(99000);
  const [formMaxDiscountAmount, setFormMaxDiscountAmount] = useState<number>(100000);
  const [formMaxUsageLimit, setFormMaxUsageLimit] = useState<number>(100);
  const [formValidUntil, setFormValidUntil] = useState<string>('2026-12-31');
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirm State
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const fetchCoupons = async () => {
    setIsLoading(true);
    try {
      const data = await promoCouponApi.getAllCoupons();
      setCoupons(data);
    } catch (err: any) {
      console.error('Failed to fetch promo coupons:', err);
      setErrorMessage(err.message || 'Gagal memuat data kode promo.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleOpenAddModal = () => {
    setEditingCoupon(null);
    setFormCode('');
    setFormTitle('');
    setFormDiscountType('PERCENTAGE');
    setFormDiscountValue(50);
    setFormMinTransaction(99000);
    setFormMaxDiscountAmount(100000);
    setFormMaxUsageLimit(100);
    setFormValidUntil('2026-12-31');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (coupon: PromoCouponItem) => {
    setEditingCoupon(coupon);
    setFormCode(coupon.code);
    setFormTitle(coupon.title);
    setFormDiscountType(coupon.discountType);
    setFormDiscountValue(Number(coupon.discountValue) || 0);
    setFormMinTransaction(Number(coupon.minTransaction) || 0);
    setFormMaxDiscountAmount(Number(coupon.maxDiscountAmount) || 0);
    setFormMaxUsageLimit(coupon.maxUsageLimit);
    setFormValidUntil(coupon.validUntil ? coupon.validUntil.split('T')[0] : '2026-12-31');
    setFormIsActive(coupon.isActive);
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (editingCoupon) {
        const updated = await promoCouponApi.updateCoupon(editingCoupon.id, {
          title: formTitle,
          discountType: formDiscountType,
          discountValue: formDiscountValue,
          minTransaction: formMinTransaction,
          maxDiscountAmount: formMaxDiscountAmount,
          maxUsageLimit: formMaxUsageLimit,
          validUntil: formValidUntil,
          isActive: formIsActive,
        });

        setCoupons((prev) => prev.map((c) => (c.id === editingCoupon.id ? updated : c)));
        setSuccessMessage(`Kode promo '${updated.code}' berhasil diperbarui!`);
      } else {
        const created = await promoCouponApi.createCoupon({
          code: formCode,
          title: formTitle,
          discountType: formDiscountType,
          discountValue: formDiscountValue,
          minTransaction: formMinTransaction,
          maxDiscountAmount: formMaxDiscountAmount,
          maxUsageLimit: formMaxUsageLimit,
          validUntil: formValidUntil,
          isActive: formIsActive,
        });

        setCoupons((prev) => [created, ...prev]);
        setSuccessMessage(`Kode promo baru '${created.code}' berhasil ditambahkan!`);
      }

      setIsModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menyimpan kode promo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await promoCouponApi.deleteCoupon(id);
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      setSuccessMessage('Kode promo berhasil dihapus.');
      setDeleteTargetId(null);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal menghapus kode promo.');
    }
  };

  const filteredCoupons = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Ticket className="w-6 h-6 text-amber-500" />
            Manajemen Kode Promo & Voucher Diskon
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Buat voucher promosi, diskon persentase/nominal, kuota penggunaan, & masa berlaku voucher subskripsi DigitaSuite.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari kode promo / judul..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-rose-500 font-medium"
            />
          </div>

          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Kode Promo
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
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

      {/* Coupons Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-4">Kode Voucher & Judul Promo</th>
                <th className="p-4">Besar Diskon</th>
                <th className="p-4">Syarat & Maksimal Diskon</th>
                <th className="p-4">Penggunaan Kuota</th>
                <th className="p-4">Masa Berlaku</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Aksi SuperAdmin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono italic">
                    Memuat data kode promo dari database...
                  </td>
                </tr>
              ) : filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono italic">
                    Belum ada kode promo terdaftar.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-2 font-mono font-bold text-amber-500 text-sm">
                        <Ticket className="w-4 h-4 text-amber-500" />
                        <span>{c.code}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{c.title}</p>
                    </td>

                    <td className="p-4 font-bold">
                      {c.discountType === 'PERCENTAGE' ? (
                        <span className="text-rose-500 font-mono bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-md">
                          Diskon {c.discountValue}%
                        </span>
                      ) : (
                        <span className="text-emerald-500 font-mono bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                          Potongan Rp {Number(c.discountValue).toLocaleString('id-ID')}
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-slate-600 dark:text-slate-400 font-mono space-y-0.5 text-[11px]">
                      <p>Min. Trx: Rp {Number(c.minTransaction).toLocaleString('id-ID')}</p>
                      <p>Maks. Diskon: {c.maxDiscountAmount > 0 ? `Rp ${Number(c.maxDiscountAmount).toLocaleString('id-ID')}` : 'Tanpa Batas'}</p>
                    </td>

                    <td className="p-4 font-mono">
                      <div className="space-y-1">
                        <span className="text-slate-800 dark:text-slate-200 font-bold">
                          {c.currentUsageCount} / {c.maxUsageLimit} dipakai
                        </span>
                        <div className="w-24 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-amber-500 h-full rounded-full"
                            style={{ width: `${Math.min(100, (c.currentUsageCount / (c.maxUsageLimit || 1)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="p-4 text-slate-600 dark:text-slate-400 font-mono text-[11px] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-500" />
                      <span>{c.validUntil ? new Date(c.validUntil).toLocaleDateString('id-ID') : 'Selamanya'}</span>
                    </td>

                    <td className="p-4">
                      {c.isActive ? (
                        <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 text-[10px] flex items-center gap-1 w-max">
                          <CheckCircle2 className="w-3 h-3" /> ACTIVE
                        </span>
                      ) : (
                        <span className="text-rose-500 font-bold bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 text-[10px] flex items-center gap-1 w-max">
                          <XCircle className="w-3 h-3" /> INACTIVE
                        </span>
                      )}
                    </td>

                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEditModal(c)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] transition-all border border-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-400" /> Edit
                      </button>
                      <button
                        onClick={() => setDeleteTargetId(c.id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 font-bold text-[11px] transition-all border border-rose-500/30 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Coupon Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg text-white shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <Ticket className="w-5 h-5 text-amber-500" />
                {editingCoupon ? 'Edit Kode Promo / Voucher' : 'Tambah Kode Promo Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Kode Voucher (Unique)</label>
                  <input
                    type="text"
                    required
                    disabled={!!editingCoupon}
                    placeholder="DIGITASUITE2026"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-300 font-mono focus:outline-none focus:border-rose-500 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Judul Promo</label>
                  <input
                    type="text"
                    required
                    placeholder="Diskon Peluncuran 50%"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Tipe Diskon</label>
                  <select
                    value={formDiscountType}
                    onChange={(e) => setFormDiscountType(e.target.value as any)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                  >
                    <option value="PERCENTAGE">Persentase (%)</option>
                    <option value="FIXED_AMOUNT">Potongan Nominal (Rp)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Nilai Diskon {formDiscountType === 'PERCENTAGE' ? '(%)' : '(Rp)'}
                  </label>
                  <input
                    type="number"
                    required
                    value={formDiscountValue}
                    onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-rose-400 font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Minimal Transaksi (Rp)</label>
                  <input
                    type="number"
                    required
                    value={formMinTransaction}
                    onChange={(e) => setFormMinTransaction(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Maksimal Potongan (Rp)</label>
                  <input
                    type="number"
                    required
                    value={formMaxDiscountAmount}
                    onChange={(e) => setFormMaxDiscountAmount(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Batas Maksimal Kuota</label>
                  <input
                    type="number"
                    required
                    value={formMaxUsageLimit}
                    onChange={(e) => setFormMaxUsageLimit(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Masa Berlaku Selesai</label>
                  <input
                    type="date"
                    required
                    value={formValidUntil}
                    onChange={(e) => setFormValidUntil(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-amber-400 font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0"
                  />
                  <span>Status Aktif (Dapat digunakan saat checkout subskripsi)</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> {isSubmitting ? 'Menyimpan...' : 'Simpan Voucher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTargetId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-sm text-white shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-base text-white">Hapus Kode Promo</h3>
            <p className="text-xs text-slate-400">
              Apakah Anda yakin ingin menghapus voucher promo ini dari database?
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700"
              >
                Batal
              </button>
              <button
                onClick={() => handleDeleteCoupon(deleteTargetId)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md"
              >
                Ya, Hapus Voucher
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
