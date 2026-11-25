'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Gift,
  Sparkles,
  LayoutDashboard,
  CreditCard,
  Coins,
  Users,
  Share2,
  MessageCircle,
} from 'lucide-react';

export default function ReferralComingSoonPage() {
  const router = useRouter();

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Program Referral & Kemitraan"
        description="Dapatkan komisi dan reward pasif dari setiap rekan usaha yang bergabung bersama DigitaSuite."
      />

      {/* Main Hero Card */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-slate-900/5 to-emerald-500/10 dark:from-amber-950/20 dark:via-slate-900/40 dark:to-emerald-950/20 p-8 sm:p-12 text-center backdrop-blur-sm shadow-sm">
        {/* Decorative background glow circles */}
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-6">
          {/* Badge & Icon */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-400 dark:from-amber-600 dark:to-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/25 ring-8 ring-amber-500/10">
              <Gift className="w-10 h-10" />
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Segera Hadir • Coming Soon</span>
            </div>
          </div>

          {/* Main Headline */}
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Program Kemitraan & Referral Segera Hadir!
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Kami sedang menyempurnakan sistem referral dan reward komisi terbaik untuk Anda. Untuk saat ini,{' '}
              <strong className="text-slate-900 dark:text-white font-semibold">
                silakan menikmati fitur dan modul yang tersedia untuk kebutuhan bisnis Anda
              </strong>
              .
            </p>
          </div>

          {/* Action CTAs */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="primary"
              className="px-6 py-2.5 font-bold flex items-center gap-2 shadow-md shadow-sky-500/20"
              onClick={() => router.push('/dashboard')}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Jelajahi Beranda Dashboard</span>
            </Button>
            <Button
              variant="outline"
              className="px-6 py-2.5 font-semibold flex items-center gap-2"
              onClick={() => router.push('/subscriptions')}
            >
              <CreditCard className="w-4 h-4 text-slate-500" />
              <span>Kelola Paket & Modul Usaha</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Feature Sneak Peek Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Apa yang Sedang Kami Siapkan?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Berikut bocoran fitur menguntungkan yang akan segera dapat Anda nikmati di program referral DigitaSuite:
            </p>
          </div>
          <Badge variant="neutral" size="sm">
            Roadmap 2026
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 border-slate-200 dark:border-slate-800 hover:border-amber-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
              <Coins className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
              Komisi Pasif Berkelanjutan
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Dapatkan bagi hasil komisi otomatis dari setiap pembayaran tagihan subskripsi rekan bisnis yang Anda ajak bergabung.
            </p>
          </Card>

          <Card className="p-5 border-slate-200 dark:border-slate-800 hover:border-emerald-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
              <Share2 className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
              Kode & Tautan Unik Toko
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Sebarkan tautan pendaftaran khusus toko Anda dengan mudah ke WhatsApp, rekan pengusaha, komunitas UMKM, dan media sosial.
            </p>
          </Card>

          <Card className="p-5 border-slate-200 dark:border-slate-800 hover:border-sky-500/30 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center mb-3">
              <CreditCard className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
              Pencairan & Potongan Instan
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Saldo komisi dapat dicairkan langsung ke rekening bank atau digunakan sebagai potongan tagihan perpanjangan paket usaha Anda.
            </p>
          </Card>
        </div>
      </div>

      {/* Support / Partner Contact */}
      <Card className="p-5 sm:p-6 bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0093E5]/10 text-[#0093E5] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                Ingin Menjadi Mitra Strategis Bisnis Lebih Awal?
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Jika Anda memiliki jaringan waralaba, komunitas, atau ingin kerja sama kemitraan khusus, silakan hubungi tim kami.
              </p>
            </div>
          </div>
          <a
            href="https://wa.me/6281234567890?text=Halo%20DigitaSuite,%20saya%20tertarik%20dengan%20program%20kemitraan%20dan%20referral"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-emerald-500" />
            <span>Hubungi WhatsApp Kemitraan</span>
          </a>
        </div>
      </Card>
    </div>
  );
}
