'use client';

import React from 'react';

export interface PageHeaderProps {
  badge?: React.ReactNode;
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  badge,
  title,
  description,
  action,
  className = '',
}: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6 ${className}`}
    >
      <div className="space-y-1">
        {badge && <div className="mb-2">{badge}</div>}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          {title}
        </h1>
        {description && (
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm max-w-3xl">
            {description}
          </p>
        )}
      </div>

      {action && <div className="flex-shrink-0 w-full sm:w-auto">{action}</div>}
    </div>
  );
}
