import { useCallback, useRef, useState } from 'react';
import { makeWalletClient, CONTRACT_ADDRESS, fetchStats, fetchAllStandoffs } from '../lib/contract.js';
import { pollUntilDecided } from '../lib/tx.js';

const INITIAL = { phase: 'idle', liveStatus: '', error: null, standoff: null, hash: null };

function friendlyError(e) {
  const s = String(e);
  if (/user rejected|denied/i.test(s)) return 'You declined the signature request.';
  if (/LackOfFundForMaxFee|insufficient/i.test(s))
    return 'Wallet balance is below the write fee reserve. Claim test GEN and retry.';
  if (/rate limit|429/i.test(s)) return 'The network is busy. Wait a moment and retry.';
  return 'The standoff could not be opened. Please retry.';
}

// open_standoff is deterministic and fast, but the SDK can still throw on the
// receipt while the tx is live, so success is confirmed by the standoff count
// rising rather than by the writeContract return alone.
export function useOpenStandoff(onConfirmed, hooks = {}) {
  const { pausePolling, resumePolling } = hooks;
  const [state, setState] = useState(INITIAL);
  const busy = useRef(false);

  const reset = useCallback(() => {
    busy.current = false;
    setState(INITIAL);
  }, []);

  const open = useCallback(
    async (account, { title, scenario, demand }) => {
      if (busy.current) return false;
      busy.current = true;
      pausePolling?.();
      setState({ ...INITIAL, phase: 'wallet' });

      let baseline = 0;
      try {
        baseline = (await fetchStats()).standoffs;
      } catch {
        baseline = 0;
      }

      const client = makeWalletClient(account);
      let hash = null;
      try {
        hash = await client.writeContract({
          address: CONTRACT_ADDRESS,
          functionName: 'open_standoff',
          args: [title, scenario, demand],
          value: 0n,
        });
        setState((s) => ({ ...s, hash }));
      } catch (e) {
        if (/user rejected|denied|LackOfFundForMaxFee|insufficient/i.test(String(e))) {
          setState((s) => ({ ...s, phase: 'error', error: friendlyError(e) }));
          busy.current = false;
          resumePolling?.();
          return false;
        }
        // Non-fatal: tx may still be live, fall through to state polling.
      }

      setState((s) => ({ ...s, phase: 'submitting' }));

      if (hash) {
        await pollUntilDecided(
          client,
          hash,
          (liveStatus) => setState((s) => ({ ...s, liveStatus })),
          { tries: 60, intervalMs: 5000 }
        );
      }

      for (let i = 0; i < 60; i++) {
        try {
          const stats = await fetchStats();
          if (stats.standoffs > baseline) {
            const all = await fetchAllStandoffs();
            const newest = all[0] || null; // get_standoffs is newest first
            setState((s) => ({ ...s, phase: 'confirmed', standoff: newest }));
            onConfirmed?.(newest);
            busy.current = false;
            resumePolling?.();
            return true;
          }
        } catch {
          /* keep polling */
        }
        await new Promise((r) => setTimeout(r, 5000));
      }

      setState((s) => ({
        ...s,
        phase: 'error',
        error: 'The standoff did not settle in time. It may still appear shortly.',
      }));
      busy.current = false;
      resumePolling?.();
      return false;
    },
    [onConfirmed, pausePolling, resumePolling]
  );

  return { state, open, reset };
}
