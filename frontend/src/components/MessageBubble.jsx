import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { readOf } from '../lib/contract.js';

const READ_ICON = {
  deescalates: <ArrowDownRight size={12} />,
  holds: <Minus size={12} />,
  escalates: <ArrowUpRight size={12} />,
};

// A single exchange in the comms channel: the negotiator message (aligned
// right) and the counterpart reply (aligned left), tagged with the categorical
// de-escalation read the validators agreed on.
export default function MessageBubble({ turn, fresh = false }) {
  const read = readOf(turn.read);
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 px-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-faint">
          Turn {turn.turn}
        </span>
        <span className="h-px flex-1 bg-void-line" />
        <span
          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-display text-[10px] font-semibold uppercase tracking-wide"
          style={{
            color: '#fb7185',
            borderColor: 'rgba(244,63,94,0.35)',
            backgroundColor: 'rgba(244,63,94,0.08)',
          }}
          title={read.note}
        >
          {READ_ICON[read.key]}
          {read.label}
        </span>
      </div>

      {/* Negotiator message, right aligned */}
      <motion.div
        initial={fresh ? { opacity: 0, x: 18 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className="flex justify-end"
      >
        <div className="max-w-[82%] rounded-2xl rounded-br-md border border-crisis/30 bg-crisis/[0.08] px-4 py-2.5">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-crisis-soft/70">
            Negotiator
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-chalk">{turn.message}</p>
        </div>
      </motion.div>

      {/* Counterpart reply, left aligned */}
      <motion.div
        initial={fresh ? { opacity: 0, x: -18 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30, delay: fresh ? 0.12 : 0 }}
        className="flex justify-start"
      >
        <div className="max-w-[82%] rounded-2xl rounded-bl-md border border-void-line bg-void-raised px-4 py-2.5">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-chalk-faint">
            Counterpart
          </p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-chalk-dim">{turn.reply}</p>
        </div>
      </motion.div>
    </div>
  );
}
