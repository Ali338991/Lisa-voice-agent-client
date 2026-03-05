'use client';

const PARTICLE_COUNT = 28;

/** Stable particle positions/delays (no random at runtime = no hydration mismatch). */
const PARTICLES = Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
  id: i,
  x: ((i * 37 + 11) % 98),
  y: ((i * 53 + 7) % 92),
  size: 1.5 + (i % 4) * 0.5,
  delay: (i % 6) * 0.5,
  duration: 6 + (i % 5),
}));

export default function Particles({ speed = 1 }: { speed?: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      {PARTICLES.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full bg-white/15"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            animationName: 'particle-float',
            animationDuration: `${p.duration / speed}s`,
            animationTimingFunction: 'ease-in-out',
            animationIterationCount: 'infinite',
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
