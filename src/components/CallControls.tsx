'use client';

import { motion } from 'framer-motion';
import { MessageSquare, Mic, MicOff, PhoneOff } from 'lucide-react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CallControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
  onToggleTranscript: () => void;
  isTranscriptVisible: boolean;
}

// ---------------------------------------------------------------------------
// Sub-component
// ---------------------------------------------------------------------------

interface ControlButtonProps {
  onClick: () => void;
  label: string;
  size?: 'normal' | 'large';
  className?: string;
  children: React.ReactNode;
}

function ControlButton({
  onClick,
  label,
  size = 'normal',
  className = '',
  children,
}: ControlButtonProps) {
  const dimension = size === 'large' ? 'w-16 h-16' : 'w-12 h-12';

  return (
    <motion.button
      onClick={onClick}
      aria-label={label}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
      className={`
        ${dimension}
        flex cursor-pointer select-none items-center justify-center
        rounded-full shadow-lg ring-1 ring-white/10
        focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50
        ${className}
      `}
    >
      {children}
    </motion.button>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * CallControls
 *
 * A fixed, centered pill at the bottom of the screen with mute, end-call,
 * and transcript-toggle buttons. Rendered at z-60 so it floats above
 * TranscriptPanel (z-50) when the transcript is open.
 */
export default function CallControls({
  isMuted,
  onToggleMute,
  onEndCall,
  onToggleTranscript,
  isTranscriptVisible,
}: CallControlsProps) {
  return (
    <div className="pointer-events-none fixed bottom-6 left-0 right-0 z-60 flex justify-center">
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="
          pointer-events-auto
          flex items-center gap-4
          rounded-full border border-white/10
          bg-black/60 px-6 py-3
          shadow-2xl backdrop-blur-xl
        "
      >
        {/* Mute / Unmute */}
        <ControlButton
          onClick={onToggleMute}
          label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          className={
            isMuted
              ? 'bg-red-500 text-white hover:bg-red-400'
              : 'bg-white text-gray-900 hover:bg-gray-100'
          }
        >
          {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
        </ControlButton>

        {/* End Call */}
        <ControlButton
          onClick={onEndCall}
          label="End call"
          size="large"
          className="bg-red-600 text-white hover:bg-red-500"
        >
          <PhoneOff size={22} />
        </ControlButton>

        {/* Transcript Toggle */}
        <ControlButton
          onClick={onToggleTranscript}
          label={isTranscriptVisible ? 'Hide transcript' : 'Show transcript'}
          className={
            isTranscriptVisible
              ? 'bg-blue-500 text-white hover:bg-blue-400'
              : 'bg-white text-gray-900 hover:bg-gray-100'
          }
        >
          <MessageSquare size={20} />
        </ControlButton>
      </motion.div>
    </div>
  );
}
