"use client";

import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { workCategories, type WorkCategory, type CaseStudy } from "@/content";

const EASE = [0.22, 1, 0.36, 1] as const;
const N = workCategories.length;
// A phone is a guided viewing surface, so lead with the strongest proof point
// (the CRM that handled 10,600+ leads), then move through the remaining work.
const MOBILE_WORK_ORDER = [2, 0, 1, 3, 4, 5];

/**
 * Each visual layer has an independent position on the work-map canvas. This
 * keeps the preview card from following its constellation into the middle of
 * the composition and makes every annotation an intentional chart label.
 */
type SkyPlacement = {
  constellation: { x: number; y: number };
  label: { x: number; y: number; align?: "left" | "center" | "right" };
  /** Card position is its own map coordinate — the connector line between
   *  glyph and card is measured at runtime, never hand-drawn. */
  card: { x: number; y: number; enterFrom: "left" | "right" };
};

const SKY: SkyPlacement[] = [
  {
    // 01 Voice — glyph top-left, card to its LEFT
    constellation: { x: 29, y: 1 },
    label: { x: 41, y: 9 },
    card: { x: 3, y: 12, enterFrom: "left" },
  },
  {
    // 02 Automations — glyph lower-right, card TOP-RIGHT of it
    constellation: { x: 59, y: 68 },
    label: { x: 71.5, y: 76 },
    card: { x: 73, y: 38, enterFrom: "right" },
  },
  {
    // 03 CRM — glyph centre, card below-right (reference layout)
    constellation: { x: 42, y: 28 },
    label: { x: 53, y: 35 },
    card: { x: 60, y: 48, enterFrom: "right" },
  },
  {
    // 04 Web & SaaS — glyph top-right, card BOTTOM-RIGHT under it
    constellation: { x: 66, y: 10 },
    label: { x: 64, y: 2 },
    card: { x: 72, y: 40, enterFrom: "right" },
  },
  {
    // 05 Internal Tools — glyph mid-left, card TOP-LEFT above it
    constellation: { x: 11, y: 32 },
    label: { x: 23.5, y: 40 },
    card: { x: 5, y: 7, enterFrom: "left" },
  },
  {
    // 06 Experiments — glyph lower-left, card up-right of it
    constellation: { x: 27, y: 68 },
    label: { x: 37, y: 76 },
    card: { x: 47, y: 48, enterFrom: "right" },
  },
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
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const stars = Array.from({ length: isMobile ? 100 : 230 }, () => ({
      hx: Math.random(),
      hy: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.25 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.42,
      violet: Math.random() < 0.24,
      bright: Math.random() < 0.08,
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
        const tw = reduced ? 0.65 : 0.5 + 0.35 * Math.sin(t * s.speed + s.phase);
        ctx.beginPath();
        ctx.arc(homeX + s.ox, homeY + s.oy, s.r * (0.8 + 0.3 * tw), 0, Math.PI * 2);
        ctx.fillStyle = s.violet
          ? `rgba(146, 116, 255, ${0.12 + 0.32 * tw + (s.bright ? 0.2 : 0)})`
          : `rgba(235, 235, 245, ${0.1 + 0.28 * tw + (s.bright ? 0.18 : 0)})`;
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

/* ---------- celestial chart: lower-centred survey rings + radial guides ---------- */
function ChartGrid() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      {/* A large, lower-centred set of survey rings. */}
      {[225, 390, 560, 745].map((r) => (
        <circle
          key={r}
          cx={770}
          cy={570}
          r={r}
          fill="none"
          stroke="rgba(170,158,255,0.115)"
          strokeWidth={1}
          strokeDasharray="3 8"
        />
      ))}

      {/* Faint radial guide lines give the rings their astronomical-chart feel. */}
      {[
        [770, -220, 770, 1360],
        [-300, 570, 1900, 570],
        [36, -80, 1504, 1220],
        [170, 1240, 1470, -110],
        [-170, 165, 1740, 1000],
        [-130, 1035, 1740, 120],
        [385, -210, 1160, 1280],
        [1180, -180, 360, 1280],
      ].map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="rgba(170,158,255,0.055)"
          strokeWidth={1}
          strokeDasharray="2 10"
        />
      ))}

      {/* Degree / hour markings around the survey edge. */}
      <text x={255} y={175} fill="rgba(192,183,255,0.14)" fontSize={14}>
        60°
      </text>
      <text x={1355} y={315} fill="rgba(192,183,255,0.14)" fontSize={14}>
        30°
      </text>
      <text x={70} y={600} fill="rgba(192,183,255,0.12)" fontSize={14}>
        12h
      </text>
      <text x={1480} y={600} fill="rgba(192,183,255,0.12)" fontSize={14}>
        18h
      </text>
      <text x={1395} y={730} fill="rgba(192,183,255,0.12)" fontSize={14}>
        -30°
      </text>
      <text x={1145} y={900} fill="rgba(192,183,255,0.12)" fontSize={14}>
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
  const glow = cat.constellation.glow ?? 1;

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full overflow-visible transition-[filter] duration-700"
      style={{
        filter: active
          ? `drop-shadow(0 0 ${6 * glow}px rgba(124,92,255,${0.5 + glow * 0.1}))`
          : "none",
      }}
    >
      {/* Lines ignite violet when the rocket arrives */}
      <motion.path
        d={cat.constellation.path}
        fill="none"
        initial={false}
        animate={{
          stroke: active ? "#b7a4ff" : "rgba(235,235,245,0.42)",
          strokeWidth: active ? 1.08 * glow : 0.75,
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
          <stop offset="0%" stopColor="rgba(240,240,250,0.85)" />
          <stop offset="45%" stopColor="rgba(235,235,245,0.2)" />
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
            animate={{ r: active ? 9 * glow : 3.2, opacity: active ? 1 : 0.8 }}
            transition={{ duration: 0.4, delay: active ? 0.9 + 0.05 * i : 0 }}
          />
          {/* Hot pinpoint core */}
          <motion.circle
            cx={x}
            cy={y}
            initial={false}
            animate={{
              r: active ? 1.7 * Math.min(glow, 1.2) : 1.15,
              fill: "#ffffff",
              opacity: active ? 1 : 0.85,
            }}
            transition={{ duration: 0.35, delay: active ? 0.9 + 0.05 * i : 0 }}
          />
        </g>
      ))}
    </svg>
  );
}

/* ---------- runtime-measured connector: glyph edge → card edge ----------
 * Measured from untransformed layout geometry (offsetLeft/Top), so it is
 * mathematically attached at both ends on any viewport — never eyeballed. */
function ConnectorFx({
  active,
  constellationRefs,
  cardRefs,
  mapRef,
}: {
  active: number;
  constellationRefs: React.RefObject<(HTMLDivElement | null)[]>;
  cardRefs: React.RefObject<(HTMLButtonElement | null)[]>;
  mapRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [line, setLine] = useState<{ d: string; w: number; h: number } | null>(
    null,
  );

  useEffect(() => {
    const measure = () => {
      const map = mapRef.current;
      const glyph = constellationRefs.current?.[active];
      const card = cardRefs.current?.[active];
      if (!map || !glyph || !card) {
        setLine(null);
        return;
      }
      const w = map.clientWidth;
      const h = map.clientHeight;
      // Layout geometry ignores Framer's enter/exit transforms.
      const gx = glyph.offsetLeft;
      const gy = glyph.offsetTop;
      const gw = glyph.offsetWidth;
      const gh = glyph.offsetHeight;
      const cx = card.offsetLeft;
      const cy = card.offsetTop;
      const cw = card.offsetWidth;
      const ch = card.offsetHeight;

      const gcx = gx + gw / 2;
      const gcy = gy + gh / 2;
      const dxc = cx + cw / 2 - gcx;
      const dyc = cy + ch / 2 - gcy;

      const tail = 32; // straight run-in before the card edge, reference-style
      let ex: number;
      let ey: number;
      let elbowX: number;
      let elbowY: number;
      if (Math.abs(dxc) >= Math.abs(dyc)) {
        // Card is mostly beside the glyph — enter through its nearest vertical edge.
        const dir = dxc > 0 ? 1 : -1;
        ex = dir > 0 ? cx : cx + cw;
        ey = cy + ch / 2;
        elbowX = ex - dir * tail;
        elbowY = ey;
      } else {
        // Card is mostly above/below — enter through its nearest horizontal
        // edge, at the point aligned with the glyph so the line stays straight.
        const dir = dyc > 0 ? 1 : -1;
        ex = Math.min(Math.max(gcx, cx + 24), cx + cw - 24);
        ey = dir > 0 ? cy : cy + ch;
        elbowX = ex;
        elbowY = ey - dir * tail;
      }

      // Start where the glyph's box edge intersects the line toward the elbow.
      const vx = elbowX - gcx;
      const vy = elbowY - gcy;
      const tx = vx !== 0 ? gw / 2 / Math.abs(vx) : Infinity;
      const ty = vy !== 0 ? gh / 2 / Math.abs(vy) : Infinity;
      const t = Math.min(tx, ty, 1);
      const sx = gcx + vx * t;
      const sy = gcy + vy * t;

      setLine({ d: `M ${sx} ${sy} L ${elbowX} ${elbowY} L ${ex} ${ey}`, w, h });
    };

    // Card mounts in the same render pass; measure after paint.
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(measure);
    });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener("resize", measure);
    };
  }, [active, constellationRefs, cardRefs, mapRef]);

  if (!line) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      viewBox={`0 0 ${line.w} ${line.h}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <motion.path
        key={active}
        d={line.d}
        fill="none"
        stroke="rgba(124,92,255,0.65)"
        strokeWidth="1"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: EASE, delay: 0.85 }}
      />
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
  mobileTarget,
}: {
  active: number;
  targets: React.RefObject<(HTMLDivElement | null)[]>;
  mobileTarget?: React.RefObject<HTMLDivElement | null>;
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
      let el: HTMLElement | null = targets.current?.[active] ?? null;
      if (el) {
        const check = el.getBoundingClientRect();
        if (check.width === 0 && check.height === 0) el = mobileTarget?.current ?? null;
      } else {
        el = mobileTarget?.current ?? null;
      }
      if (!canvas || !el) return;
      const cRect = canvas.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const mobile = cRect.width < 768;
      const tx = r.left - cRect.left + r.width / 2;
      const ty = r.top - cRect.top + r.height / 2 - (mobile ? 0 : 14);
      const fxp = mobile ? 50 : 150;
      const fyp = cRect.height - (mobile ? 48 : 72);
      const cx = (fxp + tx) / 2 - (mobile ? 30 : 100);
      const cy = Math.min(fyp, ty) - (mobile ? 60 : 130);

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
  }, [active, targets, mobileTarget]);

  useEffect(() => {
    const state = fx.current;
    return () => cancelAnimationFrame(state.raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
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
      className="kid-silhouette pointer-events-none absolute -bottom-1 left-0 z-10 w-[165px] sm:w-[195px] md:w-[290px] lg:w-[330px]"
      aria-hidden
    >
      <path d="M-10 120 L-10 102 Q70 84 140 100 Q190 110 230 106 L230 120 Z" fill="#0C0C13" />
      <g fill="#0C0C13">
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

/* ---------- one large auto-advancing screenshot carousel ---------- */
function Carousel({
  gallery,
  onZoom,
}: {
  gallery: NonNullable<CaseStudy["gallery"]>;
  onZoom: (src: string, contain: boolean, caption: string) => void;
}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const n = gallery.length;
  const activeIsVideo = gallery[i]?.type === "video";

  useEffect(() => {
    // Never auto-advance off a video slide — it would cut playback short.
    if (paused || activeIsVideo || n <= 1) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 4200);
    return () => clearInterval(t);
  }, [paused, activeIsVideo, n]);

  // Pause any video that isn't the current slide.
  useEffect(() => {
    videoRefs.current.forEach((v, idx) => {
      if (v && idx !== i) v.pause();
    });
  }, [i]);

  const go = (idx: number) => setI(((idx % n) + n) % n);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button, video")) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || n <= 1) return;

    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    // Treat only a deliberate horizontal gesture as navigation. Vertical
    // movement remains available for scrolling the case-study panel.
    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.2) return;

    setPaused(true);
    go(deltaX < 0 ? i + 1 : i - 1);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="group relative touch-pan-y overflow-hidden rounded-2xl border border-border bg-surface"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartRef.current = null;
        }}
      >
        {/* Sliding track */}
        <div
          className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(-${i * 100}%)` }}
        >
          {gallery.map((g, idx) =>
            g.type === "video" ? (
              <div
                key={g.src}
                className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-black"
              >
                {/* preload=none + poster: zero video bytes until the visitor
                    presses play, so the demo never touches initial page load. */}
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={g.src}
                  poster={g.poster}
                  preload="none"
                  controls
                  playsInline
                  className="absolute inset-0 h-full w-full bg-black object-contain"
                />
              </div>
            ) : (
              <div
                key={g.src}
                className={`relative aspect-[16/9] w-full shrink-0 overflow-hidden ${
                  g.fit === "contain" ? "bg-black" : ""
                }`}
              >
                <img
                  src={g.src}
                  alt={g.caption}
                  className={`absolute inset-0 h-full w-full ${
                    g.fit === "contain"
                      ? "object-contain"
                      : "object-cover object-top"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onZoom(g.src, g.fit === "contain", g.caption)}
                  className="absolute inset-0 hidden cursor-zoom-in md:block"
                  aria-label={`View ${g.caption} fullscreen`}
                />
                <button
                  type="button"
                  onClick={() => onZoom(g.src, g.fit === "contain", g.caption)}
                  className="absolute bottom-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background/80 text-foreground shadow-lg backdrop-blur-sm transition-colors active:border-accent active:text-accent md:hidden"
                  aria-label={`View ${g.caption} fullscreen`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            ),
          )}
        </div>

        {/* Prev / next */}
        <button
          onClick={() => go(i - 1)}
          className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/70 text-lg backdrop-blur-sm opacity-0 transition-opacity duration-300 hover:border-accent group-hover:opacity-100"
          aria-label="Previous screenshot"
        >
          ‹
        </button>
        <button
          onClick={() => go(i + 1)}
          className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/70 text-lg backdrop-blur-sm opacity-0 transition-opacity duration-300 hover:border-accent group-hover:opacity-100"
          aria-label="Next screenshot"
        >
          ›
        </button>

        {/* Counter */}
        <span className="absolute right-3 top-3 rounded-full bg-background/70 px-2.5 py-1 text-[11px] text-muted backdrop-blur-sm">
          {i + 1} / {n}
        </span>
      </div>

      {/* Caption */}
      <p className="mt-3 min-h-[2.5em] text-sm leading-relaxed text-muted">
        {gallery[i].caption}
      </p>

      {/* Progress dots */}
      <div className="mt-2 flex flex-wrap gap-2">
        {gallery.map((g, idx) => (
          <button
            key={g.src}
            onClick={() => go(idx)}
            aria-label={`Go to screenshot ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === i ? "w-6 bg-accent" : "w-1.5 bg-border hover:bg-muted"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- mobile: one guided transmission at a time ---------- */
function MobileWorkJourney({
  step,
  onOpen,
  constellationRef,
}: {
  step: number;
  onOpen: (categoryIndex: number) => void;
  constellationRef: React.RefObject<HTMLDivElement | null>;
}) {
  const categoryIndex = MOBILE_WORK_ORDER[step];
  const category = workCategories[categoryIndex];
  const proof = category.metric
    ? `${category.metric.value} ${category.metric.label}`
    : category.tag;

  return (
    <div className="relative z-10 flex flex-1 flex-col px-6 pb-7 pt-5 md:hidden">

      {/* The map is not squeezed into a phone. The active system gets its own
          instrument panel, while the rings and stars keep it inside the same
          world as the desktop sky map. */}
      <div ref={constellationRef} className="relative mx-auto mt-1 grid h-[clamp(145px,26svh,220px)] w-full max-w-[330px] place-items-center">
        <div
          className="pointer-events-none absolute h-[86%] w-[86%] rounded-full border border-accent/20"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute h-[63%] w-[63%] rounded-full border border-dashed border-accent/25"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-x-[10%] top-1/2 h-px bg-accent/15" aria-hidden />
        <div className="pointer-events-none absolute inset-y-[8%] left-1/2 w-px bg-accent/15" aria-hidden />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={category.id}
            initial={{ opacity: 0, scale: 0.72, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 1.15, rotate: 7 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="relative h-[74%] w-[74%]"
          >
            <div
              className="pointer-events-none absolute -inset-10 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(124,92,255,0.24) 0%, rgba(124,92,255,0.07) 38%, transparent 70%)",
              }}
              aria-hidden
            />
            <Constellation cat={category} active />
          </motion.div>
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={category.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.38, ease: EASE }}
          className="mt-3 text-center"
        >
          <p className="text-[10px] uppercase tracking-[0.26em] text-faint">
            System 0{step + 1}
          </p>
          {/* Carousel label, not a heading — it changes as the user scrolls,
              so it must not act as the section's h2. */}
          <p className="mt-1 font-[family-name:var(--font-display)] text-[clamp(1.8rem,8vw,2.55rem)] font-bold uppercase leading-[0.94] tracking-tight text-accent [text-shadow:0_0_22px_rgba(124,92,255,0.4)]">
            {category.name}
          </p>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        <motion.button
          key={category.id}
          type="button"
          onClick={() => onOpen(categoryIndex)}
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="group relative mt-4 w-full overflow-hidden rounded-2xl border border-accent/30 bg-surface/80 text-left shadow-[0_0_36px_rgba(124,92,255,0.1)] backdrop-blur-md"
          aria-label={`Open ${category.name} case study`}
        >
          <div className="relative aspect-[2.6/1] overflow-hidden bg-surface-2">
            {category.cover ? (
              <img
                src={category.cover}
                alt={`${category.name} — ${category.tag}`}
                className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 group-active:scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(124,92,255,0.24),transparent_68%)]" />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,8,12,0.12),rgba(8,8,12,0.52))]" />
            <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-background/60 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.16em] text-foreground backdrop-blur-sm">
              Case study ↗
            </span>
          </div>
          <div className="flex items-end justify-between gap-4 p-3.5">
            <div className="min-w-0">
              <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                {category.blurb}
              </p>
              {!proof.startsWith("[") && (
                <p className="mt-2 text-[11px] font-medium tracking-wide text-accent">
                  {proof}
                </p>
              )}
            </div>
            <span className="mb-0.5 shrink-0 text-xl text-accent transition-transform duration-300 group-active:translate-x-1">↗</span>
          </div>
        </motion.button>
      </AnimatePresence>

      <span className="absolute bottom-5 right-6 font-[family-name:var(--font-display)] text-sm text-accent/70">
        <span className="text-accent">0{step + 1}</span>{" "}/ 0{N}
      </span>
    </div>
  );
}

/* ---------- the sky-map showcase ---------- */
export default function WorkShowcase() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const constellationRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mobileConstellationRef = useRef<HTMLDivElement>(null);
  // The reference opens on CRM Systems; scroll still advances through every
  // category after the visitor starts exploring the map.
  const [active, setActive] = useState(2);
  const [mobileStep, setMobileStep] = useState(0);
  const [openCat, setOpenCat] = useState<number | null>(null);
  const [openProject, setOpenProject] = useState(0);
  const [aimDeg, setAimDeg] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; contain: boolean; caption: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(N - 1, Math.max(0, Math.floor(v * N)));
    setActive(idx);
    setMobileStep(idx);
  });

  // Telescope tracks the active constellation across the sky
  useEffect(() => {
    let el: HTMLElement | null = constellationRefs.current[active] ?? null;
    if (el) {
      const check = el.getBoundingClientRect();
      if (check.width === 0 && check.height === 0) el = mobileConstellationRef.current;
    } else {
      el = mobileConstellationRef.current;
    }
    const sec = sectionRef.current;
    if (!el || !sec) return;
    const s = sec.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const mobile = s.width < 768;
    const kx = s.left + (mobile ? 52 : 150);
    const ky = s.bottom - (mobile ? 32 : 100);
    const deg =
      (Math.atan2(r.top + r.height / 2 - ky, r.left + r.width / 2 - kx) * 180) /
      Math.PI;
    setAimDeg(deg);
  }, [active]);

  /** Open a category, optionally at a specific project. Category and project
   *  are set together — a reset-on-change effect used to stomp the project
   *  index back to 0 right after a deep link set it. */
  const openCategory = (index: number, project = 0) => {
    setOpenProject(project);
    setOpenCat(index);
  };

  // Offer cards (section 3) deep-link straight into a case study. The panel is
  // portaled and fixed, so it opens in place — closing returns the visitor to
  // exactly where they were rather than dumping them in the sky map.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<string | { id: string; project?: string }>)
        .detail;
      const id = typeof detail === "string" ? detail : detail?.id;
      const wanted = typeof detail === "string" ? undefined : detail?.project;
      const idx = workCategories.findIndex((c) => c.id === id);
      if (idx < 0) return;
      const projects = workCategories[idx].details;
      const p = wanted && projects
        ? Math.max(0, projects.findIndex((d) => d.title === wanted))
        : 0;
      openCategory(idx, p);
    };
    window.addEventListener("open-work", onOpen);
    return () => window.removeEventListener("open-work", onOpen);
  }, []);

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
        aria-labelledby="work-title"
        className="sticky top-0 flex h-svh flex-col overflow-hidden"
      >
        {/* A restrained central haze: the active constellation supplies the glow. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 48% 42% at 51% 50%, rgba(104,80,220,0.035) 0%, rgba(72,54,156,0.012) 48%, transparent 72%)",
          }}
          aria-hidden
        />
        <SparseStars />
        <ChartGrid />

        {/* Deep edge vignette keeps the chart readable without a flat backdrop. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 78% 73% at 50% 49%, transparent 42%, rgba(3,3,6,0.45) 72%, rgba(0,0,2,0.92) 100%)",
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
            {/* The section's stable heading. Same classes as the <p> it
                replaced, so this is a semantic change only. */}
            <h2 id="work-title" className="text-xs tracking-[0.3em] uppercase text-accent">
              Selected work
            </h2>
          </div>
        </div>

        {/* ---- Desktop sky map ---- */}
        <div ref={skyRef} className="relative hidden flex-1 md:block">
          <ConnectorFx
            active={active}
            constellationRefs={constellationRefs}
            cardRefs={cardRefs}
            mapRef={skyRef}
          />
          {workCategories.map((c, i) => {
            const isActive = active === i;
            const pos = SKY[i];
            return (
              <div key={c.id} className="pointer-events-none absolute inset-0">
                {/* Glyph + halo */}
                <div
                  ref={(el) => {
                    constellationRefs.current[i] = el;
                  }}
                  onClick={() => openCategory(i)}
                  className="pointer-events-auto absolute cursor-pointer"
                  style={{
                    left: `${pos.constellation.x}%`,
                    top: `${pos.constellation.y}%`,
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
                </div>

                {/* Annotation layer: it no longer inherits the glyph's box.
                    The label opens the same panel as its constellation. */}
                <div
                  onClick={() => openCategory(i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openCategory(i);
                    }
                  }}
                  aria-label={`Open ${c.name}`}
                  className={`pointer-events-auto absolute z-20 cursor-pointer whitespace-nowrap transition-opacity duration-500 ${
                    pos.label.align === "center"
                      ? "-translate-x-1/2 text-center"
                      : pos.label.align === "right"
                        ? "-translate-x-full text-right"
                        : ""
                  } ${isActive ? "" : "opacity-75"}`}
                  style={{ left: `${pos.label.x}%`, top: `${pos.label.y}%` }}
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
                        className="text-[13px] font-medium uppercase tracking-[0.3em] text-[rgba(230,230,242,0.85)]"
                      >
                        <span className="mr-2 text-[10px] text-[rgba(230,230,242,0.5)]">
                          0{i + 1}
                        </span>
                        {c.name}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Card at its own map coordinate; connector is measured at runtime. */}
                <AnimatePresence>
                  {isActive && (
                    <motion.button
                      ref={(el) => {
                        cardRefs.current[i] = el;
                      }}
                      onClick={() => openCategory(i)}
                      initial={{
                        opacity: 0,
                        x: pos.card.enterFrom === "left" ? -20 : 20,
                        y: 10,
                        scale: 0.95,
                      }}
                      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                      exit={{
                        opacity: 0,
                        x: pos.card.enterFrom === "left" ? -12 : 12,
                        scale: 0.96,
                        transition: { duration: 0.25, ease: "easeIn" },
                      }}
                      transition={{ duration: 0.5, ease: EASE, delay: 0.8 }}
                      className="pointer-events-auto group absolute z-30 cursor-pointer text-left"
                      style={{ left: `${pos.card.x}%`, top: `${pos.card.y}%` }}
                    >
                      <span className="block w-[330px] rounded-xl border border-accent/25 bg-surface/90 p-3 shadow-[0_0_36px_rgba(124,92,255,0.1)] backdrop-blur-md">
                        <span className="flex items-center gap-3">
                          <span className="relative flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
                            {c.cover ? (
                              <img
                                src={c.cover}
                                alt={`${c.name} — ${c.tag}`}
                                className="absolute inset-0 h-full w-full object-cover object-left-top"
                              />
                            ) : (
                              <>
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
                              </>
                            )}
                          </span>
                          <span className="block min-w-0 flex-1">
                            <span className="line-clamp-3 block text-[11px] leading-relaxed text-muted">
                              {c.blurb.startsWith("[") ? (
                                <span className="placeholder">{c.blurb}</span>
                              ) : (
                                c.blurb
                              )}
                            </span>
                            <span className="mt-1.5 flex items-end justify-between gap-2">
                              {c.metric ? (
                                <span className="block">
                                  <span className="font-[family-name:var(--font-display)] text-sm font-bold leading-tight text-accent">
                                    {c.metric.value}
                                  </span>{" "}
                                  <span className="text-[10px] text-muted">
                                    {c.metric.label}
                                  </span>
                                </span>
                              ) : (
                                <span className="block text-[10px] tracking-wide text-faint">
                                  {c.tag.startsWith("[") ? (
                                    <span className="placeholder">{c.tag}</span>
                                  ) : (
                                    c.tag
                                  )}
                                </span>
                              )}
                              {/* Thin arrow in the corner, mockup-style */}
                              <svg width="24" height="12" viewBox="0 0 28 14" fill="none" className="text-accent transition-transform duration-300 group-hover:translate-x-1">
                                <path d="M0 7h24M18 1l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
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

        <MobileWorkJourney
          step={mobileStep}
          onOpen={(categoryIndex) => openCategory(categoryIndex)}
          constellationRef={mobileConstellationRef}
        />

        {/* Progress */}
        <div className="absolute bottom-6 right-6 z-10 hidden font-[family-name:var(--font-display)] text-sm text-faint md:block">
          <span className="text-accent">0{active + 1}</span> / 0{N}
        </div>

        <TelescopeKid aimDeg={aimDeg} />
        <RocketFx active={active} targets={constellationRefs} mobileTarget={mobileConstellationRef} />
      </section>

      {/* Panel + lightbox are portaled to <body> so they escape the section's
          z-10 / transformed stacking context and sit above the fixed Nav. */}
      {mounted &&
        createPortal(
          <>
            {/* Category detail panel — slides in from the right */}
            <AnimatePresence>
              {openCat !== null && (
                <motion.div
                  data-lenis-prevent
                  className="fixed inset-0 z-[90] overflow-y-auto bg-background"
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

              {(() => {
                const cat = workCategories[openCat];
                const projects = cat.details;
                const d: CaseStudy | undefined = projects ? projects[openProject] : cat.detail;
                const projectTitle = projects ? projects[openProject]?.title : undefined;
                const totalProjects = projects?.length ?? 0;
                // Per-project tag when a category has multiple projects; the
                // category tag is a stale OnlyBigCars label otherwise.
                const displayTag =
                  (projects ? projects[openProject]?.tag : undefined) ?? cat.tag;
                return (
                  <>
                    <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold uppercase md:text-6xl">
                          {cat.name}
                        </h2>
                        {projectTitle && totalProjects > 1 && (
                          <p className="mt-2 text-lg text-muted">
                            {projectTitle}
                            <span className="ml-3 text-sm text-faint">
                              {openProject + 1} / {totalProjects}
                            </span>
                          </p>
                        )}
                      </div>
                      {!displayTag.startsWith("[") && (
                        <p className="text-sm tracking-wide text-accent">
                          {displayTag}
                        </p>
                      )}
                    </div>

                    {d ? (
                      <div className="relative mt-8 grid flex-1 gap-10 lg:grid-cols-[1fr_320px]">
                        {/* Left: card first, then summary below it */}
                        <div className="order-2 lg:order-1">
                          {d.gallery && (
                            <Carousel
                              gallery={d.gallery}
                              onZoom={(src, contain, caption) =>
                                setLightbox({ src, contain, caption })
                              }
                            />
                          )}
                          <p className="mt-8 max-w-2xl text-base leading-relaxed text-muted md:text-lg">
                            {d.summary}
                          </p>
                        </div>

                        {/* Right: stack + access rail */}
                        <aside className="order-1 space-y-6 lg:order-2">
                          {d.stack && (
                            <div>
                              <p className="text-xs uppercase tracking-[0.25em] text-faint">
                                Built with
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {d.stack.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {d.access && (
                            <div className="rounded-2xl border border-accent/25 bg-surface/60 p-5">
                              <p className="text-xs uppercase tracking-[0.25em] text-accent">
                                Try it live
                              </p>
                              <dl className="mt-3 space-y-3 text-sm">
                                {d.access.url && (
                                  <div>
                                    <dt className="text-xs uppercase tracking-[0.15em] text-faint">
                                      {d.access.urlLabel ?? "URL"}
                                    </dt>
                                    <dd className="mt-1">
                                      <a
                                        href={`https://${d.access.url}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group/link inline-flex items-center gap-1.5 break-all text-foreground hover:text-accent transition-colors"
                                      >
                                        {d.access.url}
                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" className="shrink-0 text-accent transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" aria-hidden>
                                          <path d="M7 17L17 7M17 7H8M17 7V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                      </a>
                                    </dd>
                                  </div>
                                )}
                                {d.access.repo && (
                                  <div>
                                    <dt className="text-xs uppercase tracking-[0.15em] text-faint">
                                      {d.access.repoLabel ?? "Source"}
                                    </dt>
                                    <dd className="mt-1">
                                      <a
                                        href={`https://${d.access.repo}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group/link inline-flex items-center gap-1.5 break-all text-foreground hover:text-accent transition-colors"
                                      >
                                        {d.access.repo}
                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" className="shrink-0 text-accent transition-transform duration-300 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" aria-hidden>
                                          <path d="M7 17L17 7M17 7H8M17 7V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                      </a>
                                    </dd>
                                  </div>
                                )}
                                {d.access.email && (
                                  <div className="flex items-center justify-between gap-3">
                                    <dt className="text-faint">Email</dt>
                                    <dd className="font-mono text-xs text-muted">
                                      {d.access.email}
                                    </dd>
                                  </div>
                                )}
                                {d.access.pass && (
                                  <div className="flex items-center justify-between gap-3">
                                    <dt className="text-faint">Password</dt>
                                    <dd className="font-mono text-xs text-muted">
                                      {d.access.pass}
                                    </dd>
                                  </div>
                                )}
                              </dl>
                              {d.access.note && (
                                <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-faint">
                                  {d.access.note}
                                </p>
                              )}
                            </div>
                          )}

                          {d.notes?.map((n) => (
                            <p
                              key={n}
                              className="text-xs leading-relaxed text-faint"
                            >
                              {n}
                            </p>
                          ))}
                        </aside>

                        {/* Next/prev racing arrows — middle edge */}
                        {totalProjects > 1 && (
                          <>
                            {openProject < totalProjects - 1 && (
                              <button
                                onClick={() => setOpenProject((v) => v + 1)}
                                className="group/arrow fixed right-3 top-1/2 z-10 flex -translate-y-1/2 items-center transition-transform duration-300 hover:translate-x-1 md:right-6"
                                aria-label="Next project"
                              >
                                {/* Smaller on phones so it stops crowding the panel; the
                                    5:8 ratio is kept so the chevron never distorts. */}
                                <svg width="40" height="64" viewBox="0 0 40 64" fill="none" className="h-[3.2rem] w-8 drop-shadow-[0_0_12px_rgba(124,92,255,0.3)] md:h-16 md:w-10">
                                  <path d="M26 32 L6 8 L0 8 L20 32 L0 56 L6 56 Z" fill="rgba(124,92,255,0.35)" />
                                  <path d="M40 32 L20 8 L14 8 L34 32 L14 56 L20 56 Z" fill="var(--accent)" />
                                </svg>
                              </button>
                            )}
                            {openProject > 0 && (
                              <button
                                onClick={() => setOpenProject((v) => v - 1)}
                                className="group/arrow fixed left-3 top-1/2 z-10 flex -translate-y-1/2 items-center transition-transform duration-300 hover:-translate-x-1 md:left-6"
                                aria-label="Previous project"
                              >
                                <svg width="40" height="64" viewBox="0 0 40 64" fill="none" className="h-[3.2rem] w-8 drop-shadow-[0_0_12px_rgba(124,92,255,0.3)] md:h-16 md:w-10">
                                  <path d="M14 32 L34 8 L40 8 L20 32 L40 56 L34 56 Z" fill="rgba(124,92,255,0.35)" />
                                  <path d="M0 32 L20 8 L26 8 L6 32 L26 56 L20 56 Z" fill="var(--accent)" />
                                </svg>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="mt-10 flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border">
                        <p className="p-10 text-center text-sm text-muted">
                          Project showcase for this category coming here.{" "}
                          <span className="placeholder">
                            [{cat.id.toUpperCase()}-CONTENT]
                          </span>
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

            {/* Lightbox — full screenshot, scrollable when taller than viewport */}
            <AnimatePresence>
              {lightbox && (
                <motion.div
                  data-lenis-prevent
                  className="fixed inset-0 z-[95] overflow-y-auto overscroll-contain bg-background/90 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setLightbox(null)}
                >
                  {/* items-start + my-auto on the image, rather than items-center:
                      auto margins centre the image when there is spare room but
                      collapse to 0 when it is taller than the viewport, so tall
                      screenshots stay scrollable from their top edge. The generous
                      vertical padding keeps the image clear of the close button. */}
                  <div className="flex min-h-full items-start justify-center px-4 py-16 md:p-10">
                    <motion.img
                      src={lightbox.src}
                      alt={lightbox.caption}
                      initial={{ scale: 0.97, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.97, opacity: 0 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      onClick={(e) => e.stopPropagation()}
                      className={
                        lightbox.contain
                          ? // App-window / non-16:9 shots: never upscale past
                            // natural size, always fit the viewport. The mobile
                            // cap subtracts the py-16 so it centres cleanly
                            // instead of overflowing by a pixel.
                            "my-auto max-h-[calc(100svh-8rem)] w-auto max-w-full rounded-lg border border-border shadow-2xl md:max-h-[85vh]"
                          : "my-auto w-full max-w-6xl rounded-lg border border-border shadow-2xl"
                      }
                    />
                  </div>
                  <button
                    onClick={() => setLightbox(null)}
                    className="fixed right-6 top-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/80 text-2xl text-foreground backdrop-blur-sm hover:text-accent transition-colors"
                    aria-label="Close image"
                  >
                    ✕
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </div>
  );
}
