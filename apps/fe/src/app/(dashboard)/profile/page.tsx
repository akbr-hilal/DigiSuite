'use client';

import { useState, useEffect } from 'react';
import { User, Mail, Phone, Lock, Save, CheckCircle2, Shield, KeyRound, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { PasswordValidationIndicator, isPasswordValidBestPractice } from '@/components/ui/password-validation-indicator';
import { profileApi } from '@/services/api/profile-api';
import { toast } from 'react-toastify';

export default function TenantProfilePage() {
  const { user, setUser } = useAuthStore();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const isPasswordProvided = password.length > 0;
  const isPasswordValid = isPasswordProvided ? isPasswordValidBestPractice(password, confirmPassword) : true;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (isPasswordProvided && !isPasswordValid) {
      const msg = 'Harap pastikan aturan password & konfirmasi password sudah sesuai.';
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    setIsLoading(true);

    try {
      const data = await profileApi.updateProfile({
        name,
        email,
        phoneNumber,
        ...(password ? { password } : {}),
      });

      if (user && data.user) {
        setUser({
          ...user,
          name: data.user.name,
          email: data.user.email,
        });
      }
      setPassword('');
      setConfirmPassword('');
      toast.success('Profil & kata sandi Anda berhasil diperbarui!');
    } catch (err: any) {
      const msg = err.message || 'Gagal memperbarui profil pengguna.';
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <User className="w-6 h-6 text-[#0093E5]" />
          Pengaturan Profil Pengguna
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Kelola informasi akun profil Anda, nomor kontak WhatsApp, dan ganti password akses portal.
        </p>
      </div>

      {/* User Identity Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#00507C] via-slate-900 to-[#0093E5] text-white shadow-xl flex items-center justify-between border border-[#0093E5]/30">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#0093E5] flex items-center justify-center font-black text-xl text-white shadow-md">
            {name ? name.charAt(0) : 'U'}
          </div>
          <div>
            <h2 className="text-lg font-black">{name}</h2>
            <p className="text-xs text-slate-300 font-mono">{email}</p>
            <span className="inline-block mt-1 text-[10px] bg-[#0093E5]/20 text-[#0093E5] border border-[#0093E5]/30 px-2 py-0.5 rounded font-mono font-bold uppercase">
              {user?.role} ROLE ({user?.tenantName})
            </span>
          </div>
        </div>

        <div className="text-right space-y-1">
          <span className="text-xs font-bold text-emerald-400 flex items-center justify-end gap-1">
            <Shield className="w-4 h-4" /> Verified Tenant Account
          </span>
          <p className="text-[10px] text-slate-400">Database Akun Tersinkronisasi</p>
        </div>
      </div>

      {/* Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6 shadow-sm">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm border-b border-slate-200 dark:border-slate-800 pb-3 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#0093E5]" /> Informasi Profil Akun
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-[#0093E5]" /> Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-[#0093E5] font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#0093E5]" /> Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#0093E5]" /> Nomor WhatsApp
            </label>
            <input
              type="text"
              placeholder="081234567890"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-[#0093E5] font-mono"
            />
          </div>
        </div>

        {/* Password Update Section */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Ubah Password (Kosongkan jika tidak ingin mengubah password)
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-[#0093E5]" /> Password Baru
              </label>
              <input
                type="password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-[#0093E5] font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-emerald-500" /> Konfirmasi Password Baru
              </label>
              <input
                type="password"
                placeholder="••••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* Live Password Best Practice Indicator */}
          {isPasswordProvided && (
            <PasswordValidationIndicator
              password={password}
              confirmPassword={confirmPassword}
              showConfirmPassword={true}
            />
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={!isPasswordValid || isLoading}
            className={`px-6 py-2.5 rounded-xl text-white font-bold text-xs transition-all flex items-center gap-2 shadow-md ${
              isPasswordValid && !isLoading
                ? 'bg-gradient-to-r from-[#00507C] to-[#0093E5] hover:from-[#003d61] hover:to-[#0082cb] cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Save className="w-4 h-4" /> {isLoading ? 'Menyimpan ke Database...' : 'Simpan Perubahan Profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
