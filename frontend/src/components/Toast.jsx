import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, CheckCircle2, AlertTriangle, X, ExternalLink, RotateCw } from 'lucide-react';
import { txUrl } from '../lib/contract.js';

const ToastContext = createContext(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

let SEQ = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    const tm = timers.current.get(id);
    if (tm) {
      clearTimeout(tm);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (toast) => {
      const id = toast.id ?? ++SEQ;
      setToasts((list) => {
        const next = list.filter((t) => t.id !== id);
        return [...next, { ...toast, id }];
      });
      const tm = timers.current.get(id);
      if (tm) clearTimeout(tm);
      // Loading toasts persist until replaced or dismissed.
      if (toast.variant !== 'loading' && toast.duration !== 0) {
        const dur = toast.duration ?? (toast.variant === 'error' ? 9000 : 6000);
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), dur)
        );
      }
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      push,
      dismiss,
      loading: (msg, opts = {}) => push({ variant: 'loading', message: msg, duration: 0, ...opts }),
      success: (msg, opts = {}) => push({ variant: 'success', message: msg, ...opts }),
      error: (msg, opts = {}) => push({ variant: 'error', message: msg, ...opts }),
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

const VARIANT = {
  loading: {
    icon: <Loader2 size={18} className="animate-spin text-crisis" />,
    ring: 'border-crisis/40',
    glow: 'shadow-bloom-sm',
  },
  success: {
    icon: <CheckCircle2 size={18} className="text-crisis" />,
    ring: 'border-crisis/50',
    glow: 'shadow-bloom-sm',
  },
  error: {
    icon: <AlertTriangle size={18} className="text-crisis-soft" />,
    ring: 'border-crisis/40',
    glow: '',
  },
};

function ToastCard({ toast, onDismiss }) {
  const meta = VARIANT[toast.variant] || VARIANT.loading;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      className={`pointer-events-auto w-[min(420px,92vw)] rounded-2xl border ${meta.ring} bg-void-panel/95 p-3.5 ${meta.glow} backdrop-blur`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">{meta.icon}</span>
        <div className="min-w-0 flex-1">
          {toast.title && (
            <p className="font-display text-sm font-semibold uppercase tracking-wide text-chalk">
              {toast.title}
            </p>
          )}
          <p className="text-sm text-chalk-dim">{toast.message}</p>
          <div className="mt-2 flex items-center gap-3">
            {toast.hash && (
              <a
                href={txUrl(toast.hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-crisis transition hover:text-crisis-soft"
              >
                <ExternalLink size={13} />
                View transaction
              </a>
            )}
            {toast.onRetry && (
              <button
                type="button"
                onClick={() => {
                  onDismiss();
                  toast.onRetry();
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-crisis transition hover:text-crisis-soft"
              >
                <RotateCw size={13} />
                Retry
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded-lg p-1 text-chalk-faint transition hover:text-chalk"
          aria-label="Dismiss notification"
        >
          <X size={15} />
        </button>
      </div>
    </motion.div>
  );
}
