'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, Store, Lock, Building } from 'lucide-react';

export interface ComboboxOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

export interface SelectComboboxProps {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  isLocked?: boolean;
  className?: string;
}

export function SelectCombobox({
  options,
  value,
  onChange,
  placeholder = 'Pilih Cabang...',
  searchPlaceholder = 'Cari nama cabang / kota...',
  disabled = false,
  isLocked = false,
  className = '',
}: SelectComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  const filteredOptions = options.filter(
    (o) =>
      o.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.description && o.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled || isLocked}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs focus:outline-none cursor-pointer disabled:cursor-not-allowed ${
          isLocked
            ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 opacity-90'
            : isOpen
            ? 'bg-white dark:bg-slate-900 border-[#0093E5] ring-2 ring-[#0093E5]/20 text-slate-900 dark:text-white'
            : 'bg-slate-100 dark:bg-slate-950 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
        }`}
      >
        {selectedOption?.value === 'ALL' ? (
          <Building className="w-4 h-4 text-emerald-500 shrink-0" />
        ) : isLocked ? (
          <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        ) : (
          <Store className="w-4 h-4 text-amber-500 shrink-0" />
        )}
        <span className="text-slate-500 dark:text-slate-400 hidden md:inline">
          {selectedOption?.value === 'ALL' ? 'Mode:' : 'Cabang:'}
        </span>
        <span className={`font-extrabold truncate max-w-[85px] xs:max-w-[130px] sm:max-w-xs ${
          selectedOption?.value === 'ALL' ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#00507C] dark:text-[#0093E5]'
        }`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        {!isLocked && <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
      </button>

      {/* Popover Dropdown Window with Real-time Search */}
      {isOpen && !isLocked && (
        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 p-2 space-y-2 animate-in fade-in zoom-in-95 duration-150">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0093E5] font-medium"
            />
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
            {filteredOptions.length === 0 ? (
              <div className="py-4 text-center text-slate-400 text-xs italic">
                Tidak ada cabang ditemukan.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                const isAllOption = opt.value === 'ALL';

                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                      isSelected
                        ? isAllOption
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-[#0093E5]/10 text-[#00507C] dark:text-[#0093E5] border border-[#0093E5]/30'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isAllOption ? (
                        <Building className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-500' : 'text-emerald-600 dark:text-emerald-400'}`} />
                      ) : (
                        <Store className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#0093E5]' : 'text-slate-400'}`} />
                      )}
                      <div className="truncate">
                        <p className={`truncate ${isAllOption ? 'text-emerald-700 dark:text-emerald-300 font-extrabold' : ''}`}>
                          {opt.label}
                        </p>
                        {opt.description && (
                          <p className="text-[10px] text-slate-400 font-normal truncate">{opt.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isAllOption
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        }`}>
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && (
                        <Check className={`w-3.5 h-3.5 ${isAllOption ? 'text-emerald-500' : 'text-[#0093E5]'}`} />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
