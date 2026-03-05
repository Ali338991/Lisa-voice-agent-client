'use client';

import { motion } from 'framer-motion';
import { MessageSquare, Mic, MicOff, PhoneOff } from 'lucide-react';

interface CallControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
  onToggleTranscript: () => void;
  isTranscriptVisible: boolean;
  hasUnreadMessages?: boolean;
}

export default function CallControls({
  isMuted,
  onToggleMute,
  onEndCall,
  onToggleTranscript,
  isTranscriptVisible,
  hasUnreadMessages = false,
}: CallControlsProps) {
  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 24, opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="fixed bottom-6 left-0 right-0 z-50 flex justify-center px-4"
    >
      <div className="flex items-end gap-6 rounded-2xl border border-white/10 bg-white/5 px-8 py-5 shadow-xl backdrop-blur-xl">
        {/* Mute */}
        <div className="flex flex-col items-center gap-2">
          <motion.button
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`
              flex h-14 w-14 items-center justify-center rounded-full
              focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50
              ${isMuted ? 'bg-red-500/20 text-red-400' : 'bg-white/10 text-white'}
            `}
          >
            {isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </motion.button>
          <span className={`text-[11px] font-medium ${isMuted ? 'text-red-400' : 'text-slate-500'}`}>
            Mute
          </span>
        </div>

        {/* End Call */}
        <div className="flex flex-col items-center gap-2">
          <motion.button
            onClick={onEndCall}
            aria-label="End call"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            animate={{
              boxShadow: [
                '0 0 24px -4px rgba(239, 68, 68, 0.4)',
                '0 0 32px -2px rgba(239, 68, 68, 0.5)',
                '0 0 24px -4px rgba(239, 68, 68, 0.4)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="
              flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white
              shadow-lg shadow-red-500/25
              focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400
              hover:bg-red-600
            "
          >
            <PhoneOff className="h-7 w-7" />
          </motion.button>
          <span className="text-[11px] font-medium text-slate-500">End</span>
        </div>

        {/* Chat / Transcript */}
        <div className="flex flex-col items-center gap-2">
          <motion.button
            onClick={onToggleTranscript}
            aria-label={isTranscriptVisible ? 'Hide transcript' : 'Show transcript'}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`
              relative flex h-14 w-14 items-center justify-center rounded-full
              focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50
              ${isTranscriptVisible ? 'bg-violet-500/20 text-violet-400' : 'bg-white/10 text-white'}
            `}
          >
            <MessageSquare className="h-6 w-6" />
            {hasUnreadMessages && !isTranscriptVisible && (
              <span
                className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400"
                aria-hidden
              />
            )}
          </motion.button>
          <span className="text-[11px] font-medium text-slate-500">Chat</span>
        </div>
      </div>
    </motion.div>
  );
}
