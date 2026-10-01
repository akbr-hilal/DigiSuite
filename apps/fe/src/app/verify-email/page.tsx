'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Mail,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { authApi } from '@/services/api/auth-api';
import { useAuthStore } from '@/store/auth-store';
import { toast } from 'react-toastify';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, setAuthSession, setUser } = useAuthStore();

  const tokenParam = searchParams.get('token') || '';
  const emailParam = searchParams.get('email') || user?.email || '';

  const [email, setEmail] = useState(emailParam);
  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Resend Countdown State
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);

  // Staging / Localhost Detection
  const [isStagingOrDev, setIsStagingOrDev] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isDev =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('staging') ||
        hostname.includes('cloudjkt02');
      setIsStagingOrDev(isDev);
    }
  }, []);

  // Cooldown Timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Auto-verify if token is provided in URL
  const autoVerifyInitiated = useRef(false);
  useEffect(() => {
    if (tokenParam && !autoVerifyInitiated.current) {
      autoVerifyInitiated.current = true;
      handleVerify(tokenParam);
    }
  }, [tokenParam]);

  const handleVerify = async (tokenOrCodeToVerify?: string) => {
    const val = tokenOrCodeToVerify || code;
    if (!val || !val.trim()) {
      setErrorMessage('Harap masukkan 6-digit kode verifikasi atau klik link di email.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage('');

    try {
      const res = await authApi.verifyEmail({
        token: val.length > 10 ? val : undefined,
        code: val.length <= 10 ? val : undefined,
      });

      setIsSuccess(true);
      setSuccessMessage(res.message || 'Email Anda berhasil diverifikasi!');
      toast.success('🎉 Email Anda berhasil diverifikasi!');

      if (res.user) {
        if (res.accessToken) {
          setAuthSession(res.user, res.accessToken, res.refreshToken);
        } else if (user) {
          setUser({ ...user, ...res.user, isEmailVerified: true });
        }
      }

      // Automatically redirect to dashboard
      setTimeout(() => {
        router.push('/dashboard');
      }, 1500);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Kode verifikasi tidak valid atau telah kadaluwarsa.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    const targetEmail = email || user?.email;
    if (!targetEmail) {
      setErrorMessage('Alamat email tidak ditemukan. Harap masukkan email Anda.');
      return;
    }

    setIsResending(true);
    setErrorMessage('');

    try {
      const res = await authApi.resendVerification(targetEmail);
      toast.success(res.message || 'Tautan dan kode verifikasi baru telah dikirimkan!');
      setResendCooldown(60);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Gagal mengirim ulang email verifikasi.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  const handleBypassTesting = async () => {
    setIsVerifying(true);
    const targetEmail = email || user?.email;
    try {
      if (targetEmail) {
        const res = await authApi.verifyEmail({
          code: '999999',
          email: targetEmail,
        });
        if (res.user) {
          if (res.accessToken) {
            setAuthSession(res.user, res.accessToken, res.refreshToken);
          } else if (user) {
            setUser({ ...user, ...res.user, isEmailVerified: true });
          }
        }
      } else if (user) {
        setUser({ ...user, isEmailVerified: true });
      }
      toast.success('⚡ Mode Pengujian: Email berhasil diverifikasi!');
      router.push('/dashboard');
    } catch (e: any) {
      if (user) {
        setUser({ ...user, isEmailVerified: true });
      }
      router.push('/dashboard');
    } finally {
      setIsVerifying(false);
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
            <ShieldCheck className="w-3.5 h-3.5" /> Verifikasi Alamat Email Akun Usaha
          </div>
          <p className="text-xs text-slate-400">
            Pastikan email akun usaha Anda aktif untuk menerima bukti transaksi, laporan keuangan, dan notifikasi penting.
          </p>
        </div>

        {/* Verification Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6 shadow-2xl relative overflow-hidden">
          {isSuccess ? (
            <div className="text-center py-6 space-y-4 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border-2 border-emerald-500/30">
                <CheckCircle2 className="w-8 h-8 animate-bounce" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-black text-white">Email Berhasil Diverifikasi!</h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                  {successMessage} Mengarahkan Anda ke Dashboard usaha dalam beberapa detik...
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-lg cursor-pointer"
              >
                <span>Buka Dashboard Sekarang</span> <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Informative Step Box */}
              <div className="p-4 rounded-2xl bg-[#0093E5]/10 border border-[#0093E5]/20 text-slate-200 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0093E5]/20 text-[#0093E5] flex items-center justify-center shrink-0 mt-0.5">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-white">Tautan &amp; Kode Verifikasi Terkirim</p>
                  <p className="text-slate-400 leading-relaxed">
                    Kami telah mengirimkan email verifikasi ke alamat:
                  </p>
                  <p className="font-mono font-bold text-[#38bdf8] text-[13px] bg-slate-950/60 px-2 py-0.5 rounded border border-slate-800 inline-block">
                    {email || user?.email || 'email@usahaanda.id'}
                  </p>
                </div>
              </div>

              {/* Form Input 6-Digit OTP */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleVerify();
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#0093E5]" /> Masukkan 6-Digit Kode Verifikasi (OTP)
                    </span>
                    <span className="text-[10px] text-slate-500">Lihat Kotak Masuk / Spam</span>
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="Contoh: 849201"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9\-]/g, ''))}
                    className="w-full px-4 py-3.5 bg-slate-950 border border-slate-800 rounded-xl text-center text-lg font-mono font-black tracking-widest text-[#38bdf8] focus:outline-none focus:border-[#0093E5]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isVerifying || !code.trim()}
                  className={`w-full py-3.5 rounded-xl text-white font-extrabold text-xs transition-all shadow-xl flex items-center justify-center gap-2 ${
                    isVerifying || !code.trim()
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] cursor-pointer'
                  }`}
                >
                  {isVerifying ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin" /> Memvalidasi Kode...
                    </>
                  ) : (
                    <>
                      <span>Verifikasi Email &amp; Masuk Dashboard</span> <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Resend Action */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>Belum menerima email?</span>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isResending}
                  onClick={handleResend}
                  className="font-bold text-[#0093E5] hover:underline disabled:text-slate-600 disabled:no-underline cursor-pointer flex items-center gap-1.5"
                >
                  {isResending ? (
                    <>
                      <RotateCw className="w-3 h-3 animate-spin" /> Mengirim...
                    </>
                  ) : resendCooldown > 0 ? (
                    <span>Kirim Ulang ({resendCooldown}s)</span>
                  ) : (
                    <span>Kirim Ulang Email</span>
                  )}
                </button>
              </div>

              {/* Staging / Localhost Quick Bypass */}
              {isStagingOrDev && (
                <div className="pt-2">
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-slate-300 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-500 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Mode Pengujian (Staging / Dev)
                      </span>
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 font-mono px-2 py-0.5 rounded-full font-bold">
                        Bypass Testing
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Sedang menguji sistem tanpa akses inbox email? Klik tombol di bawah untuk langsung memverifikasi akun dan masuk ke dashboard.
                    </p>
                    <button
                      type="button"
                      onClick={handleBypassTesting}
                      className="w-full py-2 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs border border-amber-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>⚡ Lanjut Masuk Dashboard (Mode Pengujian)</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="text-center pt-2">
                <Link href="/login" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
                  ← Kembali ke Halaman Login
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="text-center text-[11px] text-slate-500">
          © 2026 PT DigitaLink Global Integration Innovation. Protected by AES-256 Vault & Cloudflare Turnstile.
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-xs text-slate-400 font-mono">
          Memuat halaman verifikasi email...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
