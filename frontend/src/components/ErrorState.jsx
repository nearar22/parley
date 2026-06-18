import { Component } from 'react';
import { AlertTriangle, RotateCw, ExternalLink } from 'lucide-react';
import { EXPLORER, CONTRACT_ADDRESS, addressUrl } from '../lib/contract.js';

// Inline error panel with a retry and an explorer link. Used for failed reads
// so the surrounding chrome keeps rendering.
export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
      <div
        className="flex h-14 w-14 items-center justify-center rounded-2xl border border-crisis/40 bg-crisis/10 text-crisis"
        style={{ boxShadow: '0 0 28px -6px rgba(244,63,94,0.5)' }}
      >
        <AlertTriangle size={26} />
      </div>
      <h2 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-chalk">
        Could not read the chain
      </h2>
      <p className="mt-2 max-w-md text-sm text-chalk-dim">
        {message || 'The contract state could not be read right now. The network may be busy.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full bg-crisis px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-crisis-soft"
          >
            <RotateCw size={15} />
            Retry
          </button>
        )}
        <a
          href={addressUrl(CONTRACT_ADDRESS)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-void-line px-5 py-2.5 text-sm text-chalk-dim transition hover:text-chalk"
        >
          <ExternalLink size={15} />
          View contract on explorer
        </a>
      </div>
      <span className="sr-only">{EXPLORER}</span>
    </div>
  );
}

// A class-based error boundary so a render-time crash in the console does not
// take down the whole app; the chrome (header/footer) stays mounted.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Surfaced to the console for debugging; UI shows the recovery panel.
    // eslint-disable-next-line no-console
    console.error('Parley render error', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          message="Something went wrong rendering this view."
          onRetry={this.handleRetry}
        />
      );
    }
    return this.props.children;
  }
}

export default ErrorState;
