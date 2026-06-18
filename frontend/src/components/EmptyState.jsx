import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import TensionBloom from './TensionBloom.jsx';

// Crafted empty state shown when no standoffs exist yet. The waveform sits low
// and calm, with a single CTA to open the first standoff.
export default function EmptyState({ onOpenNew }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full max-w-lg">
        <TensionBloom intensity={0.22} height={140} />
      </div>
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-4 font-display text-4xl font-extrabold uppercase tracking-wide text-chalk"
      >
        The channel is quiet
      </motion.h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-chalk-dim">
        No standoffs have been opened yet. Stage a crisis: set the scene, name the demand, and try
        to talk a wary AI counterpart down across six turns before tension breaks.
      </p>
      <button
        type="button"
        onClick={onOpenNew}
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-crisis px-6 py-3 text-sm font-semibold text-black transition hover:bg-crisis-soft"
        style={{ boxShadow: '0 0 30px -6px rgba(244,63,94,0.6)' }}
      >
        <Plus size={16} />
        Open the first standoff
      </button>
    </div>
  );
}
