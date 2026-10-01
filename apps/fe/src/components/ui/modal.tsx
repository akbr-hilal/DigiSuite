'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { clsx, type ClassValue } from 'clsx';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: string;
  badge?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  maxWidth?: string;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEsc?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<string, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
  '2xl': 'max-w-4xl',
  full: 'max-w-5xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  size = 'lg',
  maxWidth,
  showCloseButton = true,
  closeOnBackdropClick = false,
  closeOnEsc = false,
  children,
  footer,
  className = '',
}: ModalProps) {
  const isBackdropMouseDownRef = React.useRef(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEsc && e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose, closeOnEsc]);

  if (!isOpen) return null;

  const maxWidthClass = maxWidth || SIZE_CLASSES[size] || 'max-w-lg';

  return (
    <div
      className="fixed top-0 left-0 right-0 bottom-0 !mt-0 w-full h-full min-h-screen z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto transition-all animate-fadeIn"
      onMouseDown={(e) => {
        isBackdropMouseDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (
          closeOnBackdropClick &&
          e.target === e.currentTarget &&
          isBackdropMouseDownRef.current
        ) {
          onClose();
        }
        isBackdropMouseDownRef.current = false;
      }}
    >
      <div
        className={cn(
          'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 w-full text-slate-900 dark:text-white shadow-2xl space-y-4 sm:space-y-6 max-h-[92vh] sm:max-h-[90vh] flex flex-col justify-between transition-all transform animate-scaleUp',
          maxWidthClass,
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-0.5">
              {badge && <div className="mb-1">{badge}</div>}
              {title && (
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  {title}
                </h3>
              )}
              {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>

            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Tutup Modal"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Modal Body */}
        <div className="overflow-y-auto pr-1 flex-1 space-y-4">{children}</div>

        {/* Modal Footer */}
        {footer && <div className="pt-3 border-t border-slate-200 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  );
}
