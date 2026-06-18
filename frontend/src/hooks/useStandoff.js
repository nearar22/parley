import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchStandoff } from '../lib/contract.js';

// Loads a single standoff (including its turn transcript) and keeps it fresh.
// While a standoff is still active it polls a little faster so a freshly
// settled outcome surfaces quickly. The poll can be paused while a write is in
// flight to avoid clobbering optimistic UI mid-turn.
export function useStandoff(standoffId) {
  const [standoff, setStandoff] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const paused = useRef(false);

  const load = useCallback(
    async (quiet = false) => {
      if (!standoffId) {
        setStandoff(null);
        return;
      }
      if (paused.current) return;
      if (!quiet) setLoading(true);
      try {
        const s = await fetchStandoff(standoffId);
        if (!mounted.current) return;
        setStandoff(s);
        setError(null);
      } catch (e) {
        if (!mounted.current) return;
        setError('This standoff could not be read from the chain.');
      } finally {
        if (mounted.current) setLoading(false);
      }
    },
    [standoffId]
  );

  useEffect(() => {
    mounted.current = true;
    setStandoff(null);
    if (standoffId) load(false);
    const id = setInterval(() => load(true), 45000);
    return () => {
      mounted.current = false;
      clearInterval(id);
    };
  }, [standoffId, load]);

  const pausePolling = useCallback(() => {
    paused.current = true;
  }, []);
  const resumePolling = useCallback(() => {
    paused.current = false;
  }, []);

  return { standoff, loading, error, refresh: () => load(true), setStandoff, pausePolling, resumePolling };
}
