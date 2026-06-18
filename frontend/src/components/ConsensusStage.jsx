import { motion } from 'framer-motion';
import { Check, Loader2, Send, Ear, Users } from 'lucide-react';
import TensionBloom from './TensionBloom.jsx';
import { statusName } from '../lib/tx.js';

// The signature screen for the consensus moment (one to five minutes). It
// stages the live lifecycle while the red waveform reacts, and surfaces the
// real on-chain status name from pollUntilDecided.
//
// phase: 'wallet' | 'sent' | 'consensus' | 'confirmed'
const STAGES = [
  { key: 'sent', label: 'Message sent', icon: Send, note: 'your message is on its way to the chain' },
  { key: 'considering', label: 'Counterpart considering', icon: Ear, note: 'the AI counterpart is reading and replying in character' },
  { key: 'deliberating', label: 'Validators deliberating', icon: Users, note: 'validators reach consensus on how the message lands' },
];

function stageState(phase, liveStatus, key) {
  // Map the write phase + live tx status onto the three visible stages.
  const order = ['wallet', 'sent', 'consensus', 'confirmed'];
  const pIdx = order.indexOf(phase);
  if (phase === 'confirmed') return 'done';

  if (key === 'sent') {
    if (pIdx >= 2) return 'done';
    if (pIdx === 1) return 'active';
    return 'pending';
  }
  if (key === 'considering') {
    if (phase !== 'consensus') return pIdx > 2 ? 'done' : 'pending';
    // Once validators are clearly working, mark considering done.
    const s = statusName(liveStatus);
    if (['COMMITTING', 'REVEALING', 'ACCEPTED', 'FINALIZED'].includes(s)) return 'done';
    return 'active';
  }
  if (key === 'deliberating') {
    if (phase !== 'consensus') return 'pending';
    const s = statusName(liveStatus);
    if (['COMMITTING', 'REVEALING', 'PROPOSING', 'ACCEPTED', 'FINALIZED', 'ACTIVATED'].includes(s))
      return 'active';
    return 'pending';
  }
  return 'pending';
}

export default function ConsensusStage({ phase, liveStatus, intensity = 0.85 }) {
  const live = liveStatus ? statusName(liveStatus) : '';

  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <TensionBloom intensity={intensity} height={150} className="max-w-xl" />

      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.3em] text-crisis-soft">
        Consensus in progress
      </p>
      <h3 className="mt-2 font-display text-3xl font-bold uppercase tracking-wide text-chalk">
        {phase === 'wallet' ? 'Confirm in your wallet' : 'Reaching the counterpart'}
      </h3>
      <p className="mt-2 max-w-md text-sm text-chalk-dim">
        AI consensus writes settle in roughly one to five minutes. The console confirms by reading
        the new turn back from chain, so you can leave this open.
      </p>

      <div className="mt-8 w-full max-w-md space-y-2.5">
        {STAGES.map((st) => {
          const state = stageState(phase, liveStatus, st.key);
          const Icon = st.icon;
          return (
            <motion.div
              key={st.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                state === 'active'
                  ? 'border-crisis/50 bg-crisis/[0.08] shadow-bloom-sm'
                  : 'border-void-line bg-void-panel/50'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  state === 'done'
                    ? 'border-crisis/50 bg-crisis/15 text-crisis'
                    : state === 'active'
                    ? 'border-crisis/50 bg-crisis/10 text-crisis'
                    : 'border-void-line bg-void text-chalk-faint'
                }`}
              >
                {state === 'done' ? (
                  <Check size={16} />
                ) : state === 'active' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Icon size={16} />
                )}
              </span>
              <div className="min-w-0">
                <p
                  className={`font-display text-sm font-semibold uppercase tracking-wide ${
                    state === 'pending' ? 'text-chalk-faint' : 'text-chalk'
                  }`}
                >
                  {st.label}
                </p>
                <p className="truncate text-xs text-chalk-dim">{st.note}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {live && (
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-void-line bg-void-panel/60 px-4 py-1.5">
          <span className="h-1.5 w-1.5 animate-bloom-pulse rounded-full bg-crisis" />
          <span className="font-mono text-xs text-chalk-dim">Chain status</span>
          <span className="font-mono text-xs font-semibold text-crisis-soft">{live}</span>
        </div>
      )}
    </div>
  );
}
