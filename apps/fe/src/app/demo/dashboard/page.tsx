'use client';

import { Sparkles, ShoppingBag, Warehouse, Wallet, Zap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function DemoDashboard() {
  return (
    <div className="space-y-8">
      {/* Demo Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#00507C] via-[#0093E5] to-[#FF6B00] p-8 sm:p-10 text-white shadow-xl">
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-white text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-[#FF9446]" />
            Demo Interaktif Platform Moduler DigitaSuite
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            Selamat Datang di Demo Portal DigitaSuite
          </h1>
          <p className="text-slate-100 text-sm max-w-2xl">
            Simulasi lengkap fitur integrasi antar-modul Kasir WA (**DigiPoS**), Stok Multi-Gudang (**DigiStock**), dan Bot Keuangan & AI OCR (**CashDigi**).
          </p>
        </div>
      </div>

      {/* Integration Badge */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Zap className="w-5 h-5 text-[#FF6B00]" />
            Status Event Interoperabilitas (Mode Demo)
          </h2>
          <span className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-bold">
            Simulated Event Bus: ONLINE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/demo/digipos"
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-[#0093E5] transition-all space-y-2"
          >
            <div className="flex items-center justify-between text-xs font-bold text-[#0093E5]">
              <span>Modul DigiPoS</span>
              <ArrowRight className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Coba simulasi transaksi kasir cloud & cetak struk WhatsApp digital.
            </p>
          </Link>

          <Link
            href="/demo/digistock"
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-[#FF6B00] transition-all space-y-2"
          >
            <div className="flex items-center justify-between text-xs font-bold text-[#FF6B00]">
              <span>Modul DigiStock</span>
              <ArrowRight className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Coba simulasi pemotongan stok otomatis & prediksi AI Demand Forecasting.
            </p>
          </Link>

          <Link
            href="/demo/cashdigi"
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-[#00507C] transition-all space-y-2"
          >
            <div className="flex items-center justify-between text-xs font-bold text-[#00507C] dark:text-[#0093E5]">
              <span>Modul CashDigi</span>
              <ArrowRight className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Coba simulasi bot pencatatan keuangan & pemindaian AI OCR nota supplier.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
