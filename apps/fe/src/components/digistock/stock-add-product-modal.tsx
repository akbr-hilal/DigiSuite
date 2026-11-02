'use client';

import { useState } from 'react';
import { PosCategoryItem, PosModifierGroupItem, digiPosApi } from '@/services/api/digipos-api';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/form-controls';
import { PackagePlus, Sparkles, Layers } from 'lucide-react';

interface StockAddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: PosCategoryItem[];
  modifierGroups: PosModifierGroupItem[];
  outlets: Array<{ id: string; name: string; code: string }>;
  defaultOutletId?: string;
  onSuccess: () => void;
  onOpenAddCategory?: () => void;
}

export function StockAddProductModal({
  isOpen,
  onClose,
  categories,
  modifierGroups,
  outlets,
  defaultOutletId,
  onSuccess,
  onOpenAddCategory,
}: StockAddProductModalProps) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState<number | ''>(15000);
  const [costPrice, setCostPrice] = useState<number | ''>(8000);
  const [initialStock, setInitialStock] = useState<number | ''>(10);
  const [minStock, setMinStock] = useState<number | ''>(5);
  const [unit, setUnit] = useState('Pcs');
  const [shelfLocation, setShelfLocation] = useState('');
  const [targetOutletId, setTargetOutletId] = useState(defaultOutletId || (outlets[0]?.id || ''));
  const [selectedModifierGroupIds, setSelectedModifierGroupIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAutoGenerateSku = () => {
    const prefix = name
      ? name.substring(0, 3).toUpperCase().replace(/[^A-Z0-9]/g, 'PRD')
      : 'PRD';
    const rand = Math.floor(1000 + Math.random() * 9000);
    setSku(`SKU-${prefix}-${rand}`);
  };

  const handleToggleModifier = (id: string) => {
    setSelectedModifierGroupIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Nama produk wajib diisi.');
      return;
    }

    if (!sku.trim()) {
      setErrorMsg('SKU / Kode produk wajib diisi.');
      return;
    }

    if (price === '' || Number(price) < 0) {
      setErrorMsg('Harga jual harus berupa angka valid (minimal Rp 0).');
      return;
    }

    setIsSubmitting(true);
    try {
      await digiPosApi.createProduct({
        sku: sku.trim().toUpperCase(),
        name: name.trim(),
        categoryId: categoryId || (categories[0]?.id || undefined),
        price: Number(price),
        costPrice: Number(costPrice) || 0,
        stock: initialStock === '' ? 0 : Number(initialStock),
        initialStock: initialStock === '' ? 0 : Number(initialStock),
        outletId: targetOutletId || undefined,
        initialOutletId: targetOutletId || undefined,
        minStock: minStock === '' ? 5 : Number(minStock),
        unit: unit.trim() || 'Pcs',
        shelfLocation: shelfLocation.trim() || undefined,
        isActive: true,
        modifierGroupIds: selectedModifierGroupIds,
      });

      // Reset form
      setSku('');
      setName('');
      setPrice(15000);
      setCostPrice(8000);
      setInitialStock(10);
      setMinStock(5);
      setShelfLocation('');
      setSelectedModifierGroupIds([]);
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Gagal menyimpan produk baru.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2 text-slate-900 dark:text-white">
          <PackagePlus className="w-5 h-5 text-[#0093E5]" /> Tambah Produk Baru Mandiri (Tanpa Excel)
        </span>
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {/* 1. Nama & SKU */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Nama Produk"
            required
            placeholder="Contoh: Kopi Susu Aren / Beras 5Kg"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                SKU / Barcode Kode Produk
              </label>
              <button
                type="button"
                onClick={handleAutoGenerateSku}
                className="text-[11px] font-bold text-[#0093E5] hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Auto-Generate
              </button>
            </div>
            <Input
              required
              placeholder="Contoh: SKU-KOP-1001"
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
            />
          </div>
        </div>

        {/* 2. Kategori & Satuan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Kategori Produk
              </label>
              {onOpenAddCategory && (
                <button
                  type="button"
                  onClick={onOpenAddCategory}
                  className="text-[11px] font-bold text-[#0093E5] hover:underline flex items-center gap-1"
                >
                  <Layers className="w-3 h-3" /> + Kategori Baru
                </button>
              )}
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
            >
              <option value="">Pilih Kategori...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Satuan / Unit"
            required
            placeholder="Contoh: Pcs, Cup, Box, Kg, Porsi"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
        </div>

        {/* 3. Harga Modal & Harga Jual */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Harga Beli / Modal (HPP)"
            type="number"
            min={0}
            placeholder="Rp..."
            value={costPrice}
            onChange={(e) => setCostPrice(e.target.value === '' ? '' : Number(e.target.value))}
          />

          <Input
            label="Harga Jual Resmi"
            type="number"
            min={0}
            required
            placeholder="Rp..."
            value={price}
            onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
          />
        </div>

        {/* 4. Cabang & Penetapan Stok */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Penetapan Stok Awal & Lokasi Gudang
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Cabang Penempatan
              </label>
              <select
                value={targetOutletId}
                onChange={(e) => setTargetOutletId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
              >
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.code})
                  </option>
                ))}
              </select>
            </div>

            <Input
              label={`Jumlah Stok Awal (${unit || 'Unit'})`}
              type="number"
              min={0}
              placeholder="Contoh: 50"
              value={initialStock}
              onChange={(e) => setInitialStock(e.target.value === '' ? '' : Number(e.target.value))}
            />

            <Input
              label={`Stok Minimum (${unit || 'Unit'})`}
              type="number"
              min={0}
              placeholder="Contoh: 5"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value === '' ? '' : Number(e.target.value))}
            />
          </div>

          <Input
            label="Lokasi Rak / Penyimpanan Gudang (Opsional)"
            placeholder="Contoh: Rak A-02 / Freezer 1"
            value={shelfLocation}
            onChange={(e) => setShelfLocation(e.target.value)}
          />
        </div>

        {/* 5. Modifier / Varian (Opsional) */}
        {modifierGroups.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Hubungkan Varian / Modifier Produk (Opsional)
            </label>
            <div className="flex flex-wrap gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 max-h-32 overflow-y-auto">
              {modifierGroups.map((grp) => {
                const isSelected = selectedModifierGroupIds.includes(grp.id);
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => handleToggleModifier(grp.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'bg-[#0093E5]/10 text-[#0093E5] border-[#0093E5]'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {grp.name} ({grp.options?.length || 0} opsi)
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="gradient-tenant"
            type="submit"
            isLoading={isSubmitting}
            leftIcon={<PackagePlus className="w-4 h-4" />}
          >
            Simpan Produk Baru
          </Button>
        </div>
      </form>
    </Modal>
  );
}
