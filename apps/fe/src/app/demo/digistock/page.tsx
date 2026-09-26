'use client';

import { Warehouse, Sparkles, AlertTriangle, TrendingDown, ArrowRight } from 'lucide-react';

export default function DemoDigiStock() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Warehouse className="w-6 h-6 text-[#FF6B00]" />
            DigiStock Inventory & AI Demand (Mode Demo)
          </h1>
          <p className="text-xs text-slate-500">Pemantauan persediaan multi-gudang dan analisis AI Reorder Alert.</p>
        </div>
        <span className="text-xs bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3 py-1 rounded-full font-bold">
          Auto-Sync: ENABLED
        </span>
      </div>

      {/* AI Stock Insight Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-[#FF6B00]/10 to-amber-500/10 border border-[#FF6B00]/30 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#FF6B00]">
          <Sparkles className="w-4 h-4" /> AI Stock Forecasting Alert
        </div>
        <p className="text-xs text-slate-700 dark:text-slate-300">
          ⚠️ Stok <strong>Biji Kopi Arabica 1kg</strong> tersisa <strong>4 Bag</strong>. Berdasarkan tren penjualan DigiPoS, diprediksi habis dalam 2 hari. Segera buat Restock Purchase Order!
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
        <h3 className="font-bold text-sm text-slate-900 dark:text-white">Daftar Stok Produk Real-Time</h3>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 dark:bg-slate-950 text-slate-500 uppercase font-bold border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="p-3">SKU</th>
              <th className="p-3">Nama Produk</th>
              <th className="p-3">Gudang</th>
              <th className="p-3">Sisa Stok</th>
              <th className="p-3">Status Alert</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            <tr>
              <td className="p-3 font-mono font-bold">SKU-KOP-01</td>
              <td className="p-3 font-bold text-slate-900 dark:text-white">Biji Kopi Arabica 1kg</td>
              <td className="p-3 text-slate-500">Gudang Utama Jakarta</td>
              <td className="p-3 font-extrabold text-amber-500">4 Bag</td>
              <td className="p-3">
                <span className="text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded font-bold text-[10px]">REORDER NOW</span>
              </td>
            </tr>
            <tr>
              <td className="p-3 font-mono font-bold">SKU-CRO-02</td>
              <td className="p-3 font-bold text-slate-900 dark:text-white">Croissant Coklat Frozen</td>
              <td className="p-3 text-slate-500">Gudang Utama Jakarta</td>
              <td className="p-3 font-extrabold text-emerald-500">45 Box</td>
              <td className="p-3">
                <span className="text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded font-bold text-[10px]">SAFE</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
