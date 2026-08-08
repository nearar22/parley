import { useState } from 'react';
import { Plus, Loader2, ShieldCheck, AlertCircle, Wallet, ExternalLink } from 'lucide-react';
import Drawer from './Drawer.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import { useOpenStandoff } from '../hooks/useOpenStandoff.js';
import { useToast } from './Toast.jsx';
import { MAX_TITLE, MAX_SCENARIO, MAX_DEMAND, txUrl } from '../lib/contract.js';

const FIELD =
  'w-full rounded-xl border border-void-line bg-void/60 px-3.5 py-2.5 text-sm text-chalk placeholder:text-chalk-faint outline-none transition focus:border-crisis/50 focus:ring-1 focus:ring-crisis/30';

export default function OpenStandoffPanel({ open, onClose, wallet, pollControls, onOpened }) {
  const [form, setForm] = useState({ title: '', scenario: '', demand: '' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const toast = useToast();

  const { state, open: openStandoff, reset } = useOpenStandoff((standoff, hash) => {
    toast.success('Standoff opened. The negotiation is live.', {
      title: 'Opened',
      hash,
    });
    onOpened?.(standoff);
  }, pollControls);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const busy = state.phase === 'wallet' || state.phase === 'submitting';
  const valid = form.title.trim().length > 0 && form.scenario.trim().length >= 20 && form.demand.trim().length >= 10;

  const handleClose = () => {
    if (busy) return;
    reset();
    setForm({ title: '', scenario: '', demand: '' });
    onClose();
  };

  const requestSubmit = (e) => {
    e.preventDefault();
    if (!wallet.address) {
      wallet.connect();
      return;
    }
    if (!wallet.onRightChain) {
      wallet.switchChain();
      return;
    }
    if (!valid) return;
    setConfirmOpen(true);
  };

  const doSubmit = async () => {
    setConfirmOpen(false);
    const loadingId = toast.loading('Opening the standoff on Studionet. This settles in seconds.', {
      title: 'Submitting',
    });
    const result = await openStandoff(wallet.address, form);
    toast.dismiss(loadingId);
    if (!result.ok) {
      toast.error(result.error || 'The standoff could not be opened.', {
        title: 'Failed',
        onRetry: () => setConfirmOpen(true),
      });
    }
  };

  return (
    <>
      <Drawer open={open} onClose={handleClose} side="right" label="Open a standoff">
        <div className="p-6 pt-14">
          <div className="flex items-center gap-2 text-crisis">
            <Plus size={18} />
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-chalk">
              Open a standoff
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-chalk-dim">
            Stage the crisis. The contract withholds the exact live tension from its public views,
            and a wary AI counterpart takes the other side.
          </p>

          {state.phase === 'confirmed' ? (
            <div className="mt-8 rounded-2xl border border-crisis/40 bg-crisis/10 p-6 text-center animate-rise-in">
              <ShieldCheck className="mx-auto text-crisis" size={36} />
              <p className="mt-3 font-display text-xl font-bold uppercase tracking-wide text-chalk">
                Standoff live
              </p>
              <p className="mt-1 text-sm text-chalk-dim">
                {state.standoff?.title} is open. Send your first message to begin.
              </p>
              {state.hash && (
                <a
                  href={txUrl(state.hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-crisis transition hover:text-crisis-soft"
                >
                  <ExternalLink size={13} />
                  View transaction
                </a>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 block w-full rounded-full bg-crisis px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-crisis-soft"
              >
                Enter the console
              </button>
            </div>
          ) : (
            <form onSubmit={requestSubmit} className="mt-6 space-y-4">
              <Field label="Title" counter={`${form.title.length}/${MAX_TITLE}`}>
                <input
                  className={FIELD}
                  value={form.title}
                  onChange={set('title')}
                  maxLength={MAX_TITLE}
                  placeholder="The rooftop ultimatum"
                  disabled={busy}
                  aria-label="Standoff title"
                />
              </Field>
              <Field
                label="Scenario"
                hint="The tense situation"
                counter={`${form.scenario.length}/${MAX_SCENARIO}`}
              >
                <textarea
                  className={`${FIELD} min-h-[96px] resize-none`}
                  value={form.scenario}
                  onChange={set('scenario')}
                  maxLength={MAX_SCENARIO}
                  placeholder="A lone operator has barricaded the server room and cut external access. Staff are locked out. The clock is running."
                  disabled={busy}
                  aria-label="Scenario"
                />
              </Field>
              <Field
                label="Demand"
                hint="What the counterpart wants from you"
                counter={`${form.demand.length}/${MAX_DEMAND}`}
              >
                <textarea
                  className={`${FIELD} min-h-[72px] resize-none`}
                  value={form.demand}
                  onChange={set('demand')}
                  maxLength={MAX_DEMAND}
                  placeholder="Full deletion of the audit logs, or the data goes public."
                  disabled={busy}
                  aria-label="Demand"
                />
              </Field>

              {state.phase === 'error' && (
                <div className="flex items-start gap-2 rounded-xl border border-crisis/40 bg-crisis/10 p-3 text-sm text-crisis-soft">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{state.error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (wallet.address && !valid)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-crisis px-5 py-3 text-sm font-semibold text-black transition hover:bg-crisis-soft disabled:opacity-50"
              >
                {!wallet.address ? (
                  <>
                    <Wallet size={16} />
                    Connect wallet to open
                  </>
                ) : busy ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {state.phase === 'wallet' ? 'Confirm in wallet' : 'Opening standoff'}
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Open standoff
                  </>
                )}
              </button>
              <p className="text-center text-xs text-chalk-faint">
                open_standoff is deterministic and settles in seconds on Studionet.
              </p>
            </form>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        title="Open standoff"
        onConfirm={doSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}

function Field({ label, hint, counter, children }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-chalk">
          {label}
          {hint && <span className="ml-2 text-xs text-chalk-faint">{hint}</span>}
        </span>
        {counter && <span className="font-mono text-[11px] text-chalk-faint">{counter}</span>}
      </div>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
