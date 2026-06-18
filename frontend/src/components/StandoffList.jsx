import { Plus, Dot } from 'lucide-react';
import { motion } from 'framer-motion';
import PressureBadge from './PressureBadge.jsx';
import { StandoffListSkeleton } from './Skeleton.jsx';
import { outcomeOf } from '../lib/contract.js';

// The side list to pick or open another standoff. Active standoffs show their
// coarse pressure; settled ones show their outcome. One standoff is selected
// at a time and fills the console.
export default function StandoffList({
  standoffs,
  loading,
  activeId,
  onSelect,
  onOpenNew,
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-1 pb-3">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-chalk-dim">
          Standoffs
        </h2>
        <span className="font-mono text-xs text-chalk-faint">{standoffs.length}</span>
      </div>

      <button
        type="button"
        onClick={onOpenNew}
        className="mb-3 flex w-full items-center justify-center gap-2 rounded-full bg-crisis px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-crisis-soft"
      >
        <Plus size={16} />
        Open a standoff
      </button>

      <div className="thin-scroll -mr-1 flex-1 space-y-2 overflow-y-auto pr-1">
        {loading && standoffs.length === 0 ? (
          <StandoffListSkeleton />
        ) : (
          standoffs.map((s) => {
            const selected = s.id === activeId;
            const settled = s.status === 'settled';
            const outcome = outcomeOf(s.outcome);
            return (
              <motion.button
                key={s.id}
                type="button"
                layout
                onClick={() => onSelect(s.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-crisis/50 bg-crisis/[0.07] shadow-bloom-sm'
                    : 'border-void-line bg-void-panel/40 hover:border-crisis/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-1 font-display text-base font-bold uppercase tracking-wide text-chalk">
                    {s.title || s.id}
                  </h3>
                  <span className="shrink-0 font-mono text-[10px] text-chalk-faint">{s.id}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-chalk-dim">
                  {s.scenario}
                </p>
                <div className="mt-2.5 flex items-center justify-between">
                  {settled ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-wide"
                      style={{
                        color: s.outcome === 'resolved' ? '#9A9AA4' : '#fb7185',
                        borderColor:
                          s.outcome === 'resolved'
                            ? 'rgba(154,154,164,0.3)'
                            : 'rgba(244,63,94,0.5)',
                        backgroundColor:
                          s.outcome === 'resolved'
                            ? 'rgba(255,255,255,0.02)'
                            : 'rgba(244,63,94,0.1)',
                      }}
                    >
                      {outcome ? outcome.label : 'Settled'}
                    </span>
                  ) : (
                    <PressureBadge pressure={s.pressure} size="sm" />
                  )}
                  <span className="flex items-center font-mono text-[11px] text-chalk-faint">
                    {s.turnsUsed}/{s.turnBudget}
                    <Dot size={14} className={settled ? 'text-chalk-ghost' : 'text-crisis'} />
                    {settled ? 'done' : 'live'}
                  </span>
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </div>
  );
}
