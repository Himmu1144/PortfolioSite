"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { orbitClients } from "@/content";

const VW = 1600;
const VH = 1000;
const CX = 790;
const CY = 520;
const BASE_TILT = -18;
const BASE_SQUASH = 0.4;

type PlanetKind = "banded" | "rocky" | "ringed" | "moon";
type OrbitNode = {
  clientIndex?: number;
  radius: number;
  start: number;
  period: number;
  size: number;
  kind: PlanetKind;
  color: { light: string; mid: string; dark: string; rim: string };
  label: string;
};

type ActiveCard = {
  index: number;
  point: { x: number; y: number };
};

const NODES: OrbitNode[] = [
  {
    clientIndex: 0,
    radius: 650,
    start: 168,
    period: 70,
    size: 30,
    kind: "rocky",
    color: { light: "#9b82c8", mid: "#5a3c87", dark: "#171027", rim: "#c3aeec" },
    label: "FEDILITY",
  },
  {
    clientIndex: 1,
    radius: 500,
    start: 169,
    period: 59,
    size: 47,
    kind: "banded",
    color: { light: "#9274cf", mid: "#563a8d", dark: "#171026", rim: "#bfaaf1" },
    label: "ONLYBIGCARS",
  },
  {
    clientIndex: 2,
    radius: 380,
    start: 228,
    period: 48,
    size: 54,
    kind: "banded",
    color: { light: "#a489df", mid: "#674aa7", dark: "#211238", rim: "#d0bdff" },
    label: "LEXTALK WORLD",
  },
  {
    clientIndex: 3,
    radius: 300,
    start: 292,
    period: 39,
    size: 48,
    kind: "rocky",
    color: { light: "#b65e91", mid: "#733354", dark: "#271128", rim: "#e9a7c8" },
    label: "VAHANONE",
  },
  {
    clientIndex: 4,
    radius: 455,
    start: 338,
    period: 54,
    size: 55,
    kind: "ringed",
    color: { light: "#9b80e6", mid: "#563e9b", dark: "#17102f", rim: "#c7b4ff" },
    label: "STOCKGEEKS",
  },
  {
    clientIndex: 5,
    radius: 575,
    start: 42,
    period: 63,
    size: 54,
    kind: "banded",
    color: { light: "#8d72d4", mid: "#50338b", dark: "#160e2b", rim: "#bdaaff" },
    label: "AIEDUKATOR",
  },
  {
    clientIndex: 6,
    radius: 335,
    start: 114,
    period: 43,
    size: 60,
    kind: "rocky",
    color: { light: "#d38a4f", mid: "#804127", dark: "#251019", rim: "#f5a45c" },
    label: "CLICKAWAY",
  },
  {
    radius: 730,
    start: 341,
    period: 76,
    size: 23,
    kind: "rocky",
    color: { light: "#9979dc", mid: "#513789", dark: "#18102b", rim: "#c7b5ff" },
    label: "& MANY MORE",
  },
];

function pointOnOrbit(
  radius: number,
  degrees: number,
  squash: number = BASE_SQUASH,
  tilt: number = BASE_TILT,
) {
  const a = (degrees * Math.PI) / 180;
  const x = radius * Math.cos(a);
  const y = radius * squash * Math.sin(a);
  const t = (tilt * Math.PI) / 180;

  return {
    x: CX + x * Math.cos(t) - y * Math.sin(t),
    y: CY + x * Math.sin(t) + y * Math.cos(t),
    far: Math.sin(a) < 0,
  };
}

// Camera limits (drag-to-tilt + zoom).
const TILT_MIN = -34;
const TILT_MAX = -2;
const SQUASH_MIN = 0.22;
const SQUASH_MAX = 0.62;
const ZOOM_MIN = 0.7;
const ZOOM_MAX = 1.9;
const clampNum = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

function OrbitStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: 250 }, () => ({
      x: Math.random(),
      y: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.2 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.13 + Math.random() * 0.42,
      violet: Math.random() < 0.24,
    }));

    let mx = -9999;
    let my = -9999;
    const onMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = event.clientX - rect.left;
      my = event.clientY - rect.top;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(canvas);

    // Occasional shooting stars streaking across the upper sky.
    type Shot = { x: number; y: number; vx: number; vy: number; age: number; life: number };
    let shots: Shot[] = [];
    let nextShot = performance.now() + 2500 + Math.random() * 4000;
    let previous = performance.now();

    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      if (!visible) return;
      ctx.clearRect(0, 0, width, height);
      const time = now / 1000;
      for (const star of stars) {
        const sx = star.x * width;
        const sy = star.y * height;
        const dx = sx + star.ox - mx;
        const dy = sy + star.oy - my;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < 8100 && distanceSq > 0.01) {
          const distance = Math.sqrt(distanceSq);
          const force = ((90 - distance) / 90) * 2.4;
          star.ox += (dx / distance) * force;
          star.oy += (dy / distance) * force;
        }
        star.ox *= 0.92;
        star.oy *= 0.92;
        const twinkle = reduced ? 0.65 : 0.5 + 0.35 * Math.sin(time * star.speed + star.phase);
        ctx.beginPath();
        ctx.arc(sx + star.ox, sy + star.oy, star.r * (0.8 + twinkle * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = star.violet
          ? `rgba(151,119,255,${0.11 + twinkle * 0.3})`
          : `rgba(240,239,255,${0.08 + twinkle * 0.27})`;
        ctx.fill();
      }

      if (!reduced) {
        if (now > nextShot && shots.length === 0) {
          const fromLeft = Math.random() < 0.5;
          shots.push({
            x: fromLeft ? width * 0.08 : width * 0.92,
            y: height * (0.04 + Math.random() * 0.22),
            vx: (fromLeft ? 1 : -1) * (340 + Math.random() * 180),
            vy: 130 + Math.random() * 90,
            age: 0,
            life: 1.1,
          });
          nextShot = now + 6000 + Math.random() * 7000;
        }
        for (const shot of shots) {
          shot.age += dt;
          shot.x += shot.vx * dt;
          shot.y += shot.vy * dt;
          const fade = Math.max(0, 1 - shot.age / shot.life);
          const tailX = shot.x - shot.vx * 0.05;
          const tailY = shot.y - shot.vy * 0.05;
          const grad = ctx.createLinearGradient(shot.x, shot.y, tailX, tailY);
          grad.addColorStop(0, `rgba(240,238,255,${0.9 * fade})`);
          grad.addColorStop(1, "rgba(151,119,255,0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shot.x, shot.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(shot.x, shot.y, 1.6 * fade + 0.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${fade})`;
          ctx.fill();
        }
        shots = shots.filter((s) => s.age < s.life && s.x > -60 && s.x < width + 60);
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />;
}

function Planet({
  node,
  index,
  active,
}: {
  node: OrbitNode;
  index: number;
  active: boolean;
}) {
  const badgeY = -node.size - 30;
  const labelY = node.size + 48;
  const client = node.clientIndex === undefined ? null : orbitClients[node.clientIndex];
  const initial =
    client && node.clientIndex !== undefined
      ? String(node.clientIndex + 1).padStart(2, "0")
      : "+";

  return (
    <g
      className="client-orbit-node"
      style={{
        filter: active
          ? `drop-shadow(0 0 13px ${client?.color ?? "#7C5CFF"})`
          : "none",
      }}
    >
      <circle r={node.size * 1.75} fill={`url(#client-halo-${index})`} opacity={active ? 1 : 0.58} />

      {node.kind === "ringed" && (
        <g transform="rotate(-17)">
          <ellipse rx={node.size * 1.75} ry={node.size * 0.35} fill="none" stroke={node.color.rim} strokeWidth={node.size * 0.16} opacity="0.25" />
          <ellipse rx={node.size * 1.52} ry={node.size * 0.29} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.1" opacity="0.5" />
        </g>
      )}

      <g transform={`scale(${node.size / 100})`}>
        <circle r="100" fill={`url(#client-body-${index})`} />
        <g clipPath="url(#client-sphere-clip)">
          <rect x="-108" y="-108" width="216" height="216" filter="url(#client-noise)" opacity="0.28" className="client-orbit-surface" />
          {node.kind === "banded" || node.kind === "ringed" ? (
            <g transform="rotate(-10)">
              <ellipse cx="0" cy="-48" rx="110" ry="12" fill="rgba(230,214,255,0.18)" />
              <ellipse cx="-10" cy="-18" rx="115" ry="10" fill="rgba(31,13,59,0.35)" />
              <ellipse cx="7" cy="10" rx="116" ry="14" fill="rgba(210,184,255,0.12)" />
              <ellipse cx="-8" cy="42" rx="110" ry="12" fill="rgba(25,10,51,0.42)" />
            </g>
          ) : (
            <g>
              <path d="M-111 -11 C-72 -46 -51 -20 -21 -42 C8 -63 36 -34 61 -49 C77 -59 99 -47 112 -34 L112 42 C79 25 57 49 34 52 C2 57 -9 35 -37 56 C-67 80 -91 53 -112 48 Z" fill="rgba(30,10,34,0.42)" />
              {[
                [-48, -24, 20],
                [39, -48, 13],
                [55, 40, 23],
                [-15, 61, 12],
              ].map(([cx, cy, r]) => (
                <g key={`${cx}-${cy}`}>
                  <circle cx={cx} cy={cy} r={r} fill="rgba(22,8,25,0.33)" />
                  <circle cx={cx - r * 0.2} cy={cy - r * 0.2} r={r * 0.72} fill="rgba(247,181,125,0.1)" />
                </g>
              ))}
            </g>
          )}
        </g>
        <circle r="100" fill="url(#client-limb)" />
        <circle r="98.8" fill="none" stroke={`url(#client-rim-${index})`} strokeWidth="2.4" />
      </g>

      {node.kind === "ringed" && (
        <g transform="rotate(-17)" clipPath="url(#client-front-ring)">
          <ellipse rx={node.size * 1.75} ry={node.size * 0.35} fill="none" stroke={node.color.rim} strokeWidth={node.size * 0.16} opacity="0.58" />
          <ellipse rx={node.size * 1.52} ry={node.size * 0.29} fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth="1.1" opacity="0.65" />
        </g>
      )}

      {node.kind === "moon" && (
        <g className="client-orbit-moon">
          <circle cx={node.size * 1.22} cy={node.size * 0.5} r={node.size * 0.25} fill="url(#client-moon-body)" />
          <circle cx={node.size * 1.22} cy={node.size * 0.5} r={node.size * 0.24} fill="none" stroke="rgba(220,210,255,0.48)" />
        </g>
      )}

      {/* Client badge. Logos sit on a light chip rather than the dark disc:
          several of these marks are part-black (VahanOne, LexTalk), which would
          disappear against a dark fill, and a white silhouette flattens the
          detailed ones (AiEdukator) into a blob. */}
      <g transform={`translate(0 ${badgeY})`}>
        {client?.logo ? (
          <>
            <circle
              r="22"
              fill="rgba(245,244,250,0.96)"
              stroke={client.color}
              strokeWidth={active ? "2.2" : "1.2"}
            />
            <image
              href={client.logo}
              x="-17"
              y="-17"
              width="34"
              height="34"
              preserveAspectRatio="xMidYMid meet"
            />
          </>
        ) : (
          <>
            <circle r="22" fill="rgba(7,7,13,0.88)" stroke="rgba(190,176,255,0.65)" strokeWidth={active ? "1.8" : "1.2"} />
            <circle r="17" fill="none" stroke="rgba(255,255,255,0.14)" />
            <text y="4.5" fill="rgba(255,255,255,0.9)" fontSize="23" fontWeight="700" textAnchor="middle">
              {initial}
            </text>
          </>
        )}
      </g>
      <text y={labelY} fill={active ? client?.color ?? "#7C5CFF" : "rgba(236,233,247,0.78)"} fontSize="11" fontWeight="600" letterSpacing="3" textAnchor="middle">
        {node.label}
      </text>
    </g>
  );
}

function OrbitSun() {
  return (
    <g className="client-orbit-sun" aria-label="Purple solar flare">
      <circle cx={CX} cy={CY} r="150" fill="url(#client-sun-halo)" />
      <g transform={`translate(${CX} ${CY})`}>
        <g className="client-orbit-sun-shell" transform="scale(0.82)">
          <circle r="111" fill="url(#client-sun-base)" />
          <g clipPath="url(#client-sun-clip)">
            <rect x="-116" y="-116" width="232" height="232" filter="url(#client-sun-plasma)" opacity="0.48" />
            <g className="client-orbit-sun-filaments">
              <path d="M-108 -20 C-58 -78 -24 -18 12 -64 C45 -107 78 -61 109 -39" fill="none" stroke="rgba(255,243,191,0.72)" strokeWidth="5" strokeLinecap="round" filter="url(#client-sun-soft-glow)" />
              <path d="M-95 46 C-54 7 -18 76 22 27 C57 -17 84 35 112 18" fill="none" stroke="rgba(255,188,71,0.58)" strokeWidth="4" strokeLinecap="round" filter="url(#client-sun-soft-glow)" />
              <path d="M-51 -105 C-15 -63 26 -105 53 -71 C70 -50 74 -28 104 -11" fill="none" stroke="rgba(255,255,220,0.45)" strokeWidth="3" strokeLinecap="round" />
              <path d="M-77 81 C-35 48 -12 100 31 69 C64 45 83 71 103 83" fill="none" stroke="rgba(255,210,95,0.45)" strokeWidth="3.5" strokeLinecap="round" />
            </g>
            <circle cx="-32" cy="-27" r="38" fill="rgba(255,255,208,0.16)" filter="url(#client-sun-soft-glow)" />
            <circle cx="34" cy="43" r="27" fill="rgba(178,50,7,0.25)" />
            <circle cx="72" cy="-47" r="19" fill="rgba(255,231,117,0.18)" />
          </g>
          <circle r="111" fill="url(#client-sun-limb)" />
          <circle r="109.6" fill="none" stroke="url(#client-sun-rim)" strokeWidth="3" />
          <circle r="92" fill="none" stroke="rgba(246,231,255,0.34)" strokeWidth="1.3" strokeDasharray="12 18" />
        </g>
      </g>
    </g>
  );
}

const ASTEROIDS = [
  {
    d: "M-20 -6 L-8 -19 L9 -20 L21 -8 L22 8 L11 20 L-6 21 L-19 10 Z",
    x: 1440,
    y: 770,
    s: 0.5,
    dur: 88,
    spin: 150,
    dx: -60,
    dy: 28,
  },
  {
    d: "M-16 -9 L-3 -17 L14 -14 L19 -1 L14 13 L1 18 L-13 12 L-18 -1 Z",
    x: 150,
    y: 210,
    s: 0.32,
    dur: 120,
    spin: -190,
    dx: 55,
    dy: 26,
  },
];

/** Distant tumbling rocks — decorative, outside the zoomable scene. */
function AsteroidField() {
  return (
    <g aria-hidden style={{ pointerEvents: "none" }}>
      {ASTEROIDS.map((a, i) => (
        <g key={i} transform={`translate(${a.x} ${a.y})`}>
          <g
            className="client-asteroid"
            style={{
              ["--dur" as string]: `${a.dur}s`,
              ["--dx" as string]: `${a.dx}px`,
              ["--dy" as string]: `${a.dy}px`,
            }}
          >
            <g
              className="debris-spin"
              style={{ ["--spin" as string]: `${a.spin}s` }}
              transform={`scale(${a.s})`}
            >
              <path d={a.d} fill="#161320" stroke="rgba(156,136,220,0.28)" strokeWidth="0.8" />
              <circle cx="-4" cy="-3" r="3.4" fill="rgba(8,6,16,0.6)" />
              <circle cx="6" cy="5" r="2.2" fill="rgba(8,6,16,0.5)" />
              <circle cx="3" cy="-8" r="1.6" fill="rgba(190,174,255,0.12)" />
            </g>
          </g>
        </g>
      ))}
    </g>
  );
}

function ClientCard({
  index,
  point,
  onHold,
  onRelease,
  onOpenWork,
}: {
  index: number;
  point: { x: number; y: number };
  /** Keeps the card alive while the pointer is on it, not the planet. */
  onHold: () => void;
  onRelease: () => void;
  onOpenWork: (workId: string, project?: string) => void;
}) {
  const client = orbitClients[index];
  const node = NODES[index];
  const opensLeft = point.x > 980;
  const cardX = opensLeft ? point.x - 388 : point.x + node.size + 58;
  const cardY = Math.max(115, Math.min(790, point.y - 76));
  const lineEndX = opensLeft ? cardX + 330 : cardX;
  const lineStartX = opensLeft ? point.x - node.size : point.x + node.size;
  const lineY = point.y + 4;

  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <path d={`M ${lineStartX} ${lineY} L ${lineEndX} ${lineY} L ${lineEndX} ${cardY + 78}`} fill="none" stroke={client.color} strokeWidth="1.2" opacity="0.82" />
      <circle cx={lineStartX} cy={lineY} r="3" fill="#ffffff" />
      <foreignObject x={cardX} y={cardY} width="330" height="260" overflow="visible">
        <div
          className="pointer-events-auto rounded-2xl border border-accent/25 bg-surface/90 p-5 shadow-[0_0_44px_rgba(124,92,255,0.16)] backdrop-blur-md"
          onPointerEnter={onHold}
          onPointerLeave={onRelease}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[rgba(245,244,250,0.96)]">
              {client.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={client.logo} alt={`${client.name} logo`} className="h-7 w-7 object-contain" />
              )}
            </span>
            <p
              className="text-[11px] font-semibold uppercase leading-tight tracking-[0.2em]"
              style={{ color: client.color }}
            >
              {client.name}
            </p>
          </div>
          <p className="mt-3.5 text-[13px] leading-relaxed text-muted">{client.built}</p>
          {client.outcome && (
            <p className="mt-3 text-sm font-semibold" style={{ color: client.color }}>
              {client.outcome}
            </p>
          )}
          {client.workId && (
            <button
              type="button"
              onClick={() => onOpenWork(client.workId!, client.workProject)}
              className="group/cs mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] transition-opacity hover:opacity-75"
              style={{ color: client.color }}
            >
              View case study
              <span className="transition-transform duration-300 group-hover/cs:translate-x-0.5">
                →
              </span>
            </button>
          )}
        </div>
      </foreignObject>
    </motion.g>
  );
}

const CLIENT_NODES = NODES.slice(0, 7);

function MobileClientOrbit() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(0);
  const touchRef = useRef({ x: 0, y: 0 });
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: "-80px" });

  const next = useCallback(() => {
    setDirection(1);
    setActive((a) => (a + 1) % CLIENT_NODES.length);
  }, []);

  const prev = useCallback(() => {
    setDirection(-1);
    setActive((a) => (a - 1 + CLIENT_NODES.length) % CLIENT_NODES.length);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    timerRef.current = setTimeout(next, 4500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active, next]);

  const node = CLIENT_NODES[active];
  const client = orbitClients[node.clientIndex!];
  const R = 80;
  const EASE = [0.22, 1, 0.36, 1] as const;

  const stagger = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: inView ? { opacity: 1, y: 0 } : {},
    transition: { delay, duration: 0.7, ease: EASE },
  });

  return (
    <div
      ref={sectionRef}
      className="relative z-10 flex min-h-svh flex-col items-center px-5 pb-8 pt-44 md:hidden"
      onTouchStart={(e) => {
        touchRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touchRef.current.x;
        const dy = e.changedTouches[0].clientY - touchRef.current.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          dx < 0 ? next() : prev();
        }
      }}
    >
      {/* ── Sun + orbit ring mini-map ── */}
      <motion.svg
        {...stagger(0)}
        width="140"
        height="140"
        viewBox="-75 -75 150 150"
        className="mb-3 shrink-0"
        aria-hidden
      >
        <defs>
          <radialGradient id="m-sun-base" cx="30%" cy="27%" r="77%">
            <stop offset="0%" stopColor="#fff4a2" />
            <stop offset="22%" stopColor="#ffd24d" />
            <stop offset="57%" stopColor="#f57f1f" />
            <stop offset="100%" stopColor="#b6370e" />
          </radialGradient>
          <radialGradient id="m-sun-halo">
            <stop offset="0%" stopColor="rgba(255,174,47,0.38)" />
            <stop offset="100%" stopColor="rgba(255,86,15,0)" />
          </radialGradient>
          <radialGradient id="m-sun-limb" cx="35%" cy="28%" r="75%">
            <stop offset="54%" stopColor="rgba(0,0,0,0)" />
            <stop offset="78%" stopColor="rgba(128,30,3,0.18)" />
            <stop offset="100%" stopColor="rgba(65,10,2,0.8)" />
          </radialGradient>
          <filter
            id="m-sun-plasma"
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="4"
              seed="19"
              result="n"
            >
              <animate
                attributeName="baseFrequency"
                dur="8s"
                values="0.035;0.065;0.035"
                repeatCount="indefinite"
              />
            </feTurbulence>
            <feColorMatrix
              in="n"
              type="matrix"
              values="0.55 0 0 0 0.23 0 0.2 0 0 0.08 0 0 0.76 0 0.18 0 0 0 0.72 0"
            />
          </filter>
          <clipPath id="m-sun-clip">
            <circle r="18" />
          </clipPath>
        </defs>

        {/* Orbit ring */}
        <circle
          r="65"
          fill="none"
          stroke="rgba(135,99,255,0.22)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />

        {/* Planet indicator dots on the ring */}
        {CLIENT_NODES.map((n, i) => {
          const angle =
            (i / CLIENT_NODES.length) * Math.PI * 2 - Math.PI / 2;
          const cx = Math.cos(angle) * 65;
          const cy = Math.sin(angle) * 65;
          const color = orbitClients[n.clientIndex!]?.color ?? "#7C5CFF";
          const on = i === active;
          return (
            <g
              key={i}
              onClick={() => {
                setDirection(i > active ? 1 : -1);
                setActive(i);
              }}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cy} r="14" fill="transparent" />
              {on && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="10"
                  fill="none"
                  stroke={color}
                  strokeWidth="1.5"
                  opacity="0.6"
                  className="m-orbit-dot-pulse"
                />
              )}
              {on && (
                <circle cx={cx} cy={cy} r="8" fill={color} opacity="0.15" />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={on ? 4.5 : 2.5}
                fill={on ? color : "rgba(135,99,255,0.35)"}
                style={on ? { filter: `drop-shadow(0 0 4px ${color})` } : undefined}
              />
            </g>
          );
        })}

        {/* Sun */}
        <circle r="28" fill="url(#m-sun-halo)" />
        <g className="client-orbit-sun">
          <circle r="18" fill="url(#m-sun-base)" />
          <g clipPath="url(#m-sun-clip)">
            <rect
              x="-20"
              y="-20"
              width="40"
              height="40"
              filter="url(#m-sun-plasma)"
              opacity="0.42"
            />
          </g>
          <circle r="18" fill="url(#m-sun-limb)" />
          <circle
            r="17.2"
            fill="none"
            stroke="rgba(255,255,198,0.5)"
            strokeWidth="0.8"
          />
        </g>
      </motion.svg>

      {/* ── Planet carousel ── */}
      <motion.div
        {...stagger(0.15)}
        className="relative flex items-center justify-center"
        style={{ width: 200, height: 200, overflow: "visible" }}
      >
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={active}
            custom={direction}
            variants={{
              enter: (d: number) => ({
                x: d > 0 ? 60 : -60,
                opacity: 0,
                scale: 0.82,
                rotate: d > 0 ? 8 : -8,
              }),
              center: { x: 0, opacity: 1, scale: 1, rotate: 0 },
              exit: (d: number) => ({
                x: d > 0 ? -60 : 60,
                opacity: 0,
                scale: 0.82,
                rotate: d > 0 ? -8 : 8,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: EASE }}
            className="absolute"
            style={{ overflow: "visible" }}
          >
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <svg
                width="200"
                height="200"
                viewBox="-100 -100 200 200"
                style={{
                  overflow: "visible",
                  filter: `drop-shadow(0 0 24px ${client.color}44) drop-shadow(0 0 60px ${client.color}22)`,
                }}
              >
                <defs>
                  <radialGradient
                    id="m-p-body"
                    cx="31%"
                    cy="24%"
                    r="78%"
                  >
                    <stop offset="0%" stopColor={node.color.light} />
                    <stop offset="43%" stopColor={node.color.mid} />
                    <stop offset="100%" stopColor={node.color.dark} />
                  </radialGradient>
                  <radialGradient
                    id="m-p-limb"
                    cx="36%"
                    cy="30%"
                    r="72%"
                  >
                    <stop offset="55%" stopColor="rgba(0,0,0,0)" />
                    <stop
                      offset="82%"
                      stopColor="rgba(10,5,20,0.25)"
                    />
                    <stop
                      offset="100%"
                      stopColor="rgba(4,2,9,0.84)"
                    />
                  </radialGradient>
                  <linearGradient
                    id="m-p-rim"
                    x1="12%"
                    y1="14%"
                    x2="90%"
                    y2="88%"
                  >
                    <stop offset="0%" stopColor={node.color.rim} />
                    <stop
                      offset="38%"
                      stopColor="rgba(255,255,255,0.13)"
                    />
                    <stop
                      offset="100%"
                      stopColor="rgba(5,2,12,0.9)"
                    />
                  </linearGradient>
                  <radialGradient id="m-p-halo">
                    <stop
                      offset="0%"
                      stopColor={node.color.rim}
                      stopOpacity="0.28"
                    />
                    <stop
                      offset="100%"
                      stopColor={node.color.mid}
                      stopOpacity="0"
                    />
                  </radialGradient>
                  <clipPath id="m-p-clip">
                    <circle r="100" />
                  </clipPath>
                  <filter
                    id="m-p-noise"
                    x="-15%"
                    y="-15%"
                    width="130%"
                    height="130%"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency="0.86"
                      numOctaves="3"
                      seed="23"
                    />
                    <feColorMatrix
                      type="matrix"
                      values="0.7 0 0 0 0.2 0 0.32 0 0 0.07 0 0 0.55 0 0.13 0 0 0 0.45 0"
                    />
                  </filter>
                  {node.kind === "ringed" && (
                    <clipPath id="m-p-front-ring">
                      <rect x="-180" y="0" width="360" height="180" />
                    </clipPath>
                  )}
                </defs>

                {/* Halo */}
                <circle r={R * 1.4} fill="url(#m-p-halo)" />

                {/* Ring behind (ringed planets only) */}
                {node.kind === "ringed" && (
                  <g transform="rotate(-17)">
                    <ellipse
                      rx={R * 1.75}
                      ry={R * 0.35}
                      fill="none"
                      stroke={node.color.rim}
                      strokeWidth={R * 0.14}
                      opacity="0.25"
                    />
                    <ellipse
                      rx={R * 1.52}
                      ry={R * 0.29}
                      fill="none"
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="1.1"
                      opacity="0.5"
                    />
                  </g>
                )}

                {/* Planet body + surface (r=100 space, scaled to R) */}
                <g transform={`scale(${R / 100})`}>
                  <circle r="100" fill="url(#m-p-body)" />
                  <g clipPath="url(#m-p-clip)">
                    <rect
                      x="-108"
                      y="-108"
                      width="216"
                      height="216"
                      filter="url(#m-p-noise)"
                      opacity="0.28"
                      className="client-orbit-surface"
                    />
                    {node.kind === "banded" || node.kind === "ringed" ? (
                      <g transform="rotate(-10)">
                        <ellipse
                          cx="0"
                          cy="-48"
                          rx="110"
                          ry="12"
                          fill="rgba(230,214,255,0.18)"
                        />
                        <ellipse
                          cx="-10"
                          cy="-18"
                          rx="115"
                          ry="10"
                          fill="rgba(31,13,59,0.35)"
                        />
                        <ellipse
                          cx="7"
                          cy="10"
                          rx="116"
                          ry="14"
                          fill="rgba(210,184,255,0.12)"
                        />
                        <ellipse
                          cx="-8"
                          cy="42"
                          rx="110"
                          ry="12"
                          fill="rgba(25,10,51,0.42)"
                        />
                      </g>
                    ) : (
                      <g>
                        <path
                          d="M-111 -11 C-72 -46 -51 -20 -21 -42 C8 -63 36 -34 61 -49 C77 -59 99 -47 112 -34 L112 42 C79 25 57 49 34 52 C2 57 -9 35 -37 56 C-67 80 -91 53 -112 48 Z"
                          fill="rgba(30,10,34,0.42)"
                        />
                        {(
                          [
                            [-48, -24, 20],
                            [39, -48, 13],
                            [55, 40, 23],
                            [-15, 61, 12],
                          ] as const
                        ).map(([cx, cy, r]) => (
                          <g key={`${cx}-${cy}`}>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill="rgba(22,8,25,0.33)"
                            />
                            <circle
                              cx={cx - r * 0.2}
                              cy={cy - r * 0.2}
                              r={r * 0.72}
                              fill="rgba(247,181,125,0.1)"
                            />
                          </g>
                        ))}
                      </g>
                    )}
                  </g>
                  <circle r="100" fill="url(#m-p-limb)" />
                  <circle
                    r="98.8"
                    fill="none"
                    stroke="url(#m-p-rim)"
                    strokeWidth="2.4"
                  />
                </g>

                {/* Orbiting particles */}
                {[0, 1, 2, 3].map((i) => (
                  <circle
                    key={`particle-${i}`}
                    r={i % 2 === 0 ? 2 : 1.5}
                    fill={node.color.rim}
                    opacity={0.5 + (i % 2) * 0.2}
                    className="m-orbit-particle"
                    style={{
                      // @ts-expect-error css custom props
                      "--particle-radius": `${R + 14 + i * 8}px`,
                      "--particle-delay": `${i * -2.5}s`,
                      "--particle-dur": `${8 + i * 2}s`,
                    }}
                  />
                ))}

                {/* Ring front (ringed planets only) */}
                {node.kind === "ringed" && (
                  <g
                    transform="rotate(-17)"
                    clipPath="url(#m-p-front-ring)"
                  >
                    <ellipse
                      rx={R * 1.75}
                      ry={R * 0.35}
                      fill="none"
                      stroke={node.color.rim}
                      strokeWidth={R * 0.14}
                      opacity="0.58"
                    />
                    <ellipse
                      rx={R * 1.52}
                      ry={R * 0.29}
                      fill="none"
                      stroke="rgba(255,255,255,0.42)"
                      strokeWidth="1.1"
                      opacity="0.65"
                    />
                  </g>
                )}
              </svg>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* ── Planet label + counter ── */}
      <motion.div {...stagger(0.25)} className="mt-2 flex items-center gap-3">
        <AnimatePresence mode="wait">
          <motion.p
            key={active}
            initial={{ opacity: 0, x: direction > 0 ? 12 : -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -12 : 12 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="text-[11px] font-semibold uppercase tracking-[0.25em]"
            style={{ color: client.color }}
          >
            {node.label}
          </motion.p>
        </AnimatePresence>
        <span className="text-[10px] tabular-nums tracking-wider text-faint">
          {String(active + 1).padStart(2, "0")}
          <span className="mx-0.5 opacity-40">/</span>
          {String(CLIENT_NODES.length).padStart(2, "0")}
        </span>
      </motion.div>

      {/* ── Connector line ── */}
      <motion.div {...stagger(0.3)} className="m-orbit-connector" aria-hidden>
        <div
          className="m-orbit-connector-glow"
          style={{ background: `${client.color}30` }}
        />
      </motion.div>

      {/* ── Client info card ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.97 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="m-orbit-card group w-full max-w-sm"
          style={{
            // @ts-expect-error css custom props
            "--card-accent": client.color,
          }}
        >
          {/* Colored top accent bar */}
          <div
            className="absolute inset-x-0 top-0 h-[2px] rounded-t-2xl"
            style={{ background: `linear-gradient(90deg, transparent, ${client.color}, transparent)` }}
          />

          {/* Scan-line shimmer overlay */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <div className="m-orbit-card-shine" />
          </div>

          <div className="relative flex items-center gap-3.5">
            {client.logo && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={client.logo}
                  alt={`${client.name} logo`}
                  className="h-7 w-7 object-contain"
                />
              </span>
            )}
            <div>
              <p
                className="text-[11px] font-bold uppercase leading-tight tracking-[0.18em]"
                style={{ color: client.color }}
              >
                {client.name}
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.15em] text-faint">
                Built
              </p>
            </div>
          </div>

          <p className="relative mt-4 text-[13px] leading-[1.65] text-muted">
            {client.built}
          </p>

          {client.outcome && (
            <p
              className="relative mt-3 flex items-center gap-2 text-sm font-bold"
              style={{ color: client.color }}
            >
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{ background: client.color, boxShadow: `0 0 6px ${client.color}` }}
              />
              {client.outcome}
            </p>
          )}

          {client.workId && (
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("open-work", {
                    detail: {
                      id: client.workId,
                      project: client.workProject,
                    },
                  }),
                )
              }
              className="group/cs relative mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-colors duration-300 hover:text-foreground"
              style={{ color: client.color }}
            >
              View case study
              <span className="transition-transform duration-300 group-hover/cs:translate-x-1">
                &#8594;
              </span>
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ── Swipe hint ── */}
      <motion.p
        {...stagger(0.4)}
        className="mt-auto flex items-center gap-2 pt-6 text-[10px] uppercase tracking-[0.2em] text-faint"
      >
        <span className="text-accent">&#10022;</span> Swipe to explore
      </motion.p>
    </div>
  );
}

export default function ClientOrbit() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<SVGGElement>(null);
  const focusRef = useRef<SVGGElement>(null);
  const ringsRef = useRef<SVGGElement>(null);
  const nodeRefs = useRef<(SVGGElement | null)[]>([]);
  const pointsRef = useRef(NODES.map((node) => pointOnOrbit(node.radius, node.start)));
  const hoverRef = useRef<number | null>(null);
  const [activeCard, setActiveCard] = useState<ActiveCard | null>(null);
  const [dragging, setDragging] = useState(false);
  // Live camera: current values ease toward the *_t targets each frame.
  const camRef = useRef({
    tilt: BASE_TILT,
    squash: BASE_SQUASH,
    zoom: 1,
    tiltT: BASE_TILT,
    squashT: BASE_SQUASH,
    zoomT: 1,
    // Hover focus: the scene eases a zoom in, pivoting on the hovered planet.
    focus: 1,
    fx: CX,
    fy: CY,
  });
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ x: number; y: number; tilt: number; squash: number } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionState = NODES.map((node) => ({ angle: node.start, velocity: 1 }));
    let previous = performance.now();
    let frame = 0;
    let visible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.01 },
    );
    if (sectionRef.current) io.observe(sectionRef.current);

    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      if (!visible) return;

      // Ease the camera toward its targets, then push transforms to the DOM.
      const cam = camRef.current;
      cam.tilt += (cam.tiltT - cam.tilt) * 0.12;
      cam.squash += (cam.squashT - cam.squash) * 0.12;
      cam.zoom += (cam.zoomT - cam.zoom) * 0.12;
      sceneRef.current?.setAttribute(
        "transform",
        `translate(${CX} ${CY}) scale(${cam.zoom.toFixed(4)}) translate(${-CX} ${-CY})`,
      );
      ringsRef.current?.setAttribute(
        "transform",
        `translate(${CX} ${CY}) rotate(${cam.tilt.toFixed(3)}) scale(1 ${cam.squash.toFixed(4)})`,
      );

      for (let i = 0; i < NODES.length; i++) {
        const node = NODES[i];
        const state = motionState[i];
        const targetVelocity = hoverRef.current === i ? 0 : 1;
        state.velocity += (targetVelocity - state.velocity) * Math.min(1, delta / 0.4);
        if (!reduced) state.angle += (delta / node.period) * 360 * state.velocity;
        const point = pointOnOrbit(node.radius, state.angle, cam.squash, cam.tilt);
        pointsRef.current[i] = point;
        const scale = point.far ? 0.92 : 1;
        const element = nodeRefs.current[i];
        if (!element) continue;
        element.setAttribute(
          "transform",
          `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) scale(${scale})`,
        );
        element.style.opacity = point.far ? "0.85" : "1";
      }

      // Hover focus: ease a gentle scene zoom that pivots on the hovered planet,
      // so the view appears to focus in on it. Returns to 1 (identity) on leave.
      const hv = hoverRef.current;
      const focusing = hv !== null && NODES[hv]?.clientIndex !== undefined;
      cam.focus += ((focusing ? 1.05 : 1) - cam.focus) * 0.1;
      if (focusing && pointsRef.current[hv]) {
        cam.fx += (pointsRef.current[hv].x - cam.fx) * 0.18;
        cam.fy += (pointsRef.current[hv].y - cam.fy) * 0.18;
      }
      focusRef.current?.setAttribute(
        "transform",
        `translate(${cam.fx.toFixed(2)} ${cam.fy.toFixed(2)}) scale(${cam.focus.toFixed(4)}) translate(${(-cam.fx).toFixed(2)} ${(-cam.fy).toFixed(2)})`,
      );
    };
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, []);

  /** Leaving the planet used to kill the card instantly, which made the card's
   *  own controls unreachable — the pointer can't cross the gap. A short grace
   *  period plus the card holding itself open fixes that. */
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelHide = () => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  };

  const showClient = (index: number) => {
    if (NODES[index].clientIndex === undefined) return;
    cancelHide();
    hoverRef.current = index;
    setActiveCard({ index, point: { ...pointsRef.current[index] } });
  };

  const hideClient = () => {
    cancelHide();
    hideTimer.current = setTimeout(() => {
      hoverRef.current = null;
      setActiveCard(null);
    }, 220);
  };

  const hideClientNow = () => {
    cancelHide();
    hoverRef.current = null;
    setActiveCard(null);
  };

  useEffect(() => cancelHide, []);

  const adjustZoom = (delta: number) => {
    const cam = camRef.current;
    cam.zoomT = clampNum(cam.zoomT + delta, ZOOM_MIN, ZOOM_MAX);
  };

  const resetCamera = () => {
    const cam = camRef.current;
    cam.tiltT = BASE_TILT;
    cam.squashT = BASE_SQUASH;
    cam.zoomT = 1;
  };

  const onPointerDown = (e: React.PointerEvent<SVGRectElement>) => {
    const pts = pointersRef.current;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const cam = camRef.current;
    if (pts.size === 1) {
      dragRef.current = { x: e.clientX, y: e.clientY, tilt: cam.tiltT, squash: cam.squashT };
      pinchRef.current = null;
      setDragging(true);
    } else if (pts.size === 2) {
      const [p1, p2] = [...pts.values()];
      pinchRef.current = { dist: Math.hypot(p1.x - p2.x, p1.y - p2.y), zoom: cam.zoomT };
      dragRef.current = null;
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    const pts = pointersRef.current;
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const cam = camRef.current;
    if (pinchRef.current && pts.size >= 2) {
      const [p1, p2] = [...pts.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      cam.zoomT = clampNum(
        pinchRef.current.zoom * (d / pinchRef.current.dist),
        ZOOM_MIN,
        ZOOM_MAX,
      );
    } else if (dragRef.current) {
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      cam.tiltT = clampNum(dragRef.current.tilt + dx * 0.05, TILT_MIN, TILT_MAX);
      cam.squashT = clampNum(dragRef.current.squash - dy * 0.0009, SQUASH_MIN, SQUASH_MAX);
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGRectElement>) => {
    const pts = pointersRef.current;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinchRef.current = null;
    if (pts.size === 0) {
      dragRef.current = null;
      setDragging(false);
    } else {
      const [p] = [...pts.values()];
      const cam = camRef.current;
      dragRef.current = { x: p.x, y: p.y, tilt: cam.tiltT, squash: cam.squashT };
    }
  };

  return (
    <section ref={sectionRef} id="clients" data-snap-start className="relative isolate min-h-svh overflow-hidden border-t border-border bg-background" aria-labelledby="clients-title">
      <OrbitStars />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_72%_64%_at_54%_52%,transparent_42%,rgba(2,2,5,0.86)_100%)]" aria-hidden />

      <div className="pointer-events-none absolute left-6 top-20 z-10 max-w-md md:left-12 md:top-16">
        <div className="flex items-center gap-4">
          <span className="h-px w-10 bg-accent" />
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-accent">Flight log</p>
        </div>
        <h2 id="clients-title" className="mt-6 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
          Systems in orbit.
        </h2>
        <p className="mt-3 text-base text-muted md:text-lg">Real businesses running on things I built.</p>
      </div>

      <MobileClientOrbit />

      <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Client systems orbiting a violet sun" onClick={hideClient}>
        <defs>
          <filter id="client-noise" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" seed="23" />
            <feColorMatrix type="matrix" values="0.7 0 0 0 0.2 0 0.32 0 0 0.07 0 0 0.55 0 0.13 0 0 0 0.45 0" />
          </filter>
          <filter id="client-sun-soft-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" /></filter>
          <filter id="client-sun-plasma" x="-12%" y="-12%" width="124%" height="124%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="19" result="plasma-noise">
              <animate attributeName="baseFrequency" dur="8s" values="0.035;0.065;0.035" repeatCount="indefinite" />
            </feTurbulence>
            <feColorMatrix in="plasma-noise" type="matrix" values="0.55 0 0 0 0.23 0 0.2 0 0 0.08 0 0 0.76 0 0.18 0 0 0 0.72 0" />
          </filter>
          <radialGradient id="client-limb" cx="36%" cy="30%" r="72%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="82%" stopColor="rgba(10,5,20,0.25)" />
            <stop offset="100%" stopColor="rgba(4,2,9,0.84)" />
          </radialGradient>
          <radialGradient id="client-moon-body" cx="30%" cy="25%" r="78%"><stop offset="0%" stopColor="#c9b8ff" /><stop offset="55%" stopColor="#61439e" /><stop offset="100%" stopColor="#180d2c" /></radialGradient>
          <clipPath id="client-sphere-clip"><circle r="100" /></clipPath>
          <clipPath id="client-front-ring"><rect x="-220" y="0" width="440" height="220" /></clipPath>
          <clipPath id="client-sun-clip"><circle r="111" /></clipPath>
          <radialGradient id="client-sun-halo"><stop offset="0%" stopColor="rgba(255,174,47,0.38)" /><stop offset="37%" stopColor="rgba(255,113,25,0.15)" /><stop offset="100%" stopColor="rgba(255,86,15,0)" /></radialGradient>
          <radialGradient id="client-sun-base" cx="30%" cy="27%" r="77%"><stop offset="0%" stopColor="#fff4a2" /><stop offset="22%" stopColor="#ffd24d" /><stop offset="57%" stopColor="#f57f1f" /><stop offset="100%" stopColor="#b6370e" /></radialGradient>
          <radialGradient id="client-sun-limb" cx="35%" cy="28%" r="75%"><stop offset="54%" stopColor="rgba(0,0,0,0)" /><stop offset="78%" stopColor="rgba(128,30,3,0.18)" /><stop offset="100%" stopColor="rgba(65,10,2,0.8)" /></radialGradient>
          <linearGradient id="client-sun-rim" x1="11%" y1="12%" x2="89%" y2="87%"><stop offset="0%" stopColor="rgba(255,255,198,0.96)" /><stop offset="34%" stopColor="rgba(255,204,67,0.8)" /><stop offset="70%" stopColor="rgba(255,112,19,0.28)" /><stop offset="100%" stopColor="rgba(156,39,4,0.96)" /></linearGradient>
          {NODES.map((node, index) => (
            <g key={index}>
              <radialGradient id={`client-body-${index}`} cx="31%" cy="24%" r="78%"><stop offset="0%" stopColor={node.color.light} /><stop offset="43%" stopColor={node.color.mid} /><stop offset="100%" stopColor={node.color.dark} /></radialGradient>
              <linearGradient id={`client-rim-${index}`} x1="12%" y1="14%" x2="90%" y2="88%"><stop offset="0%" stopColor={node.color.rim} /><stop offset="38%" stopColor="rgba(255,255,255,0.13)" /><stop offset="100%" stopColor="rgba(5,2,12,0.9)" /></linearGradient>
              <radialGradient id={`client-halo-${index}`}><stop offset="0%" stopColor={node.color.rim} stopOpacity="0.28" /><stop offset="100%" stopColor={node.color.mid} stopOpacity="0" /></radialGradient>
            </g>
          ))}
        </defs>

        {/* Distant background rocks (below the drag surface, so they never
            steal pointer events). */}
        <AsteroidField />

        {/* Drag / pinch surface — sits behind the scene; planets receive their
            own pointer events above it. */}
        <rect
          x="0"
          y="0"
          width={VW}
          height={VH}
          fill="transparent"
          style={{ touchAction: "none", cursor: dragging ? "grabbing" : "grab" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={resetCamera}
        />

        {/* The whole system — zoom is applied here, tilt/squash on the rings
            and (mathematically) on every planet position. */}
        <g ref={sceneRef}>
         <g ref={focusRef}>
          <g ref={ringsRef} aria-hidden>
            {/* One ring per planet radius, so each planet rides its own ring. */}
            {[300, 335, 380, 455, 500, 575, 650, 730].map((radius, index) => (
              <ellipse key={radius} rx={radius} ry={radius} fill="none" stroke="rgba(135,99,255,0.42)" strokeWidth="1.3" strokeDasharray="5 7" opacity={0.82 - index * 0.055} />
            ))}
          </g>

          <OrbitSun />
          {NODES.map((node, index) => {
            const point = pointOnOrbit(node.radius, node.start);
            const canExplore = node.clientIndex !== undefined;
            return (
              <g
                key={node.label}
                ref={(element) => { nodeRefs.current[index] = element; }}
                transform={`translate(${point.x} ${point.y})`}
                role={canExplore ? "button" : undefined}
                tabIndex={canExplore ? 0 : undefined}
                className={canExplore ? "client-orbit-hit cursor-pointer" : undefined}
                onClick={(event) => {
                  if (!canExplore) return;
                  event.stopPropagation();
                  if (activeCard?.index === index) hideClient();
                  else showClient(index);
                }}
                onPointerEnter={() => {
                  if (canExplore) showClient(index);
                }}
                onPointerLeave={() => {
                  if (canExplore) hideClient();
                }}
                onFocus={() => {
                  if (canExplore) showClient(index);
                }}
                onBlur={hideClient}
                onKeyDown={(event) => {
                  if (canExplore && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault();
                    if (activeCard?.index === index) hideClient();
                    else showClient(index);
                  }
                }}
              >
                <Planet node={node} index={index} active={activeCard?.index === index} />
              </g>
            );
          })}
          <AnimatePresence>
            {activeCard && (
              <ClientCard
                index={activeCard.index}
                point={activeCard.point}
                onHold={cancelHide}
                onRelease={hideClient}
                onOpenWork={(workId, project) => {
                  hideClientNow();
                  window.dispatchEvent(
                    new CustomEvent("open-work", {
                      detail: { id: workId, project },
                    }),
                  );
                }}
              />
            )}
          </AnimatePresence>
         </g>
        </g>
      </svg>

      {/* Camera controls — zoom buttons + drag-to-tilt hint (per mockup) */}
      <div className="absolute bottom-8 left-6 z-20 hidden select-none md:block lg:left-12">
        <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-accent/80">
          Camera controls
        </p>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => adjustZoom(0.25)}
              aria-label="Zoom in"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/70 text-lg text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-accent"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(-0.25)}
              aria-label="Zoom out"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/70 text-lg text-muted backdrop-blur-sm transition-colors hover:border-accent hover:text-accent"
            >
              −
            </button>
          </div>
          <span className="h-14 w-px bg-border" />
          <div className="flex flex-col items-center gap-1.5 text-faint">
            <svg width="26" height="34" viewBox="0 0 26 34" fill="none" aria-hidden>
              <rect x="6" y="7" width="14" height="20" rx="7" stroke="currentColor" strokeWidth="1.4" />
              <line x1="13" y1="11" x2="13" y2="15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M13 1.5 11 4h4l-2-2.5ZM13 32.5 11 30h4l-2 2.5ZM1.5 17 4 15v4l-2.5-2ZM24.5 17 22 15v4l2.5-2Z" fill="currentColor" />
            </svg>
            <span className="text-[9px] tracking-[0.2em]">DRAG TO TILT</span>
          </div>
        </div>
      </div>

      <p className="pointer-events-none absolute bottom-10 right-8 hidden items-center gap-2 text-sm text-muted md:flex"><span className="text-lg text-accent">✦</span> Hover a planet to explore</p>
    </section>
  );
}
