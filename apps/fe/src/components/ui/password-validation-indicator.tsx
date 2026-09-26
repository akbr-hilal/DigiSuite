'use client';

import { Check, X, ShieldAlert } from 'lucide-react';

interface PasswordValidationProps {
  password?: string;
  confirmPassword?: string;
  showConfirmPassword?: boolean;
}

export function PasswordValidationIndicator({
  password = '',
  confirmPassword = '',
  showConfirmPassword = true,
}: PasswordValidationProps) {
  if (!password && !confirmPassword) return null;

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isMatch = showConfirmPassword ? password === confirmPassword && confirmPassword.length > 0 : true;

  const rules = [
    { label: 'Minimal 8 Karakter', valid: hasMinLength },
    { label: '1 Huruf Besar (A-Z)', valid: hasUpper },
    { label: '1 Huruf Kecil (a-z)', valid: hasLower },
    { label: '1 Angka (0-9)', valid: hasNumber },
    { label: '1 Simbol Khusus (!@#$%^&*)', valid: hasSpecial },
  ];

  if (showConfirmPassword) {
    rules.push({ label: 'Password & Konfirmasi Password Cocok', valid: isMatch });
  }

  const allValid = rules.every((r) => r.valid);

  return (
    <div className="mt-2 p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs font-sans shadow-md">
      <div className="flex items-center justify-between font-bold border-b border-slate-800 pb-1.5 text-[11px]">
        <span className="text-slate-400 flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5 text-[#0093E5]" /> Standar Keamanan Password Best-Practice:
        </span>
        <span className={allValid ? 'text-emerald-400 font-extrabold' : 'text-amber-400'}>
          {allValid ? '✓ Valid & Safe' : 'Belum Memenuhi Syarat'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
        {rules.map((rule, idx) => (
          <div key={idx} className="flex items-center gap-1.5 text-[11px]">
            {rule.valid ? (
              <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 font-extrabold" />
            ) : (
              <X className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
            )}
            <span className={rule.valid ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
              {rule.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function isPasswordValidBestPractice(password: string, confirmPassword?: string): boolean {
  if (!password || password.length < 8) return false;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isMatch = confirmPassword !== undefined ? password === confirmPassword : true;

  return hasUpper && hasLower && hasNumber && hasSpecial && isMatch;
}
