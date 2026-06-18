import { Radio, Info } from 'lucide-react';
import WalletButton from './WalletButton.jsx';
import { NETWORK_NAME } from '../lib/contract.js';

// Brand, network badge, and the wallet chip with dropdown. No faucet chip here
// by design: the faucet link lives in the wallet dropdown and the about panel.
export default function Header({ wallet, onAbout }) {
  return (
    <header className="sticky top-0 z-30 border-b border-void-line/70 bg-black/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-crisis/40 bg-crisis/10"
            style={{ boxShadow: '0 0 20px rgba(244,63,94,0.32)' }}
          >
            <Radio size={18} className="text-crisis" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-chalk">
              Parley
            </h1>
            <p className="text-[11px] tracking-wide text-chalk-faint">AI crisis negotiation</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-void-line bg-void-panel/50 px-3 py-1.5 text-xs text-chalk-dim sm:flex">
            <span
              className="h-1.5 w-1.5 rounded-full bg-crisis"
              style={{ boxShadow: '0 0 6px #f43f5e' }}
            />
            {NETWORK_NAME} testnet
          </span>
          <button
            type="button"
            onClick={onAbout}
            className="hidden items-center gap-1.5 rounded-full border border-void-line px-3 py-2 text-sm text-chalk-dim transition hover:text-chalk sm:flex"
          >
            <Info size={15} />
            About
          </button>
          <WalletButton wallet={wallet} />
        </div>
      </div>
    </header>
  );
}
