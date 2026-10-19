'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, Lock, User, Phone, ArrowRight, Building, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { PasswordValidationIndicator, isPasswordValidBestPractice } from '@/components/ui/password-validation-indicator';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/ui/turnstile-widget';
import { authApi } from '@/services/api/auth-api';
import { useAuthStore } from '@/store/auth-store';

export default function RegisterOwnerPage() {
  const router = useRouter();
  const { setAuthSession } = useAuthStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isFormValid = name && email && isPasswordValidBestPractice(password, confirmPassword);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isFormValid) {
      setErrorMessage('Harap pastikan semua aturan password best-practice & konfirmasi password sudah sesuai.');
      return;
    }

    if (!turnstileToken) {
      setErrorMessage('Harap selesaikan verifikasi Cloudflare Turnstile CAPTCHA terlebih dahulu.');
      return;
    }

    setIsLoading(true);

    try {
      const data = await authApi.registerOwner({
        name,
        email,
        password,
        phoneNumber,
        turnstileToken,
        provider: 'TRADITIONAL',
      });

      // Save auth session & token to Redux & localStorage
      if (data.accessToken) {
        setAuthSession(data.user, data.accessToken, data.refreshToken);
      }

      // Redirect to Email Verification first before Tenant Profile setup (Step 2 of 3)
      router.push(`/verify-email?email=${encodeURIComponent(data.user.email)}&ownerId=${data.user.id}&next=tenant_setup`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal terhubung ke server auth DigitaSuite.');
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-lg space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Image
              src="/logo/logo-digisuite.png"
              alt="DigitaSuite Logo"
              width={160}
              height={45}
              className="h-10 w-auto object-contain brightness-0 invert"
              priority
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0093E5]/10 border border-[#0093E5]/20 text-[#0093E5] text-xs font-bold">
            <Building className="w-3.5 h-3.5" /> Pendaftaran Akun Pemilik Usaha (Owner)
          </div>
          <p className="text-xs text-slate-400">
            Langkah 1 dari 3: Buat akun Owner resmi PT DigitaLink untuk mengaktifkan DigitaSuite.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Registration Card */}
        <form onSubmit={handleRegister} className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0093E5]" /> Nama Lengkap Pemilik Usaha
            </label>
            <input
              type="text"
              required
              placeholder="Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#0093E5]" /> Email Aktif (Untuk Login & Invoice)
            </label>
            <input
              type="email"
              required
              placeholder="owner@kopikenangan.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#0093E5]" /> Nomor WhatsApp Usaha
            </label>
            <input
              type="text"
              placeholder="081234567890"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#0093E5]" /> Password Akses
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" /> Konfirmasi Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                  aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Lihat konfirmasi password'}
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Live Password Best-Practice Validation Indicator */}
          <PasswordValidationIndicator
            password={password}
            confirmPassword={confirmPassword}
            showConfirmPassword={true}
          />

          {/* Cloudflare Turnstile CAPTCHA Integration */}
          <TurnstileWidget ref={turnstileRef} onVerify={(token) => setTurnstileToken(token)} />

          <button
            type="submit"
            disabled={!isFormValid || isLoading}
            className={`w-full py-3.5 rounded-xl text-white font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2 mt-4 ${
              isFormValid && !isLoading
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isLoading ? 'Mendaftarkan Akun Owner...' : 'Lanjut ke Form Profil Usaha'} <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-center pt-2 text-xs text-slate-400">
            Sudah Punya Akun?{' '}
            <Link href="/login" className="text-[#0093E5] font-bold hover:underline">
              Masuk Sekarang
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
