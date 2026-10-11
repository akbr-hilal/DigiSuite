'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  BellRing,
  RefreshCw,
  Clock,
  ShieldAlert,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { maintenanceApi, MaintenanceConfig } from '@/services/api/maintenance-api';
import { Button } from '@/components/ui/button';

export function MaintenanceBanner() {
  const pathname = usePathname();
  const [config, setConfig] = useState<MaintenanceConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchStatus = async () => {
    try {
      const data = await maintenanceApi.getStatus();
      setConfig(data);
    } catch (err) {
      // Ignore network errors on background poll
    }
  };

  useEffect(() => {
    fetchStatus();
    // Poll every 45 seconds to update maintenance status automatically
    const interval = setInterval(fetchStatus, 45000);
    return () => clearInterval(interval);
  }, []);

  // 🛡️ CRITICAL BYPASS: Never lock or disturb internal SuperAdmin pages
  if (pathname?.startsWith('/internal')) {
    return null;
  }

  if (!config || !config.isActive) {
    return null;
  }

  // =========================================================================
  // LEVEL 3: HARD LOCKDOWN (Full-Screen Emergency Maintenance Overlay)
  // =========================================================================
  if (config.mode === 'HARD_LOCKDOWN') {
    return (
      <div className="fixed inset-0 z-[9999] bg-slate-950 flex flex-col items-center justify-center p-6 text-white overflow-y-auto">
        {/* Ambient Glow Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-rose-600/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="relative max-w-lg w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-6 backdrop-blur-xl">
          {/* Logo Brand DigitaSuite */}
          <div className="flex items-center justify-center gap-2">
            <span className="font-black text-2xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-[#0093E5] bg-clip-text text-transparent">
              DigitaSuite
            </span>
            <span className="text-[10px] bg-rose-500/20 text-rose-400 font-bold px-2 py-0.5 rounded border border-rose-500/30">
              MAINTENANCE
            </span>
          </div>

          {/* Animated Maintenance Icon */}
          <div className="w-20 h-20 mx-auto rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shadow-lg shadow-rose-500/5">
            <ShieldAlert className="w-10 h-10 text-rose-500 animate-pulse" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-black text-white">
              {config.title || 'Sistem Sedang Dalam Pemeliharaan Berkala'}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {config.message ||
                'Kami sedang melakukan peningkatan performa infrastruktur server untuk kenyamanan & keamanan transaksi Anda.'}
            </p>
          </div>

          {/* Estimated Completion Box */}
          {config.estimatedEndTime && (
            <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-center gap-2 text-xs text-amber-400 font-mono font-bold">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Estimasi Selesai: {config.estimatedEndTime}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              isLoading={isLoading}
              leftIcon={<RefreshCw className="w-4 h-4" />}
              onClick={async () => {
                setIsLoading(true);
                await fetchStatus();
                setIsLoading(false);
              }}
            >
              Cek Status Server
            </Button>

            <a
              href="https://wa.me/6288975077146?text=Halo%20Admin%20DigitaSuite,%20saya%20ingin%20menanyakan%20status%20pemeliharaan%20sistem"
              target="_blank"
              rel="noreferrer"
            >
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<MessageCircle className="w-4 h-4" />}
              >
                Hubungi Support WA
              </Button>
            </a>
          </div>

          <p className="text-[10px] text-slate-500">
            DigitaSuite Core Engine &bull; PT DigitaLink Global Integration Innovation
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: GRACEFUL LOCKDOWN (Urgent Shift Closing Alert Banner)
  // =========================================================================
  if (config.mode === 'GRACEFUL') {
    return (
      <div className="sticky top-0 z-40 w-full bg-gradient-to-r from-rose-600 via-amber-600 to-rose-700 text-white px-4 py-2.5 shadow-md flex items-center justify-between text-xs transition-all">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <span className="p-1.5 rounded-lg bg-white/20 shrink-0">
            <AlertTriangle className="w-4 h-4 text-white animate-bounce" />
          </span>
          <div className="truncate">
            <strong className="font-bold mr-1.5">
              [PERSIAPAN PEMELIHARAAN SISTEM] {config.title}:
            </strong>
            <span className="text-white/90">
              {config.message} Harap segera selesaikan transaksi kasir & tutup shift aktif.
            </span>
          </div>
        </div>

        {config.estimatedEndTime && (
          <div className="hidden md:flex items-center gap-1.5 bg-black/20 px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold shrink-0 ml-3">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>Target: {config.estimatedEndTime}</span>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 1: BANNER ONLY (Non-Intrusive Announcement Banner)
  // =========================================================================
  return (
    <div className="sticky top-0 z-40 w-full bg-gradient-to-r from-[#00507C] via-[#006A9E] to-[#0093E5] text-white px-4 py-2 shadow-sm flex items-center justify-between text-xs transition-all">
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <span className="p-1 rounded-md bg-white/20 shrink-0">
          <BellRing className="w-3.5 h-3.5 text-amber-300" />
        </span>
        <div className="truncate">
          <strong className="font-bold mr-1.5">{config.title}:</strong>
          <span className="text-white/90">{config.message}</span>
          <span className="ml-2 text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-medium">
            Kasir & Penjualan Normal
          </span>
        </div>
      </div>

      {config.estimatedEndTime && (
        <div className="hidden sm:flex items-center gap-1 bg-black/20 px-2 py-0.5 rounded font-mono text-[11px] font-bold shrink-0 ml-3">
          <Clock className="w-3.5 h-3.5 text-amber-300" />
          <span>{config.estimatedEndTime}</span>
        </div>
      )}
    </div>
  );
}
