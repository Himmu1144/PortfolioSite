/**
 * dmind-style "light rain": thin violet streaks falling slowly from the top,
 * plus a soft glow rising from the floor. Pure CSS — no WebGL cost.
 * Streak params are deterministic (index-derived) so SSR/hydration match.
 */

const STREAKS = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 53 + 7) % 100}%`,
  delay: `${((i * 0.73) % 6).toFixed(2)}s`,
  duration: `${(7 + (i % 5) * 1.6).toFixed(2)}s`,
  height: `${90 + ((i * 37) % 150)}px`,
  opacity: 0.14 + ((i * 29) % 30) / 100,
}));

export default function LightRain() {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {STREAKS.map((s, i) => (
        <span
          key={i}
          className="rain-streak"
          style={{
            left: s.left,
            height: s.height,
            opacity: s.opacity,
            animationDelay: s.delay,
            animationDuration: s.duration,
          }}
        />
      ))}
      {/* Floor glow — the violet horizon */}
      <div
        className="absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          background:
            "radial-gradient(ellipse 85% 100% at 50% 115%, rgba(124,92,255,0.16) 0%, rgba(124,92,255,0.05) 45%, transparent 75%)",
        }}
      />
    </div>
  );
}
