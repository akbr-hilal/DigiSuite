'use client';

import { Wallet, Bot, FileSearch, Sparkles, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

export default function DemoCashDigi() {
  const [isScanning, setIsScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState<any>(null);

  const handleSimulateOcr = () => {
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      setOcrResult({
        supplierName: 'PT Sumber Kopi Indonesia',
        invoiceDate: '31 Juli 2026',
        items: [
          { name: 'Biji Kopi Arabica Gayo 5kg', qty: 10, totalIdr: 1250000 },
        ],
        totalAmountIdr: 1250000,
      });
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[#00507C] dark:text-[#0093E5]" />
            CashDigi Finance & AI OCR (Mode Demo)
          </h1>
          <p className="text-xs text-slate-500">Pencatatan keuangan otomatis & pemindaian AI Smart OCR nota supplier.</p>
        </div>
        <span className="text-xs bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3 py-1 rounded-full font-bold">
          AI OCR: READY
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Financial Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white border-b pb-3 border-slate-200 dark:border-slate-800">
            Ringkasan Kas & Pendapatan Bulan Ini
          </h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500">Total Pemasukan (DigiPoS Auto-Sync)</span>
              <span className="font-bold text-emerald-500">Rp 18.450.000</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500">Total Pengeluaran Supplier</span>
              <span className="font-bold text-rose-500">Rp 5.200.000</span>
            </div>
            <div className="border-t pt-2 border-slate-200 dark:border-slate-800 flex justify-between items-center text-sm font-black">
              <span>Laba Bersih Estimasi</span>
              <span className="text-[#0093E5]">Rp 13.250.000</span>
            </div>
          </div>
        </div>

        {/* AI OCR Nota Scanner Simulation */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-[#0093E5]" /> Simulasikan AI OCR Pemindaian Nota Supplier
          </h3>

          <button
            onClick={handleSimulateOcr}
            disabled={isScanning}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white font-bold text-xs hover:from-[#003d5e] hover:to-[#007cbd] transition-all flex items-center justify-center gap-2"
          >
            {isScanning ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" /> Memindai & Extrak Teks Nota...
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" /> Pindai Nota Contoh dengan AI OCR
              </>
            )}
          </button>

          {ocrResult && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-emerald-500">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> AI OCR Extraction Result
                </span>
                <span className="text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded font-mono">100% Match</span>
              </div>
              <p>
                <strong>Supplier:</strong> {ocrResult.supplierName}
              </p>
              <p>
                <strong>Item:</strong> {ocrResult.items[0].name} (x{ocrResult.items[0].qty})
              </p>
              <p className="font-bold text-[#0093E5]">
                Total Pengeluaran: Rp {ocrResult.totalAmountIdr.toLocaleString('id-ID')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
