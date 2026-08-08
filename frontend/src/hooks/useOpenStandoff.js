import { useCallback, useRef, useState } from 'react';
import { makeWalletClient, CONTRACT_ADDRESS, fetchStats, fetchAllStandoffs } from '../lib/contract.js';
import { pollUntilDecided, assertNoTransactionFailure } from '../lib/tx.js';

const INITIAL = { phase: 'idle', liveStatus: '', error: null, standoff: null, hash: null };

function friendlyError(e) {
  const s = String(e);
  if (/user rejected|denied/i.test(s)) return 'You declined the signature request.';
  if (/LackOfFundForMaxFee|insufficient/i.test(s))
    return 'Wallet balance is below the write fee reserve. Claim test GEN and retry.';
  if (/rate limit|429/i.test(s)) return 'The network is busy. Wait a moment and retry.';
  if (/requests per day|daily.*limit/i.test(s)) return 'Studionet reached its daily request limit. Retry after the quota resets.';
  if (/backpressure|not currently accepting|execution slots|503|502/i.test(s)) return 'Studionet is congested. Wait a moment and retry.';
  if (/execution failed|undetermined|canceled|timed out/i.test(s)) return s.replace(/^Error:\s*/, '');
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
      if (busy.current) return { ok: false, error: 'A standoff is already being opened.' };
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
          return { ok: false, error: friendlyError(e) };
        }
        const error = /user rejected|denied|rejected request|4001|closed|cancel/i.test(String(e))
          ? 'You did not confirm the transaction in your wallet.'
          : friendlyError(e);
        setState((s) => ({ ...s, phase: 'error', error }));
        busy.current = false;
        resumePolling?.();
        return { ok: false, error };
      }

      if (!hash) {
        const error = 'No transaction hash was returned. Nothing was submitted.';
        setState((s) => ({ ...s, phase: 'error', error }));
        busy.current = false;
        resumePolling?.();
        return { ok: false, error };
      }

      setState((s) => ({ ...s, phase: 'submitting' }));

      if (hash) {
        const decision = await pollUntilDecided(
          client,
          hash,
          (liveStatus) => setState((s) => ({ ...s, liveStatus })),
          { tries: 60, intervalMs: 5000 }
        );
        try {
          assertNoTransactionFailure(decision);
        } catch (e) {
          const error = friendlyError(e);
          setState((s) => ({ ...s, phase: 'error', error }));
          busy.current = false;
          resumePolling?.();
          return { ok: false, error, hash };
        }
      }

      for (let i = 0; i < 60; i++) {
        try {
          const stats = await fetchStats();
          if (stats.standoffs > baseline) {
            const all = await fetchAllStandoffs();
            const newest = all.find((item) =>
              item.seq > baseline && item.opener.toLowerCase() === String(account).toLowerCase()
            ) || null;
            if (!newest) throw new Error('The confirmed standoff was not found for this wallet.');
            setState((s) => ({ ...s, phase: 'confirmed', standoff: newest }));
            onConfirmed?.(newest, hash);
            busy.current = false;
            resumePolling?.();
            return { ok: true, standoff: newest, hash };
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
      return { ok: false, error: 'The standoff did not settle in time. It may still appear shortly.', hash };
    },
    [onConfirmed, pausePolling, resumePolling]
  );

  return { state, open, reset };
}
