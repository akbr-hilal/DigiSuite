'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Save,
  Lock,
  AlertTriangle,
  Radio,
  BellRing,
  ShieldAlert,
  Power,
  Clock,
} from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';
import { maintenanceApi, MaintenanceConfig, MaintenanceModeType } from '@/services/api/maintenance-api';
import { Button } from '@/components/ui/button';
import { toast } from 'react-toastify';

export default function SuperAdminSettings() {
  const [activeGateway, setActiveGateway] = useState<'ONLINE_GATEWAY' | 'BANK_DIGITALINK'>('ONLINE_GATEWAY');
  const [gatewayApiKeyMasked, setGatewayApiKeyMasked] = useState('sec_dev••••••••18239');
  const [newGatewayApiKey, setNewGatewayApiKey] = useState('');
  const [bankAccountName, setBankAccountName] = useState('PT DigitaLink Global Integration Innovation');
  const [bankAccountNumber, setBankAccountNumber] = useState('8830919299');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Multi-Tier Maintenance State
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig>({
    isActive: false,
    mode: 'BANNER_ONLY',
    title: 'Pemeliharaan Sistem Terjadwal',
    message: 'Kami sedang melakukan peningkatan performa dan keandalan sistem DigitaSuite.',
    estimatedEndTime: '',
  });
  const [isSavingMaintenance, setIsSavingMaintenance] = useState(false);

  const fetchConfig = async () => {
    setIsLoading(true);
    try {
      const data = await superAdminApi.getPaymentConfig();
      if (data) {
        if (data.activeGateway) {
          setActiveGateway(data.activeGateway === 'XENDIT' ? 'ONLINE_GATEWAY' : data.activeGateway);
        }
        if (data.gatewayAccessKeyMasked || data.xenditApiKeyMasked) {
          setGatewayApiKeyMasked(data.gatewayAccessKeyMasked || data.xenditApiKeyMasked);
        }
        if (data.bankAccountName) setBankAccountName(data.bankAccountName);
        if (data.bankAccountNumber) setBankAccountNumber(data.bankAccountNumber);
      }
    } catch (err) {
      console.error('Failed to fetch payment config:', err);
      toast.error('Gagal memuat konfigurasi pembayaran.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMaintenanceConfig = async () => {
    try {
      const data = await maintenanceApi.getStatus();
      if (data) {
        setMaintenanceConfig({
          isActive: Boolean(data.isActive),
          mode: data.mode || 'BANNER_ONLY',
          title: data.title || 'Pemeliharaan Sistem Terjadwal',
          message: data.message || 'Kami sedang melakukan peningkatan performa dan keandalan sistem DigitaSuite.',
          estimatedEndTime: data.estimatedEndTime || '',
        });
      }
    } catch (err) {
      console.error('Failed to fetch maintenance status:', err);
    }
  };

  useEffect(() => {
    fetchConfig();
    fetchMaintenanceConfig();
  }, []);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await superAdminApi.updatePaymentConfig({
        activeGateway,
        gatewaySecretKey: newGatewayApiKey || undefined,
        xenditApiKey: newGatewayApiKey || undefined,
        bankAccountName,
        bankAccountNumber,
      });
      toast.success('Pengaturan gateway pembayaran berhasil disimpan!');
      setNewGatewayApiKey('');
      fetchConfig();
    } catch (err) {
      console.error('Failed to update payment config:', err);
      toast.error('Gagal memperbarui pengaturan pembayaran.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingMaintenance(true);
    try {
      const updated = await maintenanceApi.updateStatus(maintenanceConfig);
      setMaintenanceConfig({
        isActive: Boolean(updated.isActive),
        mode: updated.mode || 'BANNER_ONLY',
        title: updated.title || maintenanceConfig.title,
        message: updated.message || maintenanceConfig.message,
        estimatedEndTime: updated.estimatedEndTime || maintenanceConfig.estimatedEndTime,
      });
      toast.success(
        updated.isActive
          ? `Mode Pemeliharaan [${updated.mode}] berhasil diaktifkan!`
          : 'Mode Pemeliharaan berhasil dinonaktifkan (Sistem Normal).'
      );
    } catch (err) {
      console.error('Failed to update maintenance settings:', err);
      toast.error('Gagal memperbarui status pemeliharaan sistem.');
    } finally {
      setIsSavingMaintenance(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-rose-500" />
          Pengaturan Sistem & Confidential Vault
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Konfigurasi gerbang pembayaran subskripsi terenkripsi server-side serta kontrol mode pemeliharaan sistem DigitaSuite.
        </p>
      </div>

      {/* Multi-Tier Maintenance Mode Control Section */}
      <form
        onSubmit={handleSaveMaintenance}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white text-sm">
                Mode Pemeliharaan Sistem (Multi-Tier Maintenance)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kontrol bertingkat saat rilis update atau pemeliharaan server DigitaSuite tanpa merusak transaksi kasir.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${
                maintenanceConfig.isActive
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 animate-pulse'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
              }`}
            >
              <Power className="w-3 h-3" />
              {maintenanceConfig.isActive ? `AKTIF (${maintenanceConfig.mode})` : 'SISTEM NORMAL'}
            </span>
          </div>
        </div>

        {/* Master Toggle */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Status Pemeliharaan Sistem</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Aktifkan untuk menerapkan pembatasan atau menampilkan banner pemeliharaan ke seluruh tenant.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={maintenanceConfig.isActive}
              onChange={(e) =>
                setMaintenanceConfig((prev) => ({ ...prev, isActive: e.target.checked }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-rose-600"></div>
          </label>
        </div>

        {/* Tier Selector */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Tingkat Mode Pemeliharaan (Maintenance Tier Level)
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Level 1: BANNER_ONLY */}
            <div
              onClick={() =>
                setMaintenanceConfig((prev) => ({ ...prev, mode: 'BANNER_ONLY' }))
              }
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                maintenanceConfig.mode === 'BANNER_ONLY'
                  ? 'border-blue-500 bg-blue-500/10 text-slate-900 dark:text-white ring-2 ring-blue-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <BellRing className="w-3 h-3" /> Tier 1
                </span>
                {maintenanceConfig.mode === 'BANNER_ONLY' && (
                  <CheckCircle2 className="w-4 h-4 text-blue-500" />
                )}
              </div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Pita Pengumuman Saja</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Banner informatif di dashboard. <strong>Kasir & transaksi POS beroperasi 100% normal tanpa gangguan.</strong>
              </p>
            </div>

            {/* Level 2: GRACEFUL */}
            <div
              onClick={() =>
                setMaintenanceConfig((prev) => ({ ...prev, mode: 'GRACEFUL' }))
              }
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                maintenanceConfig.mode === 'GRACEFUL'
                  ? 'border-amber-500 bg-amber-500/10 text-slate-900 dark:text-white ring-2 ring-amber-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Tier 2
                </span>
                {maintenanceConfig.mode === 'GRACEFUL' && (
                  <CheckCircle2 className="w-4 h-4 text-amber-500" />
                )}
              </div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Persiapan Tutup Shift</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Banner darurat meminta kasir menyelesaikan transaksi & tutup shift. <strong>Pencegahan mutasi outlet/paket baru.</strong>
              </p>
            </div>

            {/* Level 3: HARD_LOCKDOWN */}
            <div
              onClick={() =>
                setMaintenanceConfig((prev) => ({ ...prev, mode: 'HARD_LOCKDOWN' }))
              }
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                maintenanceConfig.mode === 'HARD_LOCKDOWN'
                  ? 'border-rose-500 bg-rose-500/10 text-slate-900 dark:text-white ring-2 ring-rose-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> Tier 3
                </span>
                {maintenanceConfig.mode === 'HARD_LOCKDOWN' && (
                  <CheckCircle2 className="w-4 h-4 text-rose-500" />
                )}
              </div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Lockdown Penuh / 503</h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Layar maintenance penuh DigitaSuite. <strong>API tenant memblokir mutasi (503). SuperAdmin tetap bypass.</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Input Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Judul Pengumuman
            </label>
            <input
              type="text"
              value={maintenanceConfig.title}
              onChange={(e) =>
                setMaintenanceConfig((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="Contoh: Pemeliharaan Sistem Terjadwal"
              className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400" /> Estimasi Waktu Selesai (Opsional)
            </label>
            <input
              type="text"
              value={maintenanceConfig.estimatedEndTime || ''}
              onChange={(e) =>
                setMaintenanceConfig((prev) => ({ ...prev, estimatedEndTime: e.target.value }))
              }
              placeholder="Contoh: 05 Oktober 2026, 03:00 WIB"
              className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pesan Informasi kepada Tenant
            </label>
            <textarea
              rows={2}
              value={maintenanceConfig.message}
              onChange={(e) =>
                setMaintenanceConfig((prev) => ({ ...prev, message: e.target.value }))
              }
              placeholder="Tuliskan alasan pemeliharaan atau instruksi bagi tenant..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="gradient-internal"
            size="md"
            isLoading={isSavingMaintenance}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Terapkan Konfigurasi Pemeliharaan
          </Button>
        </div>
      </form>

      {/* Vault Status Banner */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-bold flex items-center justify-between">
        <span className="flex items-center gap-2">
          <Lock className="w-4 h-4" /> Status Rahasia: AES-256-GCM Server Vault Activated
        </span>
        <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded font-mono font-bold">
          CONFIDENTIAL ENCRYPTED
        </span>
      </div>

      {/* Payment Gateway Configuration Form */}
      <form onSubmit={handleSavePayment} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-amber-500" />
            Metode Pembayaran Subskripsi Modul
          </h2>
          <span className="text-[10px] bg-amber-500/10 text-amber-500 font-bold px-2 py-0.5 rounded">
            Payment Config
          </span>
        </div>

        <div className="space-y-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Pilih Gateway Pembayaran Utama
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setActiveGateway('ONLINE_GATEWAY')}
              className={`p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                activeGateway === 'ONLINE_GATEWAY'
                  ? 'border-[#0093E5] bg-[#0093E5]/10 font-bold text-[#0093E5]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div>
                <p className="text-xs font-bold">Payment Gateway Resmi</p>
                <p className="text-[11px] opacity-80">Otomatisasi QRIS, Virtual Account, & E-Wallet</p>
              </div>
              {activeGateway === 'ONLINE_GATEWAY' && <CheckCircle2 className="w-5 h-5 text-[#0093E5]" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveGateway('BANK_DIGITALINK')}
              className={`p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
                activeGateway === 'BANK_DIGITALINK'
                  ? 'border-[#FF6B00] bg-[#FF6B00]/10 font-bold text-[#FF6B00]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div>
                <p className="text-xs font-bold">Rekening PT DigitaLink</p>
                <p className="text-[11px] opacity-80">Transfer Langsung ke Bank Resmi PT DigitaLink</p>
              </div>
              {activeGateway === 'BANK_DIGITALINK' && <CheckCircle2 className="w-5 h-5 text-[#FF6B00]" />}
            </button>
          </div>
        </div>

        {/* Gateway Settings */}
        {activeGateway === 'ONLINE_GATEWAY' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">Pengaturan API Key Gateway (Protected Vault)</h3>
              <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Masked & Encrypted
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Status Secret Key Terdaftar di Server Vault
              </label>
              <input
                type="text"
                disabled
                value={gatewayApiKeyMasked}
                className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-500 cursor-not-allowed"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                🔒 API Key terenkripsi di Vault AES-256-GCM.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Perbarui Secret Key Gateway Baru (Opsional)
              </label>
              <input
                type="password"
                placeholder="Masukkan Secret Key baru (misal: sec_development_...)"
                value={newGatewayApiKey}
                onChange={(e) => setNewGatewayApiKey(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-[#0093E5]"
              />
            </div>
          </div>
        )}

        {/* Bank Settings */}
        {activeGateway === 'BANK_DIGITALINK' && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">Rekening Resmi PT DigitaLink</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Nama Pemilik Rekening</label>
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Nomor Rekening BCA</label>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="danger"
            size="md"
            isLoading={isSaving}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Simpan Pengaturan Terenkripsi
          </Button>
        </div>
      </form>
    </div>
  );
}

