import { ExternalLink } from 'lucide-react';
import { CONTRACT_ADDRESS, EXPLORER, NETWORK_NAME, addressUrl } from '../lib/contract.js';
import { shortAddr } from '../lib/format.js';

export default function Footer({ onAbout }) {
  return (
    <footer className="border-t border-void-line/70 bg-black/60">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-5 text-xs text-chalk-faint sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-display text-sm font-bold uppercase tracking-wide text-chalk-dim">
            Parley
          </span>
          <span>on-chain AI crisis negotiation</span>
          <span className="text-chalk-ghost">/</span>
          <span>{NETWORK_NAME} testnet</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={onAbout}
            className="transition hover:text-chalk"
          >
            About
          </button>
          <a
            href={addressUrl(CONTRACT_ADDRESS)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono transition hover:text-crisis"
          >
            <ExternalLink size={12} />
            Contract {shortAddr(CONTRACT_ADDRESS)}
          </a>
          <a
            href={EXPLORER}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 transition hover:text-crisis"
          >
            <ExternalLink size={12} />
            Explorer
          </a>
        </div>
      </div>
    </footer>
  );
}
