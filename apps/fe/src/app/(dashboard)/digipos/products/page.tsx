'use client';

import { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useAuthStore } from '@/store/auth-store';
import { useOutletStore } from '@/store/outlet-store';
import {
  digiPosApi,
  PosProductItem,
  PosCategoryItem,
  PosModifierGroupItem,
} from '@/services/api/digipos-api';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Input, Select } from '@/components/ui/form-controls';
import { SearchInput } from '@/components/ui/search-input';
import { SelectCombobox, ComboboxOption } from '@/components/ui/select-combobox';
import { EmptyState } from '@/components/ui/empty-state';
import { PosSubNav } from '@/components/digipos/pos-sub-nav';
import {
  Package,
  Plus,
  Edit2,
  CheckCircle2,
  XCircle,
  Layers,
  Download,
  FileSpreadsheet,
  Upload,
  AlertCircle,
  Trash2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

export default function PosProductsPage() {
  const { user } = useAuthStore();
  const { activeOutlet } = useOutletStore();

  const [activeTab, setActiveTab] = useState<'PRODUCTS' | 'CATEGORIES' | 'MODIFIERS'>('PRODUCTS');
  const [products, setProducts] = useState<PosProductItem[]>([]);
  const [categories, setCategories] = useState<PosCategoryItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<PosModifierGroupItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Import Excel Modal State & Pagination
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [importPage, setImportPage] = useState(1);
  const [isProcessingImport, setIsProcessingImport] = useState(false);
  const [importError, setImportError] = useState('');
  const [importSuccessMsg, setImportSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const IMPORT_PAGE_SIZE = 10;

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<PosProductItem | null>(null);
  const [prodSku, setProdSku] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodPrice, setProdPrice] = useState<number | ''>(15000);
  const [prodCostPrice, setProdCostPrice] = useState<number | ''>(6000);
  const [prodStock, setProdStock] = useState<number | ''>(100);
  const [prodUnit, setProdUnit] = useState('Cup');
  const [prodShelfLocation, setProdShelfLocation] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodModifierGroupIds, setProdModifierGroupIds] = useState<string[]>([]);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [prodModalError, setProdModalError] = useState('');

  // Category Modal State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<PosCategoryItem | null>(null);
  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catIsActive, setCatIsActive] = useState(true);
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [catModalError, setCatModalError] = useState('');

  // Modifier Group Modal State
  const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
  const [editingModifierGroup, setEditingModifierGroup] = useState<PosModifierGroupItem | null>(null);
  const [modName, setModName] = useState('');
  const [modSelectionType, setModSelectionType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [modIsRequired, setModIsRequired] = useState(false);
  const [modOptions, setModOptions] = useState<Array<{ id?: string; name: string; priceDelta: number; isDefault: boolean }>>([
    { name: 'Reguler', priceDelta: 0, isDefault: true },
    { name: 'Large', priceDelta: 4000, isDefault: false },
  ]);
  const [isSavingModifier, setIsSavingModifier] = useState(false);
  const [modModalError, setModModalError] = useState('');

  // Delete Target States
  const [deleteProductTarget, setDeleteProductTarget] = useState<PosProductItem | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<PosCategoryItem | null>(null);
  const [deleteModifierTarget, setDeleteModifierTarget] = useState<PosModifierGroupItem | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  const handleConfirmDeleteProduct = async () => {
    if (!deleteProductTarget) return;
    setIsDeletingItem(true);
    try {
      await digiPosApi.deleteProduct(deleteProductTarget.id);
      setDeleteProductTarget(null);
      await loadData();
    } catch (err: any) {
      console.error('Failed to delete product:', err);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    setIsDeletingItem(true);
    try {
      await digiPosApi.deleteCategory(deleteCategoryTarget.id);
      setDeleteCategoryTarget(null);
      await loadData();
    } catch (err: any) {
      console.error('Failed to delete category:', err);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleConfirmDeleteModifier = async () => {
    if (!deleteModifierTarget) return;
    setIsDeletingItem(true);
    try {
      await digiPosApi.deleteModifierGroup(deleteModifierTarget.id);
      setDeleteModifierTarget(null);
      await loadData();
    } catch (err: any) {
      console.error('Failed to delete modifier group:', err);
    } finally {
      setIsDeletingItem(false);
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prodsData, catsData, modsData] = await Promise.all([
        digiPosApi.getProducts(activeOutlet?.id),
        digiPosApi.getCategories(),
        digiPosApi.getModifierGroups(),
      ]);
      setProducts(prodsData);
      setCategories(catsData);
      setModifierGroups(modsData);
    } catch (err) {
      console.error('Failed to load POS data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeOutlet]);

  // Product CRUD
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProdSku(`SKU-PROD-00${products.length + 1}`);
    setProdName('');
    setProdCategoryId(categories[0]?.id || '');
    setProdPrice(15000);
    setProdCostPrice(6000);
    setProdStock(100);
    setProdUnit('Cup');
    setProdShelfLocation('');
    setProdImageUrl('');
    setProdIsActive(true);
    setProdModifierGroupIds([]);
    setProdModalError('');
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: PosProductItem) => {
    setEditingProduct(p);
    setProdSku(p.sku);
    setProdName(p.name);
    setProdCategoryId(p.categoryId || '');
    setProdPrice(p.price);
    setProdCostPrice(p.costPrice);
    setProdStock(p.stock);
    setProdUnit(p.unit);
    setProdShelfLocation(p.shelfLocation || '');
    setProdImageUrl(p.imageUrl || '');
    setProdIsActive(p.isActive ?? true);
    setProdModifierGroupIds(p.modifierGroups ? p.modifierGroups.map((g) => g.id) : []);
    setProdModalError('');
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdModalError('');
    setIsSavingProduct(true);

    try {
      if (editingProduct) {
        await digiPosApi.updateProduct(editingProduct.id, {
          name: prodName,
          outletId: activeOutlet?.id,
          categoryId: prodCategoryId,
          price: Number(prodPrice),
          costPrice: Number(prodCostPrice),
          stock: Number(prodStock),
          unit: prodUnit,
          shelfLocation: prodShelfLocation.trim() || undefined,
          imageUrl: prodImageUrl,
          isActive: prodIsActive,
          modifierGroupIds: prodModifierGroupIds,
        });
      } else {
        await digiPosApi.createProduct({
          sku: prodSku,
          name: prodName,
          outletId: activeOutlet?.id,
          categoryId: prodCategoryId,
          price: Number(prodPrice),
          costPrice: Number(prodCostPrice),
          stock: Number(prodStock),
          unit: prodUnit,
          shelfLocation: prodShelfLocation.trim() || undefined,
          imageUrl: prodImageUrl,
          isActive: prodIsActive,
          modifierGroupIds: prodModifierGroupIds,
        });
      }
      setIsProductModalOpen(false);
      await loadData();
    } catch (err: any) {
      setProdModalError(err.message || 'Gagal menyimpan produk.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Modifier Groups CRUD Handlers
  const handleOpenAddModifierGroup = () => {
    setEditingModifierGroup(null);
    setModName('');
    setModSelectionType('SINGLE');
    setModIsRequired(true);
    setModOptions([
      { name: 'Reguler', priceDelta: 0, isDefault: true },
      { name: 'Large', priceDelta: 4000, isDefault: false },
    ]);
    setModModalError('');
    setIsModifierModalOpen(true);
  };

  const handleOpenEditModifierGroup = (grp: PosModifierGroupItem) => {
    setEditingModifierGroup(grp);
    setModName(grp.name);
    setModSelectionType(grp.selectionType);
    setModIsRequired(grp.isRequired);
    setModOptions(
      grp.options && grp.options.length > 0
        ? grp.options.map((o) => ({
            id: o.id,
            name: o.name,
            priceDelta: Number(o.priceDelta),
            isDefault: o.isDefault,
          }))
        : [{ name: 'Opsi 1', priceDelta: 0, isDefault: true }]
    );
    setModModalError('');
    setIsModifierModalOpen(true);
  };

  const handleAddOptionRow = () => {
    setModOptions([...modOptions, { name: '', priceDelta: 0, isDefault: false }]);
  };

  const handleRemoveOptionRow = (index: number) => {
    if (modOptions.length <= 1) return;
    setModOptions(modOptions.filter((_, i) => i !== index));
  };

  const handleUpdateOption = (index: number, field: string, value: any) => {
    setModOptions(
      modOptions.map((opt, i) => {
        if (i === index) {
          return { ...opt, [field]: value };
        }
        if (field === 'isDefault' && value === true && modSelectionType === 'SINGLE') {
          return { ...opt, isDefault: false };
        }
        return opt;
      })
    );
  };

  const handleSaveModifierGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setModModalError('');

    if (!modName.trim()) {
      setModModalError('Nama grup modifier wajib diisi.');
      return;
    }

    const validOptions = modOptions.filter((o) => o.name.trim().length > 0);
    if (validOptions.length === 0) {
      setModModalError('Minimal tambahkan 1 butir opsi modifier.');
      return;
    }

    setIsSavingModifier(true);
    try {
      const payload = {
        name: modName,
        selectionType: modSelectionType,
        isRequired: modIsRequired,
        options: validOptions.map((o, idx) => ({
          id: o.id,
          name: o.name,
          priceDelta: Number(o.priceDelta || 0),
          isDefault: o.isDefault ?? false,
          sortOrder: idx,
        })),
      };

      if (editingModifierGroup) {
        await digiPosApi.updateModifierGroup(editingModifierGroup.id, payload);
      } else {
        await digiPosApi.createModifierGroup(payload);
      }

      setIsModifierModalOpen(false);
      await loadData();
    } catch (err: any) {
      setModModalError(err.message || 'Gagal menyimpan grup modifier.');
    } finally {
      setIsSavingModifier(false);
    }
  };

  // Category CRUD
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatCode(`CAT-00${categories.length + 1}`);
    setCatName('');
    setCatDescription('');
    setCatIsActive(true);
    setCatModalError('');
    setIsCatModalOpen(true);
  };

  const handleOpenEditCategory = (c: PosCategoryItem) => {
    setEditingCategory(c);
    setCatCode(c.code);
    setCatName(c.name);
    setCatDescription(c.description || '');
    setCatIsActive(c.isActive ?? true);
    setCatModalError('');
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatModalError('');
    setIsSavingCategory(true);

    try {
      if (editingCategory) {
        const updated = await digiPosApi.updateCategory(editingCategory.id, {
          name: catName,
          description: catDescription,
          isActive: catIsActive,
        });
        setCategories(categories.map((c) => (c.id === editingCategory.id ? updated : c)));
      } else {
        const created = await digiPosApi.createCategory({
          code: catCode,
          name: catName,
          description: catDescription,
        });
        setCategories([...categories, created]);
      }
      setIsCatModalOpen(false);
    } catch (err: any) {
      setCatModalError(err.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      ['SKU / Barcode', 'Nama Produk', 'Kategori', 'Harga Jual (Rp)', 'Harga Modal (Rp)', 'Stok Awal', 'Satuan / Unit', 'Stok Minimum Alert', 'Lokasi Rak'],
      ['ATK-001', 'Buku Tulis Sidu 38 Lembar', 'Alat Tulis Kantor', 5000, 3500, 100, 'Pcs', 10, 'Rak A-01'],
      ['MIN-002', 'Kopi Kenangan Mantan Porsi Botol', 'Minuman', 18000, 12000, 50, 'Botol', 5, 'Chiller 1'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Import Produk');
    XLSX.writeFile(wb, 'Template_Import_Produk_DigitaSuite.xlsx');
  };

  const handleCloseImportModal = () => {
    setIsImportModalOpen(false);
    setParsedRows([]);
    setFileName('');
    setImportError('');
    setImportSuccessMsg('');
    setImportPage(1);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setImportError('');
    setImportSuccessMsg('');
    setImportPage(1);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          setImportError('File Excel tidak memiliki baris data yang terbaca.');
          setParsedRows([]);
        } else {
          setParsedRows(data);
        }
      } catch (err: any) {
        setImportError('Gagal membaca file Excel. Harap pastikan format file valid (.xlsx atau .csv).');
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleExecuteImport = async () => {
    if (parsedRows.length === 0) return;
    setIsProcessingImport(true);
    setImportError('');
    setImportSuccessMsg('');

    try {
      const result = await digiPosApi.importProductsExcel(parsedRows, activeOutlet?.id);
      if (result.totalSuccess > 0) {
        setImportSuccessMsg(result.message || `Berhasil meng-import ${result.totalSuccess} produk!`);
        await loadData();
        setTimeout(() => {
          handleCloseImportModal();
        }, 1800);
      } else {
        setImportError(result.message || 'Tidak ada produk yang berhasil di-import.');
      }
    } catch (err: any) {
      setImportError(err.message || 'Gagal memproses import produk dari Excel.');
    } finally {
      setIsProcessingImport(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategoryFilter ? p.categoryId === selectedCategoryFilter : true;
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const categoryOptions: ComboboxOption[] = [
    { value: '', label: 'Semua Kategori' },
    ...categories.map((c) => ({
      value: c.id,
      label: c.name,
      description: `Kode: ${c.code}`,
    })),
  ];

  if (!user) return null;

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto pb-6 sm:pb-12">
      {/* Top POS Navigation Bar */}
      <PosSubNav />

      {/* Page Header Banner */}
      <PageHeader
        title={
          <span className="flex items-center gap-2 text-lg sm:text-2xl font-black">
            <Package className="w-5 h-5 sm:w-6 sm:h-6 text-amber-500 shrink-0" />
            <span>Katalog Produk, Kategori & Modifier</span>
          </span>
        }
        description={`Kelola menu produk kasir, varian ukuran, level rasa, dan kategori. Cabang: ${activeOutlet?.name || 'Cabang Pusat'}`}
        action={
          activeTab === 'PRODUCTS' ? (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-initial text-xs"
                leftIcon={<Download className="w-3.5 h-3.5 text-emerald-500" />}
                onClick={handleDownloadTemplate}
              >
                Template
              </Button>

              <Button
                variant="secondary"
                size="sm"
                className="flex-1 sm:flex-initial text-xs"
                leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-[#0093E5]" />}
                onClick={() => {
                  setImportError('');
                  setImportSuccessMsg('');
                  setIsImportModalOpen(true);
                }}
              >
                Import Excel
              </Button>

              <Button
                variant="gradient-tenant"
                size="sm"
                className="w-full sm:w-auto text-xs font-bold"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={handleOpenAddProduct}
              >
                + Tambah Produk POS
              </Button>
            </div>
          ) : activeTab === 'CATEGORIES' ? (
            <Button
              variant="gradient-tenant"
              size="sm"
              className="w-full sm:w-auto text-xs font-bold"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddCategory}
            >
              + Tambah Kategori
            </Button>
          ) : (
            <Button
              variant="gradient-tenant"
              size="sm"
              className="w-full sm:w-auto text-xs font-bold"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleOpenAddModifierGroup}
            >
              + Tambah Grup Modifier
            </Button>
          )
        }
      />

      {/* Navigation Tabs & Search */}
      <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full pb-1 w-full">
          <button
            onClick={() => setActiveTab('PRODUCTS')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'PRODUCTS'
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Produk ({products.length})
          </button>

          <button
            onClick={() => setActiveTab('CATEGORIES')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'CATEGORIES'
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" /> Kategori ({categories.length})
          </button>

          <button
            onClick={() => setActiveTab('MODIFIERS')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'MODIFIERS'
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500" /> Varian ({modifierGroups.length})
          </button>
        </div>

        {activeTab === 'PRODUCTS' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full">
            <div className="w-full sm:w-48 shrink-0">
              <SelectCombobox
                options={categoryOptions}
                value={selectedCategoryFilter}
                onChange={(val) => setSelectedCategoryFilter(val)}
                placeholder="Semua Kategori"
                searchPlaceholder="Cari kategori..."
                className="w-full"
              />
            </div>

            <SearchInput
              value={searchTerm}
              onChange={(val) => setSearchTerm(val)}
              placeholder="Cari nama produk / SKU..."
              className="w-full sm:flex-1"
            />
          </div>
        )}
      </div>

      {/* TAB 1: PRODUCTS TABLE */}
      {activeTab === 'PRODUCTS' && (
        <Card className="p-0 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 text-xs italic">Memuat katalog produk POS...</div>
          ) : filteredProducts.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Tidak Ada Produk Ditemukan"
              description="Produk yang Anda cari tidak ditemukan atau katalog masih kosong. Tambahkan produk baru!"
              actionLabel="Tambah Produk POS"
              onAction={handleOpenAddProduct}
            />
          ) : (
            <>
              {/* Mobile View: Product Cards */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {filteredProducts.map((p) => (
                  <div key={p.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white leading-tight">{p.name}</h4>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-[10px] text-amber-500 font-mono font-bold bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            {p.sku}
                          </span>
                          <Badge variant="info" size="sm">
                            {p.category?.name || 'Umum'}
                          </Badge>
                          {p.shelfLocation && (
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20 font-bold">
                              Rak: {p.shelfLocation}
                            </span>
                          )}
                        </div>
                      </div>
                      {p.isActive ? (
                        <Badge variant="success" size="sm">
                          AKTIF
                        </Badge>
                      ) : (
                        <Badge variant="danger" size="sm">
                          NONAKTIF
                        </Badge>
                      )}
                    </div>

                    {p.modifierGroups && p.modifierGroups.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {p.modifierGroups.map((g) => (
                          <span
                            key={g.id}
                            className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                          >
                            {g.name} ({g.options?.length || 0})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/60">
                      <div>
                        <span className="font-mono font-black text-xs sm:text-sm text-emerald-600 dark:text-emerald-400 block">
                          Rp {Number(p.price).toLocaleString('id-ID')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          HPP: Rp {Number(p.costPrice).toLocaleString('id-ID')} • Stok: {p.stock} {p.unit}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                          onClick={() => handleOpenEditProduct(p)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="xs"
                          leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => setDeleteProductTarget(p)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop View: Full Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU & Nama Produk</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead>Varian / Modifier</TableHead>
                      <TableHead>Harga Jual</TableHead>
                      <TableHead>Modal (HPP)</TableHead>
                      <TableHead>Stok</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-bold text-slate-900 dark:text-white">
                          <div>
                            <span>{p.name}</span>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="text-[10px] text-amber-500 font-mono font-bold">{p.sku}</span>
                              {p.shelfLocation && (
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/10 dark:text-purple-300 dark:border-purple-500/20 font-bold">
                                  Rak: {p.shelfLocation}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <Badge variant="info" size="sm">
                            {p.category?.name || 'Umum'}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          {p.modifierGroups && p.modifierGroups.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {p.modifierGroups.map((g) => (
                                <span
                                  key={g.id}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20"
                                >
                                  {g.name} ({g.options?.length || 0})
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">-</span>
                          )}
                        </TableCell>

                        <TableCell className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          Rp {Number(p.price).toLocaleString('id-ID')}
                        </TableCell>

                        <TableCell className="font-mono text-slate-500 dark:text-slate-400">
                          Rp {Number(p.costPrice).toLocaleString('id-ID')}
                        </TableCell>

                        <TableCell className="font-mono font-bold">
                          {p.stock} {p.unit}
                        </TableCell>

                        <TableCell>
                          {p.isActive ? (
                            <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                              AKTIF
                            </Badge>
                          ) : (
                            <Badge variant="danger" size="sm" icon={<XCircle className="w-3 h-3" />}>
                              NONAKTIF
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-right space-x-1.5">
                          <IconButton
                            variant="outline"
                            size="xs"
                            tooltip="Edit Data Produk"
                            icon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                            onClick={() => handleOpenEditProduct(p)}
                          />
                          <IconButton
                            variant="danger"
                            size="xs"
                            tooltip="Hapus Produk"
                            icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                            onClick={() => setDeleteProductTarget(p)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      )}

      {/* TAB 2: CATEGORIES TABLE */}
      {activeTab === 'CATEGORIES' && (
        <Card className="p-0 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 text-xs italic">Memuat kategori produk...</div>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Belum Ada Kategori Terdaftar"
              description="Buat kategori produk untuk mengelompokkan menu di laci kasir DigitaPoS."
              actionLabel="Tambah Kategori Baru"
              onAction={handleOpenAddCategory}
            />
          ) : (
            <>
              {/* Mobile View: Category Cards */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {categories.map((c) => (
                  <div key={c.id} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{c.name}</h4>
                        <p className="text-[10px] text-amber-500 font-mono font-bold">{c.code}</p>
                      </div>
                      {c.isActive ? (
                        <Badge variant="success" size="sm">
                          AKTIF
                        </Badge>
                      ) : (
                        <Badge variant="danger" size="sm">
                          NONAKTIF
                        </Badge>
                      )}
                    </div>
                    {c.description && (
                      <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2">{c.description}</p>
                    )}
                    <div className="flex justify-end gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                      <Button
                        variant="outline"
                        size="xs"
                        leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                        onClick={() => handleOpenEditCategory(c)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="xs"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setDeleteCategoryTarget(c)}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop View: Full Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode & Kategori</TableHead>
                      <TableHead>Deskripsi</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-bold text-slate-900 dark:text-white">
                          <div>
                            <span>{c.name}</span>
                            <p className="text-[10px] text-amber-500 font-mono font-bold">{c.code}</p>
                          </div>
                        </TableCell>

                        <TableCell className="text-slate-500 dark:text-slate-400 text-xs">
                          {c.description || '-'}
                        </TableCell>

                        <TableCell>
                          {c.isActive ? (
                            <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                              AKTIF
                            </Badge>
                          ) : (
                            <Badge variant="danger" size="sm" icon={<XCircle className="w-3 h-3" />}>
                              NONAKTIF
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-right space-x-1.5">
                          <IconButton
                            variant="outline"
                            size="xs"
                            tooltip="Edit Kategori Produk"
                            icon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                            onClick={() => handleOpenEditCategory(c)}
                          />
                          <IconButton
                            variant="danger"
                            size="xs"
                            tooltip="Hapus Kategori"
                            icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                            onClick={() => setDeleteCategoryTarget(c)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      )}

      {/* TAB 3: MODIFIERS TABLE */}
      {activeTab === 'MODIFIERS' && (
        <Card className="p-0 overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-400 text-xs italic">Memuat data grup modifier...</div>
          ) : modifierGroups.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="Belum Ada Grup Modifier"
              description="Buat grup varian ukuran (Reguler, Large), tingkat gula/es, atau ekstra topping untuk kustomisasi pesanan FnB & Retail."
              actionLabel="Buat Grup Modifier Baru"
              onAction={handleOpenAddModifierGroup}
            />
          ) : (
            <>
              {/* Mobile View: Modifier Cards */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {modifierGroups.map((grp) => (
                  <div key={grp.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </span>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{grp.name}</h4>
                      </div>
                      {grp.isActive ? (
                        <Badge variant="success" size="sm">
                          AKTIF
                        </Badge>
                      ) : (
                        <Badge variant="danger" size="sm">
                          NONAKTIF
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {grp.selectionType === 'SINGLE' ? (
                        <Badge variant="purple" size="sm">
                          Pilih 1 (Radio)
                        </Badge>
                      ) : (
                        <Badge variant="info" size="sm">
                          Bisa Banyak (Checkbox)
                        </Badge>
                      )}
                      {grp.isRequired ? (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          Wajib Pilih
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          Opsional
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                      {grp.options && grp.options.length > 0 ? (
                        grp.options.map((opt) => (
                          <span
                            key={opt.id}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                              Number(opt.priceDelta) > 0
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span>{opt.name}</span>
                            {Number(opt.priceDelta) > 0 && (
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                +Rp {Number(opt.priceDelta).toLocaleString('id-ID')}
                              </span>
                            )}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 text-[10px] italic">Belum ada opsi</span>
                      )}
                    </div>

                    <div className="flex justify-end gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                      <Button
                        variant="outline"
                        size="xs"
                        leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                        onClick={() => handleOpenEditModifierGroup(grp)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="xs"
                        leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => setDeleteModifierTarget(grp)}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop View: Full Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nama Grup Modifier</TableHead>
                      <TableHead>Tipe Seleksi</TableHead>
                      <TableHead>Aturan Pilih</TableHead>
                      <TableHead>Daftar Opsi & Selisih Harga</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {modifierGroups.map((grp) => (
                      <TableRow key={grp.id}>
                        <TableCell className="font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
                              <SlidersHorizontal className="w-4 h-4" />
                            </span>
                            <span>{grp.name}</span>
                          </div>
                        </TableCell>

                        <TableCell>
                          {grp.selectionType === 'SINGLE' ? (
                            <Badge variant="purple" size="sm">
                              Pilih 1 (Radio)
                            </Badge>
                          ) : (
                            <Badge variant="info" size="sm">
                              Bisa Banyak (Checkbox)
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell>
                          {grp.isRequired ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              Wajib Pilih
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              Opsional
                            </span>
                          )}
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1.5 max-w-md">
                            {grp.options && grp.options.length > 0 ? (
                              grp.options.map((opt) => (
                                <span
                                  key={opt.id}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-mono border ${
                                    Number(opt.priceDelta) > 0
                                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  <span>{opt.name}</span>
                                  {Number(opt.priceDelta) > 0 && (
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                      +Rp {Number(opt.priceDelta).toLocaleString('id-ID')}
                                    </span>
                                  )}
                                  {opt.isDefault && (
                                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 font-bold">
                                      Default
                                    </span>
                                  )}
                                </span>
                              ))
                            ) : (
                              <span className="text-slate-400 text-xs italic">Belum ada opsi</span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          {grp.isActive ? (
                            <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>
                              AKTIF
                            </Badge>
                          ) : (
                            <Badge variant="danger" size="sm" icon={<XCircle className="w-3 h-3" />}>
                              NONAKTIF
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-right space-x-1.5">
                          <IconButton
                            variant="outline"
                            size="xs"
                            tooltip="Edit Grup Modifier"
                            icon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                            onClick={() => handleOpenEditModifierGroup(grp)}
                          />
                          <IconButton
                            variant="danger"
                            size="xs"
                            tooltip="Hapus Grup Modifier"
                            icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                            onClick={() => setDeleteModifierTarget(grp)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        title={editingProduct ? 'Edit Produk POS' : 'Tambah Produk POS Baru'}
        size="md"
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          {prodModalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {prodModalError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="SKU Kode Produk"
              required
              disabled={!!editingProduct}
              placeholder="SKU-PROD-001"
              value={prodSku}
              onChange={(e) => setProdSku(e.target.value.toUpperCase())}
            />

            <Select
              label="Kategori Produk"
              value={prodCategoryId}
              onChange={(e) => setProdCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <Input
            label="Nama Produk POS"
            required
            placeholder="Kopi Susu Gula Aren"
            value={prodName}
            onChange={(e) => setProdName(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Harga Jual POS (Rp)"
              type="number"
              required
              value={prodPrice}
              onChange={(e) => setProdPrice(Number(e.target.value))}
            />

            <Input
              label="Harga Modal HPP (Rp)"
              type="number"
              value={prodCostPrice}
              onChange={(e) => setProdCostPrice(Number(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Stok Awal"
              type="number"
              value={prodStock}
              onChange={(e) => setProdStock(Number(e.target.value))}
            />

            <Input
              label="Satuan Unit"
              placeholder="Cup / Porsi / Pcs"
              value={prodUnit}
              onChange={(e) => setProdUnit(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Lokasi Rak Gudang/Toko (Opsional)"
              placeholder="Contoh: Rak A-01, Bin 2, Chiller"
              value={prodShelfLocation}
              onChange={(e) => setProdShelfLocation(e.target.value)}
            />

            <Input
              label="URL Foto Produk (Opsional)"
              placeholder="https://..."
              value={prodImageUrl}
              onChange={(e) => setProdImageUrl(e.target.value)}
            />
          </div>

          <div>
            <Select
              label="Status Produk POS"
              value={prodIsActive ? 'ACTIVE' : 'INACTIVE'}
              onChange={(e) => setProdIsActive(e.target.value === 'ACTIVE')}
            >
              <option value="ACTIVE">🟢 AKTIF (Tampil di Kasir)</option>
              <option value="INACTIVE">🔴 NONAKTIF (Disembunyikan)</option>
            </Select>
          </div>

          {/* Modifier Groups Assignment */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-purple-500" />
                <span>Varian & Grup Modifier Produk</span>
              </label>
              <span className="text-[11px] text-slate-400">Pilih opsi kustomisasi menu</span>
            </div>

            {modifierGroups.length === 0 ? (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                Belum ada grup modifier. Buat di tab <strong>Varian & Modifier</strong>.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-0.5">
                {modifierGroups.map((grp) => {
                  const isChecked = prodModifierGroupIds.includes(grp.id);
                  return (
                    <label
                      key={grp.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-[#0093E5]/10 border-[#0093E5] text-slate-900 dark:text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setProdModifierGroupIds([...prodModifierGroupIds, grp.id]);
                          } else {
                            setProdModifierGroupIds(prodModifierGroupIds.filter((id) => id !== grp.id));
                          }
                        }}
                        className="mt-0.5 rounded text-[#0093E5] focus:ring-[#0093E5]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{grp.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {grp.selectionType === 'SINGLE' ? 'Pilih 1 (Radio)' : 'Bisa Banyak (Checkbox)'} • {grp.options?.length || 0} opsi
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {editingProduct ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => {
                  setIsProductModalOpen(false);
                  setDeleteProductTarget(editingProduct);
                }}
              >
                Hapus Produk
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setIsProductModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="gradient-tenant" isLoading={isSavingProduct}>
                Simpan Produk
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Modifier Group Modal */}
      <Modal
        isOpen={isModifierModalOpen}
        onClose={() => setIsModifierModalOpen(false)}
        title={editingModifierGroup ? 'Edit Grup Modifier & Varian' : 'Tambah Grup Modifier & Varian Baru'}
        size="lg"
      >
        <form onSubmit={handleSaveModifierGroup} className="space-y-4">
          {modModalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {modModalError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nama Grup Modifier"
              required
              placeholder="Contoh: Ukuran Cup, Tingkat Gula, Ekstra Topping"
              value={modName}
              onChange={(e) => setModName(e.target.value)}
            />

            <Select
              label="Tipe Pemilihan Kasir"
              value={modSelectionType}
              onChange={(e) => setModSelectionType(e.target.value as any)}
            >
              <option value="SINGLE">🔘 Pilih Salah Satu Saja (Radio Button - e.g. Ukuran, Level Gula/Es)</option>
              <option value="MULTIPLE">☑️ Bisa Pilih Lebih Dari Satu (Checkbox - e.g. Topping Tambahan)</option>
            </Select>
          </div>

          <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={modIsRequired}
                onChange={(e) => setModIsRequired(e.target.checked)}
                className="rounded text-[#0093E5] focus:ring-[#0093E5]"
              />
              <span>Wajib Memilih (Kasir wajib memilih minimal 1 opsi saat menambahkan menu)</span>
            </label>
          </div>

          {/* Dynamic Options List */}
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Daftar Butir Opsi & Selisih Harga (Delta Price)</span>
              </label>

              <Button
                type="button"
                variant="outline"
                size="xs"
                leftIcon={<Plus className="w-3.5 h-3.5 text-emerald-500" />}
                onClick={handleAddOptionRow}
              >
                Tambah Opsi
              </Button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto p-0.5">
              {modOptions.map((opt, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                >
                  <span className="text-[11px] font-mono text-slate-400 w-5 text-center">{idx + 1}</span>

                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Nama Opsi (e.g. Large / Boba)"
                      value={opt.name}
                      onChange={(e) => handleUpdateOption(idx, 'name', e.target.value)}
                      className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
                      required
                    />
                  </div>

                  <div className="w-36">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1.5 text-[11px] font-bold text-slate-400">+Rp</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={opt.priceDelta}
                        onChange={(e) => handleUpdateOption(idx, 'priceDelta', Number(e.target.value))}
                        className="w-full pl-9 pr-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold focus:outline-none focus:border-[#0093E5]"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer px-2">
                    <input
                      type={modSelectionType === 'SINGLE' ? 'radio' : 'checkbox'}
                      name="defaultOption"
                      checked={opt.isDefault}
                      onChange={(e) => handleUpdateOption(idx, 'isDefault', e.target.checked)}
                      className="text-[#0093E5] focus:ring-[#0093E5]"
                    />
                    <span>Default</span>
                  </label>

                  <IconButton
                    type="button"
                    variant="danger"
                    size="xs"
                    tooltip="Hapus Baris Opsi"
                    disabled={modOptions.length <= 1}
                    icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                    onClick={() => handleRemoveOptionRow(idx)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {editingModifierGroup ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => {
                  setIsModifierModalOpen(false);
                  setDeleteModifierTarget(editingModifierGroup);
                }}
              >
                Hapus Grup
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModifierModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="gradient-tenant" isLoading={isSavingModifier}>
                Simpan Grup Modifier
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal for Modifier Group */}
      <Modal
        isOpen={!!deleteModifierTarget}
        onClose={() => setDeleteModifierTarget(null)}
        title="Konfirmasi Hapus Grup Modifier"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
            <p className="font-bold text-sm">⚠️ PERHATIAN HAPUS GRUP MODIFIER:</p>
            <p className="leading-relaxed">
              Anda akan menghapus grup modifier <strong>"{deleteModifierTarget?.name}"</strong> beserta seluruh opsi di dalamnya.
            </p>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Apakah Anda yakin ingin menghapus grup modifier ini dari sistem kasir DigitaPoS?
          </p>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDeleteModifierTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="w-4 h-4 text-white" />}
              isLoading={isDeletingItem}
              onClick={handleConfirmDeleteModifier}
            >
              Ya, Hapus Grup
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add / Edit Category Modal */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title={editingCategory ? 'Edit Kategori Produk' : 'Tambah Kategori Produk Baru'}
        size="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {catModalError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {catModalError}
            </div>
          )}

          <Input
            label="Kode Kategori"
            required
            disabled={!!editingCategory}
            placeholder="CAT-MINUMAN"
            value={catCode}
            onChange={(e) => setCatCode(e.target.value.toUpperCase())}
          />

          <Input
            label="Nama Kategori"
            required
            placeholder="Minuman Kopi"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deskripsi Singkat</label>
            <textarea
              rows={2}
              placeholder="Aneka olahan kopi..."
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5]"
            />
          </div>

          <Select
            label="Status Kategori POS"
            value={catIsActive ? 'ACTIVE' : 'INACTIVE'}
            onChange={(e) => setCatIsActive(e.target.value === 'ACTIVE')}
          >
            <option value="ACTIVE">🟢 AKTIF</option>
            <option value="INACTIVE">🔴 NONAKTIF</option>
          </Select>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            {editingCategory ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="w-4 h-4" />}
                onClick={() => {
                  setIsCatModalOpen(false);
                  setDeleteCategoryTarget(editingCategory);
                }}
              >
                Hapus Kategori
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={() => setIsCatModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" variant="gradient-tenant" isLoading={isSavingCategory}>
                Simpan Kategori
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Bulk Excel Import Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={handleCloseImportModal}
        title="Import Produk & Stok Massal dari Excel"
        size="2xl"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs space-y-1.5">
            <p className="font-bold flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400" /> Petunjuk Import Produk & Stok Massal:
            </p>
            <ul className="list-disc list-inside space-y-1 opacity-90">
              <li>Gunakan <strong>Template Excel Resmi DigitaSuite</strong> untuk memastikan format kolom sesuai.</li>
              <li>Jika nama Kategori belum ada, sistem akan <strong>otomatis membuatkan Kategori baru</strong>.</li>
              <li>Jumlah <strong>Stok Awal</strong> akan otomatis didaftarkan ke persediaan modul <strong>DigiStock</strong>.</li>
            </ul>
          </div>

          {importError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {importSuccessMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
              <span>{importSuccessMsg}</span>
            </div>
          )}

          {/* File Upload Dropzone */}
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3 bg-slate-50 dark:bg-slate-950">
            <div className="w-12 h-12 rounded-full bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center mx-auto">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Pilih atau Drag File Excel (.xlsx / .csv)</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{fileName ? `File terpilih: ${fileName}` : 'Ukuran maksimal 5MB'}</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
              className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0093E5] file:text-white hover:file:bg-[#0077b8] cursor-pointer"
            />
          </div>

          {/* Parsed Preview Table with Pagination */}
          {parsedRows.length > 0 && (() => {
            const totalImportPages = Math.ceil(parsedRows.length / IMPORT_PAGE_SIZE) || 1;
            const startIndex = (importPage - 1) * IMPORT_PAGE_SIZE;
            const currentPreviewRows = parsedRows.slice(startIndex, startIndex + IMPORT_PAGE_SIZE);
            const startDisplay = startIndex + 1;
            const endDisplay = Math.min(startIndex + IMPORT_PAGE_SIZE, parsedRows.length);

            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Pratinjau Data ({parsedRows.length} Produk)
                  </span>
                  <span className="text-emerald-500 font-mono font-bold text-[11px]">
                    ✓ Data Siap Di-import
                  </span>
                </div>

                <div className="max-h-60 overflow-y-auto overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <Table className="min-w-[700px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 text-center whitespace-nowrap">No</TableHead>
                        <TableHead className="whitespace-nowrap">SKU</TableHead>
                        <TableHead className="whitespace-nowrap">Nama Produk</TableHead>
                        <TableHead className="whitespace-nowrap">Kategori</TableHead>
                        <TableHead className="whitespace-nowrap">Harga Jual</TableHead>
                        <TableHead className="whitespace-nowrap">Stok Awal</TableHead>
                        <TableHead className="whitespace-nowrap">Lokasi Rak</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-xs font-mono">
                      {currentPreviewRows.map((r: any, idx: number) => (
                        <TableRow key={startIndex + idx}>
                          <TableCell className="text-center text-slate-400 text-[11px] font-sans">
                            {startIndex + idx + 1}
                          </TableCell>
                          <TableCell>{r['SKU / Barcode'] || r['SKU'] || r['sku'] || '-'}</TableCell>
                          <TableCell className="font-sans font-bold text-slate-900 dark:text-white">
                            {r['Nama Produk'] || r['name'] || '-'}
                          </TableCell>
                          <TableCell>{r['Kategori'] || r['category'] || 'Umum'}</TableCell>
                          <TableCell>
                            Rp {Number(r['Harga Jual (Rp)'] || r['price'] || 0).toLocaleString('id-ID')}
                          </TableCell>
                          <TableCell className="font-bold text-emerald-500">
                            {r['Stok Awal'] || r['stock'] || 0} {r['Satuan / Unit'] || 'Pcs'}
                          </TableCell>
                          <TableCell className="text-purple-600 dark:text-purple-400 font-bold">
                            {r['Lokasi Rak'] || r['shelfLocation'] || r['lokasirak'] || '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Controls */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">
                    Menampilkan baris <strong>{startDisplay}-{endDisplay}</strong> dari <strong>{parsedRows.length}</strong> produk
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={importPage === 1}
                      leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                      onClick={() => setImportPage((prev) => Math.max(prev - 1, 1))}
                    >
                      Sebelumnya
                    </Button>

                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300">
                      Hal. {importPage} / {totalImportPages}
                    </span>

                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={importPage >= totalImportPages}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                      onClick={() => setImportPage((prev) => Math.min(prev + 1, totalImportPages))}
                    >
                      Selanjutnya
                    </Button>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={handleCloseImportModal}>
              Batal
            </Button>
            <Button
              variant="gradient-tenant"
              disabled={parsedRows.length === 0}
              isLoading={isProcessingImport}
              leftIcon={<FileSpreadsheet className="w-4 h-4" />}
              onClick={handleExecuteImport}
            >
              Simpan Seluruh Produk ({parsedRows.length})
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal for Product */}
      <Modal
        isOpen={!!deleteProductTarget}
        onClose={() => setDeleteProductTarget(null)}
        title="Konfirmasi Hapus Produk"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
            <p className="font-bold text-sm">⚠️ PERHATIAN HAPUS PRODUK:</p>
            <p className="leading-relaxed">
              Anda akan menghapus produk <strong>"{deleteProductTarget?.name}"</strong> (SKU: <code className="font-mono">{deleteProductTarget?.sku}</code>).
            </p>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Apakah Anda yakin ingin menghapus produk ini dari katalog kasir DigitaPoS?
          </p>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDeleteProductTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="w-4 h-4 text-white" />}
              isLoading={isDeletingItem}
              onClick={handleConfirmDeleteProduct}
            >
              Ya, Hapus Produk
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Modal for Category */}
      <Modal
        isOpen={!!deleteCategoryTarget}
        onClose={() => setDeleteCategoryTarget(null)}
        title="Konfirmasi Hapus Kategori"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 space-y-2">
            <p className="font-bold text-sm">⚠️ PERHATIAN HAPUS KATEGORI:</p>
            <p className="leading-relaxed">
              Anda akan menghapus kategori <strong>"{deleteCategoryTarget?.name}"</strong> (Kode: <code className="font-mono">{deleteCategoryTarget?.code}</code>).
            </p>
          </div>
          <p className="text-xs text-slate-700 dark:text-slate-300 font-semibold">
            Apakah Anda yakin ingin menghapus kategori ini dari kasir DigitaPoS?
          </p>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDeleteCategoryTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="w-4 h-4 text-white" />}
              isLoading={isDeletingItem}
              onClick={handleConfirmDeleteCategory}
            >
              Ya, Hapus Kategori
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
