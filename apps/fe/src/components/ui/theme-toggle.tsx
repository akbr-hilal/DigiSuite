'use client';

import { useThemeStore } from '@/store/theme-store';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#0093E5] dark:hover:border-[#0093E5] transition-all shadow-sm flex items-center justify-center gap-1.5 text-xs font-semibold"
      title={`Beralih ke Mode ${theme === 'light' ? 'Gelap (Dark)' : 'Terang (Light)'}`}
    >
      {theme === 'light' ? (
        <>
          <Moon className="w-4 h-4 text-[#00507C]" />
          <span className="hidden sm:inline text-slate-700 font-medium">Dark Mode</span>
        </>
      ) : (
        <>
          <Sun className="w-4 h-4 text-[#FF9446]" />
          <span className="hidden sm:inline text-slate-200 font-medium">Light Mode</span>
        </>
      )}
    </button>
  );
}
