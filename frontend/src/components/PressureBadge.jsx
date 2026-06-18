import { Activity } from 'lucide-react';
import { pressureOf } from '../lib/contract.js';

// Renders the COARSE pressure label only. While a standoff is live the contract
// never exposes the numeric tension, so this badge shows the band word and a
// luminance that tracks its intensity. No fabricated number appears.
export default function PressureBadge({ pressure, size = 'md' }) {
  const meta = pressureOf(pressure);
  const pad = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs';
  const alpha = 0.15 + meta.intensity * 0.4;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-display font-semibold uppercase tracking-wide ${pad}`}
      style={{
        color: '#fb7185',
        borderColor: `rgba(244,63,94,${0.25 + meta.intensity * 0.45})`,
        backgroundColor: `rgba(244,63,94,${alpha * 0.4})`,
        boxShadow: `0 0 ${8 + meta.intensity * 22}px rgba(244,63,94,${meta.intensity * 0.5})`,
      }}
      title={`Pressure: ${meta.label}, ${meta.note}`}
    >
      <Activity size={size === 'sm' ? 11 : 13} />
      {meta.label}
    </span>
  );
}
