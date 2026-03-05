'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ear, Loader2, Phone, Radio } from 'lucide-react';

import AiOrb from '@/components/AiOrb';
import CallControls from '@/components/CallControls';
import Particles from '@/components/Particles';
import TranscriptPanel from '@/components/TranscriptPanel';
import {
  AGENT_AVATAR_URL,
  AGENT_NAME,
  CALENDLY_URL,
  COMPANY_NAME,
  FOOTER_LINE,
  IDLE_SUBTITLE,
  LOCATION,
  TAGLINE,
  WEBSITE_URL,
} from '@/config/agent';
import { useVoiceAgent, type AgentStatus } from '@/hooks/useVoiceAgent';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const STATUS_CONFIG: Record<
  AgentStatus,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  listening: { label: 'Listening...', icon: Ear },
  speaking: { label: 'Speaking...', icon: Radio },
  thinking: { label: 'Thinking...', icon: Loader2 },
  idle: { label: '', icon: Loader2 },
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function CallScreen() {
  const [showTranscript, setShowTranscript] = useState(true);

  const {
    connectionState,
    isMuted,
    agentStatus,
    transcript,
    callDuration,
    audioLevel,
    error,
    connect,
    disconnect,
    toggleMute,
  } = useVoiceAgent();

  const isIdle = connectionState === 'idle';
  const isConnecting =
    connectionState === 'connecting' || connectionState === 'disconnecting';
  const isConnected = connectionState === 'connected';

  const orbState: 'idle' | 'connecting' | 'connected' = isIdle
    ? 'idle'
    : isConnecting
      ? 'connecting'
      : 'connected';

  const statusConfig = STATUS_CONFIG[agentStatus];
  const hasUnreadMessages = transcript.length > 0 && !showTranscript;

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-gradient-to-br from-gray-950 via-slate-950 to-gray-950">
      {/* Subtle animated grain (CSS noise overlay) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      <Particles speed={isConnecting ? 1.4 : 1} />

      {/* Top bar — company name centered, status on right */}
      <header className="relative z-10 flex shrink-0 items-center justify-between px-4 py-4 md:px-8">
        <div className="w-8" aria-hidden />
        <div className="flex flex-col items-center gap-0.5">
          <h1 className="font-serif text-xl tracking-wide text-white/95 md:text-2xl">
            {COMPANY_NAME}
          </h1>
          <span className="text-[10px] uppercase tracking-widest text-slate-500 md:text-xs">
            AI & Software Engineering
          </span>
        </div>
        <div className="flex items-center justify-end gap-2">
          {isConnected ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400"
            >
              Live
            </motion.div>
          ) : (
            <span className="text-xs text-slate-500">Voice agent</span>
          )}
        </div>
      </header>

      {/* Main content — centered, no scroll */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-4">
        <AnimatePresence mode="wait">
          {/* ── STATE 1: IDLE ─────────────────────────────────────────────── */}
          {isIdle && (
            <motion.div
              key="idle"
              className="flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <AiOrb state="idle" imageUrl={AGENT_AVATAR_URL} />
              </motion.div>
              <motion.h2
                className="mt-8 font-serif text-3xl font-light tracking-tight text-white md:text-4xl"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                {AGENT_NAME}
              </motion.h2>
              <motion.p
                className="mt-2 max-w-md text-center text-sm leading-relaxed text-slate-400"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                {IDLE_SUBTITLE}
              </motion.p>
              <motion.p
                className="mt-3 max-w-sm text-center text-xs text-slate-500"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {TAGLINE}
              </motion.p>

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-4 max-w-sm text-center text-sm text-red-400"
                >
                  {error}
                </motion.p>
              )}

              <motion.div
                className="mt-10 flex flex-col items-center gap-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <motion.button
                  onClick={connect}
                  aria-label="Start call"
                  className="group relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/30 transition-shadow hover:shadow-emerald-400/40"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/30 opacity-0 group-hover:opacity-100" />
                  <Phone className="h-8 w-8" />
                </motion.button>
                <span className="text-xs text-slate-500">Start call</span>
              </motion.div>
            </motion.div>
          )}

          {/* ── STATE 2: CONNECTING / DISCONNECTING ──────────────────────── */}
          {isConnecting && (
            <motion.div
              key="connecting"
              className="flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <AiOrb state="connecting" imageUrl={AGENT_AVATAR_URL} />
              <motion.p
                className="mt-8 flex items-center gap-2 text-lg text-slate-300"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {connectionState === 'disconnecting'
                  ? 'Ending call...'
                  : 'Connecting...'}
                {connectionState === 'connecting' && (
                  <span className="inline-flex gap-1">
                    <motion.span
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.6, repeat: Infinity }}
                    >
                      .
                    </motion.span>
                    <motion.span
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    >
                      .
                    </motion.span>
                    <motion.span
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    >
                      .
                    </motion.span>
                  </span>
                )}
              </motion.p>
            </motion.div>
          )}

          {/* ── STATE 3: CONNECTED ────────────────────────────────────────── */}
          {isConnected && (
            <motion.div
              key="connected"
              className="flex flex-col items-center"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <AiOrb
                state="connected"
                agentStatus={agentStatus}
                audioLevel={audioLevel}
                imageUrl={AGENT_AVATAR_URL}
              />
              <p className="mt-6 font-serif text-2xl font-light text-white">
                {AGENT_NAME}
              </p>
              <p className="mt-1 font-mono text-lg tabular-nums text-slate-500">
                {formatDuration(callDuration)}
              </p>
              <AnimatePresence mode="wait">
                {agentStatus !== 'idle' && statusConfig.label && (
                  <motion.p
                    key={agentStatus}
                    className="mt-2 flex items-center gap-2 text-slate-400"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.2 }}
                  >
                    {statusConfig.icon === Loader2 ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <statusConfig.icon className="h-4 w-4" />
                    )}
                    {AGENT_NAME} is {statusConfig.label.toLowerCase()}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer: only in IDLE — company identity & CTA from knowledge base */}
      {isIdle && (
        <footer className="relative z-10 shrink-0 space-y-2 py-6 text-center">
          <p className="text-xs text-slate-500">{FOOTER_LINE}</p>
          <p className="text-xs text-slate-600">
            {COMPANY_NAME} · {LOCATION}
          </p>
          <div className="flex items-center justify-center gap-4 text-xs">
            <a
              href={WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 underline decoration-slate-600 underline-offset-2 transition hover:text-slate-400"
            >
              metasoftic.com
            </a>
            <span className="text-slate-700">·</span>
            <a
              href={CALENDLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-500/90 underline decoration-emerald-500/30 underline-offset-2 transition hover:text-emerald-400"
            >
              Book a free call
            </a>
          </div>
        </footer>
      )}

      {/* Overlays when connected */}
      {isConnected && (
        <>
          <TranscriptPanel
            messages={transcript}
            isVisible={showTranscript}
            agentName={AGENT_NAME}
          />
          <CallControls
            isMuted={isMuted}
            onToggleMute={toggleMute}
            onEndCall={disconnect}
            onToggleTranscript={() => setShowTranscript((v) => !v)}
            isTranscriptVisible={showTranscript}
            hasUnreadMessages={hasUnreadMessages}
          />
        </>
      )}
    </div>
  );
}
