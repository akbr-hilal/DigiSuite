'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Lock, Mail, ArrowRight, AlertCircle, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { useInternalAuthStore } from '@/store/internal-auth-store';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/ui/turnstile-widget';
import { authApi } from '@/services/api/auth-api';

export default function InternalSuperAdminLoginPage() {
  const router = useRouter();
  const { internalUser, internalAccessToken, setInternalAuthSession } = useInternalAuthStore();
  const [email, setEmail] = useState('ceo@digitalink.id');
  const [password, setPassword] = useState('SuperAdmin_Secret_Pass_2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  // Auto-redirect if SuperAdmin session is already active
  useEffect(() => {
    if (internalUser && internalAccessToken) {
      router.replace('/internal/dashboard');
    }
  }, [internalUser, internalAccessToken, router]);

  const handleSuperAdminLogin = async (e: React.FormEvent) => {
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
        deviceInfo: 'Internal SuperAdmin Console',
      });

      if (data.user.role !== 'SUPERADMIN') {
        throw new Error('Akses Ditolak: Akun ini bukan SuperAdmin PT DigitaLink.');
      }

      // Save session in isolated SuperAdmin Redux store & localStorage
      setInternalAuthSession(data.user, data.accessToken, data.refreshToken);
      router.push('/internal/dashboard');
    } catch (err: any) {
      setErrorMessage(err.message || 'Gagal terhubung ke server auth DigiSuite.');
      setTurnstileToken('');
      turnstileRef.current?.reset();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <Image
              src="/logo/logo-digisuite.png"
              alt="DigiSuite Logo"
              width={160}
              height={45}
              className="h-10 w-auto object-contain brightness-0 invert"
              priority
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold">
            <ShieldAlert className="w-3.5 h-3.5" /> Portal Khusus Internal SuperAdmin
          </div>
          <p className="text-xs text-slate-400">
            Akses diawasi oleh Sistem Firewall PT DigitaLink. Seluruh percobaaan dipantau.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Login Card */}
        <form onSubmit={handleSuperAdminLogin} className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-rose-400" /> Email Internal SuperAdmin
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-rose-400" /> Password Akses Rahasia
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-11 py-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4 text-rose-400" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Cloudflare Turnstile CAPTCHA Integration */}
          <TurnstileWidget ref={turnstileRef} onVerify={(token) => setTurnstileToken(token)} />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0"
              />
              <span>Ingat Sesi 30 Hari</span>
            </label>
            <span className="text-[10px] text-slate-500 font-mono">Isolated Vault Session</span>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2"
          >
            {isLoading ? 'Memverifikasi Sesi SuperAdmin...' : 'Masuk Console SuperAdmin'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-[11px] text-slate-500">
          © 2026 PT DigitaLink Global Integration Innovation. Protected by AES-256 Vault & Cloudflare Turnstile.
        </div>
      </div>
    </div>
  );
}
