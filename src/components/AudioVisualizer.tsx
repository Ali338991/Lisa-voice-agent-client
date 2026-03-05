'use client';

import { useEffect, useRef } from 'react';

// --- Types ---

export type AgentStatus = 'listening' | 'speaking' | 'thinking' | 'idle';

export interface AudioVisualizerProps {
  audioLevel: number;
  isActive: boolean;
  agentStatus: AgentStatus;
}

// --- Constants ---

const RADIUS = 150;
const BAR_COUNT = 48;
const BAR_WIDTH = 4;
const BAR_MIN_HEIGHT = 8;
const BAR_MAX_HEIGHT = 52;
const INNER_RADIUS = 70; // orb area
const SMOOTHING = 0.12;
const PIXEL_RATIO = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 2) : 2;

// Status colors: [start, end] for gradient (CSS-style hex for canvas)
const STATUS_COLORS: Record<AgentStatus, [string, string]> = {
  listening: ['#60a5fa', '#22d3ee'], // blue-400 to cyan-400
  speaking: ['#c084fc', '#f472b6'],   // purple-400 to pink-400
  thinking: ['#fbbf24', '#fb923c'],   // amber-400 to orange-400
  idle: ['#9ca3af', '#6b7280'],       // gray-400 to gray-500
};

// --- Helpers ---

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function AudioVisualizer({
  audioLevel,
  isActive,
  agentStatus,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barHeightsRef = useRef<number[]>(Array(BAR_COUNT).fill(0));
  const orbPulseRef = useRef(0);
  const animationRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = RADIUS * 2 + 80; // extra for glow
    const center = size / 2;
    canvas.width = size * PIXEL_RATIO;
    canvas.height = size * PIXEL_RATIO;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(PIXEL_RATIO, PIXEL_RATIO);

    let time = 0;

    const draw = () => {
      time += 0.016; // ~60fps
      const bars = barHeightsRef.current;
      const [colorStart, colorEnd] = STATUS_COLORS[agentStatus];

      // Base level from audioLevel with status-based boost
      const levelMultiplier =
        agentStatus === 'speaking' ? 1.4 : agentStatus === 'listening' ? 0.7 : 1;
      const baseLevel = clamp(audioLevel * levelMultiplier, 0, 1);

      // Target heights for each bar
      for (let i = 0; i < BAR_COUNT; i++) {
        const angle = (i / BAR_COUNT) * Math.PI * 2;
        let target: number;

        if (agentStatus === 'thinking') {
          const wave = Math.sin(time * 2 + angle * 3) * 0.4 + 0.5;
          target = baseLevel * 0.5 + wave * 0.5;
        } else {
          const random = Math.sin(angle * 7 + time * 3) * 0.15 + 0.85;
          target = baseLevel * random;
        }

        const targetHeight =
          BAR_MIN_HEIGHT + target * (BAR_MAX_HEIGHT - BAR_MIN_HEIGHT);
        bars[i] = lerp(bars[i], isActive ? targetHeight : 0, SMOOTHING);
      }

      // Orb pulse: stronger when speaking
      const pulseAmount =
        agentStatus === 'speaking' ? 0.25 : agentStatus === 'listening' ? 0.1 : 0.15;
      orbPulseRef.current = lerp(
        orbPulseRef.current,
        1 + Math.sin(time * 2) * pulseAmount,
        0.08
      );
      const orbScale = orbPulseRef.current;

      // Clear
      ctx.clearRect(0, 0, size, size);

      // Outer glow (shadow)
      const glowGradient = ctx.createRadialGradient(
        center,
        center,
        RADIUS - 20,
        center,
        center,
        RADIUS + 40
      );
      glowGradient.addColorStop(0, 'transparent');
      glowGradient.addColorStop(0.6, 'transparent');
      glowGradient.addColorStop(1, `${colorStart}18`);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(center, center, RADIUS + 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bars
      const barGradient = ctx.createLinearGradient(0, center + RADIUS, 0, center - RADIUS);
      barGradient.addColorStop(0, colorStart);
      barGradient.addColorStop(1, colorEnd);
      ctx.fillStyle = barGradient;
      ctx.strokeStyle = 'transparent';

      for (let i = 0; i < BAR_COUNT; i++) {
        const angle = (i / BAR_COUNT) * Math.PI * 2 - Math.PI / 2;
        const x = center + Math.cos(angle) * RADIUS;
        const y = center + Math.sin(angle) * RADIUS;
        const height = bars[i];
        const halfWidth = BAR_WIDTH / 2;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(-halfWidth, 0, BAR_WIDTH, height, 2);
        } else {
          ctx.rect(-halfWidth, 0, BAR_WIDTH, height);
        }
        ctx.fill();
        ctx.restore();
      }

      // Center orb
      const orbRadius = INNER_RADIUS * orbScale;
      const orbGradient = ctx.createRadialGradient(
        center - orbRadius * 0.3,
        center - orbRadius * 0.3,
        0,
        center,
        center,
        orbRadius
      );
      orbGradient.addColorStop(0, `${colorStart}ee`);
      orbGradient.addColorStop(0.5, `${colorStart}99`);
      orbGradient.addColorStop(1, `${colorStart}22`);
      ctx.fillStyle = orbGradient;
      ctx.beginPath();
      ctx.arc(center, center, orbRadius, 0, Math.PI * 2);
      ctx.fill();

      // Orb inner highlight
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.arc(
        center - orbRadius * 0.2,
        center - orbRadius * 0.2,
        orbRadius * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [audioLevel, isActive, agentStatus]);

  return (
    <div
      className="relative w-full max-w-[380px] aspect-square flex items-center justify-center mx-auto"
      style={{ minWidth: 0 }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full object-contain drop-shadow-2xl"
        style={{
          filter: 'drop-shadow(0 0 24px currentColor)',
          color: STATUS_COLORS[agentStatus][0],
        }}
      />
    </div>
  );
}
