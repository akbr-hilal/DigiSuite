'use client';

import { useState } from 'react';
import { PosModifierGroupItem, digiPosApi } from '@/services/api/digipos-api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/form-controls';
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { IconButton } from '@/components/ui/tooltip';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchInput } from '@/components/ui/search-input';
import {
  SlidersHorizontal,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  X,
} from 'lucide-react';

interface StockModifiersTabProps {
  modifierGroups: PosModifierGroupItem[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function StockModifiersTab({ modifierGroups, isLoading, onRefresh }: StockModifiersTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'ADD' | 'EDIT'>('ADD');
  const [selectedGroup, setSelectedGroup] = useState<PosModifierGroupItem | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [selectionType, setSelectionType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [isRequired, setIsRequired] = useState(false);
  const [minSelections, setMinSelections] = useState<number>(0);
  const [maxSelections, setMaxSelections] = useState<number>(1);
  const [options, setOptions] = useState<Array<{ name: string; priceDelta: number }>>([
    { name: '', priceDelta: 0 },
  ]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState<PosModifierGroupItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredGroups = modifierGroups.filter((g) =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.options?.some((opt) => opt.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleOpenAdd = () => {
    setModalMode('ADD');
    setSelectedGroup(null);
    setName('');
    setSelectionType('SINGLE');
    setIsRequired(false);
    setMinSelections(0);
    setMaxSelections(1);
    setOptions([
      { name: 'Reguler', priceDelta: 0 },
      { name: 'Large', priceDelta: 3000 },
    ]);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (grp: PosModifierGroupItem) => {
    setModalMode('EDIT');
    setSelectedGroup(grp);
    setName(grp.name);
    setSelectionType(grp.selectionType || 'SINGLE');
    setIsRequired(grp.isRequired ?? false);
    setMinSelections(grp.minSelect || 0);
    setMaxSelections(grp.maxSelect || 1);
    setOptions(
      grp.options && grp.options.length > 0
        ? grp.options.map((o) => ({ name: o.name, priceDelta: Number(o.priceDelta || 0) }))
        : [{ name: '', priceDelta: 0 }]
    );
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleAddOptionRow = () => {
    setOptions([...options, { name: '', priceDelta: 0 }]);
  };

  const handleRemoveOptionRow = (idx: number) => {
    if (options.length <= 1) return;
    setOptions(options.filter((_, i) => i !== idx));
  };

  const handleOptionChange = (idx: number, field: 'name' | 'priceDelta', val: any) => {
    const updated = [...options];
    updated[idx] = { ...updated[idx], [field]: val };
    setOptions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Nama grup modifier wajib diisi.');
      return;
    }

    const validOptions = options
      .map((o) => ({ name: o.name.trim(), priceDelta: Number(o.priceDelta || 0) }))
      .filter((o) => o.name.length > 0);

    if (validOptions.length === 0) {
      setErrorMsg('Minimal sertakan 1 nama opsi varian.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        selectionType,
        isRequired,
        minSelections: isRequired ? Math.max(1, minSelections) : 0,
        maxSelections: selectionType === 'SINGLE' ? 1 : Math.max(1, maxSelections),
        options: validOptions,
      };

      if (modalMode === 'ADD') {
        await digiPosApi.createModifierGroup(payload);
      } else if (selectedGroup) {
        await digiPosApi.updateModifierGroup(selectedGroup.id, payload);
      }

      setIsModalOpen(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Gagal menyimpan grup modifier.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await digiPosApi.deleteModifierGroup(deleteTarget.id);
      setDeleteTarget(null);
      onRefresh();
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Gagal menghapus grup modifier.');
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
            placeholder="Cari nama grup / opsi varian..."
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
          + Tambah Grup Modifier Baru
        </Button>
      </Card>

      {/* Main Table / List */}
      <Card className="p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs italic">Memuat data grup modifier...</div>
        ) : filteredGroups.length === 0 ? (
          <EmptyState
            icon={SlidersHorizontal}
            title="Belum Ada Grup Modifier / Varian"
            description="Buat grup varian ukuran (Reguler, Large), tingkat gula/es, atau ekstra topping untuk kustomisasi pesanan produk."
            actionLabel="+ Buat Grup Modifier Baru"
            onAction={handleOpenAdd}
          />
        ) : (
          <>
            {/* Mobile View */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {filteredGroups.map((grp) => (
                <div key={grp.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
                        <SlidersHorizontal className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">{grp.name}</h4>
                        <span className="text-[10px] text-slate-400">
                          {grp.options?.length || 0} Opsi Pilihan
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {grp.selectionType === 'SINGLE' ? (
                        <Badge variant="purple" size="sm">Pilih 1</Badge>
                      ) : (
                        <Badge variant="info" size="sm">Multi</Badge>
                      )}
                      {grp.isRequired && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          Wajib
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Options Chips */}
                  <div className="flex flex-wrap gap-1 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    {grp.options && grp.options.length > 0 ? (
                      grp.options.map((opt) => (
                        <span
                          key={opt.id}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono border bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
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
                      onClick={() => handleOpenEdit(grp)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="xs"
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => setDeleteTarget(grp)}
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
                    <TableHead>Nama Grup Modifier</TableHead>
                    <TableHead>Tipe Seleksi</TableHead>
                    <TableHead>Aturan Pilih</TableHead>
                    <TableHead>Daftar Opsi & Selisih Harga</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredGroups.map((grp) => (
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
                          <Badge variant="purple" size="sm">Pilih 1 (Radio)</Badge>
                        ) : (
                          <Badge variant="info" size="sm">Bisa Banyak (Checkbox)</Badge>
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
                        <div className="flex flex-wrap gap-1 max-w-md">
                          {grp.options && grp.options.length > 0 ? (
                            grp.options.map((opt) => (
                              <span
                                key={opt.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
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
                            <span className="text-slate-400 text-xs italic">-</span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="text-right space-x-1.5">
                        <IconButton
                          variant="outline"
                          size="xs"
                          tooltip="Edit Grup Modifier"
                          icon={<Edit2 className="w-3.5 h-3.5 text-[#0093E5]" />}
                          onClick={() => handleOpenEdit(grp)}
                        />
                        <IconButton
                          variant="danger"
                          size="xs"
                          tooltip="Hapus Grup Modifier"
                          icon={<Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />}
                          onClick={() => setDeleteTarget(grp)}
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

      {/* Modal Add / Edit Modifier Group */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-purple-500" />
            {modalMode === 'ADD' ? 'Buat Grup Modifier & Varian Baru' : 'Edit Data Grup Modifier'}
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

          <Input
            label="Nama Grup Modifier"
            required
            placeholder="Contoh: Ukuran Minuman / Level Pedas / Pilihan Topping"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Tipe Pemilihan
              </label>
              <select
                value={selectionType}
                onChange={(e) => setSelectionType(e.target.value as any)}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
              >
                <option value="SINGLE">Pilih Tepat 1 (Radio - Misal Ukuran Cup)</option>
                <option value="MULTIPLE">Bisa Banyak (Checkbox - Misal Aneka Topping)</option>
              </select>
            </div>

            <div className="flex items-center pt-6">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="w-4 h-4 rounded text-[#0093E5] focus:ring-[#0093E5]"
                />
                Wajib Dipilih Kasir saat Transaksi
              </label>
            </div>
          </div>

          {/* Option Items Repeater */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Daftar Opsi Varian & Tambahan Harga (+Rp)
              </label>
              <Button
                type="button"
                variant="outline"
                size="xs"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddOptionRow}
              >
                + Tambah Opsi
              </Button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder={`Nama Opsi ${idx + 1} (contoh: Large / Extra Boba)`}
                      value={opt.name}
                      onChange={(e) => handleOptionChange(idx, 'name', e.target.value)}
                    />
                  </div>
                  <div className="w-36">
                    <Input
                      type="number"
                      min={0}
                      placeholder="+Harga Rp..."
                      value={opt.priceDelta}
                      onChange={(e) => handleOptionChange(idx, 'priceDelta', Number(e.target.value) || 0)}
                    />
                  </div>
                  {options.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOptionRow(idx)}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="Hapus baris opsi"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button variant="gradient-tenant" type="submit" isLoading={isSubmitting}>
              {modalMode === 'ADD' ? 'Simpan Grup Modifier' : 'Perbarui Grup Modifier'}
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
            <AlertCircle className="w-5 h-5 text-rose-500" /> Konfirmasi Hapus Grup Modifier
          </span>
        }
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Apakah Anda yakin ingin menghapus grup varian <strong>"{deleteTarget?.name}"</strong>?
          </p>
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-[11px] text-amber-700 dark:text-amber-300">
            Produk yang terhubung dengan grup ini tidak akan lagi menampilkan opsi varian ini di laci kasir DigitaPoS.
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button variant="outline" type="button" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" type="button" isLoading={isDeleting} onClick={handleDelete}>
              Ya, Hapus Grup Modifier
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
