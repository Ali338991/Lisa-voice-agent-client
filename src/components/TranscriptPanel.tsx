'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Sparkles } from 'lucide-react';

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

interface TranscriptPanelProps {
  messages: TranscriptMessage[];
  isVisible: boolean;
  agentName?: string;
}

function relativeTime(date: Date): string {
  const sec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ago`;
}

function MessageBubble({
  message,
  agentName,
}: {
  message: TranscriptMessage;
  agentName?: string;
}) {
  const isAgent = message.role === 'agent';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      transition={{ type: 'spring', damping: 20, stiffness: 300 }}
      className={`flex gap-2 ${isAgent ? 'flex-row' : 'flex-row-reverse'}`}
    >
      {isAgent && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-500/90 text-white">
          <Sparkles className="h-4 w-4" />
        </div>
      )}
      <div className={`flex max-w-[85%] flex-col ${isAgent ? 'items-start' : 'items-end'}`}>
        <span className="mb-0.5 px-1 text-[10px] text-slate-500">
          {isAgent ? agentName ?? 'AI' : 'You'} · {relativeTime(message.timestamp)}
        </span>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isAgent
              ? 'rounded-tl-md bg-white/10 text-slate-100'
              : 'rounded-tr-md bg-blue-600/80 text-white'
          }`}
        >
          {message.text}
        </div>
      </div>
    </motion.div>
  );
}

export default function TranscriptPanel({
  messages,
  isVisible,
  agentName,
}: TranscriptPanelProps) {
  const bottomRefDesktop = useRef<HTMLDivElement>(null);
  const bottomRefMobile = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVisible) return;
    bottomRefDesktop.current?.scrollIntoView({ behavior: 'smooth' });
    bottomRefMobile.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Desktop: right side panel */}
          <motion.aside
            key="transcript-desktop"
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="
              fixed right-0 top-0 z-40 hidden h-full w-[380px] flex-col
              border-l border-white/10 bg-white/5 backdrop-blur-2xl
              md:flex
            "
          >
            <div className="flex flex-1 flex-col overflow-hidden p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">Conversation</span>
                {messages.length > 0 && (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-400">
                    {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                  </span>
                )}
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain pr-1">
                {messages.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center py-16 text-center"
                  >
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-slate-500">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <p className="text-sm text-slate-500">
                      Your conversation will appear here
                    </p>
                  </motion.div>
                ) : (
                  <>
                    {messages.map((msg) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        agentName={agentName}
                      />
                    ))}
                    <div ref={bottomRefDesktop} />
                  </>
                )}
              </div>
              <div className="mt-3 shrink-0 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="text-xs text-slate-500">Speak to reply...</p>
              </div>
            </div>
          </motion.aside>

          {/* Mobile: bottom sheet */}
          <motion.div
            key="transcript-mobile"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 300 }}
            className="
              fixed bottom-0 left-0 right-0 z-40 flex max-h-[50vh] flex-col
              rounded-t-2xl border-t border-white/10 bg-white/5 backdrop-blur-2xl
              md:hidden
            "
          >
            <div className="flex shrink-0 justify-center py-2">
              <div className="h-1 w-10 rounded-full bg-white/20" />
            </div>
            <div className="flex flex-1 flex-col overflow-hidden px-4 pb-6">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">Conversation</span>
                {messages.length > 0 && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
                    {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                  </span>
                )}
              </div>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain">
                {messages.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center py-10 text-center"
                  >
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-slate-500">
                      <MessageSquare className="h-5 w-5" />
                    </div>
                    <p className="text-xs text-slate-500">
                      Your conversation will appear here
                    </p>
                  </motion.div>
                ) : (
                  <>
                    {messages.map((msg) => (
                      <MessageBubble
                        key={msg.id}
                        message={msg}
                        agentName={agentName}
                      />
                    ))}
                    <div ref={bottomRefMobile} />
                  </>
                )}
              </div>
              <div className="mt-2 shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <p className="text-xs text-slate-500">Speak to reply...</p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
