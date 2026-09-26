'use client';

import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'destructive' | 'warning' | 'success' | 'info';
  icon?: React.ReactNode;
}

export function Alert({ variant = 'default', icon, children, className = '', ...props }: AlertProps) {
  const variantStyles = {
    default: 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100',
    destructive: 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400',
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400',
    info: 'bg-[#0093E5]/10 border-[#0093E5]/30 text-[#00507C] dark:text-[#0093E5]',
  };

  const defaultIcons = {
    default: <Info className="w-4 h-4 text-slate-500" />,
    destructive: <AlertCircle className="w-4 h-4 text-rose-500" />,
    warning: <AlertTriangle className="w-4 h-4 text-amber-500" />,
    success: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
    info: <Info className="w-4 h-4 text-[#0093E5]" />,
  };

  return (
    <div
      role="alert"
      className={`relative w-full rounded-2xl border p-4 flex gap-3 text-xs leading-relaxed font-medium ${variantStyles[variant]} ${className}`}
      {...props}
    >
      <div className="shrink-0 mt-0.5">{icon || defaultIcons[variant]}</div>
      <div className="space-y-1 flex-1">{children}</div>
    </div>
  );
}

export function AlertTitle({ children, className = '', ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h5 className={`font-bold text-sm leading-none tracking-tight text-slate-900 dark:text-white ${className}`} {...props}>
      {children}
    </h5>
  );
}

export function AlertDescription({ children, className = '', ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div className={`text-xs opacity-90 leading-relaxed ${className}`} {...props}>
      {children}
    </div>
  );
}
