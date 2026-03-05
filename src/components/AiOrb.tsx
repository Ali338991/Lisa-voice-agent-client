'use client';

import { type AgentStatus } from '@/hooks/useVoiceAgent';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export type OrbState = 'idle' | 'connecting' | 'connected';

export interface AiOrbProps {
  state: OrbState;
  /** Only used when state === 'connected' */
  agentStatus?: AgentStatus;
  /** 0–1, only used when state === 'connected' for scale pulse */
  audioLevel?: number;
  /** Optional image URL to show inside the orb (e.g. agent avatar or logo). Falls back to icon. */
  imageUrl?: string | null;
}

const CONNECTED_GRADIENTS: Record<AgentStatus, string> = {
  idle: 'from-slate-400 to-slate-500',
  listening: 'from-slate-400 to-slate-500',
  speaking: 'from-violet-500 to-fuchsia-500',
  thinking: 'from-amber-400 to-orange-500',
};

const CONNECTED_GLOW: Record<AgentStatus, string> = {
  idle: 'shadow-[0_0_60px_rgba(148,163,184,0.25)]',
  listening: 'shadow-[0_0_60px_rgba(148,163,184,0.25)]',
  speaking: 'shadow-[0_0_80px_rgba(139,92,246,0.5)]',
  thinking: 'shadow-[0_0_70px_rgba(251,191,36,0.4)]',
};

export default function AiOrb({
  state,
  agentStatus = 'idle',
  audioLevel = 0,
  imageUrl,
}: AiOrbProps) {
  const isIdle = state === 'idle';
  const isConnecting = state === 'connecting';
  const isConnected = state === 'connected';
  const showImage = imageUrl && imageUrl.trim() !== '';

  const scale = isConnected
    ? 0.95 + (audioLevel || 0) * 0.2
    : 1;

  return (
    <div className="relative flex items-center justify-center">
      {/* Ripple rings (connecting only) */}
      {isConnecting && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute h-72 w-72 rounded-full border-2 border-violet-400/50"
              initial={{ scale: 0.6, opacity: 0.7 }}
              animate={{ scale: 2.2, opacity: 0 }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.45,
              }}
            />
          ))}
        </div>
      )}

      {/* Orb container — size responsive */}
      <motion.div
        className="relative z-10 flex items-center justify-center"
        animate={{
          scale,
        }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        {/* Outer glow ring (connected only, matches orb color) */}
        {isConnected && (
          <div
            className={`absolute h-[280px] w-[280px] rounded-full md:h-[320px] md:w-[320px] ${CONNECTED_GLOW[agentStatus]}`}
            style={{
              background: 'transparent',
              filter: 'blur(20px)',
            }}
          />
        )}

        {/* Main orb — organic blob shape for all states, with inner image/icon */}
        <div
          className={`
            relative h-[200px] w-[200px] overflow-hidden md:h-[280px] md:w-[280px]
            rounded-[60%_40%_30%_70%_/_60%_30%_70%_40%]
            ${isIdle ? 'animate-[orb-float_4s_ease-in-out_infinite,orb-pulse_3s_ease-in-out_infinite] bg-gradient-to-br from-slate-400/90 to-blue-800/70 shadow-[0_0_50px_-5px_rgba(100,116,139,0.4),0_0_80px_-15px_rgba(30,58,138,0.3)]' : ''}
            ${isConnecting ? 'bg-gradient-to-br from-blue-500/90 to-violet-600/80 shadow-[0_0_60px_-5px_rgba(59,130,246,0.5)]' : ''}
            ${isConnected ? `animate-[blob-morph_8s_ease-in-out_infinite] bg-gradient-to-br ${CONNECTED_GRADIENTS[agentStatus]}` : ''}
          `}
          style={
            isConnected
              ? {
                  boxShadow: `0 0 60px -10px var(--tw-gradient-from), 0 0 100px -20px var(--tw-gradient-to)`,
                }
              : undefined
          }
        >
          {/* Inner image or icon — centered inside the orb */}
          <div className="absolute inset-0 flex items-center justify-center p-[18%] md:p-[20%]">
            {showImage ? (
              <div className="relative h-full w-full overflow-hidden rounded-full bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl!}
                  alt="Agent"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full bg-white/10 text-white/90">
                <Sparkles className="h-[40%] w-[40%] md:h-[36%] md:w-[36%]" strokeWidth={1.5} />
              </div>
            )}
          </div>

          {/* Connecting: 3 orbiting dots */}
          {isConnecting && (
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                className="absolute flex items-center justify-center"
                style={{ width: 56, height: 56 }}
                animate={{ rotate: 360 }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
              >
                {[0, 1, 2].map((i) => {
                  const angle = (i * 2 * Math.PI) / 3;
                  const r = 28;
                  return (
                    <div
                      key={i}
                      className="absolute h-2.5 w-2.5 rounded-full bg-white/95"
                      style={{
                        left: 28 + r * Math.cos(angle) - 5,
                        top: 28 + r * Math.sin(angle) - 5,
                      }}
                    />
                  );
                })}
              </motion.div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
