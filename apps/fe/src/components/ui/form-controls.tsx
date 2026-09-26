'use client';

import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export function Input({ label, helperText, error, leftIcon, className = '', ...props }: InputProps) {
  return (
    <div className="space-y-1 w-full">
      {label && <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</label>}
      <div className="relative">
        {leftIcon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{leftIcon}</span>}
        <input
          className={`w-full py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5] dark:focus:border-[#0093E5] transition-all disabled:opacity-50 ${
            leftIcon ? 'pl-9 pr-4' : 'px-4'
          } ${error ? 'border-rose-500 focus:border-rose-500' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-[11px] font-bold text-rose-500">{error}</p>}
      {helperText && !error && <p className="text-[10px] text-slate-400">{helperText}</p>}
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helperText?: string;
  error?: string;
  options?: Array<{ value: string | number; label: string; disabled?: boolean }>;
  children?: React.ReactNode;
}

export function Select({ label, helperText, error, className = '', options, children, ...props }: SelectProps) {
  return (
    <div className="space-y-1 w-full">
      {label && <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</label>}
      <select
        className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5] transition-all cursor-pointer disabled:opacity-50 ${
          error ? 'border-rose-500' : ''
        } ${className}`}
        {...props}
      >
        {options
          ? options.map((opt, idx) => (
              <option key={`${opt.value}-${idx}`} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error && <p className="text-[11px] font-bold text-rose-500">{error}</p>}
      {helperText && !error && <p className="text-[10px] text-slate-400">{helperText}</p>}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
}

export function Textarea({ label, helperText, error, className = '', ...props }: TextareaProps) {
  return (
    <div className="space-y-1 w-full">
      {label && <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">{label}</label>}
      <textarea
        className={`w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5] leading-relaxed transition-all disabled:opacity-50 ${
          error ? 'border-rose-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="text-[11px] font-bold text-rose-500">{error}</p>}
      {helperText && !error && <p className="text-[10px] text-slate-400">{helperText}</p>}
    </div>
  );
}

export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: React.ReactNode;
}

export function Checkbox({ label, className = '', ...props }: CheckboxProps) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none font-medium">
      <input
        type="checkbox"
        className={`w-4 h-4 rounded border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[#0093E5] focus:ring-0 cursor-pointer ${className}`}
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
