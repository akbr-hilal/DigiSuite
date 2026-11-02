'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SearchInput } from '@/components/ui/search-input';
import {
  HelpCircle,
  ShoppingBag,
  Package,
  Wallet,
  Settings,
  LifeBuoy,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  Printer,
  SlidersHorizontal,
  RefreshCw,
  Clock,
  Sparkles,
  Phone,
  MessageCircle,
} from 'lucide-react';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideTabKey = 'DIGIPOS' | 'DIGISTOCK' | 'DIGICASH' | 'SETTINGS' | 'HELP';

export function UserGuideModal({ isOpen, onClose }: UserGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTabKey>('DIGIPOS');
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    {
      key: 'DIGIPOS' as const,
      label: 'DigitaPoS',
      icon: ShoppingBag,
      color: 'text-amber-500',
    },
    {
      key: 'DIGISTOCK' as const,
      label: 'DigitaStock',
      icon: Package,
      color: 'text-[#0093E5]',
    },
    {
      key: 'DIGICASH' as const,
      label: 'DigitaCash',
      icon: Wallet,
      color: 'text-emerald-500',
    },
    {
      key: 'SETTINGS' as const,
      label: 'Pengaturan/Settings',
      icon: Settings,
      color: 'text-purple-500',
    },
    {
      key: 'HELP' as const,
      label: 'Help',
      icon: LifeBuoy,
      color: 'text-rose-500',
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <div className="w-8 h-8 rounded-xl bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-extrabold leading-tight">Panduan Penggunaan DigitaSuite</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
              Petunjuk alur kerja cepat operasional toko, gudang, kasir, dan keuangan
            </p>
          </div>
        </div>
      }
      size="2xl"
    >
      <div className="space-y-4">
        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-2 w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : tab.color}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: DigitaPoS */}
        {activeTab === 'DIGIPOS' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 flex items-start gap-3">
              <ShoppingBag className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Alur Layar Kasir & Transaksi Penjualan (DigitaPoS)</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Digunakan oleh kasir untuk mencatat penjualan harian, scan produk, diskon kupon, pembayaran split/kasbon, dan cetak nota fisik.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center text-[10px]">1</span>
                  Buka Shift Kasir & Modal Awal
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Sebelum bertransaksi, kasir wajib membuka shift di menu <strong>Control Shift</strong> dan memasukkan nominal uang tunai kas awal (modal receh di laci kasir).
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center text-[10px]">2</span>
                  Pilih Produk & Varian (Modifier)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Klik menu produk dari katalog atau gunakan barcode scanner. Jika produk memiliki varian (misal: Level Pedas / Ukuran Large), popup opsi varian akan muncul otomatis.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center text-[10px]">3</span>
                  Metode Pembayaran (Single & Split Payment)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Dukung Tunai, QRIS, Transfer Bank, dan Kasbon (khusus pelanggan terdaftar). Jika pelanggan ingin membagi pembayaran (misal Tunai + QRIS), gunakan mode <strong>Split Payment</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center text-[10px]">4</span>
                  Cetak Struk Thermal & Tutup Shift
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Struk otomatis dicetak via printer thermal (58mm/80mm). Di akhir jam kerja, kasir melakukan rekonsiliasi uang fisik dan klik <strong>Tutup Shift</strong>.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Link href="/digipos/terminal" onClick={onClose}>
                <Button size="sm" variant="gradient-tenant" leftIcon={<ShoppingBag className="w-4 h-4" />}>
                  Buka Layar Kasir Terminal &rarr;
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Tab 2: DigitaStock */}
        {activeTab === 'DIGISTOCK' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-900 dark:text-sky-200 flex items-start gap-3">
              <Package className="w-5 h-5 text-[#0093E5] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Manajemen Inventaris, Produk & Kategori (DigitaStock)</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Pusat master data barang gudang dan toko: tambah produk baru, mutasi transfer antar outlet, restock barang masuk, dan pengaturan varian.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-[#0093E5]/20 text-[#0093E5] flex items-center justify-center text-[10px]">1</span>
                  Tambah 1–2 Produk Baru Cepat (Tanpa Excel)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Klik tombol <strong>+ Tambah Produk Baru</strong> di atas tabel DigitaStock. Isi Nama, SKU (tersedia auto-generate), Kategori, Harga Modal (HPP), Harga Jual, dan Stok Awal cabang.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-[#0093E5]/20 text-[#0093E5] flex items-center justify-center text-[10px]">2</span>
                  Kelola Kategori & Modifier / Varian
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Staf gudang & owner dapat membuat kategori dan opsi varian (misal ukuran porsi, topping) langsung dari tab <strong>Kategori Produk</strong> dan <strong>Modifier & Varian</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-[#0093E5]/20 text-[#0093E5] flex items-center justify-center text-[10px]">3</span>
                  Penerimaan Barang Masuk (Restock Fisik) & Opname
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Gunakan tombol <strong>Penyesuaian / Stock Opname</strong> untuk mencatat penambahan kulakan (Restock) atau mencatat pengurangan barang rusak/hilang (Damage).
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-[#0093E5]/20 text-[#0093E5] flex items-center justify-center text-[10px]">4</span>
                  Transfer Stok Antar Cabang
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Kirim mutasi stok dari gudang pusat ke cabang satelit via tab <strong>Transfer Antar Cabang</strong> dengan nomor surat jalan dan verifikasi terima dari cabang tujuan.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Link href="/digistock" onClick={onClose}>
                <Button size="sm" variant="gradient-tenant" leftIcon={<Package className="w-4 h-4" />}>
                  Buka Modul DigitaStock &rarr;
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Tab 3: DigitaCash */}
        {activeTab === 'DIGICASH' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-200 flex items-start gap-3">
              <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Pembukuan Kas & Arus Keuangan Toko (DigitaCash)</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Mencatat seluruh arus uang kas operasional di luar transaksi POS, biaya utilitas toko, serta memantau laba kotor vs laba bersih.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center text-[10px]">1</span>
                  Pencatatan Kas Masuk (Income)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Catat pemasukan non-kasir seperti suntikan modal pemilik usaha, penerimaan piutang kasbon pelanggan, atau pendapatan sewa/jasa sampingan.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center text-[10px]">2</span>
                  Pencatatan Kas Keluar (Expense)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Catat pengeluaran harian toko seperti pembelian gas/galon, biaya kebersihan, listrik, pulsa operasional, dan gaji harian karyawan.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center text-[10px]">3</span>
                  Sinkronisasi Kas Fisik & Rekening Bank
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-7">
                  Pilih rekening kas: <strong>Tunai (Kas Fisik Toko)</strong> atau <strong>Rekening Bank/QRIS</strong> agar saldo pembukuan selalu seimbang dengan mutasi rekening riil.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Link href="/cashdigi" onClick={onClose}>
                <Button size="sm" variant="gradient-tenant" leftIcon={<Wallet className="w-4 h-4" />}>
                  Buka Modul DigitaCash &rarr;
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Tab 4: Pengaturan/Settings */}
        {activeTab === 'SETTINGS' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-900 dark:text-purple-200 flex items-start gap-3">
              <Settings className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Pengaturan Toko, Cabang & Printer Struk (Settings)</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Konfigurasi identitas usaha, ukuran kertas cetak struk nota belanja, dan manajemen akun staf kasir/gudang.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <Printer className="w-4 h-4 text-purple-500" />
                  Format & Ukuran Kertas Printer Struk Thermal
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-6">
                  DigitaPoS mendukung printer struk Bluetooth, USB, dan LAN dengan pilihan lebar <strong>58mm (mini portable)</strong> atau <strong>80mm (desktop kasir standar)</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <CheckCircle2 className="w-4 h-4 text-purple-500" />
                  Header & Pesan Kaki (Footer) Struk Belanja
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-6">
                  Atur nama usaha, alamat cabang, nomor telepon, akun media sosial, dan ucapan terima kasih di bagian bawah nota belanja di menu <strong>Pengaturan Usaha</strong>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                  <SlidersHorizontal className="w-4 h-4 text-purple-500" />
                  Hak Akses Staf Kasir & Gudang (RBAC)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 pl-6">
                  Buat akun staf kasir (hanya bisa transaksi di cabang tertentu) dan staf gudang (hanya bisa kelola stok barang) di menu <strong>Manajemen Tim</strong>.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Link href="/tenant-settings" onClick={onClose}>
                <Button size="sm" variant="outline" leftIcon={<Settings className="w-4 h-4" />}>
                  Pengaturan Usaha
                </Button>
              </Link>
              <Link href="/team" onClick={onClose}>
                <Button size="sm" variant="gradient-tenant">
                  Manajemen Tim &rarr;
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Tab 5: Help */}
        {activeTab === 'HELP' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-900 dark:text-rose-200 flex items-start gap-3">
              <LifeBuoy className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Layanan Dukungan & Bantuan Teknis (Help)</p>
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  Tim teknis DigitaLink Global siap mendampingi kendala teknis operasional aplikasi, printer struk, dan konsultasi integrasi sistem.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Support Resmi
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Konsultasi kendala kasir, printer thermal, dan aktivasi modul via WhatsApp Business.
                </p>
                <a
                  href="https://wa.me/6288975077146?text=Halo%20Tim%20DigitaSuite,%20saya%20butuh%20bantuan%20terkait%20penggunaan%20aplikasi."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block pt-1"
                >
                  <Button size="xs" variant="gradient-tenant" leftIcon={<MessageCircle className="w-3.5 h-3.5" />}>
                    Chat Tim Support &rarr;
                  </Button>
                </a>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xs">
                  <LifeBuoy className="w-4 h-4 text-[#0093E5]" />
                  Pusat Tiket Dukungan (SLA)
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Ajukan tiket keluhan resmi untuk penanganan teknis dengan nomor tracking dan estimasi SLA.
                </p>
                <Link href="/support" onClick={onClose} className="inline-block pt-1">
                  <Button size="xs" variant="outline" leftIcon={<ExternalLink className="w-3.5 h-3.5" />}>
                    Buka Tiket Bantuan &rarr;
                  </Button>
                </Link>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-300">DigitaSuite Enterprise Modular Monolith</p>
              <p className="text-[11px] mt-0.5">Versi v1.0.0 • Dikembangkan oleh PT DigitaLink Global Integration Innovation</p>
            </div>
          </div>
        )}

        {/* Modal Footer Close */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup Panduan
          </Button>
        </div>
      </div>
    </Modal>
  );
}
