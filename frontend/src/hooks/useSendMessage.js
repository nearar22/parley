import { useCallback, useRef, useState } from 'react';
import { makeWalletClient, CONTRACT_ADDRESS, fetchStandoff } from '../lib/contract.js';
import { pollUntilDecided, assertNoTransactionFailure } from '../lib/tx.js';

const INITIAL = { phase: 'idle', liveStatus: '', error: null, turn: null, standoff: null, hash: null };

// Lifecycle phases staged on the consensus screen:
//   wallet      -> waiting for the signature
//   sent        -> tx submitted, counterpart considering
//   consensus   -> validators deliberating (live status surfaced)
//   confirmed   -> the new turn landed in get_standoff
//   error       -> hard failure (rejection / funds) or timeout

function friendlyError(e) {
  const s = String(e);
  if (/user rejected|denied/i.test(s)) return 'You declined the signature request.';
  if (/LackOfFundForMaxFee|insufficient/i.test(s))
    return 'Wallet balance is below the AI-write fee reserve. Claim test GEN and retry.';
  if (/already settled/i.test(s)) return 'This standoff has already settled.';
  if (/Only the standoff opener/i.test(s)) return 'Only the wallet that opened this standoff can negotiate.';
  if (/rate limit|429/i.test(s)) return 'The counterpart is busy. Wait a moment and retry.';
  if (/requests per day|daily.*limit/i.test(s)) return 'Studionet reached its daily request limit. Retry after the quota resets.';
  if (/backpressure|not currently accepting|execution slots|503|502/i.test(s)) return 'Studionet is congested. Wait a moment and retry.';
  if (/execution failed|undetermined|canceled|timed out/i.test(s)) return s.replace(/^Error:\s*/, '');
  return 'The message could not be delivered. Please retry.';
}

// send_message runs an AI consensus round (1-5 min). The installed SDK can
// throw on the submission receipt even though the tx is live, so success is
// confirmed by polling get_standoff until turnsUsed rises (a new turn appears)
// rather than by trusting the writeContract return. Only user rejection and
// insufficient funds are treated as hard errors. The background list poll is
// paused for the duration so it cannot clobber the live transcript.
export function useSendMessage(onConfirmed, hooks = {}) {
  const { pausePolling, resumePolling } = hooks;
  const [state, setState] = useState(INITIAL);
  const busy = useRef(false);

  const reset = useCallback(() => {
    busy.current = false;
    setState(INITIAL);
  }, []);

  const send = useCallback(
    async (account, standoffId, message) => {
      if (busy.current) return { ok: false, error: 'A message is already being submitted.' };
      busy.current = true;
      pausePolling?.();
      setState({ ...INITIAL, phase: 'wallet' });

      // Baseline the turn count so a rising count proves the turn landed.
      let baselineTurns = 0;
      try {
        const before = await fetchStandoff(standoffId);
        baselineTurns = before.turnsUsed;
      } catch {
        const error = 'Could not read the standoff before submitting. Retry when the RPC is available.';
        setState((s) => ({ ...s, phase: 'error', error }));
        busy.current = false;
        resumePolling?.();
        return { ok: false, error };
      }

      const client = makeWalletClient(account);
      let hash = null;
      try {
        hash = await client.writeContract({
          address: CONTRACT_ADDRESS,
          functionName: 'send_message',
          args: [standoffId, message],
          value: 0n,
        });
        setState((s) => ({ ...s, hash }));
      } catch (e) {
        if (/user rejected|denied|LackOfFundForMaxFee|insufficient|already settled/i.test(String(e))) {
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

      setState((s) => ({ ...s, phase: 'sent' }));

      // Path A: poll the tx hash through non-terminal AI states to a verdict.
      if (hash) {
        setState((s) => ({ ...s, phase: 'consensus' }));
        const decision = await pollUntilDecided(client, hash, (liveStatus) =>
          setState((s) => ({ ...s, liveStatus }))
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

      // Path B: a rising turn count proves the turn landed regardless of SDK path.
      for (let i = 0; i < 90; i++) {
        try {
          const fresh = await fetchStandoff(standoffId);
          if (fresh.turnsUsed > baselineTurns) {
            const newest = fresh.turns[fresh.turns.length - 1] || null;
            setState((s) => ({ ...s, phase: 'confirmed', turn: newest, standoff: fresh }));
            onConfirmed?.(fresh, newest, hash);
            busy.current = false;
            resumePolling?.();
            return { ok: true, standoff: fresh, turn: newest, hash };
          }
        } catch {
          /* keep polling */
        }
        await new Promise((r) => setTimeout(r, 8000));
      }

      setState((s) => ({
        ...s,
        phase: 'error',
        error: 'The turn did not settle in time. It may still appear in the transcript shortly.',
      }));
      busy.current = false;
      resumePolling?.();
      return { ok: false, error: 'The turn did not settle in time. It may still appear shortly.', hash };
    },
    [onConfirmed, pausePolling, resumePolling]
  );

  return { state, send, reset };
}
