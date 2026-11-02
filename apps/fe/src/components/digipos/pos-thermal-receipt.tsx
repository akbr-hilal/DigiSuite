'use client';

import React, { useState, useRef } from 'react';
import { PosOrder } from '@/services/api/digipos-api';
import { Button } from '@/components/ui/button';
import { Printer, X, Check, FileText, Info } from 'lucide-react';

interface PosThermalReceiptProps {
  order: PosOrder;
  tenantName?: string;
  outletName?: string;
  outletAddress?: string;
  outletPhone?: string;
  onClose?: () => void;
}

export function PosThermalReceipt({
  order,
  tenantName = 'Kopi Kenangan',
  outletName = 'Cabang Utama',
  outletAddress = 'Jl. Jenderal Sudirman No. 10',
  outletPhone = '0812-3456-7890',
  onClose,
}: PosThermalReceiptProps) {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>('58mm');
  const receiptRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  const is58 = paperWidth === '58mm';

  return (
    <div className="space-y-3">
      {/* Paper Width Selector & Print Actions Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-xs no-print">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-slate-600 dark:text-slate-400 text-[11px]">Kertas:</span>
          <button
            type="button"
            onClick={() => setPaperWidth('58mm')}
            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] transition-all cursor-pointer ${
              is58
                ? 'bg-[#0093E5] text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
            }`}
          >
            58 mm
          </button>
          <button
            type="button"
            onClick={() => setPaperWidth('80mm')}
            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] transition-all cursor-pointer ${
              !is58
                ? 'bg-[#0093E5] text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
            }`}
          >
            80 mm
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="gradient-tenant"
            size="sm"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={handlePrint}
            className="text-xs font-bold"
          >
            Cetak Struk (ESC/POS)
          </Button>
          {onClose && (
            <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
              Tutup
            </Button>
          )}
        </div>
      </div>

      {/* Print Styling CSS Injection */}
      <style jsx global>{`
        @media print {
          @page {
            size: auto;
            margin: 0mm;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden;
          }
          .no-print, .no-print * {
            display: none !important;
          }
          #pos-thermal-printable,
          #pos-thermal-printable * {
            visibility: visible;
          }
          #pos-thermal-printable {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${is58 ? '58mm' : '80mm'} !important;
            max-width: ${is58 ? '58mm' : '80mm'} !important;
            margin: 0 !important;
            padding: 2mm 2mm 6mm 2mm !important;
            background-color: #ffffff !important;
            color: #000000 !important;
            font-family: 'Courier New', Courier, monospace !important;
            font-size: ${is58 ? '11px' : '13px'} !important;
            font-weight: 600 !important;
            line-height: 1.3 !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      {/* Preview Container Wrapper with neutral backdrop */}
      <div className="w-full bg-slate-100 dark:bg-slate-950/90 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800 shadow-inner max-h-[50vh] sm:max-h-[54vh] overflow-y-auto">
        <div className="w-full min-h-full flex items-start justify-center">
          {/* Printable Thermal Paper Roll Container */}
          <div
            id="pos-thermal-printable"
            ref={receiptRef}
            style={{
              width: is58 ? '280px' : '360px',
              maxWidth: '100%',
              backgroundColor: '#ffffff',
              color: '#0f172a',
            }}
            className="bg-white text-slate-900 font-mono text-[10.5px] p-4 pb-6 shadow-xl border border-slate-300 rounded-md space-y-2 shrink-0 transition-all flex flex-col justify-start"
          >
            {/* Header Toko / Tenant */}
            <div className="text-center space-y-0.5">
              <h2 className="font-black text-sm sm:text-base tracking-wider uppercase text-slate-900 leading-tight">
                {tenantName}
              </h2>
              <p className="text-[10px] font-bold text-slate-800">{outletName}</p>
              {outletAddress && <p className="text-[9px] text-slate-600 leading-tight">{outletAddress}</p>}
              {outletPhone && <p className="text-[9px] text-slate-600">Telp/WA: {outletPhone}</p>}
            </div>

            <div className="border-t border-dashed border-slate-400 my-1" />

            {/* Metadata Transaksi */}
            <div className="text-[10px] space-y-0.5 text-slate-800">
              <div className="flex justify-between">
                <span>No. Struk:</span>
                <span className="font-bold">{order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal:</span>
                <span>{new Date(order.createdAt).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir:</span>
                <span>{order.createdByName || order.cashierName || 'Kasir'}</span>
              </div>
              <div className="flex justify-between">
                <span>Pelanggan:</span>
                <span>{order.customerName || 'Pelanggan Umum'}</span>
              </div>
              <div className="flex justify-between">
                <span>Tipe Pesanan:</span>
                <span className="font-bold">
                  {order.orderType === 'DINE_IN'
                    ? `DINE IN ${order.tableName ? `(${order.tableName})` : ''}`
                    : order.orderType === 'TAKEAWAY'
                    ? 'TAKEAWAY (BUNGKUS)'
                    : 'DELIVERY'}
                </span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-400 my-1" />

            {/* Rincian Item Belanjaan */}
            <div className="space-y-1.5 text-[10px]">
              {order.items && order.items.length > 0 ? (
                order.items.map((item, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <div className="flex justify-between items-start font-bold text-slate-900">
                      <span className="flex-1 pr-2 leading-tight">
                        {idx + 1}. {item.productName}
                      </span>
                      <span className="whitespace-nowrap">
                        Rp {Number(item.subtotal || 0).toLocaleString('id-ID')}
                      </span>
                    </div>

                    <div className="flex justify-between text-[9px] text-slate-600 pl-3">
                      <span>
                        {item.quantity} x Rp {Number(item.price || 0).toLocaleString('id-ID')}
                      </span>
                      {item.sku && <span className="text-[8px] text-slate-400">SKU: {item.sku}</span>}
                    </div>

                    {/* Modifiers / Variants */}
                    {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                      <div className="pl-3 space-y-0.5 text-[8.5px] text-slate-600">
                        {item.selectedModifiers.map((mod, mIdx) => (
                          <div key={mIdx} className="flex justify-between">
                            <span>+ {mod.name}</span>
                            {Number(mod.priceDelta || 0) > 0 && (
                              <span>(+Rp {Number(mod.priceDelta).toLocaleString('id-ID')})</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Item Notes */}
                    {item.notes && (
                      <div className="pl-3 text-[8.5px] text-slate-500 italic">
                        * Catatan: {item.notes}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center italic text-slate-400 py-1">Item tidak tersedia</div>
              )}
            </div>

            <div className="border-t border-dashed border-slate-400 my-1" />

            {/* Rincian Finansial */}
            <div className="text-[10px] space-y-0.5 text-slate-800">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>Rp {Number(order.subtotal || 0).toLocaleString('id-ID')}</span>
              </div>

              {Number(order.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>Diskon Toko:</span>
                  <span>- Rp {Number(order.discountAmount).toLocaleString('id-ID')}</span>
                </div>
              )}

              {Number(order.serviceChargeAmount || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>Service Charge:</span>
                  <span>+ Rp {Number(order.serviceChargeAmount).toLocaleString('id-ID')}</span>
                </div>
              )}

              {Number(order.taxAmount || 0) > 0 && (
                <div className="flex justify-between text-slate-700">
                  <span>Pajak (PPN/PB1):</span>
                  <span>+ Rp {Number(order.taxAmount).toLocaleString('id-ID')}</span>
                </div>
              )}

              <div className="flex justify-between pt-1 border-t border-dashed border-slate-400 font-black text-xs text-slate-900">
                <span>TOTAL TAGIHAN:</span>
                <span>Rp {Number(order.totalAmount || 0).toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-400 my-1" />

            {/* Rincian Pembayaran */}
            <div className="text-[10px] space-y-0.5 text-slate-800">
              <div className="flex justify-between font-bold text-slate-900">
                <span>Metode Pembayaran:</span>
                <span>
                  {order.paymentMethod === 'SPLIT'
                    ? 'SPLIT PAYMENT'
                    : order.paymentMethod === 'CASH'
                    ? 'TUNAI (CASH)'
                    : order.paymentMethod === 'DEBT'
                    ? 'KASBON (PIUTANG)'
                    : order.paymentMethod}
                </span>
              </div>

              {/* Split Payments Breakdown */}
              {order.paymentMethod === 'SPLIT' && order.splitPayments && (
                (() => {
                  const validSplits = order.splitPayments.filter((sp) => Number(sp.amount || 0) > 0);
                  if (validSplits.length === 0) return null;
                  return (
                    <div className="pl-2 space-y-0.5 text-[9px] text-slate-700">
                      {validSplits.map((sp, sIdx) => (
                        <div key={sIdx} className="flex justify-between">
                          <span>• {sp.method === 'CASH' ? 'TUNAI' : sp.method}:</span>
                          <span className="font-semibold">Rp {Number(sp.amount || 0).toLocaleString('id-ID')}</span>
                        </div>
                      ))}
                    </div>
                  );
                })()
              )}

              {order.paymentMethod === 'CASH' && (
                <>
                  <div className="flex justify-between">
                    <span>Uang Diterima:</span>
                    <span>Rp {Number(order.cashAmount || 0).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Kembalian:</span>
                    <span>Rp {Number(order.changeAmount || 0).toLocaleString('id-ID')}</span>
                  </div>
                </>
              )}
            </div>

            <div className="border-t border-dashed border-slate-400 my-1.5" />

            {/* Footer Struk Kasir - 100% di dalam latar belakang putih kertas */}
            <div className="text-center space-y-1 text-[9px] text-slate-600 pt-0.5 pb-1">
              <p className="font-bold uppercase tracking-wider text-slate-900">
                *** TERIMA KASIH ATAS KUNJUNGAN ANDA ***
              </p>
              <p className="text-[8px] leading-tight text-slate-500 max-w-[90%] mx-auto">
                Barang yang sudah dibeli tidak dapat ditukar / dikembalikan kecuali ada perjanjian.
              </p>
              <div className="border-t border-dashed border-slate-300 my-1" />
              <p className="text-[7.5px] font-mono text-slate-400 tracking-wider uppercase">
                DIGITASUITE CLOUD POS • POWERED BY DIGITALINK
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



