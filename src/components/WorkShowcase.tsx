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
type LabelSide = "right" | "left" | "below";
const SKY: {
  x: number;
  y: number;
  label: LabelSide;
  card: "right" | "left";
}[] = [
  { x: 36, y: 10, label: "right", card: "right" }, // 01 voice — top centre
  { x: 60, y: 64, label: "right", card: "left" }, // 02 automations — lower right
  { x: 40, y: 32, label: "right", card: "right" }, // 03 crm — centre
  { x: 75, y: 13, label: "below", card: "left" }, // 04 web & saas — top right
  { x: 11, y: 40, label: "right", card: "right" }, // 05 internal tools — mid left
  { x: 24, y: 66, label: "left", card: "right" }, // 06 experiments — lower left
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
      {/* Large concentric chart circles, clearly visible like a star atlas */}
      {[220, 380, 545, 720].map((r) => (
        <circle
          key={r}
          cx={740}
          cy={430}
          r={r}
          fill="none"
          stroke="rgba(190,180,255,0.10)"
          strokeWidth={1}
          strokeDasharray="3 9"
        />
      ))}
      {/* Cross axes */}
      <line
        x1={740}
        y1={-150}
        x2={740}
        y2={1050}
        stroke="rgba(190,180,255,0.05)"
        strokeDasharray="2 10"
      />
      <line
        x1={-150}
        y1={430}
        x2={1750}
        y2={430}
        stroke="rgba(190,180,255,0.05)"
        strokeDasharray="2 10"
      />
      {/* Degree / hour markings around the chart */}
      <text x={260} y={165} fill="rgba(235,235,245,0.12)" fontSize={14}>
        60°
      </text>
      <text x={1350} y={310} fill="rgba(235,235,245,0.12)" fontSize={14}>
        30°
      </text>
      <text x={70} y={585} fill="rgba(235,235,245,0.10)" fontSize={14}>
        12h
      </text>
      <text x={1480} y={585} fill="rgba(235,235,245,0.10)" fontSize={14}>
        18h
      </text>
      <text x={1395} y={710} fill="rgba(235,235,245,0.10)" fontSize={14}>
        -30°
      </text>
      <text x={1150} y={870} fill="rgba(235,235,245,0.10)" fontSize={14}>
        -60°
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
          ? "drop-shadow(0 0 6px rgba(124,92,255,0.6))"
          : "none",
      }}
    >
      {/* Lines ignite violet when the rocket arrives */}
      <motion.path
        d={cat.constellation.path}
        fill="none"
        initial={false}
        animate={{
          stroke: active ? "#b7a4ff" : "rgba(235,235,245,0.28)",
          strokeWidth: active ? 1.2 : 0.7,
        }}
        transition={{ duration: 0.5, ease: EASE, delay: active ? 0.85 : 0 }}
      />
      <defs>
        {/* True light bloom: bright centre falling off to nothing */}
        <radialGradient id={`glow-a-${cat.id}`}>
          <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="25%" stopColor="rgba(167,140,255,0.55)" />
          <stop offset="60%" stopColor="rgba(124,92,255,0.18)" />
          <stop offset="100%" stopColor="rgba(124,92,255,0)" />
        </radialGradient>
        <radialGradient id={`glow-i-${cat.id}`}>
          <stop offset="0%" stopColor="rgba(235,235,245,0.7)" />
          <stop offset="45%" stopColor="rgba(235,235,245,0.15)" />
          <stop offset="100%" stopColor="rgba(235,235,245,0)" />
        </radialGradient>
      </defs>
      {cat.constellation.points.map(([x, y], i) => (
        <g key={i}>
          {/* Light bloom (gradient, not a flat ball) */}
          <motion.circle
            cx={x}
            cy={y}
            fill={active ? `url(#glow-a-${cat.id})` : `url(#glow-i-${cat.id})`}
            initial={false}
            animate={{ r: active ? 9 : 3.2, opacity: active ? 1 : 0.8 }}
            transition={{ duration: 0.4, delay: active ? 0.9 + 0.05 * i : 0 }}
          />
          {/* Hot pinpoint core */}
          <motion.circle
            cx={x}
            cy={y}
            initial={false}
            animate={{
              r: active ? 1.7 : 1.05,
              fill: "#ffffff",
              opacity: active ? 1 : 0.65,
            }}
            transition={{ duration: 0.35, delay: active ? 0.9 + 0.05 * i : 0 }}
          />
        </g>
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
      className="kid-silhouette pointer-events-none absolute -bottom-1 left-0 z-10 hidden w-[290px] md:block lg:w-[330px]"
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
        {/* Ambient violet nebula bathing the centre of the sky */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 50% at 46% 44%, rgba(124,92,255,0.11) 0%, rgba(124,92,255,0.04) 45%, transparent 70%)",
          }}
          aria-hidden
        />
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

        {/* Glowing planet-horizon curve under the kid */}
        <div
          className="pointer-events-none absolute -bottom-[300px] -left-[180px] hidden h-[420px] w-[900px] rounded-[50%] md:block"
          style={{
            borderTop: "2px solid rgba(124,92,255,0.35)",
            boxShadow:
              "0 -18px 60px rgba(124,92,255,0.18), inset 0 24px 60px rgba(124,92,255,0.08)",
            filter: "blur(1px)",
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
                    width: isActive ? 180 : 150,
                    height: isActive ? 180 : 150,
                    transition: "width 0.6s, height 0.6s",
                  }}
                >
                  {/* Soft halo behind the active constellation */}
                  <div
                    className="pointer-events-none absolute -inset-12 rounded-full transition-opacity duration-700"
                    style={{
                      background:
                        "radial-gradient(circle, rgba(124,92,255,0.18) 0%, transparent 65%)",
                      opacity: isActive ? 1 : 0,
                    }}
                    aria-hidden
                  />
                  <Constellation cat={c} active={isActive} />

                  {/* Label — beside/below the glyph like a chart annotation */}
                  <div
                    className={`absolute whitespace-nowrap transition-all duration-500 ${
                      pos.label === "right"
                        ? "left-full top-1/2 ml-5 -translate-y-1/2"
                        : pos.label === "left"
                          ? "right-full top-1/2 mr-5 -translate-y-1/2 text-right"
                          : "left-1/2 top-full mt-3 -translate-x-1/2 text-center"
                    } ${isActive ? "" : "opacity-55"}`}
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isActive ? (
                        <motion.div
                          key="big"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4, ease: EASE, delay: 0.9 }}
                          className="font-[family-name:var(--font-display)] text-2xl font-bold uppercase tracking-wide text-accent [text-shadow:0_0_20px_rgba(124,92,255,0.55)] lg:text-3xl"
                        >
                          {c.name}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="small"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.3 }}
                          className="text-[13px] font-medium uppercase tracking-[0.3em] text-muted"
                        >
                          <span className="mr-2 text-[10px] text-faint">
                            0{i + 1}
                          </span>
                          {c.name}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Card beside the active constellation (flips near the right edge) */}
                <AnimatePresence>
                  {isActive && (
                    <motion.button
                      onClick={() => setOpenCat(i)}
                      initial={{
                        opacity: 0,
                        x: pos.card === "left" ? -20 : 20,
                        y: 10,
                        scale: 0.95,
                      }}
                      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                      exit={{
                        opacity: 0,
                        x: pos.card === "left" ? -12 : 12,
                        scale: 0.96,
                        transition: { duration: 0.25, ease: "easeIn" },
                      }}
                      transition={{ duration: 0.5, ease: EASE, delay: 0.8 }}
                      className={`group absolute top-[58%] z-30 flex cursor-pointer items-center text-left ${
                        pos.card === "left"
                          ? "right-full flex-row-reverse"
                          : "left-full"
                      }`}
                    >
                      {/* Connector line from the constellation to the card */}
                      <span
                        className={`block h-px w-10 shrink-0 ${
                          pos.card === "left"
                            ? "bg-gradient-to-l from-accent/70 to-accent/15"
                            : "bg-gradient-to-r from-accent/70 to-accent/15"
                        }`}
                        aria-hidden
                      />
                      <span className="mx-3 block w-[350px] rounded-2xl border border-accent/25 bg-surface/90 p-4 shadow-[0_0_36px_rgba(124,92,255,0.1)] backdrop-blur-md">
                        <span className="flex items-center gap-4">
                          <span className="relative flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
                            <span className="absolute inset-0 flex items-center justify-center">
                              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background/70">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 text-foreground">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </span>
                            </span>
                            <span className="placeholder absolute bottom-1 left-1 right-1 truncate text-center !text-[9px]">
                              {c.image}
                            </span>
                          </span>
                          <span className="block min-w-0 flex-1">
                            <span className="line-clamp-3 block text-xs leading-relaxed text-muted">
                              {c.blurb.startsWith("[") ? (
                                <span className="placeholder">{c.blurb}</span>
                              ) : (
                                c.blurb
                              )}
                            </span>
                            <span className="mt-2 flex items-end justify-between gap-2">
                              {c.metric ? (
                                <span className="block">
                                  <span className="font-[family-name:var(--font-display)] text-base font-bold leading-tight text-accent">
                                    {c.metric.value}
                                  </span>{" "}
                                  <span className="text-[11px] text-muted">
                                    {c.metric.label}
                                  </span>
                                </span>
                              ) : (
                                <span className="block text-[11px] tracking-wide text-faint">
                                  {c.tag.startsWith("[") ? (
                                    <span className="placeholder">{c.tag}</span>
                                  ) : (
                                    c.tag
                                  )}
                                </span>
                              )}
                              {/* Thin arrow in the corner, mockup-style */}
                              <span className="text-xl leading-none text-accent transition-transform duration-300 group-hover:translate-x-1">
                                →
                              </span>
                            </span>
                          </span>
                        </span>
                      </span>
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
