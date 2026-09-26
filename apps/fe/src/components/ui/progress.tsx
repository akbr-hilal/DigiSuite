'use client';

import * as React from 'react';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
}

export function Progress({
  value = 0,
  max = 100,
  variant = 'primary',
  className = '',
  ...props
}: ProgressProps) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const variantClasses = {
    primary: 'bg-gradient-to-r from-[#00507C] to-[#0093E5]',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
  };

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`relative h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 ${className}`}
      {...props}
    >
      <div
        className={`h-full transition-all duration-300 ease-in-out ${variantClasses[variant]}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
