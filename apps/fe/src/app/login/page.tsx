'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, Lock, ArrowRight, Building, AlertCircle, ShieldAlert, PhoneCall, Key, CheckCircle2, Sparkles, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/ui/turnstile-widget';
import { authApi } from '@/services/api/auth-api';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form-controls';

export default function TenantLoginPage() {
  const router = useRouter();
  const { user, accessToken, setAuthSession, setUser } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Staging / Demo Detection
  const [isStagingEnvironment, setIsStagingEnvironment] = useState<boolean>(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') return false;
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging' || process.env.NEXT_PUBLIC_APP_ENV === 'development') return true;
    return true;
  });

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_APP_ENV === 'production') {
      setIsStagingEnvironment(false);
      return;
    }
    if (process.env.NEXT_PUBLIC_APP_ENV === 'staging') {
      setIsStagingEnvironment(true);
      return;
    }
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isStagingHost =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('staging') ||
        hostname.includes('sandbox') ||
        hostname.includes('cloudjkt02');
      setIsStagingEnvironment(isStagingHost);
    }
  }, []);

  // Turnstile Ref for imperative reset
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  // First Time Login - Change Password Modal State
  const [isMustChangePasswordOpen, setIsMustChangePasswordOpen] = useState(false);
  const [oldPassInput, setOldPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [changePassError, setChangePassError] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);

  // Auto-redirect if user already has an active session and doesn't need to change password
  useEffect(() => {
    if (user && accessToken && !user.mustChangePassword) {
      if (user.role === 'SUPERADMIN') {
        router.replace('/internal/dashboard');
      } else {
        router.replace('/dashboard');
      }
    }
  }, [user, accessToken, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!turnstileToken) {
      setErrorMessage('Harap selesaikan verifikasi Cloudflare Turnstile CAPTCHA terlebih dahulu.');
      return;
    }

    setIsLoading(true);

    try {
      const data = await authApi.login({
        email,
        password,
        rememberMe,
        turnstileToken,
        deviceInfo: 'Chrome / Edge on Windows',
      });

      if (data.step === 'TENANT_FORM_REQUIRED') {
        router.push(`/register/tenant?ownerId=${data.user.id}`);
        return;
      }

      // Save real user session & tokens
      setAuthSession(data.user, data.accessToken, data.refreshToken);

      // Check if employee MUST change password on first-time login
      if (data.mustChangePassword || data.user?.mustChangePassword) {
        setOldPassInput(password);
        setNewPassInput('');
        setConfirmPassInput('');
        setChangePassError('');
        setIsMustChangePasswordOpen(true);
        return;
      }

      if (data.user.role === 'SUPERADMIN') {
        router.push('/internal/dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal terhubung ke server auth DigitaSuite.');
      // Auto-reset Turnstile CAPTCHA so user gets a fresh single-use token on retry
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePassError('');

    if (newPassInput.length < 8) {
      setChangePassError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    if (newPassInput !== confirmPassInput) {
      setChangePassError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsChangingPass(true);
    try {
      await authApi.changePassword({
        oldPassword: oldPassInput,
        newPassword: newPassInput,
      });

      if (user) {
        setUser({ ...user, mustChangePassword: false });
      }

      setIsMustChangePasswordOpen(false);

      if (user?.role === 'SUPERADMIN') {
        router.push('/internal/dashboard');
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setChangePassError(err.message || 'Gagal mengganti kata sandi.');
    } finally {
      setIsChangingPass(false);
    }
  };

  const isTenantInactiveError = errorMessage.toLowerCase().includes('dinonaktifkan') || errorMessage.toLowerCase().includes('nonaktif');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md space-y-6">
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
            <Building className="w-3.5 h-3.5" /> Portal Akun Tenant DigitaSuite
          </div>
          <p className="text-xs text-slate-400">
            Masuk ke portal usaha Anda untuk mengelola kasir, stok AI, dan laporan keuangan.
          </p>
        </div>

        {/* Dynamic Security & Inactive Tenant Alert Banner */}
        {errorMessage && (
          <div className={`p-4 rounded-2xl border text-xs font-bold flex flex-col gap-2 shadow-lg transition-all ${
            isTenantInactiveError
              ? 'bg-gradient-to-r from-rose-950 via-slate-900 to-amber-950 border-rose-500/50 text-rose-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}>
            <div className="flex items-start gap-2.5">
              {isTenantInactiveError ? (
                <ShieldAlert className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5 animate-pulse" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-extrabold text-sm text-white">
                  {isTenantInactiveError ? 'Akses Usaha / Tenant Dinonaktifkan' : 'Gagal Masuk Portal'}
                </p>
                <p className="leading-relaxed text-slate-300 font-normal">{errorMessage}</p>
              </div>
            </div>

            {isTenantInactiveError && (
              <div className="pt-2 border-t border-rose-500/20 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-mono">PT DigitaLink Support Center</span>
                <a
                  href="https://wa.me/6288975077146"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-all shadow-md"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Hubungi Tim DigitaLink
                </a>
              </div>
            )}
          </div>
        )}

        {/* Login Card */}
        <form onSubmit={handleLogin} className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#0093E5]" /> Email Akun Usaha
            </label>
            <input
              type="email"
              required
              placeholder="owner@usahaanda.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#0093E5]" /> Password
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

          {/* Cloudflare Turnstile CAPTCHA Integration */}
          <TurnstileWidget ref={turnstileRef} onVerify={(token) => setTurnstileToken(token)} />

          {/* 30-Day Remember Me Checkbox */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-[#0093E5] focus:ring-0"
              />
              <span>Ingat Saya (30 Hari Aktif)</span>
            </label>
            <Link href="/register" className="text-xs text-[#0093E5] font-bold hover:underline">
              Belum Punya Akun?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] text-white font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2"
          >
            {isLoading ? 'Memverifikasi Sesi Database...' : 'Masuk Portal Usaha'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Owner Access (Staging / Development Only) */}
        {isStagingEnvironment && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-slate-200 space-y-2.5 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Mode Uji Coba Staging
              </span>
              <span className="text-[10px] bg-amber-500/20 text-amber-400 font-mono px-2 py-0.5 rounded-full font-bold">
                Quick Demo
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Ingin langsung melihat antarmuka tanpa registrasi? Klik tombol di bawah untuk mengisi kredensial akun demo F&amp;B yang sudah terisi data lengkap.
            </p>
            <button
              type="button"
              onClick={() => {
                setEmail('demo.owner@digitasuite.id');
                setPassword('Demo_Owner_2026!');
                setErrorMessage('');
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-amber-200 font-bold text-xs border border-amber-500/40 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              <span>⚡ Gunakan Akun Demo (Kopi Kenangan Nusantara)</span>
            </button>
          </div>
        )}

        <div className="text-center text-[11px] text-slate-500">
          © 2026 PT DigitaLink Global Integration Innovation. Protected by AES-256 Vault & Cloudflare Turnstile.
        </div>
      </div>

      {/* Mandatory First-Time Login Password Change Modal */}
      <Modal
        isOpen={isMustChangePasswordOpen}
        onClose={() => {}} // Cannot close without changing password
        title={
          <span className="flex items-center gap-2 text-amber-500">
            <Key className="w-5 h-5 text-amber-500" />
            Wajib Ganti Kata Sandi (Login Pertama Kali)
          </span>
        }
        size="md"
      >
        <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-medium space-y-1">
            <p className="font-bold flex items-center gap-1">
              <Key className="w-4 h-4 text-amber-500" /> Keamanan Akun Pertama Kali:
            </p>
            <p className="text-[11px]">
              Akun Anda dibuat menggunakan kata sandi acak sementara. Demi keamanan, Anda <strong>wajib mengganti kata sandi</strong> sebelum diperbolehkan masuk ke dashboard portal.
            </p>
          </div>

          {changePassError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold">
              {changePassError}
            </div>
          )}

          <Input
            label="Kata Sandi Sementara / Lama"
            type="password"
            required
            value={oldPassInput}
            onChange={(e) => setOldPassInput(e.target.value)}
          />

          <Input
            label="Kata Sandi Baru (Min 8 Karakter)"
            type="password"
            required
            placeholder="••••••••••••"
            value={newPassInput}
            onChange={(e) => setNewPassInput(e.target.value)}
          />

          <Input
            label="Konfirmasi Kata Sandi Baru"
            type="password"
            required
            placeholder="••••••••••••"
            value={confirmPassInput}
            onChange={(e) => setConfirmPassInput(e.target.value)}
          />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="submit"
              variant="gradient-tenant"
              className="w-full"
              isLoading={isChangingPass}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Simpan Kata Sandi Baru & Masuk Dashboard
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
