'use client';

import { useState, useEffect } from 'react';
import { Sparkles, CheckCircle2, Package, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';

import { subscriptionApi } from '@/services/api/subscription-api';

export function WelcomeTrialModal() {
  const { user } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [trialDays, setTrialDays] = useState<number>(14);

  useEffect(() => {
    if (user && user.role === 'OWNER') {
      const storageKey = `digitasuite_trial_modal_seen_${user.id}`;
      const hasSeen = localStorage.getItem(storageKey) || localStorage.getItem(`digisuite_trial_modal_seen_${user.id}`);
      if (!hasSeen) {
        subscriptionApi
          .getCurrentSubscription()
          .then((sub) => {
            const planDuration = (sub?.plan as any)?.durationDays;
            if (planDuration) {
              setTrialDays(Number(planDuration));
            } else if (sub?.trialEndsAt) {
              const days = Math.max(
                1,
                Math.ceil((new Date(sub.trialEndsAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
              );
              setTrialDays(days);
            }
          })
          .catch(() => { });
        setIsOpen(true);
      }
    }
  }, [user]);

  const handleDismiss = () => {
    if (user) {
      localStorage.setItem(`digitasuite_trial_modal_seen_${user.id}`, 'true');
    }
    setIsOpen(false);
  };

  if (!isOpen || !user) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleDismiss} size="md" title="">
      <div className="text-center space-y-6 pt-2 pb-2">
        {/* Header Icon Badge */}
        <div className="mx-auto w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#00507C] to-[#0093E5] flex items-center justify-center text-white shadow-lg shadow-[#0093E5]/30">
          <Sparkles className="w-8 h-8 animate-pulse" />
        </div>

        {/* Title & Description */}
        <div className="space-y-2">
          <span className="bg-amber-500/10 text-amber-500 text-[10px] font-extrabold uppercase px-3 py-1 rounded-full border border-amber-500/20 tracking-wider">
            🎉 Aktivasi Berhasil
          </span>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Selamat Datang di DigitaSuite!
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Paket <strong className="text-slate-900 dark:text-white">Free Trial {trialDays} Hari</strong> Anda telah resmi aktif untuk akun usaha <strong className="text-[#0093E5]">{user.tenantName}</strong>.
          </p>
        </div>

        {/* Active Modules Unlocked Box */}
        <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-left space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" />
              Seluruh Modul Bebas Diakses Full
            </span>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-500 font-bold px-2 py-0.5 rounded">
              {trialDays} Hari Gratis
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0093E5] shrink-0" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-[11px]">DigiPoS</p>
                <p className="text-[9px] text-slate-400">Kasir WA & Outlet</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-[11px]">DigiStock</p>
                <p className="text-[9px] text-slate-400">AI Stock Inventory</p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-[11px]">CashDigi</p>
                <p className="text-[9px] text-slate-400">Keuangan & OCR</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Button
            onClick={handleDismiss}
            variant="primary"
            className="w-full py-3 bg-gradient-to-r from-[#00507C] to-[#0093E5] text-white font-bold text-xs rounded-xl shadow-lg shadow-[#0093E5]/25 flex items-center justify-center gap-2"
          >
            <span className='flex gap-x-2'>
              Mulai Jelajahi Operasional Usaha
              <ArrowRight className="w-4 h-4" />
            </span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
