import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Wallet,
  ChevronDown,
  LogOut,
  Droplets,
  ExternalLink,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import { shortAddr } from '../lib/format.js';
import { makeWalletClient, FAUCET, NETWORK_NAME, addressUrl } from '../lib/contract.js';

// Real MetaMask wallet chip with a dropdown: address + copy, balance, faucet,
// explorer link, and disconnect. The faucet link lives only here (and in the
// about panel), never as a header chip.
export default function WalletButton({ wallet }) {
  const { address, onRightChain, connecting, connect, disconnect, switchChain, error } = wallet;
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [balance, setBalance] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadBalance() {
      if (!address) {
        setBalance(null);
        return;
      }
      try {
        const client = makeWalletClient(address);
        const bal = await client.getBalance({ address });
        if (cancelled) return;
        const gen = Number(bal) / 1e18;
        setBalance(gen);
      } catch {
        if (!cancelled) setBalance(null);
      }
    }
    loadBalance();
    return () => {
      cancelled = true;
    };
  }, [address, open]);

  const copyAddr = () => {
    if (!address) return;
    navigator.clipboard?.writeText(address).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (!address) {
    return (
      <div className="flex flex-col items-end">
        <button
          type="button"
          onClick={connect}
          disabled={connecting}
          className="inline-flex items-center gap-2 rounded-full border border-crisis/40 bg-crisis/10 px-4 py-2 text-sm font-semibold text-crisis transition hover:bg-crisis/20 disabled:opacity-60"
        >
          <Wallet size={16} />
          {connecting ? 'Connecting' : 'Connect wallet'}
        </button>
        {error && <span className="mt-1 max-w-[200px] text-right text-xs text-crisis-soft">{error}</span>}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-full border border-void-line bg-void-panel/70 px-3 py-2 text-sm text-chalk transition hover:border-crisis/40"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: onRightChain ? '#f43f5e' : '#5E5E68',
            boxShadow: onRightChain ? '0 0 8px #f43f5e' : 'none',
          }}
        />
        <span className="font-mono">{shortAddr(address)}</span>
        <ChevronDown size={14} className="text-chalk-faint" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-void-line bg-void-panel/97 p-2 shadow-panel backdrop-blur"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="menu"
            >
              <div className="px-3 py-2">
                <p className="text-xs text-chalk-faint">Connected to</p>
                <p className="text-sm font-medium text-chalk">{NETWORK_NAME} testnet</p>
              </div>

              {!onRightChain && (
                <button
                  type="button"
                  onClick={() => {
                    switchChain();
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-crisis-soft transition hover:bg-crisis/10"
                >
                  <AlertTriangle size={15} />
                  Switch to {NETWORK_NAME}
                </button>
              )}

              <div className="flex items-center justify-between rounded-xl px-3 py-2 text-sm">
                <span className="text-chalk-faint">Balance</span>
                <span className="font-mono text-chalk">
                  {balance === null ? '...' : `${balance.toFixed(4)} GEN`}
                </span>
              </div>

              <button
                type="button"
                onClick={copyAddr}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-chalk-dim transition hover:bg-white/5 hover:text-chalk"
              >
                {copied ? <Check size={15} className="text-crisis" /> : <Copy size={15} />}
                {copied ? 'Address copied' : 'Copy address'}
              </button>

              <a
                href={addressUrl(address)}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-chalk-dim transition hover:bg-white/5 hover:text-chalk"
              >
                <ExternalLink size={15} />
                View on explorer
              </a>

              <a
                href={FAUCET}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-chalk-dim transition hover:bg-white/5 hover:text-chalk"
              >
                <Droplets size={15} />
                Claim test GEN
              </a>

              <div className="my-1 h-px bg-void-line" />
              <p className="truncate px-3 py-1 font-mono text-xs text-chalk-faint">{address}</p>
              <button
                type="button"
                onClick={() => {
                  disconnect();
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-crisis transition hover:bg-crisis/10"
              >
                <LogOut size={15} />
                Disconnect
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
