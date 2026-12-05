import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastPayload {
  title: string;
  message?: string;
  duration?: number;
}

interface ToastRecord extends ToastPayload {
  id: string;
  variant: ToastVariant;
}

interface ShowToastInput extends ToastPayload {
  variant?: ToastVariant;
}

interface ToastContextValue {
  showToast: (input: ShowToastInput) => string;
  success: (input: ToastPayload) => string;
  error: (input: ToastPayload) => string;
  info: (input: ToastPayload) => string;
  warning: (input: ToastPayload) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

const DEFAULT_DURATION = 3200;
const MAX_TOASTS = 5;

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const cardToneClass: Record<ToastVariant, string> = {
  success:
    'border-emerald-200 bg-emerald-50/95 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/85 dark:text-emerald-100',
  error:
    'border-red-200 bg-red-50/95 text-red-900 dark:border-red-500/40 dark:bg-red-950/85 dark:text-red-100',
  info: 'border-sky-200 bg-sky-50/95 text-sky-900 dark:border-sky-500/40 dark:bg-sky-950/85 dark:text-sky-100',
  warning:
    'border-amber-200 bg-amber-50/95 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/85 dark:text-amber-100',
};

const iconToneClass: Record<ToastVariant, string> = {
  success: 'text-emerald-600 dark:text-emerald-300',
  error: 'text-red-600 dark:text-red-300',
  info: 'text-sky-600 dark:text-sky-300',
  warning: 'text-amber-600 dark:text-amber-300',
};

const progressTrackToneClass: Record<ToastVariant, string> = {
  success: 'bg-emerald-600/20 dark:bg-emerald-300/20',
  error: 'bg-red-600/20 dark:bg-red-300/20',
  info: 'bg-sky-600/20 dark:bg-sky-300/20',
  warning: 'bg-amber-600/20 dark:bg-amber-300/20',
};

const progressFillToneClass: Record<ToastVariant, string> = {
  success: 'bg-emerald-500 dark:bg-emerald-300',
  error: 'bg-red-500 dark:bg-red-300',
  info: 'bg-sky-500 dark:bg-sky-300',
  warning: 'bg-amber-500 dark:bg-amber-300',
};

const makeToastId = () => `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const iconByVariant = (variant: ToastVariant) => {
  if (variant === 'success') return <CheckCircle2 size={18} />;
  if (variant === 'error') return <AlertCircle size={18} />;
  if (variant === 'warning') return <AlertTriangle size={18} />;
  return <Info size={18} />;
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timeoutsRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id: string, duration: number) => {
      if (duration <= 0) return;
      const timer = setTimeout(() => dismissToast(id), duration);
      timeoutsRef.current.set(id, timer);
    },
    [dismissToast],
  );

  const showToast = useCallback(
    (input: ShowToastInput) => {
      const toast: ToastRecord = {
        id: makeToastId(),
        variant: input.variant ?? 'info',
        title: input.title,
        message: input.message,
        duration: input.duration ?? DEFAULT_DURATION,
      };

      setToasts((prev) => {
        const next = [...prev, toast];
        if (next.length <= MAX_TOASTS) return next;
        const [removed, ...rest] = next;
        if (removed) {
          const timer = timeoutsRef.current.get(removed.id);
          if (timer) {
            clearTimeout(timer);
            timeoutsRef.current.delete(removed.id);
          }
        }
        return rest;
      });

      scheduleDismiss(toast.id, toast.duration ?? DEFAULT_DURATION);
      return toast.id;
    },
    [scheduleDismiss],
  );

  const clearToasts = useCallback(() => {
    timeoutsRef.current.forEach((timer) => clearTimeout(timer));
    timeoutsRef.current.clear();
    setToasts([]);
  }, []);

  const success = useCallback(
    (input: ToastPayload) => showToast({ ...input, variant: 'success' }),
    [showToast],
  );
  const error = useCallback(
    (input: ToastPayload) => showToast({ ...input, variant: 'error' }),
    [showToast],
  );
  const info = useCallback(
    (input: ToastPayload) => showToast({ ...input, variant: 'info' }),
    [showToast],
  );
  const warning = useCallback(
    (input: ToastPayload) => showToast({ ...input, variant: 'warning' }),
    [showToast],
  );

  const value = useMemo(
    () => ({
      showToast,
      success,
      error,
      info,
      warning,
      dismissToast,
      clearToasts,
    }),
    [clearToasts, dismissToast, error, info, showToast, success, warning],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed left-1/2 top-4 z-[80] grid w-[min(92vw,420px)] -translate-x-1/2 gap-2 sm:top-6"
      >
        {toasts.map((toast) => {
          const duration = toast.duration ?? DEFAULT_DURATION;
          return (
            <article
              key={toast.id}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto relative w-full overflow-hidden rounded-[14px] border p-3 shadow-app backdrop-blur ${cardToneClass[toast.variant]}`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 shrink-0 ${iconToneClass[toast.variant]}`}>
                  {iconByVariant(toast.variant)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold leading-[1.35]">{toast.title}</div>
                  {toast.message && (
                    <div className="mt-1 text-[13px] leading-[1.45] text-current/80">
                      {toast.message}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-current/70 transition hover:bg-black/10 hover:text-current dark:hover:bg-white/10"
                  aria-label={t('toast.closeNotification')}
                >
                  <X size={14} />
                </button>
              </div>

              {duration > 0 && (
                <div
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-1 ${progressTrackToneClass[toast.variant]}`}
                >
                  <span
                    className={`block h-full origin-left ${progressFillToneClass[toast.variant]}`}
                    style={{ animation: `toast-progress ${duration}ms linear forwards` }}
                  />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};
