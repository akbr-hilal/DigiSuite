'use client';

import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Search, X } from 'lucide-react';

export interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  shortcut?: string;
  className?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value,
      onChange,
      onClear,
      placeholder = 'Cari data...',
      shortcut,
      className = '',
      disabled = false,
      ...props
    },
    ref
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    const handleClear = () => {
      onChange('');
      if (onClear) onClear();
      if (inputRef.current) inputRef.current.focus();
    };

    return (
      <div className={`relative flex items-center w-full ${className}`}>
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-10 pr-9 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0093E5] focus:ring-2 focus:ring-[#0093E5]/20 font-medium transition-all shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
          {...props}
        />
        {value ? (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-all cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          shortcut && (
            <kbd className="absolute right-3 hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-bold text-slate-400 bg-slate-200/60 dark:bg-slate-800/60 rounded border border-slate-300 dark:border-slate-700 pointer-events-none">
              {shortcut}
            </kbd>
          )
        )}
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
