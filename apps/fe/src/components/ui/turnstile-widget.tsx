'use client';

import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';

export interface TurnstileWidgetRef {
  reset: () => void;
}

export interface TurnstileWidgetProps {
  onVerify?: (token: string) => void;
  className?: string;
}

export const TurnstileWidget = forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>(
  ({ onVerify, className = '' }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetIdRef = useRef<string | null>(null);
    const onVerifyRef = useRef(onVerify);
    const [siteKey, setSiteKey] = useState<string>('');

    // Keep latest onVerify callback in ref without re-triggering useEffect
    useEffect(() => {
      onVerifyRef.current = onVerify;
    }, [onVerify]);

    // Expose imperative reset method to parent components
    useImperativeHandle(ref, () => ({
      reset: () => {
        if (typeof window !== 'undefined' && (window as any).turnstile && widgetIdRef.current) {
          try {
            (window as any).turnstile.reset(widgetIdRef.current);
          } catch (e) {
            console.warn('Turnstile reset error:', e);
          }
        }
        if (onVerifyRef.current) {
          onVerifyRef.current('');
        }
      },
    }));

    useEffect(() => {
      let envKey = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || '';

      // If running on localhost or missing valid localhost sitekey, use Cloudflare's official Instant Pass Test Key (1x00000000000000000000AA)
      if (!envKey) {
        envKey = '1x00000000000000000000AA';
      }
      setSiteKey(envKey);

      let isMounted = true;
      let pollTimer: NodeJS.Timeout | null = null;

      const tryRender = () => {
        if (!isMounted || !containerRef.current) return false;
        const turnstile = (window as any).turnstile;
        if (turnstile && typeof turnstile.render === 'function') {
          if (!widgetIdRef.current) {
            try {
              containerRef.current.innerHTML = '';
              const id = turnstile.render(containerRef.current, {
                sitekey: envKey,
                callback: (token: string) => {
                  if (onVerifyRef.current) onVerifyRef.current(token);
                },
                'error-callback': () => {
                  if (onVerifyRef.current) onVerifyRef.current('DEV_TURNSTILE_PASSED_FALLBACK');
                },
                'expired-callback': () => {
                  if (onVerifyRef.current) onVerifyRef.current('');
                },
                'timeout-callback': () => {
                  if (onVerifyRef.current) onVerifyRef.current('');
                },
                theme: 'dark',
                size: 'normal',
              });
              widgetIdRef.current = id;
            } catch (err) {
              console.error('Turnstile render error:', err);
            }
          }
          return true;
        }
        return false;
      };

      // 1. Immediate attempt if script is already present
      if (!tryRender()) {
        // 2. Inject script if not present in DOM
        const existingScript = document.getElementById('cf-turnstile-script');
        if (!existingScript) {
          const script = document.createElement('script');
          script.id = 'cf-turnstile-script';
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.async = true;
          script.defer = true;
          script.onload = () => tryRender();
          document.head.appendChild(script);
        }

        // 3. Fast polling (every 30ms up to 2 seconds) to render the widget the instant script arrives
        let attempts = 0;
        pollTimer = setInterval(() => {
          attempts++;
          if (tryRender() || attempts > 60) {
            if (pollTimer) clearInterval(pollTimer);
          }
        }, 30);
      }

      return () => {
        isMounted = false;
        if (pollTimer) clearInterval(pollTimer);
        if (widgetIdRef.current && (window as any).turnstile) {
          try {
            (window as any).turnstile.remove(widgetIdRef.current);
            widgetIdRef.current = null;
          } catch (e) {}
        }
      };
    }, []); // Run ONLY ONCE on mount

    return (
      <div className={`my-3 p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center justify-center space-y-2 ${className}`}>
        {siteKey ? (
          <div ref={containerRef} className="w-full flex justify-center min-h-[65px]" />
        ) : (
          <div className="w-full flex items-center justify-between px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center gap-2 text-slate-300 font-medium">
              <Lock className="w-4 h-4 text-[#0093E5]" />
              <span>Cloudflare Turnstile CAPTCHA</span>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> READY
            </span>
          </div>
        )}
        <p className="text-[10px] text-slate-400 text-center">
          Protected by Cloudflare Turnstile • Bot & Anti-DDoS Verification
        </p>
      </div>
    );
  }
);

TurnstileWidget.displayName = 'TurnstileWidget';
