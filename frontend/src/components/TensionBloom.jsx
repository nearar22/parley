import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion.js';

// The hero motif: a single luminous crisis-red comms waveform pulsing in the
// dark. Its amplitude, spike density and bloom track an intensity in [0, 1]
// derived from the coarse pressure label (never a fabricated number). When a
// standoff resolves the wave settles toward a calm flat line; when it breaks
// down the wave is driven hard and jagged.
//
// Real animated canvas: requestAnimationFrame, dpr-aware, paused when the tab
// or element is hidden, and rendered as a single static frame under
// prefers-reduced-motion.
export default function TensionBloom({
  intensity = 0.6,
  settled = false,
  outcome = '',
  className = '',
  height = 160,
}) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const rafRef = useRef(0);
  const reduced = useReducedMotion();

  // Smooth the target intensity so bands transition as a bloom, not a jump.
  const target = useRef(intensity);
  const current = useRef(intensity);
  useEffect(() => {
    target.current = settled && outcome === 'resolved' ? 0.06 : intensity;
  }, [intensity, settled, outcome]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext('2d');
    let visible = true;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = wrap.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(wrap);

    const ACCENT = '244, 63, 94';

    const drawFrame = (t, amp) => {
      ctx.clearRect(0, 0, w, h);
      const mid = h / 2;
      const broken = settled && outcome === 'breakdown';

      // Ambient bloom behind the wave grows with amplitude.
      const bloom = ctx.createRadialGradient(w / 2, mid, 0, w / 2, mid, Math.max(w, h) * 0.7);
      bloom.addColorStop(0, `rgba(${ACCENT}, ${0.05 + amp * 0.16})`);
      bloom.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      // Faint mid reference line.
      ctx.strokeStyle = `rgba(${ACCENT}, 0.12)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(w, mid);
      ctx.stroke();

      // The waveform itself: layered sines plus a jitter that scales with amp.
      const steps = Math.max(60, Math.floor(w / 4));
      const baseAmp = (h * 0.34) * amp;
      const speed = 0.0012 + amp * 0.0026;
      const jag = broken ? 1.7 : 1;

      const trace = (phase, scale, alpha, lw) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * w;
          const u = i / steps;
          // Envelope tapers the wave at both edges.
          const env = Math.sin(u * Math.PI);
          const wobble =
            Math.sin(u * 9 + t * speed + phase) * 0.6 +
            Math.sin(u * 21 * jag + t * speed * 1.7 + phase) * 0.3 +
            Math.sin(u * 41 * jag + t * speed * 2.3) * 0.2 * amp;
          const y = mid + wobble * baseAmp * scale * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${ACCENT}, ${alpha})`;
        ctx.lineWidth = lw;
        ctx.shadowColor = `rgba(${ACCENT}, ${0.5 * amp + 0.2})`;
        ctx.shadowBlur = 12 + amp * 26;
        ctx.stroke();
        ctx.shadowBlur = 0;
      };

      trace(0, 1, 0.9, 2.2);
      trace(1.7, 0.6, 0.4, 1.4);
      trace(3.4, 0.32, 0.22, 1);
    };

    if (reduced) {
      // Static single frame at the smoothed intensity.
      current.current = target.current;
      drawFrame(0, current.current);
      return () => {
        ro.disconnect();
        io.disconnect();
      };
    }

    const loop = (t) => {
      rafRef.current = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      // Ease current amplitude toward the target for a bloom transition.
      current.current += (target.current - current.current) * 0.04;
      drawFrame(t, current.current);
    };
    rafRef.current = requestAnimationFrame(loop);

    const onVis = () => {
      /* loop checks document.hidden each frame */
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(rafRef.current);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reduced, settled, outcome, height]);

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`} style={{ height }} aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
