'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Mic, Phone } from 'lucide-react';

import AudioVisualizer from '@/components/AudioVisualizer';
import CallControls from '@/components/CallControls';
import TranscriptPanel from '@/components/TranscriptPanel';
import { useVoiceAgent } from '@/hooks/useVoiceAgent';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Format seconds as MM:SS */
function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/** Map the hook's machine-readable status to a user-facing label. */
const STATUS_LABEL = {
  listening: 'Listening...',
  speaking: 'Speaking...',
  thinking: 'Thinking...',
  idle: '',
} as const;

// ---------------------------------------------------------------------------
// Background sub-components (visual only — no logic)
// ---------------------------------------------------------------------------

const PARTICLE_COUNT = 24;

function FloatingParticles({ speed = 1 }: { speed?: number }) {
  // Stable seed so particles don't re-randomise on every render.
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    x: ((i * 37 + 11) % 97),
    y: ((i * 53 + 7) % 89),
    size: 2 + (i % 3),
    delay: (i % 5) * 0.4,
    duration: 4 + (i % 4),
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-agent-blue/20"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
          animate={{ y: [0, -20, 0], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: p.duration / speed, repeat: Infinity, delay: p.delay }}
        />
      ))}
    </div>
  );
}

function RippleRings() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="absolute h-64 w-64 rounded-full border-2 border-agent-blue/40"
          initial={{ scale: 0.5, opacity: 0.6 }}
          animate={{ scale: 2.5, opacity: 0 }}
          transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function CallScreen() {
  // ── UI-only state ─────────────────────────────────────────────────────────
  const [showTranscript, setShowTranscript] = useState(true);

  // ── LiveKit connection (all data + methods) ───────────────────────────────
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

  // ── Derived values ────────────────────────────────────────────────────────
  const isConnected = connectionState === 'connected';
  const isConnecting = connectionState === 'connecting' || connectionState === 'disconnecting';
  const isIdle = connectionState === 'idle';

  const bgClass = isConnected
    ? 'from-gray-900 via-gray-950 to-blue-950'
    : 'from-gray-950 via-gray-950 to-blue-950/80';

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className={`relative min-h-screen bg-linear-to-br ${bgClass}`}>
      <FloatingParticles speed={isConnecting ? 2 : 1} />

      <AnimatePresence mode="wait">

        {/* ── STATE 1: IDLE ─────────────────────────────────────────────── */}
        {isIdle && (
          <motion.div
            key="idle"
            className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Mic icon with pulse ring */}
            <motion.div
              className="mb-8 flex items-center justify-center"
              animate={{ scale: [1, 1.02, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <div className="relative">
                <motion.div
                  className="absolute inset-0 rounded-full bg-agent-blue/30"
                  animate={{ scale: [1, 1.5, 1.5], opacity: [0.6, 0, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <div className="relative flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-gray-800/80 shadow-2xl sm:h-32 sm:w-32">
                  <Mic className="h-12 w-12 text-agent-blue sm:h-14 sm:w-14" />
                </div>
              </div>
            </motion.div>

            <motion.h1
              className="mb-2 text-2xl font-semibold text-white sm:text-3xl"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              AI Support Agent
            </motion.h1>

            <motion.p
              className="mb-10 text-sm text-gray-400 sm:text-base"
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              Click to start a conversation
            </motion.p>

            {/* Error message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-6 max-w-sm rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-400"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Start Call button */}
            <motion.button
              onClick={connect}
              className="flex items-center gap-2 rounded-full bg-gradient-to-r from-agent-blue to-agent-purple px-8 py-4 font-medium text-white shadow-lg shadow-agent-blue/25 transition-shadow hover:shadow-agent-purple/30"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Phone className="h-5 w-5" />
              Start Call
            </motion.button>
          </motion.div>
        )}

        {/* ── STATE 2: CONNECTING / DISCONNECTING ───────────────────────── */}
        {isConnecting && (
          <motion.div
            key="connecting"
            className="relative flex min-h-screen flex-col items-center justify-center px-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <RippleRings />

            <motion.div
              className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-gray-800/80 sm:h-32 sm:w-32"
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              <Loader2 className="h-12 w-12 text-agent-blue sm:h-14 sm:w-14" />
            </motion.div>

            <motion.p
              className="mt-8 text-lg text-gray-300"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              {connectionState === 'disconnecting' ? 'Ending call...' : 'Connecting...'}
            </motion.p>
          </motion.div>
        )}

        {/* ── STATE 3: CONNECTED ────────────────────────────────────────── */}
        {isConnected && (
          <motion.div
            key="connected"
            className="relative flex min-h-screen flex-col items-center justify-center px-4 pb-28 pt-8 sm:pt-12"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Audio visualizer */}
            <AudioVisualizer
              audioLevel={audioLevel}
              isActive={true}
              agentStatus={agentStatus}
            />

            {/* Agent status label */}
            <AnimatePresence mode="wait">
              {agentStatus !== 'idle' && (
                <motion.p
                  key={agentStatus}
                  className="mt-6 font-mono text-lg text-gray-300"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.2 }}
                >
                  {STATUS_LABEL[agentStatus]}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Call duration */}
            <p className="mt-2 font-mono text-2xl tabular-nums text-white">
              {formatDuration(callDuration)}
            </p>
          </motion.div>
        )}

      </AnimatePresence>

      {/* ── Overlays (only when connected) ───────────────────────────────── */}
      {isConnected && (
        <>
          <TranscriptPanel
            messages={transcript}
            isVisible={showTranscript}
          />
          <CallControls
            isMuted={isMuted}
            onToggleMute={toggleMute}
            onEndCall={disconnect}
            onToggleTranscript={() => setShowTranscript((v) => !v)}
            isTranscriptVisible={showTranscript}
          />
        </>
      )}
    </div>
  );
}
