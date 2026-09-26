'use client';

import React, { useState, useEffect } from 'react';
import { Settings, CreditCard, ShieldCheck, CheckCircle2, Save, Lock } from 'lucide-react';
import { superAdminApi } from '@/services/api/superadmin-api';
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

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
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

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-rose-500" />
          Pengaturan Pembayaran & Confidential Vault
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Konfigurasi gerbang pembayaran subskripsi modul terenkripsi server-side (AES-256 Vault) untuk keamanan transaksi.
        </p>
      </div>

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
      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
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
