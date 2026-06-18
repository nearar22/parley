import { AnimatePresence, motion } from 'framer-motion';
import { ShieldAlert, X } from 'lucide-react';

// A blocking confirmation shown before every write. Network fees apply, so the
// user explicitly opts in before a transaction is submitted to Bradbury.
export default function ConfirmDialog({
  open,
  title = 'Submit transaction',
  body = 'This submits a transaction on Bradbury Testnet. Network fees apply. Continue?',
  confirmLabel = 'Continue',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onCancel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="relative w-[min(440px,94vw)] rounded-3xl border border-crisis/30 bg-void-panel/95 p-6 shadow-bloom"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          >
            <button
              type="button"
              onClick={onCancel}
              className="absolute right-4 top-4 rounded-full border border-void-line bg-void/60 p-1.5 text-chalk-faint transition hover:text-chalk"
              aria-label="Close dialog"
            >
              <X size={15} />
            </button>
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-crisis/40 bg-crisis/10"
              style={{ boxShadow: '0 0 22px rgba(244,63,94,0.32)' }}
            >
              <ShieldAlert size={20} className="text-crisis" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-chalk">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-chalk-dim">{body}</p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-full border border-void-line px-5 py-2.5 text-sm font-semibold text-chalk-dim transition hover:text-chalk"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="flex-1 rounded-full bg-crisis px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-crisis-soft"
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
