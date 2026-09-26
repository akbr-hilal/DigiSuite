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
    <Card className={`p-5 space-y-3 relative overflow-hidden ${className}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{displayTitle}</span>
        <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconBgColor} ${iconTextColor}`}>
          {renderIcon()}
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{value}</h3>
        {(trendLabel || change !== undefined) && (
          <span
            className={`text-[10px] font-mono font-bold flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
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

      {subtext && <p className="text-[11px] text-slate-400 font-medium">{subtext}</p>}
    </Card>
  );
}
