import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

// A slide-in panel anchored to a side of the viewport. Used for opening a
// standoff and for the about slide-over.
export default function Drawer({ open, onClose, side = 'right', width = 'max-w-md', children, label }) {
  const fromX = side === 'right' ? '100%' : '-100%';
  const anchor = side === 'right' ? 'right-0 border-l' : 'left-0 border-r';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-label={label}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className={`absolute top-0 ${anchor} flex h-full w-full ${width} flex-col border-void-line bg-void-panel/97 shadow-panel`}
            initial={{ x: fromX }}
            animate={{ x: 0 }}
            exit={{ x: fromX }}
            transition={{ type: 'spring', stiffness: 320, damping: 36 }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-10 rounded-full border border-void-line bg-void/60 p-2 text-chalk-dim transition hover:text-chalk"
              aria-label="Close panel"
            >
              <X size={16} />
            </button>
            <div className="thin-scroll h-full overflow-y-auto">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
