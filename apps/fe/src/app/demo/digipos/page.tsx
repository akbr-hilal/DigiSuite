'use client';

import { ShoppingBag, Printer, Send, CheckCircle2, QrCode } from 'lucide-react';
import { useState } from 'react';

export default function DemoDigiPos() {
  const [customerName, setCustomerName] = useState('Budi Setiawan');
  const [customerPhone, setCustomerPhone] = useState('081299887766');
  const [cartItems, setCartItems] = useState([
    { id: '1', name: 'Kopi Susu Gula Aren', price: 22000, qty: 2 },
    { id: '2', name: 'Croissant Coklat', price: 28000, qty: 1 },
  ]);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  const total = cartItems.reduce((acc, item) => acc + item.price * item.qty, 0);

  const handleCheckout = () => {
    setCheckoutSuccess(true);
    setTimeout(() => setCheckoutSuccess(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[#0093E5]" />
            DigiPoS Terminal Kasir (Mode Demo)
          </h1>
          <p className="text-xs text-slate-500">Terminal transaksi kasir cloud & pengiriman struk digital via WhatsApp.</p>
        </div>
        <span className="text-xs bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3 py-1 rounded-full font-bold">
          Modul Entitlement: GRANTED
        </span>
      </div>

      {checkoutSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold space-y-1">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" /> Transaksi Berhasil Diproses!
          </div>
          <p className="text-[11px] opacity-90 font-normal">
            ✅ Struk digital dikirim ke WA <strong>{customerPhone}</strong>.<br />
            ⚡ Event <code className="bg-emerald-500/20 px-1 rounded">order.completed</code> dikirim ke DigiStock (Potong Stok) & CashDigi (Catat Pemasukan).
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Menu Items Catalog */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xs font-bold uppercase text-slate-400">Katalog Produk Menu</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[
              { id: '1', name: 'Kopi Susu Gula Aren', price: 22000 },
              { id: '2', name: 'Croissant Coklat', price: 28000 },
              { id: '3', name: 'Americano Ice', price: 18000 },
              { id: '4', name: 'Matcha Latte Ice', price: 25000 },
              { id: '5', name: 'Toast Smoked Beef', price: 32000 },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  const existing = cartItems.find((i) => i.id === item.id);
                  if (existing) {
                    setCartItems(cartItems.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)));
                  } else {
                    setCartItems([...cartItems, { ...item, qty: 1 }]);
                  }
                }}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left hover:border-[#0093E5] transition-all space-y-2"
              >
                <p className="font-bold text-xs text-slate-900 dark:text-white">{item.name}</p>
                <p className="text-xs text-[#0093E5] font-extrabold">Rp {item.price.toLocaleString('id-ID')}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Cart & Checkout Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white border-b pb-3 border-slate-200 dark:border-slate-800">
            Keranjang Pelanggan
          </h3>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500">Nama Pelanggan</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500">No. WhatsApp Pelanggan</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-2 border-t pt-3 border-slate-200 dark:border-slate-800 text-xs">
            {cartItems.map((item) => (
              <div key={item.id} className="flex justify-between items-center">
                <span>
                  {item.name} x{item.qty}
                </span>
                <span className="font-bold">Rp {(item.price * item.qty).toLocaleString('id-ID')}</span>
              </div>
            ))}
            <div className="border-t pt-2 flex justify-between text-sm font-black text-slate-900 dark:text-white">
              <span>Total Bayar</span>
              <span className="text-[#0093E5]">Rp {total.toLocaleString('id-ID')}</span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white font-extrabold text-xs shadow-md hover:from-[#003d5e] hover:to-[#007cbd] transition-all flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" /> Process Checkout & Send WA Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
