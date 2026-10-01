'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
  LayoutDashboard,
  ShoppingBag,
  Warehouse,
  Wallet,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export default function DemoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const demoNavItems = [
    { href: '/demo/dashboard', label: 'Overview Demo', icon: LayoutDashboard },
    { href: '/demo/subscriptions', label: 'DigitaSuite Store Demo', icon: Sparkles },
    { href: '/demo/digipos', label: 'DigiPoS (Kasir WA)', icon: ShoppingBag },
    { href: '/demo/digistock', label: 'DigiStock (Inventory)', icon: Warehouse },
    { href: '/demo/cashdigi', label: 'CashDigi (Keuangan)', icon: Wallet },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Demo Sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between h-screen sticky top-0 shadow-sm">
        <div>
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <Link href="/demo/dashboard" className="flex items-center space-x-2">
              <Image
                src="/logo/logo-digisuite.png"
                alt="DigitaSuite Logo"
                width={120}
                height={36}
                className="h-7 w-auto object-contain"
                priority
              />
              <span className="font-extrabold text-[10px] bg-amber-500/10 text-amber-600 border border-amber-500/20 px-1.5 py-0.5 rounded font-mono">
                DEMO
              </span>
            </Link>
          </div>

          <nav className="p-4 space-y-1">
            <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
              Interactive Demo Portal
            </p>

            {demoNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white shadow-md font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-[#0093E5]'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-amber-500/5">
          <Link
            href="/register"
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#FF9446] text-white font-bold text-xs hover:from-[#e05e00] hover:to-[#e88339] transition-all flex items-center justify-center gap-1.5 shadow-md"
          >
            Daftar Akun Real <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="bg-gradient-to-r from-amber-500 via-[#FF6B00] to-[#0093E5] text-slate-950 px-6 py-2 flex items-center justify-between text-xs font-bold shadow-inner">
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-white animate-pulse" />
            MODE DEMO INTERAKTIF — Anda sedang mencoba antarmuka DigitaSuite tanpa perlu registrasi.
          </span>
          <Link href="/register" className="underline hover:text-white">
            Daftar Sekarang
          </Link>
        </div>

        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/80 backdrop-blur px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
              Demo Tenant: PT Kopi Nusantara (Interactive Mode)
            </span>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link
              href="/internal/dashboard"
              className="text-xs text-rose-500 font-bold border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 rounded-lg hover:bg-rose-500/20"
            >
              SuperAdmin Internal
            </Link>
          </div>
        </header>

        <main className="p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
