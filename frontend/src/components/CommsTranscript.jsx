import { useEffect, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { MessagesSquare } from 'lucide-react';
import MessageBubble from './MessageBubble.jsx';

// The turn-by-turn comms channel for one standoff. Auto-scrolls to the latest
// turn. The most recent turn is flagged fresh so it animates in with a bloom.
export default function CommsTranscript({ turns = [], freshTurnNo = null }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length]);

  if (!turns.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-void-line bg-void-raised">
          <MessagesSquare size={22} className="text-chalk-faint" />
        </div>
        <p className="text-sm text-chalk-dim">No turns yet.</p>
        <p className="max-w-xs text-xs text-chalk-faint">
          Open the negotiation with your first message. The counterpart will reply in character.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AnimatePresence initial={false}>
        {turns.map((t) => (
          <MessageBubble key={t.turn} turn={t} fresh={t.turn === freshTurnNo} />
        ))}
      </AnimatePresence>
      <div ref={endRef} />
    </div>
  );
}
