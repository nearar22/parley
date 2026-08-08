import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAllStandoffs, fetchStats } from '../lib/contract.js';

// Loads the standoff list plus aggregate stats and refreshes on a slow
// interval. The poll can be paused while a write is in flight so that the
// list does not refetch underneath an active negotiation turn. Reads are
// wrapped in retry/backoff inside the lib layer.
export function useParley(pollMs = 90000) {
  const [standoffs, setStandoffs] = useState([]);
  const [stats, setStats] = useState({ standoffs: 0, messages: 0, resolved: 0, breakdowns: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const mounted = useRef(true);
  const paused = useRef(false);

  const load = useCallback(async (quiet = false) => {
    if (paused.current) return;
    if (!quiet) setLoading(true);
    try {
      const [list, st] = await Promise.all([fetchAllStandoffs(), fetchStats()]);
      if (!mounted.current) return;
      setStandoffs(list);
      setStats(st);
      setError(null);
      setLastUpdated(Date.now());
    } catch (e) {
      if (!mounted.current) return;
      setError('The standoffs could not be read from the chain. Retrying shortly.');
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load(false);
    const id = setInterval(() => load(true), pollMs);
    return () => {
      mounted.current = false;
      clearInterval(id);
    };
  }, [load, pollMs]);

  // Pause the background poll while a tx is in flight, resume afterward.
  const pausePolling = useCallback(() => {
    paused.current = true;
  }, []);
  const resumePolling = useCallback(() => {
    paused.current = false;
  }, []);

  return {
    standoffs,
    stats,
    loading,
    error,
    lastUpdated,
    refresh: () => load(true),
    pausePolling,
    resumePolling,
  };
}
