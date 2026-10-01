'use client';

import { Sparkles, ShoppingBag, Warehouse, Wallet, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

export default function DemoSubscriptions() {
  const [subscribedModules, setSubscribedModules] = useState<string[]>(['DIGIPOS', 'DIGISTOCK', 'CASHDIGI']);

  const toggleModule = (code: string) => {
    if (subscribedModules.includes(code)) {
      setSubscribedModules(subscribedModules.filter((m) => m !== code));
    } else {
      setSubscribedModules([...subscribedModules, code]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#FF6B00]" />
          DigitaSuite Module Store (Mode Demo Interaktif)
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Uji coba aktivasi dan nonaktifkan modul secara dinamis untuk melihat dampaknya pada akses tim.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { code: 'DIGIPOS', name: 'DigiPoS (Kasir WA)', icon: ShoppingBag, desc: 'Sistem Kasir cloud dengan WhatsApp Receipt.' },
          { code: 'DIGISTOCK', name: 'DigiStock (Inventory)', icon: Warehouse, desc: 'Stok multi-cabang & AI Demand Forecasting.' },
          { code: 'CASHDIGI', name: 'CashDigi (Keuangan)', icon: Wallet, desc: 'Bot pencatatan keuangan & AI OCR Nota.' },
        ].map((mod) => {
          const isSub = subscribedModules.includes(mod.code);
          const Icon = mod.icon;

          return (
            <div
              key={mod.code}
              className={`p-6 rounded-2xl border transition-all space-y-4 ${
                isSub
                  ? 'bg-white dark:bg-slate-900 border-[#0093E5] shadow-md'
                  : 'bg-slate-100 dark:bg-slate-950 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-bold text-slate-500">Rp 299.000 / bln</span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">{mod.name}</h3>
              <p className="text-xs text-slate-500">{mod.desc}</p>
              <button
                onClick={() => toggleModule(mod.code)}
                className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${
                  isSub
                    ? 'bg-emerald-500 text-white shadow-sm flex items-center justify-center gap-1'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isSub ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Subskripsi Aktif (Klik Nonaktifkan)
                  </>
                ) : (
                  'Aktifkan Subskripsi Demo'
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
