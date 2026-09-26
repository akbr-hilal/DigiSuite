'use client';

import React from 'react';
import { Radio } from 'lucide-react';

export interface BadgeProps {
  variant?:
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger'
    | 'info'
    | 'purple'
    | 'neutral'
    | 'live-sync';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<string, string> = {
  primary:
    'bg-[#0093E5]/10 text-[#0093E5] border-[#0093E5]/20',
  success:
    'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  warning:
    'bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20',
  danger:
    'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  info:
    'bg-[#0093E5]/10 text-[#0093E5] border-[#0093E5]/20',
  purple:
    'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  neutral:
    'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
  'live-sync':
    'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
};

const SIZE_CLASSES: Record<string, string> = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-1 text-xs',
};

export function Badge({
  variant = 'info',
  size = 'md',
  icon,
  children,
  className = '',
}: BadgeProps) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.info;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (variant === 'live-sync') {
    return (
      <span
        className={`inline-flex items-center gap-1 font-bold rounded-full border font-mono ${variantClass} ${sizeClass} ${className}`}
      >
        <Radio className="w-3 h-3 animate-ping text-emerald-500" />
        <span>{children}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 font-bold rounded-full border ${variantClass} ${sizeClass} ${className}`}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
