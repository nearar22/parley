import { motion } from 'framer-motion';

// A vertical (or horizontal on small screens) rail of pips showing how many of
// the six turns have been spent. Spent turns glow with the crisis accent; the
// remaining turns sit dim. The pip about to be used pulses when a turn is live.
export default function TurnBudgetRail({ used = 0, budget = 6, pending = false, orientation = 'vertical' }) {
  const pips = Array.from({ length: budget });
  const isVertical = orientation === 'vertical';

  return (
    <div
      className={`flex ${isVertical ? 'flex-col' : 'flex-row'} items-center gap-2`}
      role="img"
      aria-label={`${used} of ${budget} turns used`}
    >
      <span className="font-mono text-[10px] uppercase tracking-widest text-chalk-faint">
        {isVertical ? 'Turns' : ''}
      </span>
      <div className={`flex ${isVertical ? 'flex-col' : 'flex-row'} gap-1.5`}>
        {pips.map((_, i) => {
          const spent = i < used;
          const next = i === used && pending;
          return (
            <motion.span
              key={i}
              initial={false}
              animate={
                next
                  ? { opacity: [0.4, 1, 0.4] }
                  : { opacity: spent ? 1 : 0.28 }
              }
              transition={next ? { duration: 1.4, repeat: Infinity } : { duration: 0.3 }}
              className={`block ${isVertical ? 'h-5 w-1.5' : 'h-1.5 w-5'} rounded-full`}
              style={{
                backgroundColor: spent || next ? '#f43f5e' : '#37373E',
                boxShadow: spent || next ? '0 0 10px rgba(244,63,94,0.7)' : 'none',
              }}
            />
          );
        })}
      </div>
      <span className="font-mono text-[11px] text-chalk-dim">
        {used}/{budget}
      </span>
    </div>
  );
}
