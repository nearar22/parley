import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, MessagesSquare, Radio } from 'lucide-react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import StandoffList from './components/StandoffList.jsx';
import NegotiationConsole from './components/NegotiationConsole.jsx';
import OpenStandoffPanel from './components/OpenStandoffPanel.jsx';
import AboutPanel from './components/AboutPanel.jsx';
import EmptyState from './components/EmptyState.jsx';
import { ErrorState, ErrorBoundary } from './components/ErrorState.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { useWallet } from './hooks/useWallet.js';
import { useParley } from './hooks/useParley.js';
import { useStandoff } from './hooks/useStandoff.js';

function ParleyApp() {
  const wallet = useWallet();
  const {
    standoffs,
    stats,
    loading,
    error,
    refresh,
    pausePolling,
    resumePolling,
  } = useParley();

  const [activeId, setActiveId] = useState(null);
  const [openPanel, setOpenPanel] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobileListOpen, setMobileListOpen] = useState(false);

  const {
    standoff: activeStandoff,
    loading: standoffLoading,
    error: standoffError,
    refresh: refreshStandoff,
    setStandoff,
    pausePolling: pauseStandoff,
    resumePolling: resumeStandoff,
  } = useStandoff(activeId);

  // Default selection: first standoff in the (newest-first) list.
  useEffect(() => {
    if (!activeId && standoffs.length > 0) {
      setActiveId(standoffs[0].id);
    }
  }, [standoffs, activeId]);

  const pollControls = useMemo(
    () => ({
      pausePolling: () => {
        pausePolling();
        pauseStandoff();
      },
      resumePolling: () => {
        resumePolling();
        resumeStandoff();
      },
    }),
    [pausePolling, resumePolling, pauseStandoff, resumeStandoff]
  );

  const handleSelect = useCallback((id) => {
    setActiveId(id);
    setMobileListOpen(false);
  }, []);

  const handleOpened = useCallback(
    (standoff) => {
      refresh();
      if (standoff?.id) setActiveId(standoff.id);
      setOpenPanel(false);
    },
    [refresh]
  );

  // When a turn confirms, fold the fresh standoff into local state and refresh
  // the list so its pressure / outcome stays in sync.
  const handleTurnConfirmed = useCallback(
    (fresh) => {
      if (fresh) setStandoff(fresh);
      refresh();
    },
    [setStandoff, refresh]
  );

  const isEmpty = !loading && !error && standoffs.length === 0;

  return (
    <div className="relative flex min-h-screen flex-col bg-black text-chalk">
      <div className="pointer-events-none fixed inset-0 crisis-vignette" />

      <Header wallet={wallet} onAbout={() => setAboutOpen(true)} />

      <main className="relative mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6 lg:grid lg:grid-cols-[340px_1fr] lg:gap-5">
        {/* Sidebar list, desktop */}
        <aside className="hidden lg:block">
          <div className="sticky top-[84px] h-[calc(100vh-180px)] rounded-3xl border border-void-line/70 bg-void-raised/40 p-4">
            {error && standoffs.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <button
                  type="button"
                  onClick={refresh}
                  className="rounded-full border border-crisis/40 bg-crisis/10 px-4 py-2 text-sm text-crisis"
                >
                  Retry reading standoffs
                </button>
              </div>
            ) : (
              <StandoffList
                standoffs={standoffs}
                loading={loading}
                activeId={activeId}
                onSelect={handleSelect}
                onOpenNew={() => setOpenPanel(true)}
              />
            )}
          </div>
        </aside>

        {/* Mobile list toggle */}
        <div className="flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileListOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-void-line bg-void-panel/50 px-4 py-2 text-sm text-chalk-dim"
          >
            <Menu size={16} />
            Standoffs ({standoffs.length})
          </button>
          <button
            type="button"
            onClick={() => setOpenPanel(true)}
            className="inline-flex items-center gap-2 rounded-full bg-crisis px-4 py-2 text-sm font-semibold text-black"
          >
            <Radio size={15} />
            Open
          </button>
        </div>

        {/* Console surface */}
        <section className="min-w-0">
          <div className="relative h-[calc(100vh-200px)] min-h-[560px] overflow-hidden rounded-3xl border border-void-line/70 bg-void-raised/30 lg:h-[calc(100vh-180px)]">
            <ErrorBoundary onRetry={refreshStandoff}>
              {isEmpty ? (
                <EmptyState onOpenNew={() => setOpenPanel(true)} />
              ) : error && standoffs.length === 0 ? (
                <ErrorState message={error} onRetry={refresh} />
              ) : !activeId ? (
                <ConsolePlaceholder onOpenNew={() => setOpenPanel(true)} />
              ) : (
                <NegotiationConsole
                  standoff={activeStandoff}
                  loading={standoffLoading}
                  error={standoffError}
                  onRefresh={refreshStandoff}
                  wallet={wallet}
                  pollControls={pollControls}
                  onTurnConfirmed={handleTurnConfirmed}
                />
              )}
            </ErrorBoundary>
          </div>
        </section>
      </main>

      <Footer onAbout={() => setAboutOpen(true)} />

      {/* Mobile list drawer */}
      <AnimatePresence>
        {mobileListOpen && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Standoff list"
          >
            <div
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMobileListOpen(false)}
            />
            <motion.div
              className="absolute left-0 top-0 flex h-full w-[min(360px,88vw)] flex-col border-r border-void-line bg-void-panel/97 p-4 pt-14 shadow-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            >
              <button
                type="button"
                onClick={() => setMobileListOpen(false)}
                className="absolute right-4 top-4 rounded-full border border-void-line bg-void/60 p-2 text-chalk-dim"
                aria-label="Close list"
              >
                <X size={16} />
              </button>
              <StandoffList
                standoffs={standoffs}
                loading={loading}
                activeId={activeId}
                onSelect={handleSelect}
                onOpenNew={() => {
                  setMobileListOpen(false);
                  setOpenPanel(true);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <OpenStandoffPanel
        open={openPanel}
        onClose={() => setOpenPanel(false)}
        wallet={wallet}
        pollControls={pollControls}
        onOpened={handleOpened}
      />
      <AboutPanel open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

function ConsolePlaceholder({ onOpenNew }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-void-line bg-void-raised animate-bloom-pulse">
        <MessagesSquare size={28} className="text-crisis" />
      </div>
      <h2 className="mt-5 font-display text-2xl font-bold uppercase tracking-wide text-chalk">
        Select a standoff
      </h2>
      <p className="mt-2 max-w-sm text-sm text-chalk-dim">
        Pick a standoff from the list to open its comms channel, or open a new one.
      </p>
      <button
        type="button"
        onClick={onOpenNew}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-crisis px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-crisis-soft"
      >
        <Radio size={15} />
        Open a standoff
      </button>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ParleyApp />
    </ToastProvider>
  );
}
