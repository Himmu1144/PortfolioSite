"use client";

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { workCategories, type WorkCategory } from "@/content";

const EASE = [0.22, 1, 0.36, 1] as const;
const N = workCategories.length;

/** Hand-placed sky positions (% of viewport) + which side the card opens on.
 *  Focus order jumps around the sky so every rocket flight is different. */
const SKY: { x: number; y: number; flip?: boolean }[] = [
  { x: 30, y: 18 }, // 01 voice — top centre-left
  { x: 64, y: 62, flip: true }, // 02 automations — lower right
  { x: 43, y: 40 }, // 03 crm — centre
  { x: 76, y: 20, flip: true }, // 04 web & saas — top right
  { x: 15, y: 48 }, // 05 internal tools — mid left
  { x: 38, y: 70 }, // 06 experiments — lower centre
];

/* ---------- sparse background stars (cursor repel) ---------- */
function SparseStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: 80 }, () => ({
      hx: Math.random(),
      hy: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.5 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.2 + Math.random() * 0.7, // slow, soothing twinkle
      violet: Math.random() < 0.2,
    }));

    let mx = -9999;
    let my = -9999;
    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = e.clientX - rect.left;
      my = e.clientY - rect.top;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    let raf: number;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const homeX = s.hx * w;
        const homeY = s.hy * h;
        const dx = homeX + s.ox - mx;
        const dy = homeY + s.oy - my;
        const distSq = dx * dx + dy * dy;
        if (distSq < 8100 && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const f = ((90 - dist) / 90) * 2.4;
          s.ox += (dx / dist) * f;
          s.oy += (dy / dist) * f;
        }
        s.ox *= 0.92;
        s.oy *= 0.92;
        const tw = reduced ? 0.6 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        ctx.beginPath();
        ctx.arc(homeX + s.ox, homeY + s.oy, s.r * (0.8 + 0.3 * tw), 0, Math.PI * 2);
        ctx.fillStyle = s.violet
          ? `rgba(124, 92, 255, ${0.15 + 0.35 * tw})`
          : `rgba(235, 235, 245, ${0.12 + 0.3 * tw})`;
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
  );
}

/* ---------- faint celestial chart grid: dashed circles + degree marks ---------- */
function ChartGrid() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      {[260, 430, 620].map((r) => (
        <circle
          key={r}
          cx={760}
          cy={470}
          r={r}
          fill="none"
          stroke="rgba(235,235,245,0.05)"
          strokeWidth={1}
          strokeDasharray="2 8"
        />
      ))}
      <line
        x1={760}
        y1={-100}
        x2={760}
        y2={1000}
        stroke="rgba(235,235,245,0.03)"
        strokeDasharray="2 10"
      />
      <line
        x1={-100}
        y1={470}
        x2={1700}
        y2={470}
        stroke="rgba(235,235,245,0.03)"
        strokeDasharray="2 10"
      />
      <text x={1240} y={200} fill="rgba(235,235,245,0.07)" fontSize={13}>
        30°
      </text>
      <text x={330} y={760} fill="rgba(235,235,245,0.07)" fontSize={13}>
        60°
      </text>
      <text x={180} y={300} fill="rgba(235,235,245,0.06)" fontSize={13}>
        12h
      </text>
    </svg>
  );
}

/* ---------- an icon constellation drawn in stars ---------- */
function Constellation({
  cat,
  active,
}: {
  cat: WorkCategory;
  active: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full overflow-visible transition-[filter] duration-700"
      style={{
        filter: active
          ? "drop-shadow(0 0 10px rgba(124,92,255,0.9))"
          : "drop-shadow(0 0 2px rgba(235,235,245,0.15))",
      }}
    >
      {/* Lines ignite violet when the rocket arrives */}
      <motion.path
        d={cat.constellation.path}
        fill="none"
        initial={false}
        animate={{
          stroke: active ? "#a78fff" : "rgba(235,235,245,0.18)",
          strokeWidth: active ? 1.6 : 1,
        }}
        transition={{ duration: 0.5, ease: EASE, delay: active ? 0.85 : 0 }}
      />
      {cat.constellation.points.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          initial={false}
          animate={{
            r: active ? 3 : 1.9,
            fill: active ? "#ffffff" : "rgba(235,235,245,0.7)",
            opacity: active ? 1 : 0.65,
          }}
          transition={{ duration: 0.35, delay: active ? 0.9 + 0.05 * i : 0 }}
        />
      ))}
    </svg>
  );
}

/* ---------- rocket: launches from the kid, bursts on the active constellation ---------- */
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  violet: boolean;
};
type Rocket = {
  fx: number;
  fy: number;
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  t: number;
  trail: { x: number; y: number }[];
};

function RocketFx({
  active,
  targets,
}: {
  active: number;
  targets: React.RefObject<(HTMLDivElement | null)[]>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fx = useRef<{ rockets: Rocket[]; sparks: Spark[]; raf: number; running: boolean }>({
    rockets: [],
    sparks: [],
    raf: 0,
    running: false,
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      const el = targets.current?.[active];
      if (!canvas || !el) return;
      const cRect = canvas.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const tx = r.left - cRect.left + r.width / 2;
      const ty = r.top - cRect.top + r.height / 2 - 14; // aim at the glyph, not the label
      const fxp = 150;
      const fyp = cRect.height - 72;
      const cx = (fxp + tx) / 2 - 100;
      const cy = Math.min(fyp, ty) - 130;

      const state = fx.current;
      state.rockets = [{ fx: fxp, fy: fyp, cx, cy, tx, ty, t: 0, trail: [] }];

      if (!state.running) {
        state.running = true;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(cRect.width * dpr);
        canvas.height = Math.round(cRect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        let last = performance.now();
        const loop = (now: number) => {
          const dt = Math.min((now - last) / 1000, 0.05);
          last = now;
          ctx.clearRect(0, 0, cRect.width, cRect.height);

          for (const rk of state.rockets) {
            rk.t = Math.min(rk.t + dt / 0.65, 1);
            const e = 1 - Math.pow(1 - rk.t, 2);
            const x =
              (1 - e) * (1 - e) * rk.fx + 2 * (1 - e) * e * rk.cx + e * e * rk.tx;
            const y =
              (1 - e) * (1 - e) * rk.fy + 2 * (1 - e) * e * rk.cy + e * e * rk.ty;
            rk.trail.unshift({ x, y });
            if (rk.trail.length > 14) rk.trail.pop();

            for (let i = 0; i < rk.trail.length - 1; i++) {
              const a = (1 - i / rk.trail.length) * 0.7;
              ctx.beginPath();
              ctx.moveTo(rk.trail[i].x, rk.trail[i].y);
              ctx.lineTo(rk.trail[i + 1].x, rk.trail[i + 1].y);
              ctx.strokeStyle =
                i < 3 ? `rgba(255,255,255,${a})` : `rgba(124,92,255,${a * 0.9})`;
              ctx.lineWidth = Math.max(0.5, 2 * (1 - i / rk.trail.length));
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.95)";
            ctx.fill();

            if (rk.t >= 1) {
              for (let i = 0; i < 26; i++) {
                const ang = (Math.PI * 2 * i) / 26 + Math.random() * 0.4;
                const speed = 40 + Math.random() * 110;
                state.sparks.push({
                  x: rk.tx,
                  y: rk.ty,
                  vx: Math.cos(ang) * speed,
                  vy: Math.sin(ang) * speed,
                  life: 0.6 + Math.random() * 0.5,
                  age: 0,
                  violet: Math.random() < 0.6,
                });
              }
            }
          }
          state.rockets = state.rockets.filter((r) => r.t < 1);

          for (const s of state.sparks) {
            s.age += dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vy += 70 * dt;
            const a = Math.max(0, 1 - s.age / s.life);
            ctx.beginPath();
            ctx.arc(s.x, s.y, 1.6 * a + 0.4, 0, Math.PI * 2);
            ctx.fillStyle = s.violet
              ? `rgba(159, 130, 255, ${a})`
              : `rgba(255, 255, 255, ${a * 0.9})`;
            ctx.fill();
          }
          state.sparks = state.sparks.filter((s) => s.age < s.life);

          if (state.rockets.length > 0 || state.sparks.length > 0) {
            state.raf = requestAnimationFrame(loop);
          } else {
            ctx.clearRect(0, 0, cRect.width, cRect.height);
            state.running = false;
          }
        };
        state.raf = requestAnimationFrame(loop);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [active, targets]);

  useEffect(() => {
    const state = fx.current;
    return () => cancelAnimationFrame(state.raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full md:block"
      aria-hidden
    />
  );
}

/* ---------- telescope kid placeholder (3D video-frame kid replaces this later) ---------- */
function TelescopeKid({ aimDeg }: { aimDeg: number | null }) {
  // Tube is drawn at ~-8°; rotate the difference, clamped to plausible angles
  const rot =
    aimDeg === null ? -30 : Math.max(-75, Math.min(12, aimDeg + 8));
  return (
    <svg
      viewBox="0 0 220 120"
      className="kid-silhouette pointer-events-none absolute -bottom-1 left-0 z-10 hidden w-[240px] md:block lg:w-[280px]"
      aria-hidden
    >
      <path d="M-10 120 L-10 102 Q70 84 140 100 Q190 110 230 106 L230 120 Z" fill="#050506" />
      <g fill="#050506">
        <circle cx="64" cy="52" r="7.4" />
        <path d="M58 58 Q55 70 57 84 Q57.5 88 61 88 L69 88 Q72 88 72 84 Q73 68 70 58 Z" />
        <path d="M59 88 L58 104 Q58 106 60.5 106 Q63 106 63 104 L63.5 88 Z" />
        <path d="M67 88 L67.5 104 Q67.5 106 70 106 Q72.5 106 72.5 104 L71.5 88 Z" />
        <path d="M70 62 Q76 60 82 62 L82 66 Q76 64.5 70 66 Z" />
        <path d="M88 70 L80 104 L82.5 104 L90 72 Z" />
        <path d="M88 70 L96 104 L93.5 104 L86 72 Z" />
        <path d="M87.5 70 L87.5 104 L89.5 104 L89.5 70 Z" />
        <g
          style={{
            transform: `rotate(${rot}deg)`,
            transformOrigin: "88px 68px",
            transformBox: "view-box",
            transition: "transform 0.7s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <path d="M84 65 L118 59 Q121 58.5 121 61 L121 63 Q121 65.5 118 65 L84 71 Q81 71.5 81 68.5 Q81 65.5 84 65 Z" />
          <path d="M118 58.5 L126 57 Q128 56.7 128 59 L128 61.5 Q128 63.8 126 63.5 L118 65.5 Z" />
        </g>
      </g>
    </svg>
  );
}

/* ---------- the sky-map showcase ---------- */
export default function WorkShowcase() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const constellationRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [openCat, setOpenCat] = useState<number | null>(null);
  const [aimDeg, setAimDeg] = useState<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(N - 1, Math.max(0, Math.floor(v * N)));
    setActive(idx);
  });

  // Telescope tracks the active constellation across the sky
  useEffect(() => {
    const el = constellationRefs.current[active];
    const sec = sectionRef.current;
    if (!el || !sec) return;
    const s = sec.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const kx = s.left + 150;
    const ky = s.bottom - 100;
    const deg =
      (Math.atan2(r.top + r.height / 2 - ky, r.left + r.width / 2 - kx) * 180) /
      Math.PI;
    setAimDeg(deg);
  }, [active]);

  // Lock page scroll while the detail panel is open
  useEffect(() => {
    document.documentElement.style.overflow = openCat !== null ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [openCat]);

  return (
    <div
      ref={wrapRef}
      id="work"
      className="relative"
      style={{ height: `${N * 100}vh` }}
    >
      <section
        ref={sectionRef}
        className="sticky top-0 flex h-svh flex-col overflow-hidden"
      >
        <SparseStars />
        <ChartGrid />

        {/* Edge vignette for calm */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 75% 70% at 50% 45%, transparent 55%, rgba(10,10,11,0.55) 100%)",
          }}
          aria-hidden
        />

        {/* Header */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-6 pt-24 md:pt-28">
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-accent" />
            <p className="text-xs tracking-[0.3em] uppercase text-accent">
              Selected work
            </p>
          </div>
        </div>

        {/* ---- Desktop sky map ---- */}
        <div className="relative hidden flex-1 md:block">
          {workCategories.map((c, i) => {
            const isActive = active === i;
            const pos = SKY[i];
            return (
              <div
                key={c.id}
                className="absolute"
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                }}
              >
                {/* Glyph + halo */}
                <div
                  ref={(el) => {
                    constellationRefs.current[i] = el;
                  }}
                  onClick={() => setOpenCat(i)}
                  className="relative cursor-pointer"
                  style={{
                    width: isActive ? 148 : 112,
                    height: isActive ? 148 : 112,
                    transition: "width 0.6s, height 0.6s",
                  }}
                >
                  {/* Soft halo behind the active constellation */}
                  <div
                    className="pointer-events-none absolute -inset-10 rounded-full transition-opacity duration-700"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(124,92,255,0.16) 0%, transparent 65%)",
                      opacity: isActive ? 1 : 0,
                    }}
                    aria-hidden
                  />
                  <Constellation cat={c} active={isActive} />
                </div>

                {/* Label */}
                <div
                  className={`mt-2 flex items-baseline gap-2 whitespace-nowrap transition-all duration-500 ${
                    isActive ? "" : "opacity-45"
                  } ${pos.flip ? "justify-end" : ""}`}
                >
                  <span
                    className={`text-[10px] ${
                      isActive ? "text-accent" : "text-faint"
                    }`}
                  >
                    0{i + 1}
                  </span>
                  <span
                    className={`text-xs font-medium uppercase transition-all duration-500 ${
                      isActive
                        ? "tracking-[0.35em] text-accent [text-shadow:0_0_12px_rgba(124,92,255,0.6)]"
                        : "tracking-[0.25em] text-muted"
                    }`}
                  >
                    {c.name}
                  </span>
                </div>

                {/* Card beside the active constellation (flips near the right edge) */}
                <AnimatePresence>
                  {isActive && (
                    <motion.button
                      onClick={() => setOpenCat(i)}
                      initial={{ opacity: 0, x: pos.flip ? -16 : 16, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.45, ease: EASE, delay: 0.95 }}
                      className={`group absolute top-1/2 z-10 flex -translate-y-1/2 cursor-pointer items-center gap-4 text-left ${
                        pos.flip
                          ? "right-full mr-8 flex-row-reverse"
                          : "left-full ml-8"
                      }`}
                    >
                      <span className="block w-[320px] rounded-xl border border-accent/25 bg-surface/90 p-3 shadow-[0_0_36px_rgba(124,92,255,0.1)] backdrop-blur-md">
                        <span className="flex items-center gap-3">
                          <span className="relative flex h-[72px] w-27 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-background/70">
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 text-foreground">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </span>
                            </span>
                            <span className="placeholder absolute bottom-1 left-1 right-1 truncate text-center !text-[9px]">
                              {c.image}
                            </span>
                          </span>
                          <span className="block min-w-0 flex-1">
                            {c.metric ? (
                              <span className="block font-[family-name:var(--font-display)] text-base font-bold leading-tight text-accent">
                                {c.metric.value}{" "}
                                <span className="text-xs font-normal text-muted">
                                  {c.metric.label}
                                </span>
                              </span>
                            ) : (
                              <span className="block font-[family-name:var(--font-display)] text-sm font-bold leading-tight text-foreground">
                                {c.name}
                              </span>
                            )}
                            <span className="mt-1 line-clamp-3 block text-[11px] leading-snug text-muted">
                              {c.blurb.startsWith("[") ? (
                                <span className="placeholder">{c.blurb}</span>
                              ) : (
                                c.blurb
                              )}
                            </span>
                          </span>
                        </span>
                      </span>

                      {/* Notched arrow — the door into this category */}
                      <svg
                        viewBox="0 0 48 48"
                        className={`h-9 w-9 shrink-0 fill-accent drop-shadow-[0_0_10px_rgba(124,92,255,0.45)] transition-transform duration-300 ${
                          pos.flip
                            ? "rotate-180 group-hover:-translate-x-1.5"
                            : "group-hover:translate-x-1.5"
                        } group-hover:scale-110`}
                        aria-hidden
                      >
                        <path d="M4 16 L20 16 L20 8 L44 24 L20 40 L20 32 L4 32 L12 24 Z" />
                      </svg>
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        {/* ---- Mobile fallback: simple focused list ---- */}
        <div className="relative flex flex-1 flex-col justify-center gap-1 px-6 md:hidden">
          {workCategories.map((c, i) => {
            const isActive = active === i;
            return (
              <div key={c.id}>
                <button
                  onClick={() => setOpenCat(i)}
                  className="flex w-full items-baseline gap-3 py-2 text-left"
                  style={{ opacity: isActive ? 1 : 0.3 }}
                >
                  <span className={`text-xs ${isActive ? "text-accent" : "text-faint"}`}>
                    0{i + 1}
                  </span>
                  <span
                    className={`font-[family-name:var(--font-display)] text-2xl font-bold uppercase leading-none ${
                      isActive ? "text-accent" : "text-foreground"
                    }`}
                  >
                    {c.name}
                  </span>
                </button>
                {isActive && (
                  <p className="mb-2 ml-8 text-xs text-muted">
                    {c.blurb.startsWith("[") ? (
                      <span className="placeholder">{c.blurb}</span>
                    ) : (
                      c.blurb
                    )}{" "}
                    <span className="text-accent">Tap to open →</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Progress */}
        <div className="absolute bottom-6 right-6 z-10 font-[family-name:var(--font-display)] text-sm text-faint">
          <span className="text-accent">0{active + 1}</span> / 0{N}
        </div>

        <TelescopeKid aimDeg={aimDeg} />
        <RocketFx active={active} targets={constellationRefs} />
      </section>

      {/* Category detail panel — slides in from the right */}
      <AnimatePresence>
        {openCat !== null && (
          <motion.div
            className="fixed inset-0 z-50 overflow-y-auto bg-background"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <div className="mx-auto flex min-h-svh w-full max-w-6xl flex-col px-6 py-10">
              <div className="flex items-center justify-between">
                <p className="text-xs tracking-[0.25em] uppercase text-faint">
                  <span className="text-accent">0{openCat + 1}</span> — Selected
                  work
                </p>
                <button
                  onClick={() => setOpenCat(null)}
                  className="group flex items-center gap-2 text-sm font-medium tracking-[0.15em] uppercase hover:text-accent transition-colors"
                >
                  Close
                  <span className="text-lg leading-none transition-transform duration-300 group-hover:rotate-90">
                    ✕
                  </span>
                </button>
              </div>

              <h2 className="mt-10 font-[family-name:var(--font-display)] text-4xl font-bold uppercase md:text-6xl">
                {workCategories[openCat].name}
              </h2>

              <div className="mt-10 flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border">
                <p className="p-10 text-center text-sm text-muted">
                  Project showcase for this category coming here.{" "}
                  <span className="placeholder">
                    [{workCategories[openCat].id.toUpperCase()}-CONTENT]
                  </span>
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
