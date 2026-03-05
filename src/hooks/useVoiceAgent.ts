'use client';

/**
 * useVoiceAgent
 *
 * Manages the full lifecycle of a LiveKit room connection for the Lisa AI
 * voice-calling agent: token retrieval, room connect/disconnect, microphone
 * publishing, mute toggling, audio-level sampling, and transcript handling.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createLocalAudioTrack,
  LocalAudioTrack,
  Participant,
  Room,
  RoomEvent,
  Track,
  TrackPublication,
  TranscriptionSegment,
} from 'livekit-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnecting';
export type AgentStatus = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

export interface TokenResponse {
  token: string;
  room_name: string;
  url: string;
}

export interface UseVoiceAgentReturn {
  connectionState: ConnectionState;
  isMuted: boolean;
  agentStatus: AgentStatus;
  transcript: TranscriptEntry[];
  callDuration: number;
  audioLevel: number;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  toggleMute: () => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** API base URL from env (e.g. https://api.example.com), fallback to localhost for dev. */
const API_BASE =
  (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) ||
  'http://localhost:8080';
const TOKEN_ENDPOINT = `${API_BASE.replace(/\/$/, '')}/api/token`;

/** How often (ms) to sample the local mic's audio level for the visualizer. */
const AUDIO_LEVEL_POLL_MS = 80;

/** How often (ms) to tick the call-duration counter. */
const DURATION_TICK_MS = 1000;

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Custom hook that manages a LiveKit voice room connection end-to-end.
 *
 * @example
 * const { connectionState, connect, disconnect, toggleMute, isMuted,
 *         agentStatus, transcript, callDuration, audioLevel, error } = useVoiceAgent();
 */
export function useVoiceAgent(): UseVoiceAgentReturn {
  // ── State ─────────────────────────────────────────────────────────────────
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>('idle');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [callDuration, setCallDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // ── Refs (do not trigger re-renders) ─────────────────────────────────────
  /** Active LiveKit Room instance. */
  const roomRef = useRef<Room | null>(null);
  /** Local microphone track published into the room. */
  const localTrackRef = useRef<LocalAudioTrack | null>(null);
  /** Prevents concurrent connect() calls. */
  const isConnectingRef = useRef(false);
  /** setInterval handle for audio-level polling. */
  const audioLevelIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  /** setInterval handle for call-duration ticking. */
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Stop and clear the audio-level polling interval. */
  const stopAudioLevelPolling = useCallback(() => {
    if (audioLevelIntervalRef.current !== null) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  /** Stop and clear the call-duration interval. */
  const stopDurationTimer = useCallback(() => {
    if (durationIntervalRef.current !== null) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  /**
   * Start polling the local audio track's volume indicator at
   * AUDIO_LEVEL_POLL_MS intervals and push values into state.
   */
  const startAudioLevelPolling = useCallback(() => {
    stopAudioLevelPolling();

    audioLevelIntervalRef.current = setInterval(() => {
      const track = localTrackRef.current;
      if (track) {
        // getVolumeIndicator returns a value in [0, 1].
        const level = (track as LocalAudioTrack & { getVolumeIndicator?: () => number })
          .getVolumeIndicator?.() ?? 0;
        setAudioLevel(level);
      }
    }, AUDIO_LEVEL_POLL_MS);
  }, [stopAudioLevelPolling]);

  /** Start ticking callDuration once per second. */
  const startDurationTimer = useCallback(() => {
    stopDurationTimer();
    setCallDuration(0);

    durationIntervalRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, DURATION_TICK_MS);
  }, [stopDurationTimer]);

  /**
   * Tear down all room event listeners, release tracks, and disconnect.
   * Safe to call even if already disconnected.
   */
  const cleanupRoom = useCallback(async () => {
    stopAudioLevelPolling();
    stopDurationTimer();

    const room = roomRef.current;
    if (room) {
      room.removeAllListeners();

      if (room.state !== 'disconnected') {
        try {
          await room.disconnect();
        } catch (err) {
          console.error('[useVoiceAgent] Error during room.disconnect():', err);
        }
      }
      roomRef.current = null;
    }

    if (localTrackRef.current) {
      localTrackRef.current.stop();
      localTrackRef.current = null;
    }
  }, [stopAudioLevelPolling, stopDurationTimer]);

  // ── Room event handlers ───────────────────────────────────────────────────

  /**
   * Wire up all LiveKit RoomEvent listeners onto `room`.
   * Called once immediately after room.connect() succeeds.
   */
  const attachRoomListeners = useCallback(
    (room: Room) => {
      // Agent joins → update status to listening.
      room.on(RoomEvent.ParticipantConnected, (participant: Participant) => {
        console.info('[useVoiceAgent] Participant connected:', participant.identity);
        setAgentStatus('listening');
      });

      // Remote audio track available → attach to hidden <audio> element.
      room.on(
        RoomEvent.TrackSubscribed,
        (_track: Track, publication: TrackPublication, participant: Participant) => {
          console.info(
            '[useVoiceAgent] Track subscribed:',
            publication.kind,
            'from',
            participant.identity
          );

          if (publication.kind === Track.Kind.Audio) {
            const audioEl = publication.track?.attach();
            if (audioEl) {
              audioEl.style.display = 'none';
              document.body.appendChild(audioEl);
            }
          }
        }
      );

      // Infer agent speaking state from active speakers.
      room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        const agentSpeaking = speakers.some(
          (p) => p.identity !== room.localParticipant.identity
        );
        if (agentSpeaking) {
          setAgentStatus('speaking');
        } else if (room.state === 'connected') {
          setAgentStatus('listening');
        }
      });

      // Native LiveKit transcription segments.
      room.on(
        RoomEvent.TranscriptionReceived,
        (segments: TranscriptionSegment[], participant?: Participant) => {
          const isAgent =
            participant && participant.identity !== room.localParticipant.identity;

          setTranscript((prev) => {
            const updated = [...prev];

            for (const seg of segments) {
              const role: 'user' | 'agent' = isAgent ? 'agent' : 'user';
              const existing = updated.findIndex((e) => e.id === seg.id);

              if (existing !== -1) {
                // Update in-place for streaming partial transcripts.
                updated[existing] = { ...updated[existing], text: seg.text };
              } else {
                updated.push({ id: seg.id, role, text: seg.text, timestamp: new Date() });
              }
            }

            return updated;
          });
        }
      );

      // Fallback: custom JSON payloads over the data channel.
      room.on(RoomEvent.DataReceived, (payload: Uint8Array, participant?: Participant) => {
        try {
          const data = JSON.parse(new TextDecoder().decode(payload)) as Record<string, unknown>;

          // Agent-status update.
          if (typeof data.agent_status === 'string') {
            const statusMap: Record<string, AgentStatus> = {
              listening: 'listening',
              speaking: 'speaking',
              thinking: 'thinking',
              idle: 'idle',
            };
            const mapped = statusMap[data.agent_status];
            if (mapped) setAgentStatus(mapped);
          }

          // Transcript message.
          if (data.type === 'transcript' && typeof data.text === 'string') {
            const isAgent =
              participant && participant.identity !== room.localParticipant.identity;

            setTranscript((prev) => [
              ...prev,
              {
                id: typeof data.id === 'string' ? data.id : `${Date.now()}-${Math.random()}`,
                role: isAgent ? 'agent' : 'user',
                text: data.text as string,
                timestamp: new Date(),
              },
            ]);
          }
        } catch {
          // Non-JSON payload — ignore.
        }
      });

      // Externally triggered disconnect (network loss, server kick, etc.).
      room.on(RoomEvent.Disconnected, async () => {
        console.info('[useVoiceAgent] Room disconnected externally');
        await cleanupRoom();
        setConnectionState('idle');
        setAgentStatus('idle');
      });
    },
    [cleanupRoom]
  );

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Fetch a token, connect to the LiveKit room, publish microphone, and start
   * timers. No-ops if already connecting or connected.
   */
  const connect = useCallback(async () => {
    if (isConnectingRef.current || connectionState !== 'idle') {
      console.warn('[useVoiceAgent] connect() called while not idle — ignoring');
      return;
    }

    isConnectingRef.current = true;
    setConnectionState('connecting');
    setError(null);

    try {
      // 1. Fetch access token.
      const res = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        throw new Error(`Could not reach the server (${res.status}). Is server.py running?`);
      }

      const { token, url } = (await res.json()) as TokenResponse;

      if (!token || !url) {
        throw new Error("Server response was missing a token or URL.");
      }

      // 2. Create room.
      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      roomRef.current = room;

      // 3. Attach listeners before connecting so no events are missed.
      attachRoomListeners(room);

      // 4. Connect.
      await room.connect(url, token);
      console.info('[useVoiceAgent] Connected to room:', room.name);

      // 5. Publish microphone.
      const localTrack = await createLocalAudioTrack({
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });

      localTrackRef.current = localTrack;
      await room.localParticipant.publishTrack(localTrack);

      // 6. Flip state and start timers.
      setConnectionState('connected');
      setIsMuted(false);
      setAgentStatus('listening');
      startDurationTimer();
      startAudioLevelPolling();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection failed. Please try again.';
      console.error('[useVoiceAgent] connect() failed:', err);
      setError(message);
      await cleanupRoom();
      setConnectionState('idle');
      setAgentStatus('idle');
    } finally {
      isConnectingRef.current = false;
    }
  }, [connectionState, attachRoomListeners, startDurationTimer, startAudioLevelPolling, cleanupRoom]);

  /**
   * Gracefully disconnect and reset all state.
   */
  const disconnect = useCallback(async () => {
    if (connectionState === 'idle' || connectionState === 'disconnecting') return;

    setConnectionState('disconnecting');
    setAgentStatus('idle');

    await cleanupRoom();

    setConnectionState('idle');
    setCallDuration(0);
    setAudioLevel(0);
    setTranscript([]);
  }, [connectionState, cleanupRoom]);

  /**
   * Toggle local microphone mute. No-op if there is no active track.
   */
  const toggleMute = useCallback(() => {
    const track = localTrackRef.current;
    if (!track) return;

    if (isMuted) {
      track.unmute();
      setIsMuted(false);
    } else {
      track.mute();
      setIsMuted(true);
    }
  }, [isMuted]);

  // ── Cleanup on unmount ────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      void cleanupRoom();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Return ────────────────────────────────────────────────────────────────

  return {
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
  };
}
