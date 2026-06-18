import { motion } from 'framer-motion';
import { ShieldCheck, ShieldX } from 'lucide-react';
import { outcomeOf } from '../lib/contract.js';

// Shown when a standoff has settled. RESOLVED reads cooled and calm; BREAKDOWN
// reads critical. The final tension (revealed only once settled) is surfaced
// here, since the live concealment no longer applies.
export default function SettlementBanner({ standoff }) {
  if (!standoff || standoff.status !== 'settled') return null;
  const meta = outcomeOf(standoff.outcome);
  const resolved = standoff.outcome === 'resolved';
  const Icon = resolved ? ShieldCheck : ShieldX;
  const finalTension = standoff.finalTension >= 0 ? standoff.finalTension : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className="relative overflow-hidden rounded-2xl border p-5"
      style={{
        borderColor: resolved ? 'rgba(244,63,94,0.25)' : 'rgba(244,63,94,0.55)',
        backgroundColor: resolved ? 'rgba(244,63,94,0.04)' : 'rgba(244,63,94,0.1)',
        boxShadow: resolved ? 'none' : '0 0 50px -10px rgba(244,63,94,0.5)',
      }}
    >
      <div className="flex items-start gap-4">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-crisis/40 bg-crisis/10 text-crisis"
          style={{ boxShadow: resolved ? 'none' : '0 0 24px rgba(244,63,94,0.5)' }}
        >
          <Icon size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-crisis-soft">
            Standoff settled
          </p>
          <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-chalk">
            {resolved ? 'Resolved' : 'Breakdown'}
          </h3>
          <p className="mt-1 text-sm text-chalk-dim">
            {resolved
              ? 'The negotiator cooled the standoff to the calm bound. Tension is released.'
              : 'Tension broke past the line, or the turn budget ran out. The standoff collapsed.'}
          </p>
          {meta && <p className="mt-1 text-xs text-chalk-faint">{meta.note}.</p>}
        </div>
        {finalTension !== null && (
          <div className="shrink-0 text-right">
            <p className="font-mono text-[10px] uppercase tracking-widest text-chalk-faint">
              Final tension
            </p>
            <p className="font-display text-4xl font-bold text-crisis-soft font-numeric">
              {finalTension}
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
