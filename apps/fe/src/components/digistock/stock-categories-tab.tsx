'use client';

import { useState } from 'react';
import { PosCategoryItem, digiPosApi } from '@/services/api/digipos-api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input, Textarea } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { IconButton } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Tag,
  AlertCircle,
} from 'lucide-react';

interface StockCategoriesTabProps {
  categories: PosCategoryItem[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function StockCategoriesTab({ categories, isLoading, onRefresh }: StockCategoriesTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'ADD' | 'EDIT'>('ADD');
  const [selectedCategory, setSelectedCategory] = useState<PosCategoryItem | null>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<PosCategoryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleOpenAdd = () => {
    setModalMode('ADD');
    setSelectedCategory(null);
    setCode('');
    setName('');
    setDescription('');
    setIsActive(true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: PosCategoryItem) => {
    setModalMode('EDIT');
    setSelectedCategory(cat);
    setCode(cat.code);
    setName(cat.name);
    setDescription(cat.description || '');
    setIsActive(cat.isActive ?? true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleAutoGenerateCode = () => {
    if (!name) return;
    const clean = name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .substring(0, 8);
    setCode(clean || `CAT${Math.floor(100 + Math.random() * 900)}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Nama kategori wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (modalMode === 'ADD') {
        const generatedCode = code.trim() || name.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8) || `CAT${Date.now().toString().slice(-4)}`;
        await digiPosApi.createCategory({
          code: generatedCode,
          name: name.trim(),
          description: description.trim() || undefined,
        });
      } else if (selectedCategory) {
        await digiPosApi.updateCategory(selectedCategory.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          isActive,
        });
      }

      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await digiPosApi.deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      onRefresh();
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Gagal menghapus kategori.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="w-full sm:w-72">
          <SearchInput
            placeholder="Cari nama / kode kategori..."
            value={searchQuery}
            onChange={(val) => setSearchQuery(typeof val === 'string' ? val : (val as any).target?.value || '')}
          />
        </div>

        <Button
          variant="gradient-tenant"
          size="sm"
          className="w-full sm:w-auto text-xs font-bold"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={handleOpenAdd}
        >
          + Tambah Kategori Baru
        </Button>
      </Card>

      {/* Main Table / List */}
      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs italic">Memuat kategori produk...</div>
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="Belum Ada Kategori Produk"
            description="Kategori digunakan untuk mengelompokkan barang stok dan menu penjualan di DigitaSuite."
            actionLabel="+ Tambah Kategori Pertama"
            onAction={handleOpenAdd}
          />
        ) : (
          <>
            {/* Mobile View */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCategories.map((c) => (
                <div key={c.id} className="p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{c.name}</h4>
                      <p className="text-[10px] text-amber-500 font-mono font-bold">{c.code}</p>
                    </div>
                    <div>
                      {c.isActive ? (
                        <Badge variant="success" size="sm">AKTIF</Badge>
                      ) : (
                        <Badge variant="danger" size="sm">NONAKTIF</Badge>
                      )}
                    </div>
                  </div>
                  {c.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{c.description}</p>
                  )}
                  <div className="flex justify-end gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                    <Button
                      variant="outline"
                      size="xs"
                      leftIcon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                      onClick={() => handleOpenEdit(c)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="xs"
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => setDeleteTarget(c)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Kategori & Kode</TableHead>
                    <TableHead>Deskripsi</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCategories.map((c) => (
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
                          tooltip="Edit Kategori"
                          icon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                          onClick={() => handleOpenEdit(c)}
                        />
                        <IconButton
                          variant="danger"
                          size="xs"
                          tooltip="Hapus Kategori"
                          icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                          onClick={() => setDeleteTarget(c)}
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

      {/* Modal Add / Edit Category */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-500" />
            {modalMode === 'ADD' ? 'Tambah Kategori Produk Baru' : 'Edit Data Kategori Produk'}
          </span>
        }
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <Input
            label="Nama Kategori"
            required
            placeholder="Contoh: Makanan Berat / Sembako / Minuman"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Kode Kategori (Singkatan)
              </label>
              {modalMode === 'ADD' && (
                <button
                  type="button"
                  onClick={handleAutoGenerateCode}
                  className="text-[11px] font-bold text-[#0093E5] hover:underline"
                >
                  Auto-Generate
                </button>
              )}
            </div>
            <Input
              required
              disabled={modalMode === 'EDIT'}
              placeholder="Contoh: MAKANAN / SEMBAKO"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </div>

          <Textarea
            label="Deskripsi Kategori (Opsional)"
            placeholder="Keterangan singkat mengenai kategori produk ini..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {modalMode === 'EDIT' && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="catIsActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-[#0093E5] focus:ring-[#0093E5]"
              />
              <label htmlFor="catIsActive" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                Kategori Berstatus Aktif
              </label>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSubmitting}>
              {modalMode === 'ADD' ? 'Simpan Kategori' : 'Perbarui Kategori'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={
          <span className="flex items-center gap-2 text-rose-600">
            <AlertCircle className="w-5 h-5 text-rose-500" /> Konfirmasi Hapus Kategori
          </span>
        }
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Apakah Anda yakin ingin menghapus kategori <strong>"{deleteTarget?.name}"</strong> ({deleteTarget?.code})?
          </p>
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-[11px] text-amber-700 dark:text-amber-300">
            Produk yang terhubung dengan kategori ini akan beralih menjadi <em>Kategori Umum</em>.
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" type="button" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" type="button" isLoading={isDeleting} onClick={handleDelete}>
              Ya, Hapus Kategori
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
