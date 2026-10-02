'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import { digiPosApi, PosPromoItem, PosProductItem } from '@/services/api/digipos-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input, Select } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { PermissionGuard } from '@/components/auth/permission-guard';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import { Tag, Plus, Edit2, Trash2, ArrowLeft, Ticket, LayoutDashboard, Terminal, Gift } from 'lucide-react';

export default function PosPromosPage() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [promos, setPromos] = useState<PosPromoItem[]>([]);
  const [products, setProducts] = useState<PosProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Create / Edit Promo State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PosPromoItem | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED' | 'BOGO'>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState<number | ''>(10);
  const [minSubtotal, setMinSubtotal] = useState<number | ''>(0);
  const [buyProductId, setBuyProductId] = useState('');
  const [buyQuantity, setBuyQuantity] = useState<number | ''>(1);
  const [getProductId, setGetProductId] = useState('');
  const [getQuantity, setGetQuantity] = useState<number | ''>(1);
  const [promoType, setPromoType] = useState<'AUTOMATIC' | 'COUPON'>('COUPON');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchPromosAndProducts = async () => {
    setIsLoading(true);
    try {
      const [promosData, prodsData] = await Promise.all([
        digiPosApi.getPromos().catch(() => []),
        digiPosApi.getProducts().catch(() => []),
      ]);
      setPromos(promosData);
      setProducts(prodsData);
    } catch (err) {
      console.error('Failed to fetch POS promos and products:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPromosAndProducts();
  }, [activeOutlet]);

  const handleOpenCreateModal = () => {
    setEditingPromo(null);
    setName('');
    setCode('');
    setDiscountType('PERCENTAGE');
    setDiscountValue(10);
    setMinSubtotal(0);
    setBuyProductId('');
    setBuyQuantity(1);
    setGetProductId('');
    setGetQuantity(1);
    setPromoType('COUPON');
    setIsActive(true);
    setModalError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: PosPromoItem) => {
    setEditingPromo(p);
    setName(p.name);
    setCode(p.code || '');
    setDiscountType(p.discountType);
    setDiscountValue(Number(p.discountValue));
    setMinSubtotal(Number(p.minSubtotal));
    setBuyProductId(p.buyProductId || '');
    setBuyQuantity(p.buyQuantity || 1);
    setGetProductId(p.getProductId || '');
    setGetQuantity(p.getQuantity || 1);
    setPromoType(p.promoType);
    setIsActive(p.isActive);
    setModalError('');
    setIsModalOpen(true);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setIsSaving(true);

    try {
      // Calculate discountValue for BOGO as free item price if applicable
      let calculatedValue = Number(discountValue) || 0;
      if (discountType === 'BOGO' && getProductId) {
        const rewardProd = products.find((p) => p.id === getProductId);
        if (rewardProd) {
          calculatedValue = Number(rewardProd.price) * (Number(getQuantity) || 1);
        }
      }

      const payload = {
        name,
        code: code ? code.toUpperCase().trim() : undefined,
        discountType,
        discountValue: calculatedValue,
        minSubtotal: Number(minSubtotal) || 0,
        buyProductId: discountType === 'BOGO' ? buyProductId || undefined : undefined,
        buyQuantity: discountType === 'BOGO' ? Number(buyQuantity) || 1 : 1,
        getProductId: discountType === 'BOGO' ? getProductId || undefined : undefined,
        getQuantity: discountType === 'BOGO' ? Number(getQuantity) || 1 : 1,
        promoType,
        isActive,
      };

      if (editingPromo) {
        await digiPosApi.updatePromo(editingPromo.id, payload);
      } else {
        await digiPosApi.createPromo(payload);
      }

      setIsModalOpen(false);
      fetchPromosAndProducts();
    } catch (err: any) {
      setModalError(err.message || 'Gagal menyimpan data promo toko.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeletePromo = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus promo toko ini?')) return;
    try {
      await digiPosApi.deletePromo(id);
      fetchPromosAndProducts();
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus promo.');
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
            <Tag className="w-6 h-6 text-amber-500" />
            Manajemen Promo Musiman, Buy 1 Get 1 & Voucher POS
          </span>
        }
        description="Kelola promo Buy 1 Get 1 (BOGO), diskon otomatis keranjang, dan voucher kupon kasir."
        action={
          <PermissionGuard permission="digipos:apply_discount">
            <Button
              variant="gradient-tenant"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenCreateModal}
            >
              Buat Promo / BOGO Baru
            </Button>
          </PermissionGuard>
        }
      />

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
        <Link href="/digipos/promos">
          <Button variant="gradient-tenant" size="sm" leftIcon={<Ticket className="w-4 h-4" />}>
            Promo & Voucher POS
          </Button>
        </Link>
      </div> */}

      {/* Promos Table Card */}
      <Card className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Ticket className="w-5 h-5 text-amber-500" />
              Daftar Promo & Kode Voucher Aktif
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Promo yang terdaftar akan dievaluasi otomatis di Layar Kasir Terminal.
            </p>
          </div>

          <Badge variant="info" size="sm" className="self-start sm:self-auto">
            {promos.length} Promo Terdaftar
          </Badge>
        </div>

        {/* Mobile View: Promo Cards */}
        <div className="md:hidden space-y-2.5">
          {isLoading ? (
            <div className="p-6 text-center text-slate-400 text-xs italic">
              Memuat daftar promo kasir...
            </div>
          ) : promos.length > 0 ? (
            promos.map((p) => {
              const buyProd = products.find((pr) => pr.id === p.buyProductId);
              const getProd = products.find((pr) => pr.id === p.getProductId);

              return (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">{p.name}</h4>
                      {p.discountType === 'BOGO' && (
                        <p className="text-[10px] text-amber-600 font-bold flex items-center gap-1 mt-0.5">
                          <Gift className="w-3 h-3" />
                          Beli {p.buyQuantity} {buyProd ? buyProd.name : 'Produk'} ➔ Gratis {p.getQuantity} {getProd ? getProd.name : 'Item'}
                        </p>
                      )}
                    </div>
                    {p.isActive ? (
                      <Badge variant="success" size="sm">
                        AKTIF
                      </Badge>
                    ) : (
                      <Badge variant="neutral" size="sm">
                        NONAKTIF
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {p.code ? (
                      <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-[#0093E5]/10 text-[#0093E5] border border-[#0093E5]/20">
                        {p.code}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[10px] italic">Tanpa Kode</span>
                    )}

                    <span className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      {p.discountType === 'PERCENTAGE'
                        ? `Diskon ${Number(p.discountValue)}%`
                        : p.discountType === 'FIXED'
                          ? `Potongan Rp ${Number(p.discountValue).toLocaleString('id-ID')}`
                          : `Hemat Rp ${Number(p.discountValue).toLocaleString('id-ID')}`}
                    </span>

                    {p.promoType === 'AUTOMATIC' ? (
                      <Badge variant="purple" size="sm">
                        OTOMATIS
                      </Badge>
                    ) : (
                      <Badge variant="info" size="sm">
                        KUPON
                      </Badge>
                    )}
                  </div>

                  {Number(p.minSubtotal || 0) > 0 && (
                    <p className="text-[10px] text-slate-400 font-mono">
                      Min. Belanja: <strong>Rp {Number(p.minSubtotal).toLocaleString('id-ID')}</strong>
                    </p>
                  )}

                  <div className="flex justify-end gap-1.5 pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60">
                    <PermissionGuard permission="digipos:apply_discount">
                      <Button
                        variant="outline"
                        size="xs"
                        leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                        onClick={() => handleOpenEditModal(p)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="xs"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => handleDeletePromo(p.id)}
                      >
                        Hapus
                      </Button>
                    </PermissionGuard>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-6 text-center text-slate-400 text-xs italic">
              Belum ada promo toko / voucher kupon yang dibuat.
            </div>
          )}
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Promo / Program</TableHead>
                <TableHead>Kode Voucher</TableHead>
                <TableHead>Tipe Diskon</TableHead>
                <TableHead className="text-right">Nilai Diskon / Hadiah</TableHead>
                <TableHead className="text-right">Min. Belanja</TableHead>
                <TableHead className="text-center">Penerapan</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-slate-400 text-xs italic">
                    Memuat daftar promo kasir...
                  </TableCell>
                </TableRow>
              ) : promos.length > 0 ? (
                promos.map((p) => {
                  const buyProd = products.find((pr) => pr.id === p.buyProductId);
                  const getProd = products.find((pr) => pr.id === p.getProductId);

                  return (
                    <TableRow key={p.id}>
                      <TableCell className="space-y-0.5">
                        <p className="font-extrabold text-xs text-slate-900 dark:text-white">{p.name}</p>
                        {p.discountType === 'BOGO' && (
                          <p className="text-[10px] text-amber-600 font-bold flex items-center gap-1">
                            <Gift className="w-3 h-3" />
                            Beli {p.buyQuantity} {buyProd ? buyProd.name : 'Produk'} ➔ Gratis {p.getQuantity} {getProd ? getProd.name : 'Item'}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-xs text-[#0093E5]">
                        {p.code ? (
                          <span className="px-2 py-0.5 rounded bg-[#0093E5]/10 border border-[#0093E5]/20">
                            {p.code}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px] italic">Tanpa Kode</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.discountType === 'PERCENTAGE'
                          ? 'Persentase (%)'
                          : p.discountType === 'FIXED'
                            ? 'Nominal Tetap (Rp)'
                            : 'Buy 1 Get 1 (BOGO)'}
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-xs text-emerald-600">
                        {p.discountType === 'PERCENTAGE'
                          ? `${Number(p.discountValue)}%`
                          : p.discountType === 'FIXED'
                            ? `Rp ${Number(p.discountValue).toLocaleString('id-ID')}`
                            : `Potong Rp ${Number(p.discountValue).toLocaleString('id-ID')}`}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        Rp {Number(p.minSubtotal || 0).toLocaleString('id-ID')}
                      </TableCell>
                      <TableCell className="text-center">
                        {p.promoType === 'AUTOMATIC' ? (
                          <Badge variant="purple" size="sm">
                            OTOMATIS
                          </Badge>
                        ) : (
                          <Badge variant="info" size="sm">
                            INPUT KODE
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {p.isActive ? (
                          <Badge variant="success" size="sm">
                            AKTIF
                          </Badge>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            NONAKTIF
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center space-x-1">
                        <PermissionGuard permission="digipos:apply_discount">
                          <Button
                            variant="outline"
                            size="xs"
                            leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenEditModal(p)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="danger"
                            size="xs"
                            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                            onClick={() => handleDeletePromo(p.id)}
                          >
                            Hapus
                          </Button>
                        </PermissionGuard>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-6 text-slate-400 text-xs italic">
                    Belum ada promo toko / voucher kupon yang dibuat.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Modal Create / Edit Promo */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingPromo ? 'Edit Promo POS' : 'Buat Promo / BOGO Toko Baru'}
        size="md"
      >
        <form onSubmit={handleSavePromo} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-bold">
              {modalError}
            </div>
          )}

          <Input
            label="Nama Promo / Program"
            required
            placeholder="misal: Promo Buy 1 Get 1 Kopi Susu atau Diskon Merdeka 10%"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input
            label="Kode Kupon / Voucher (Opsional)"
            placeholder="misal: BOGOAGUSTUS (Biarkan kosong jika Promo Otomatis)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Jenis Promo / Diskon"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
            >
              <option value="PERCENTAGE">Persentase (%)</option>
              <option value="FIXED">Nominal Tetap (Rp)</option>
              <option value="BOGO">Buy 1 Get 1 (BOGO / Buy X Get Y)</option>
            </Select>

            {discountType !== 'BOGO' ? (
              <Input
                label={discountType === 'PERCENTAGE' ? 'Nilai Persentase (%)' : 'Nilai Nominal Diskon (Rp)'}
                type="number"
                required
                placeholder={discountType === 'PERCENTAGE' ? '10' : '5000'}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value === '' ? '' : Number(e.target.value))}
              />
            ) : (
              <Input
                label="Perkiraan Potongan Diskon (Rp)"
                type="number"
                placeholder="Diskon seharga item gratis..."
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value === '' ? '' : Number(e.target.value))}
              />
            )}
          </div>

          {/* BOGO Product Selectors */}
          {discountType === 'BOGO' && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-3">
              <p className="text-xs font-bold text-amber-600 flex items-center gap-1">
                <Gift className="w-4 h-4" /> Pengaturan Syarat & Hadiah Promo BOGO:
              </p>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <Select
                    label="Produk Syarat Beli"
                    value={buyProductId}
                    onChange={(e) => setBuyProductId(e.target.value)}
                  >
                    <option value="">Pilih Produk Wajib Beli...</option>
                    {products.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name} (Rp {Number(pr.price).toLocaleString('id-ID')})
                      </option>
                    ))}
                  </Select>
                </div>
                <Input
                  label="Jumlah Beli"
                  type="number"
                  placeholder="1"
                  value={buyQuantity}
                  onChange={(e) => setBuyQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <Select
                    label="Produk Hadiah Gratis (Free Item)"
                    value={getProductId}
                    onChange={(e) => {
                      setGetProductId(e.target.value);
                      const prod = products.find((pr) => pr.id === e.target.value);
                      if (prod) setDiscountValue(Number(prod.price) * (Number(getQuantity) || 1));
                    }}
                  >
                    <option value="">Pilih Produk Hadiah Gratis...</option>
                    {products.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name} (Rp {Number(pr.price).toLocaleString('id-ID')})
                      </option>
                    ))}
                  </Select>
                </div>
                <Input
                  label="Jumlah Gratis"
                  type="number"
                  placeholder="1"
                  value={getQuantity}
                  onChange={(e) => {
                    setGetQuantity(e.target.value === '' ? '' : Number(e.target.value));
                    const prod = products.find((pr) => pr.id === getProductId);
                    if (prod) setDiscountValue(Number(prod.price) * (Number(e.target.value) || 1));
                  }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Minimal Belanja Subtotal (Rp)"
              type="number"
              placeholder="0 (Tanpa minimal)"
              value={minSubtotal}
              onChange={(e) => setMinSubtotal(e.target.value === '' ? '' : Number(e.target.value))}
            />

            <Select
              label="Metode Penerapan Promo"
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as any)}
            >
              <option value="COUPON">Ketik / Scan Kode Kupon</option>
              <option value="AUTOMATIC">Otomatis Terpotong di Kasir</option>
            </Select>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isActivePromo"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded text-[#0093E5]"
            />
            <label htmlFor="isActivePromo" className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Aktifkan Promo Ini Sekarang
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="gradient-tenant" isLoading={isSaving}>
              Simpan Promo
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
