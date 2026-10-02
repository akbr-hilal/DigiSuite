'use client';

import React from 'react';
import { Card } from './card';

export interface StatCardProps {
  title?: string;
  label?: string;
  value: React.ReactNode;
  subtext?: string;
  icon: any; // Accepts LucideIcon component OR React.ReactNode element
  iconBgColor?: string;
  iconTextColor?: string;
  trend?: {
    value: string;
    isUp: boolean;
  } | string;
  change?: number;
  changeType?: 'increase' | 'decrease';
  isPositive?: boolean;
  className?: string;
}

export function StatCard({
  title,
  label,
  value,
  subtext,
  icon,
  iconBgColor = 'bg-[#0093E5]/10 border-[#0093E5]/20',
  iconTextColor = 'text-[#0093E5]',
  trend,
  change,
  changeType = 'increase',
  isPositive = true,
  className = '',
}: StatCardProps) {
  const displayTitle = title || label || '';

  // Render icon safely whether it's a LucideIcon component or a React Element (<Icon />)
  const renderIcon = () => {
    if (React.isValidElement(icon)) {
      return icon;
    }
    if (typeof icon === 'function' || typeof icon === 'object') {
      const IconComponent = icon as any;
      return <IconComponent className="w-4 h-4" />;
    }
    return icon;
  };

  const isTrendUp = typeof trend === 'object' ? trend.isUp : isPositive;
  const trendLabel = typeof trend === 'object' ? trend.value : trend;

  return (
    <Card className={`p-3 sm:p-5 space-y-1.5 sm:space-y-3 relative overflow-hidden w-full min-w-0 ${className}`}>
      <div className="flex items-center justify-between gap-1 min-w-0">
        <span className="text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 truncate min-w-0 flex-1">{displayTitle}</span>
        <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconBgColor} ${iconTextColor}`}>
          {renderIcon()}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-1 flex-wrap min-w-0">
        <h3 className="text-xs sm:text-lg lg:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate min-w-0 flex-1">{value}</h3>
        {(trendLabel || change !== undefined) && (
          <span
            className={`text-[9px] sm:text-[10px] font-mono font-bold flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
              isTrendUp
                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
            }`}
          >
            {change !== undefined && `${changeType === 'increase' ? '+' : '-'}${change}% `}
            {trendLabel}
          </span>
        )}
      </div>

      {subtext && <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium truncate">{subtext}</p>}
    </Card>
  );
}
