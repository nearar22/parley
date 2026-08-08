import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Loader2, Wallet, Target, ScrollText } from 'lucide-react';
import TensionBloom from './TensionBloom.jsx';
import PressureBadge from './PressureBadge.jsx';
import TurnBudgetRail from './TurnBudgetRail.jsx';
import CommsTranscript from './CommsTranscript.jsx';
import ConsensusStage from './ConsensusStage.jsx';
import SettlementBanner from './SettlementBanner.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import { ConsoleSkeleton } from './Skeleton.jsx';
import { ErrorState } from './ErrorState.jsx';
import { useSendMessage } from '../hooks/useSendMessage.js';
import { useToast } from './Toast.jsx';
import { pressureOf, MAX_MESSAGE } from '../lib/contract.js';

// The primary surface: a single ongoing standoff rendered as a turn-by-turn
// comms channel. One standoff fills the screen at a time. While an AI write is
// in flight the ConsensusStage takes over the transcript area; on confirm the
// new turn blooms in and, if settled, a settlement banner appears.
export default function NegotiationConsole({
  standoff,
  loading,
  error,
  onRefresh,
  wallet,
  pollControls,
  onTurnConfirmed,
}) {
  const [message, setMessage] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [freshTurnNo, setFreshTurnNo] = useState(null);
  const toast = useToast();
  const flashRef = useRef(false);

  const { state, send, reset } = useSendMessage((fresh, turn, hash) => {
    // Bloom/flash the just-landed turn and surface settlement.
    setFreshTurnNo(turn?.turn ?? null);
    flashRef.current = true;
    onTurnConfirmed?.(fresh);
    const settledNow = fresh?.status === 'settled';
    if (settledNow) {
      toast.success(
        fresh.outcome === 'resolved'
          ? 'The standoff resolved. Tension cooled to the calm bound.'
          : 'The standoff broke down. Tension crossed the line.',
        { title: fresh.outcome === 'resolved' ? 'Resolved' : 'Breakdown', hash }
      );
    } else {
      toast.success('Turn landed. The counterpart has replied.', {
        title: 'Turn confirmed',
        hash,
      });
    }
    setMessage('');
  }, pollControls);

  // Reset the composer state when switching standoffs.
  useEffect(() => {
    reset();
    setMessage('');
    setFreshTurnNo(null);
  }, [standoff?.id, reset]);

  const settled = standoff?.status === 'settled';
  const writing =
    state.phase === 'wallet' || state.phase === 'sent' || state.phase === 'consensus';

  const intensity = useMemo(() => {
    if (!standoff) return 0.3;
    if (settled) return standoff.outcome === 'resolved' ? 0.08 : 1;
    return pressureOf(standoff.pressure).intensity;
  }, [standoff, settled]);

  const turnsLeft = standoff ? standoff.turnBudget - standoff.turnsUsed : 0;
  const isOpener = !!wallet.address && wallet.address.toLowerCase() === standoff?.opener?.toLowerCase();
  const canSend = isOpener && wallet.onRightChain && !writing && !settled && message.trim().length >= 10;

  const requestSend = () => {
    if (!wallet.address) {
      wallet.connect();
      return;
    }
    if (!wallet.onRightChain) {
      wallet.switchChain();
      return;
    }
    if (!isOpener || message.trim().length < 10) return;
    setConfirmOpen(true);
  };

  const doSend = async () => {
    setConfirmOpen(false);
    const loadingId = toast.loading(
      'Message sent. The counterpart is considering and validators will deliberate. This can take one to five minutes.',
      { title: 'Negotiating' }
    );
    const result = await send(wallet.address, standoff.id, message.trim());
    toast.dismiss(loadingId);
    if (!result.ok) {
      toast.error(result.error || 'The message could not be delivered.', {
        title: 'Failed',
        onRetry: () => setConfirmOpen(true),
      });
    }
  };

  if (loading && !standoff) return <ConsoleSkeleton />;
  if (error && !standoff)
    return <ErrorState message={error} onRetry={onRefresh} />;
  if (!standoff) return null;

  return (
    <div className="flex h-full flex-col">
      {/* Standoff header */}
      <div className="relative border-b border-void-line/70 px-5 py-4 sm:px-7">
        <AnimatePresence>
          {flashRef.current && freshTurnNo && (
            <motion.div
              key={freshTurnNo}
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1.1 }}
              onAnimationComplete={() => {
                flashRef.current = false;
              }}
              style={{
                background:
                  'radial-gradient(70% 100% at 50% 0%, rgba(244,63,94,0.22), transparent 70%)',
              }}
            />
          )}
        </AnimatePresence>

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-chalk-faint">
                {standoff.id}
              </span>
              {!settled && <PressureBadge pressure={standoff.pressure} size="sm" />}
            </div>
            <h2 className="mt-1 truncate font-display text-3xl font-extrabold uppercase tracking-wide text-chalk">
              {standoff.title}
            </h2>
          </div>
          <div className="shrink-0">
            <TurnBudgetRail
              used={standoff.turnsUsed}
              budget={standoff.turnBudget}
              pending={writing}
              orientation="horizontal"
            />
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Brief icon={ScrollText} label="Scenario" body={standoff.scenario} />
          <Brief icon={Target} label="Their demand" body={standoff.demand} />
        </div>

        {/* The concealed tension bloom: hints at the hidden gauge via pressure. */}
        <div className="mt-3">
          <TensionBloom
            intensity={intensity}
            settled={settled}
            outcome={standoff.outcome}
            height={84}
          />
          {!settled && (
            <p className="mt-1 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-chalk-faint">
              Exact tension withheld by the public interface, pressure {pressureOf(standoff.pressure).label}
            </p>
          )}
        </div>
      </div>

      {/* Body: transcript, consensus stage, or settlement */}
      <div className="thin-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-7">
        {settled && (
          <div className="mb-6">
            <SettlementBanner standoff={standoff} />
          </div>
        )}

        {writing ? (
          <ConsensusStage phase={state.phase} liveStatus={state.liveStatus} intensity={Math.max(0.7, intensity)} />
        ) : (
          <CommsTranscript turns={standoff.turns} freshTurnNo={freshTurnNo} />
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-void-line/70 bg-black/40 px-5 py-4 sm:px-7">
        {settled ? (
          <div className="flex items-center justify-center rounded-2xl border border-void-line bg-void-panel/40 px-4 py-3 text-center text-sm text-chalk-dim">
            This standoff has settled. Open a new standoff to negotiate again.
          </div>
        ) : (
          <div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      requestSend();
                    }
                  }}
                  disabled={writing || (!!wallet.address && !isOpener)}
                  rows={2}
                  placeholder={
                    writing
                      ? 'Negotiation in progress...'
                      : 'Make your case to the counterpart. Concrete concessions cool tension; threats heat it.'
                  }
                  aria-label="Your message to the counterpart"
                  className="w-full resize-none rounded-2xl border border-void-line bg-void/60 px-4 py-3 text-sm text-chalk placeholder:text-chalk-faint outline-none transition focus:border-crisis/50 focus:ring-1 focus:ring-crisis/30 disabled:opacity-60"
                />
                <div className="mt-1 flex items-center justify-between px-1">
                  <span className="font-mono text-[11px] text-chalk-faint">
                    {turnsLeft} {turnsLeft === 1 ? 'turn' : 'turns'} left
                  </span>
                  <span className="font-mono text-[11px] text-chalk-faint">
                    {message.length}/{MAX_MESSAGE}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={requestSend}
                disabled={!!wallet.address && (writing || !isOpener || message.trim().length < 10)}
                className="mb-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-crisis text-black transition hover:bg-crisis-soft disabled:opacity-40"
                aria-label="Send message"
                style={{ boxShadow: canSend ? '0 0 24px -4px rgba(244,63,94,0.7)' : 'none' }}
              >
                {writing ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : !wallet.address ? (
                  <Wallet size={20} />
                ) : (
                  <Send size={20} />
                )}
              </button>
            </div>
            {!wallet.address ? (
              <p className="px-1 text-xs text-chalk-faint">
                Connect a wallet to send a message. Reading the standoff needs no wallet.
              </p>
            ) : !isOpener ? (
              <p className="px-1 text-xs text-chalk-faint">Only the wallet that opened this standoff can negotiate.</p>
            ) : !wallet.onRightChain ? (
              <p className="px-1 text-xs text-chalk-faint">Switch your wallet to GenLayer Studionet before sending.</p>
            ) : null}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Send message"
        body="This submits a transaction on GenLayer Studionet. The AI consensus round can take one to five minutes. Continue?"
        confirmLabel="Send"
        onConfirm={doSend}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function Brief({ icon: Icon, label, body }) {
  return (
    <div className="rounded-xl border border-void-line bg-void-panel/40 px-3.5 py-2.5">
      <div className="flex items-center gap-1.5 text-chalk-faint">
        <Icon size={12} />
        <span className="font-mono text-[10px] uppercase tracking-widest">{label}</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-chalk-dim">{body}</p>
    </div>
  );
}
