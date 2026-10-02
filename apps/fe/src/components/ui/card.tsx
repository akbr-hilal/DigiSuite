'use client';

import React from 'react';

export function Card({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  const hasCustomPadding = /\bp-|\bpx-|\bpy-/.test(className);
  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4 ${
        hasCustomPadding ? '' : 'p-4 sm:p-6'
      } ${
        onClick ? 'cursor-pointer hover:border-[#0093E5] transition-all' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2 ${className}`}>{children}</h3>;
}

export function CardBody({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`space-y-3 ${className}`}>{children}</div>;
}

export { StatCard, type StatCardProps } from './stat-card';
