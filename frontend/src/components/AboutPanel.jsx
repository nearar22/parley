import { useState } from 'react';
import { Info, Copy, ExternalLink, Droplets, Check, Radio } from 'lucide-react';
import Drawer from './Drawer.jsx';
import {
  CONTRACT_ADDRESS,
  DEPLOY_TX,
  EXPLORER,
  FAUCET,
  NETWORK_NAME,
  CHAIN_ID,
  TURN_BUDGET,
  addressUrl,
  txUrl,
} from '../lib/contract.js';

const STEPS = [
    ['Open a standoff', 'Set a title, a tense scenario, and the demand made of the counterpart. Public views withhold the exact live tension.'],
  ['Send messages', 'Across up to six turns, write to the counterpart. A GenLayer AI replies in character and validators agree on how the message moved the situation.'],
  ['Watch it settle', 'The withheld tension shifts each turn. The standoff settles RESOLVED when it cools to the calm bound, or BREAKDOWN if it breaks past the line or the budget runs out.'],
];

export default function AboutPanel({ open, onClose }) {
  const [copied, setCopied] = useState('');
  const copy = (text, key) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(''), 1500);
    });
  };

  return (
    <Drawer open={open} onClose={onClose} side="right" width="max-w-md" label="About Parley">
      <div className="p-6 pt-14">
        <div className="flex items-center gap-2 text-crisis">
          <Info size={18} />
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-chalk">
            About Parley
          </h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-chalk-dim">
          Parley is an on-chain AI crisis negotiation. You open a standoff, then talk a wary
          counterpart down (or watch it all break apart) across a handful of turns. The counterpart
          is a GenLayer AI; validators reach consensus on how each message lands. The numeric
          contract interface withholds the exact tension while a standoff is live and exposes only a coarse pressure reading. This is not cryptographic privacy.
        </p>

        <h3 className="mt-7 font-display text-sm font-semibold uppercase tracking-wide text-chalk">
          How it works
        </h3>
        <ol className="mt-3 space-y-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-crisis/40 bg-crisis/10 font-mono text-xs text-crisis">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-chalk">{title}</p>
                <p className="text-xs text-chalk-dim">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-void-line bg-void/40 px-4 py-3 text-sm text-chalk-dim">
          <Radio size={16} className="shrink-0 text-crisis" />
          <span>
            Each standoff runs a {TURN_BUDGET}-turn budget. AI consensus writes can take one to five
            minutes; the console confirms by reading the new turn back from chain.
          </span>
        </div>

        <h3 className="mt-7 font-display text-sm font-semibold uppercase tracking-wide text-chalk">
          Contract
        </h3>
        <div className="mt-3 space-y-2.5">
          <InfoRow label="Network">
            <span className="text-chalk">
              {NETWORK_NAME}, chain {CHAIN_ID}
            </span>
          </InfoRow>
          <CopyRow
            label="Address"
            value={CONTRACT_ADDRESS}
            href={addressUrl(CONTRACT_ADDRESS)}
            copied={copied === 'addr'}
            onCopy={() => copy(CONTRACT_ADDRESS, 'addr')}
          />
          <CopyRow
            label="Deploy tx"
            value={DEPLOY_TX}
            href={txUrl(DEPLOY_TX)}
            copied={copied === 'tx'}
            onCopy={() => copy(DEPLOY_TX, 'tx')}
          />
        </div>

        <div className="mt-6 flex flex-col gap-2">
          <a
            href={FAUCET}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-full border border-crisis/40 bg-crisis/10 px-5 py-2.5 text-sm font-semibold text-crisis transition hover:bg-crisis/20"
          >
            <Droplets size={16} />
            Claim test GEN from the faucet
          </a>
          <a
            href={EXPLORER}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-full border border-void-line px-5 py-2.5 text-sm text-chalk-dim transition hover:text-chalk"
          >
            <ExternalLink size={16} />
            Open the block explorer
          </a>
        </div>
      </div>
    </Drawer>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-void-line bg-void/40 px-4 py-2.5 text-sm">
      <span className="text-chalk-faint">{label}</span>
      {children}
    </div>
  );
}

function CopyRow({ label, value, href, copied, onCopy }) {
  return (
    <div className="rounded-xl border border-void-line bg-void/40 px-4 py-2.5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-chalk-faint">{label}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            className="text-chalk-faint transition hover:text-crisis"
            aria-label={`Copy ${label}`}
          >
            {copied ? <Check size={14} className="text-crisis" /> : <Copy size={14} />}
          </button>
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-chalk-faint transition hover:text-crisis"
            aria-label={`Open ${label} on explorer`}
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
      <p className="mt-1 break-all font-mono text-xs text-chalk-dim">{value}</p>
    </div>
  );
}
