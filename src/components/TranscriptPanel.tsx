'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

interface TranscriptPanelProps {
  messages: TranscriptMessage[];
  isVisible: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ---------------------------------------------------------------------------
// Message bubble
// ---------------------------------------------------------------------------

function MessageBubble({ message }: { message: TranscriptMessage }) {
  const isAgent = message.role === 'agent';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className={`flex flex-col gap-1 ${isAgent ? 'items-start' : 'items-end'}`}
    >
      {/* Role label */}
      <span className="select-none px-1 text-[11px] font-medium text-gray-400">
        {isAgent ? 'Agent' : 'You'}
      </span>

      {/* Bubble */}
      <div
        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isAgent
            ? 'rounded-tl-sm bg-gray-800 text-gray-100'
            : 'rounded-tr-sm bg-blue-600 text-white'
        }`}
      >
        {message.text}
      </div>

      {/* Timestamp */}
      <span className="select-none px-1 text-[10px] text-gray-500">
        {formatTime(message.timestamp)}
      </span>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * TranscriptPanel
 *
 * Slides up from the bottom of the screen and displays a scrollable chat-
 * bubble transcript. Auto-scrolls to the latest message.
 */
export default function TranscriptPanel({ messages, isVisible }: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever messages change.
  useEffect(() => {
    if (!isVisible) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="transcript-panel"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34, mass: 0.9 }}
          className="
            fixed bottom-0 left-0 right-0 z-50
            flex max-h-[40vh] flex-col
            rounded-t-2xl border-t border-white/10
            bg-black/70 backdrop-blur-xl
          "
        >
          {/* Grab handle */}
          <div className="flex shrink-0 justify-center pb-1 pt-3">
            <div className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          {/* Scroll container — pb-24 keeps content above CallControls bar */}
          <div
            ref={scrollRef}
            className="flex flex-col gap-4 overflow-y-auto px-4 pb-24 pt-2"
          >
            {messages.length === 0 ? (
              <motion.p
                key="empty-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="select-none py-6 text-center text-sm text-gray-500"
              >
                Conversation will appear here...
              </motion.p>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
              </AnimatePresence>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
