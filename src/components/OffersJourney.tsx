"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { capabilities, offers } from "@/content";
import LaunchModal from "@/components/LaunchModal";

const EASE = [0.22, 1, 0.36, 1] as const;

type JourneyMode = "portfolio" | "studio";

type JourneyItem = {
  name: string;
  promise: string;
  scope: string[];
  metaLabel: string;
  metaValue: string;
  price?: string;
  proof?: { label: string; value?: string; workId?: string };
};

const STUDIO_ITEMS: JourneyItem[] = offers.map((offer) => ({
  ...offer,
  metaLabel: "Flight time",
  metaValue: offer.turnaround,
}));

const PORTFOLIO_ITEMS: JourneyItem[] = capabilities.map((capability) => ({
  ...capability,
  metaLabel: "Focus",
  metaValue: capability.focus,
}));

/**
 * Section 3 — "The Journey": the kid leaves the hill riding a rocket along a
 * dashed survey route through three planets, one per productized offer.
 * Scroll drives the rocket's position along the SVG path (getPointAtLength);
 * each planet flyby reveals that offer's mission card. All 2D — layered
 * gradients, no WebGL — so it stays in the paper-cut night-sky world.
 */

/* Scene coordinate space (viewBox). Everything shares it: path, planets,
 * rocket and the foreignObject cards, so nothing can drift apart. */
const VW = 1600;
const VH = 1000;

const PATH_D =
  "M -80 -60 C 60 40 200 140 300 235 C 360 292 380 320 430 352 " +
  "C 520 408 620 478 730 540 C 790 574 830 592 880 598 " +
  "C 960 606 1040 560 1120 480 C 1200 400 1270 260 1330 187 " +
  "C 1380 128 1500 80 1700 30";

type PlanetDef = {
  cx: number;
  cy: number;
  r: number;
  /** parallax depth: how much it drifts with the cursor */
  depth: number;
  label: { x: number; y: number; anchor: "start" | "middle" | "end" };
  card: { x: number; y: number };
};

const PLANETS: PlanetDef[] = [
  {
    cx: 430,
    cy: 470,
    r: 85,
    depth: 14,
    label: { x: 430, y: 610, anchor: "middle" },
    card: { x: 600, y: 318 },
  },
  {
    cx: 880,
    cy: 720,
    r: 70,
    depth: 22,
    label: { x: 880, y: 862, anchor: "middle" },
    card: { x: 1015, y: 385 },
  },
  {
    cx: 1330,
    cy: 330,
    r: 95,
    depth: 10,
    label: { x: 1330, y: 520, anchor: "middle" },
    card: { x: 855, y: 95 },
  },
];

/** Canopy outline. Filled and stroked separately so no hard line is drawn
 *  across the hull where the glass meets it. */
const CANOPY =
  "M -7 -10.4 C -8.5 -18 -4 -21.6 1.5 -21.9 C 8 -22.3 13 -16.6 17.5 -10.4";

/** The kid at the controls — a plain dark silhouette. No rim stroke: the lit
 *  glass already separates it, and a rim only made it muddy behind the canopy. */
function Pilot() {
  return (
    <g fill="#0C0C13">
      <path
        d="M 3.8 -13.8 Q 6.4 -13.2 8.0 -12.2"
        fill="none"
        stroke="#0C0C13"
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <path d="M -3.0 -10.4 Q -3.7 -13.2 -1.5 -14.4 Q 2.2 -15.5 4.5 -13.7 Q 4.5 -11.9 4.3 -10.4 Z" />
      <circle cx={1.3} cy={-17} r={3.9} />
    </g>
  );
}

/** How close (in path-fraction) the rocket must be for a card to show. */
const WINDOW = 0.085;
/** The ride begins where the route passes this scene point (near the
 *  "Productized offers" heading) — so the rocket is visible before any
 *  scroll; the route's off-screen prefix is never traveled. */
const START_AT = { x: 110, y: 72 };

/* ================= background stars ================= */
function JourneyStars() {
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
    const stars = Array.from({ length: isMobile ? 110 : 270 }, () => ({
      hx: Math.random(),
      hy: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.25 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.4,
      violet: Math.random() < 0.22,
    }));

    // Cursor repel — same behaviour as the hero / sky-map star fields
    let mx = -9999;
    let my = -9999;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = e.clientX - rect.left;
      my = e.clientY - rect.top;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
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
        const tw = reduced ? 0.6 : 0.5 + 0.35 * Math.sin(t * s.speed + s.phase);
        ctx.beginPath();
        ctx.arc(homeX + s.ox, homeY + s.oy, s.r * (0.8 + 0.3 * tw), 0, Math.PI * 2);
        ctx.fillStyle = s.violet
          ? `rgba(146,116,255,${0.1 + 0.3 * tw})`
          : `rgba(235,235,245,${0.08 + 0.26 * tw})`;
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
  );
}

/* ================= planets =================
 * Each is a distinct 2D "species": layered radial gradients for the lit
 * sphere, split front/back rings, and its own idle life (moon, aurora,
 * orbiting shards). Drawn in local coords centred on (0,0). */

function GasGiant({ hovered }: { hovered: boolean }) {
  return (
    <g>
      {/* halo */}
      <circle r={190} fill="url(#oj-halo-warm)" opacity={hovered ? 0.9 : 0.55} className="planet-fade" />
      {/* ring — back half */}
      <g transform="rotate(-16)">
        <ellipse rx={172} ry={46} fill="none" stroke="url(#oj-ring-warm)" strokeWidth={17} opacity={0.34} clipPath="url(#oj-clip-top)" />
        <ellipse rx={143} ry={37} fill="none" stroke="rgba(255,241,224,0.2)" strokeWidth={4} clipPath="url(#oj-clip-top)" />
        <ellipse rx={158} ry={41} fill="none" stroke="url(#oj-sheen-warm)" strokeWidth={19} opacity={0.5} clipPath="url(#oj-clip-top)" />
      </g>
      {/* body */}
      <g className={`planet-inner ${hovered ? "is-hovered" : ""}`}>
        <circle r={85} fill="url(#oj-body-gas)" />
        {/* static latitude bands + cloud texture streaming across the face */}
        <g clipPath="url(#oj-clip-p1)">
          <g transform="rotate(-8)">
            <ellipse cx={0} cy={-38} rx={92} ry={11} fill="rgba(255,236,214,0.14)" />
            <ellipse cx={-6} cy={-14} rx={96} ry={9} fill="rgba(58,38,74,0.3)" />
            <ellipse cx={4} cy={10} rx={96} ry={12} fill="rgba(255,220,190,0.1)" />
            <ellipse cx={-2} cy={36} rx={94} ry={10} fill="rgba(48,30,66,0.34)" />
            <ellipse cx={8} cy={58} rx={90} ry={9} fill="rgba(255,228,200,0.07)" />
            <g
              className="surface-roll"
              style={{ ["--roll" as string]: "-360px", ["--dur" as string]: "46s" }}
            >
              {[0, 360].map((dx) => (
                <g key={dx} transform={`translate(${dx} 0)`}>
                  <ellipse cx={-150} cy={-38} rx={34} ry={5} fill="rgba(255,244,226,0.16)" />
                  <ellipse cx={90} cy={-40} rx={40} ry={4.5} fill="rgba(255,238,214,0.12)" />
                  <ellipse cx={-110} cy={-14} rx={28} ry={4} fill="rgba(255,232,206,0.13)" />
                  <ellipse cx={150} cy={-16} rx={24} ry={3.5} fill="rgba(255,240,220,0.1)" />
                  <ellipse cx={-70} cy={10} rx={38} ry={5.5} fill="rgba(255,226,196,0.13)" />
                  <ellipse cx={160} cy={8} rx={30} ry={5} fill="rgba(255,232,204,0.1)" />
                  <ellipse cx={0} cy={38} rx={42} ry={5} fill="rgba(255,236,212,0.12)" />
                  <ellipse cx={-30} cy={58} rx={30} ry={4} fill="rgba(255,238,216,0.09)" />
                  <ellipse cx={110} cy={58} rx={26} ry={3.5} fill="rgba(255,230,202,0.08)" />
                </g>
              ))}
            </g>
          </g>
        </g>
        {/* limb shade + rim light */}
        <circle r={85} fill="url(#oj-limb)" />
        <circle r={84} fill="none" stroke="url(#oj-rim)" strokeWidth={1.6} />
      </g>
      {/* ring — front half */}
      <g transform="rotate(-16)">
        <ellipse rx={172} ry={46} fill="none" stroke="url(#oj-ring-warm)" strokeWidth={17} opacity={0.6} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={143} ry={37} fill="none" stroke="rgba(255,241,224,0.35)" strokeWidth={4} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={158} ry={41} fill="none" stroke="url(#oj-sheen-warm)" strokeWidth={19} opacity={0.55} clipPath="url(#oj-clip-bottom)" />
      </g>
    </g>
  );
}

function RockyPlanet({ hovered }: { hovered: boolean }) {
  return (
    <g>
      <circle r={150} fill="url(#oj-halo-violet)" opacity={hovered ? 0.95 : 0.5} className="planet-fade" />
      {/* steep thin double ring — back */}
      <g transform="rotate(-58)">
        <ellipse rx={120} ry={21} fill="none" stroke="rgba(168,146,255,0.34)" strokeWidth={2.5} clipPath="url(#oj-clip-top)" />
        <ellipse rx={106} ry={17} fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={1.2} clipPath="url(#oj-clip-top)" />
        <ellipse rx={113} ry={19} fill="none" stroke="url(#oj-sheen-violet)" strokeWidth={5} opacity={0.4} clipPath="url(#oj-clip-top)" />
      </g>
      <g className={`planet-inner ${hovered ? "is-hovered" : ""}`}>
        <circle r={70} fill="url(#oj-body-rock)" />
        {/* crater field slides across the face and wraps — Earth-style spin */}
        <g clipPath="url(#oj-clip-p2)">
          <g
            className="surface-roll"
            style={{ ["--roll" as string]: "-300px", ["--dur" as string]: "38s" }}
          >
            {[0, 300].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                {[
                  [-130, -18, 13],
                  [-64, 25, 9],
                  [-10, -32, 8],
                  [42, 12, 16],
                  [102, 32, 7],
                  [138, -14, 5],
                  [-102, 42, 6],
                  [86, -38, 10],
                ].map(([x, y, r], i) => (
                  <g key={i}>
                    <circle cx={x} cy={y} r={r} fill="rgba(18,10,36,0.5)" />
                    <circle cx={x - r * 0.18} cy={y - r * 0.18} r={r * 0.82} fill="rgba(190,172,235,0.1)" />
                  </g>
                ))}
              </g>
            ))}
          </g>
        </g>
        <circle r={70} fill="url(#oj-limb)" />
        <circle r={69} fill="none" stroke="url(#oj-rim)" strokeWidth={1.4} />
      </g>
      {/* ring — front + orbiting moon */}
      <g transform="rotate(-58)">
        <ellipse rx={120} ry={21} fill="none" stroke="rgba(168,146,255,0.55)" strokeWidth={2.5} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={106} ry={17} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1.2} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={113} ry={19} fill="none" stroke="url(#oj-sheen-violet)" strokeWidth={5} opacity={0.7} clipPath="url(#oj-clip-bottom)" />
        <circle r={7.5} fill="url(#oj-body-moon)">
          <animateMotion
            dur="18s"
            repeatCount="indefinite"
            path="M 132 0 A 132 24 0 1 0 -132 0 A 132 24 0 1 0 132 0"
          />
        </circle>
      </g>
    </g>
  );
}

function IcePlanet({ hovered }: { hovered: boolean }) {
  return (
    <g>
      <circle r={210} fill="url(#oj-halo-ice)" opacity={hovered ? 1 : 0.6} className="planet-fade" />
      {/* near-vertical ring — back */}
      <g transform="rotate(70)">
        <ellipse rx={152} ry={30} fill="none" stroke="url(#oj-ring-ice)" strokeWidth={9} opacity={0.4} clipPath="url(#oj-clip-top)" />
        <ellipse rx={130} ry={24} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={2} clipPath="url(#oj-clip-top)" />
        <ellipse rx={141} ry={27} fill="none" stroke="url(#oj-sheen-ice)" strokeWidth={11} opacity={0.45} clipPath="url(#oj-clip-top)" />
      </g>
      <g className={`planet-inner ${hovered ? "is-hovered" : ""}`}>
        <circle r={95} fill="url(#oj-body-ice)" />
        <g clipPath="url(#oj-clip-p3)">
          {/* polar cap stays; frost patches glide across the face and wrap */}
          <ellipse cx={0} cy={-72} rx={62} ry={26} fill="rgba(240,252,255,0.2)" />
          <g
            className="surface-roll"
            style={{ ["--roll" as string]: "-400px", ["--dur" as string]: "58s" }}
          >
            {[0, 400].map((dx) => (
              <g key={dx} transform={`translate(${dx} 0)`}>
                <ellipse cx={-170} cy={-30} rx={52} ry={7} fill="rgba(210,240,255,0.1)" />
                <ellipse cx={-40} cy={-26} rx={38} ry={6} fill="rgba(225,246,255,0.08)" />
                <ellipse cx={80} cy={-34} rx={46} ry={5.5} fill="rgba(205,238,255,0.09)" />
                <ellipse cx={-110} cy={14} rx={44} ry={8} fill="rgba(190,230,255,0.07)" />
                <ellipse cx={30} cy={20} rx={56} ry={7} fill="rgba(215,242,255,0.08)" />
                <ellipse cx={160} cy={12} rx={36} ry={6} fill="rgba(200,235,255,0.07)" />
                <ellipse cx={-60} cy={54} rx={40} ry={6} fill="rgba(210,240,255,0.06)" />
                <ellipse cx={110} cy={58} rx={44} ry={5} fill="rgba(225,246,255,0.05)" />
              </g>
            ))}
          </g>
          {/* aurora arcs near the pole */}
          <path
            d="M -58 -66 Q 0 -102 58 -64"
            fill="none"
            stroke="rgba(150,230,255,0.65)"
            strokeWidth={5}
            strokeLinecap="round"
            filter="url(#oj-blur)"
            className="planet-aurora"
          />
          <path
            d="M -42 -76 Q 0 -104 44 -74"
            fill="none"
            stroke="rgba(180,160,255,0.5)"
            strokeWidth={3.5}
            strokeLinecap="round"
            filter="url(#oj-blur)"
            className="planet-aurora planet-aurora-late"
          />
        </g>
        <circle r={95} fill="url(#oj-limb)" />
        <circle r={94} fill="none" stroke="url(#oj-rim-ice)" strokeWidth={1.6} />
      </g>
      {/* ring — front + drifting ice shards */}
      <g transform="rotate(70)">
        <ellipse rx={152} ry={30} fill="none" stroke="url(#oj-ring-ice)" strokeWidth={9} opacity={0.75} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={130} ry={24} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={2} clipPath="url(#oj-clip-bottom)" />
        <ellipse rx={141} ry={27} fill="none" stroke="url(#oj-sheen-ice)" strokeWidth={11} opacity={0.8} clipPath="url(#oj-clip-bottom)" />
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="26s" repeatCount="indefinite" />
        <circle cx={168} cy={0} r={2.4} fill="rgba(220,245,255,0.85)" />
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="200" to="560" dur="34s" repeatCount="indefinite" />
        <circle cx={181} cy={0} r={1.6} fill="rgba(180,160,255,0.7)" />
      </g>
    </g>
  );
}

const PLANET_RENDER = [GasGiant, RockyPlanet, IcePlanet];

/* ================= meteor debris ================= */
const ROCK_SHAPES = [
  "M -10 -4 L -4 -10 L 5 -9 L 10 -2 L 8 6 L 0 10 L -8 6 Z",
  "M -9 -6 L 2 -10 L 9 -4 L 10 3 L 3 9 L -6 8 L -11 1 Z",
  "M -8 -8 L 3 -9 L 9 -1 L 6 8 L -3 10 L -10 3 Z",
];

/* Positions/drift are driven from the main rAF loop so the rocks can repel
 * from the cursor (same feel as the hero stars); CSS only tumbles them. */
const DEBRIS: {
  x0: number;
  y: number;
  s: number;
  shape: number;
  spin: number;
  speed: number; // drift left→right, viewBox units/s
}[] = [
  { x0: 300, y: 150, s: 1.2, shape: 0, spin: 90, speed: 22 },
  { x0: 1240, y: 420, s: 0.7, shape: 1, spin: 60, speed: 15 },
  { x0: 780, y: 640, s: 1.5, shape: 2, spin: 120, speed: 27 },
  { x0: 1560, y: 840, s: 0.9, shape: 1, spin: 75, speed: 18 },
  { x0: 60, y: 280, s: 0.55, shape: 2, spin: 55, speed: 12 },
];

function DebrisField({
  rockRefs,
}: {
  rockRefs: React.RefObject<(SVGGElement | null)[]>;
}) {
  return (
    <g aria-hidden>
      {DEBRIS.map((d, i) => (
        <g
          key={i}
          ref={(el) => {
            rockRefs.current[i] = el;
          }}
          transform={`translate(${d.x0} ${d.y})`}
        >
          <g
            className="debris-spin"
            style={{ ["--spin" as string]: `${d.spin}s` }}
            transform={`scale(${d.s})`}
          >
            <path
              d={ROCK_SHAPES[d.shape]}
              fill="#15121f"
              stroke="rgba(168,148,230,0.3)"
              strokeWidth={0.8}
            />
            {/* pit shadows give the rock some volume */}
            <circle cx={-3} cy={-2} r={2} fill="rgba(8,6,16,0.7)" />
            <circle cx={4} cy={3} r={1.4} fill="rgba(8,6,16,0.6)" />
            <path
              d={ROCK_SHAPES[d.shape]}
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth={0.8}
              strokeDasharray="6 30"
            />
          </g>
        </g>
      ))}
    </g>
  );
}

/* ================= mission card ================= */
function MissionCard({
  index,
  item,
  mode,
  onLaunch,
}: {
  index: number;
  item: JourneyItem;
  mode: JourneyMode;
  onLaunch: (index: number) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96, transition: { duration: 0.25 } }}
      transition={{ duration: 0.5, ease: EASE }}
      className="w-[330px] rounded-2xl border border-accent/25 bg-surface/85 p-5 shadow-[0_0_44px_rgba(124,92,255,0.13)] backdrop-blur-md"
    >
      <p className="text-[10px] uppercase tracking-[0.3em] text-accent">
        {mode === "portfolio" ? "Capability" : "Mission"} 0{index + 1}
      </p>
      <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-xl font-bold">
        {item.name}
      </h3>
      <p className="mt-2 text-[13px] leading-snug text-foreground/80">
        {item.promise}
      </p>
      <ul className="mt-3 space-y-1.5">
        {item.scope.map((s) => (
          <li key={s} className="flex gap-2 text-xs leading-relaxed text-muted">
            <span className="mt-px shrink-0 text-accent">✦</span>
            {s}
          </li>
        ))}
      </ul>
      {/* Label left, value right on one line: with pricing hidden there's only
          one stat left, and a stacked column looked orphaned. */}
      <div className="mt-4 space-y-1.5 border-t border-border pt-3">
        {item.price && (
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[9px] uppercase tracking-[0.25em] text-faint">Fuel</p>
            <p className="text-sm font-semibold">
              {item.price.startsWith("[") ? (
                <span className="placeholder">{item.price}</span>
              ) : (
                item.price
              )}
            </p>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-[9px] uppercase tracking-[0.25em] text-faint">
            {item.metaLabel}
          </p>
          <p className="text-sm font-semibold">
            {item.metaValue.startsWith("[") ? (
              <span className="placeholder">{item.metaValue}</span>
            ) : (
              item.metaValue
            )}
          </p>
        </div>
      </div>
      {mode === "studio" && item.proof && (
        <button
          type="button"
          onClick={() => {
            if (item.proof?.workId) {
              window.dispatchEvent(
                new CustomEvent("open-work", { detail: item.proof.workId }),
              );
            }
          }}
          className="group/proof mt-3 flex w-full items-start gap-1.5 text-left text-[11px] leading-snug text-muted transition-colors hover:text-accent"
        >
          <span>
            {item.proof.label}
            {item.proof.value && (
              <>
                {" "}
                <span className="placeholder">{item.proof.value}</span>
              </>
            )}
          </span>
          <span className="ml-auto shrink-0 text-accent transition-transform duration-300 group-hover/proof:translate-x-0.5">
            →
          </span>
        </button>
      )}
      {(mode === "studio" || item.proof?.workId) && (
        <button
          type="button"
          onClick={() => {
            if (mode === "portfolio" && item.proof?.workId) {
              window.dispatchEvent(
                new CustomEvent("open-work", { detail: item.proof.workId }),
              );
              return;
            }
            onLaunch(index);
          }}
          className="mt-3 block w-full rounded-lg bg-accent py-2.5 text-center text-xs font-semibold uppercase tracking-[0.2em] text-background transition-all duration-300 hover:shadow-[0_0_24px_rgba(124,92,255,0.5)]"
        >
          {mode === "portfolio" ? `${item.proof?.label} →` : "Initiate launch →"}
        </button>
      )}
    </motion.div>
  );
}

/* ================= mobile flight world ================= */
const MOBILE_WORLD_H = 2140;
const MOBILE_VIEW_H = 800;
const MOBILE_PLANETS = [
  { x: 195, y: 380, r: 84, tone: "warm" },
  { x: 180, y: 995, r: 72, tone: "violet" },
  { x: 188, y: 1690, r: 90, tone: "ice" },
] as const;
const MOBILE_ROUTE =
  "M -44 110 H 62 L 126 195 C 160 238 221 252 275 236 H 380 V 744 " +
  "L 274 870 C 235 902 216 944 258 980 H 380 V 1432 " +
  "L 278 1556 C 232 1596 224 1648 270 1682 H 380 V 2160";

function MobilePlanet({
  planet,
  index,
  active,
}: {
  planet: (typeof MOBILE_PLANETS)[number];
  index: number;
  active: boolean;
}) {
  const gradient = `mobile-offer-planet-${index}`;
  const halo =
    planet.tone === "warm"
      ? "rgba(242,174,128,0.34)"
      : planet.tone === "ice"
        ? "rgba(134,207,255,0.32)"
        : "rgba(151,118,255,0.38)";

  return (
    <g transform={`translate(${planet.x} ${planet.y})`}>
      <circle r={planet.r * 2.1} fill={halo} opacity={0.15} filter="url(#mobile-offer-blur)" />
      <circle
        r={planet.r * 1.62}
        fill="none"
        stroke="rgba(201,184,255,0.8)"
        strokeWidth={1.2}
        className={`mobile-arrival-scan ${active ? "is-active" : ""}`}
      />
      {index !== 1 && (
        <g transform={`rotate(${index === 0 ? -16 : 18})`}>
          <ellipse
            rx={planet.r * 1.72}
            ry={planet.r * 0.42}
            fill="none"
            stroke={`url(#mobile-ring-${index === 0 ? "warm" : "ice"})`}
            strokeWidth={index === 0 ? 10 : 5}
            opacity={0.6}
          />
          <ellipse
            rx={planet.r * 1.38}
            ry={planet.r * 0.32}
            fill="none"
            stroke={index === 0 ? "rgba(255,241,224,0.24)" : "rgba(255,255,255,0.18)"}
            strokeWidth={1.5}
          />
          <ellipse
            rx={planet.r * 1.55}
            ry={planet.r * 0.37}
            fill="none"
            stroke={`url(#mobile-sheen-${index === 0 ? "warm" : "ice"})`}
            strokeWidth={index === 0 ? 12 : 8}
            opacity={0.5}
          />
        </g>
      )}
      <g className={`planet-inner ${active ? "is-hovered" : ""}`}>
        <circle r={planet.r} fill={`url(#${gradient})`} />
        <g clipPath={`url(#mobile-offer-clip-${index})`}>
          {index === 0 && (
            <g transform="rotate(-8)">
              <ellipse cx={0} cy={-planet.r * 0.45} rx={planet.r * 1.1} ry={planet.r * 0.13} fill="rgba(255,236,214,0.14)" />
              <ellipse cx={-4} cy={-planet.r * 0.17} rx={planet.r * 1.15} ry={planet.r * 0.11} fill="rgba(58,38,74,0.3)" />
              <ellipse cx={3} cy={planet.r * 0.12} rx={planet.r * 1.15} ry={planet.r * 0.14} fill="rgba(255,220,190,0.1)" />
              <ellipse cx={-2} cy={planet.r * 0.43} rx={planet.r * 1.12} ry={planet.r * 0.12} fill="rgba(48,30,66,0.34)" />
              <g
                className="surface-roll"
                style={{ ["--roll" as string]: "-260px", ["--dur" as string]: "46s" }}
              >
                {[0, 260].map((dx) => (
                  <g key={dx} transform={`translate(${dx} 0)`}>
                    <ellipse cx={-110} cy={-planet.r * 0.45} rx={26} ry={4} fill="rgba(255,244,226,0.16)" />
                    <ellipse cx={60} cy={-planet.r * 0.47} rx={30} ry={3.5} fill="rgba(255,238,214,0.12)" />
                    <ellipse cx={-80} cy={-planet.r * 0.17} rx={22} ry={3} fill="rgba(255,232,206,0.13)" />
                    <ellipse cx={100} cy={-planet.r * 0.19} rx={18} ry={2.5} fill="rgba(255,240,220,0.1)" />
                    <ellipse cx={-50} cy={planet.r * 0.12} rx={28} ry={4} fill="rgba(255,226,196,0.13)" />
                    <ellipse cx={110} cy={planet.r * 0.1} rx={22} ry={3.5} fill="rgba(255,232,204,0.1)" />
                    <ellipse cx={0} cy={planet.r * 0.43} rx={32} ry={3.5} fill="rgba(255,236,212,0.12)" />
                  </g>
                ))}
              </g>
            </g>
          )}
          {index === 1 && (
            <g
              className="surface-roll"
              style={{ ["--roll" as string]: "-220px", ["--dur" as string]: "38s" }}
            >
              {[0, 220].map((dx) => (
                <g key={dx} transform={`translate(${dx} 0)`}>
                  {[
                    [-95, -14, 10], [-46, 18, 7], [-7, -24, 6],
                    [30, 9, 12], [74, 24, 5], [100, -10, 4],
                    [-74, 30, 5], [62, -28, 8],
                  ].map(([x, y, r], i) => (
                    <g key={i}>
                      <circle cx={x} cy={y} r={r} fill="rgba(18,10,36,0.5)" />
                      <circle cx={x - r * 0.18} cy={y - r * 0.18} r={r * 0.82} fill="rgba(190,172,235,0.1)" />
                    </g>
                  ))}
                </g>
              ))}
            </g>
          )}
          {index === 2 && (
            <>
              <ellipse cx={0} cy={-planet.r * 0.76} rx={planet.r * 0.65} ry={planet.r * 0.27} fill="rgba(240,252,255,0.2)" />
              <g
                className="surface-roll"
                style={{ ["--roll" as string]: "-300px", ["--dur" as string]: "58s" }}
              >
                {[0, 300].map((dx) => (
                  <g key={dx} transform={`translate(${dx} 0)`}>
                    <ellipse cx={-130} cy={-planet.r * 0.32} rx={38} ry={5} fill="rgba(210,240,255,0.1)" />
                    <ellipse cx={-30} cy={-planet.r * 0.28} rx={28} ry={4.5} fill="rgba(225,246,255,0.08)" />
                    <ellipse cx={60} cy={-planet.r * 0.36} rx={34} ry={4} fill="rgba(205,238,255,0.09)" />
                    <ellipse cx={-80} cy={planet.r * 0.15} rx={32} ry={6} fill="rgba(190,230,255,0.07)" />
                    <ellipse cx={22} cy={planet.r * 0.21} rx={42} ry={5} fill="rgba(215,242,255,0.08)" />
                    <ellipse cx={120} cy={planet.r * 0.13} rx={26} ry={4.5} fill="rgba(200,235,255,0.07)" />
                  </g>
                ))}
              </g>
              <path
                d={`M ${-planet.r * 0.61} ${-planet.r * 0.7} Q 0 ${-planet.r * 1.07} ${planet.r * 0.61} ${-planet.r * 0.67}`}
                fill="none"
                stroke="rgba(150,230,255,0.65)"
                strokeWidth={4}
                strokeLinecap="round"
                filter="url(#mobile-offer-blur)"
                className="planet-aurora"
              />
              <path
                d={`M ${-planet.r * 0.44} ${-planet.r * 0.8} Q 0 ${-planet.r * 1.09} ${planet.r * 0.46} ${-planet.r * 0.78}`}
                fill="none"
                stroke="rgba(180,160,255,0.5)"
                strokeWidth={2.5}
                strokeLinecap="round"
                filter="url(#mobile-offer-blur)"
                className="planet-aurora planet-aurora-late"
              />
            </>
          )}
        </g>
        <circle r={planet.r} fill="url(#mobile-limb)" />
        <circle r={planet.r - 1} fill="none" stroke="url(#mobile-rim)" strokeWidth={1.4} />
      </g>
      {index === 1 && (
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="-360 0 0" dur="14s" repeatCount="indefinite" />
          <circle cx={planet.r * 1.48} cy={0} r={planet.r * 0.12} fill="rgba(224,214,255,0.82)" />
          <circle cx={planet.r * 1.44} cy={-planet.r * 0.04} r={planet.r * 0.035} fill="rgba(255,255,255,0.8)" />
        </g>
      )}
    </g>
  );
}

function MobileRocket({ rocketRef }: { rocketRef: React.RefObject<SVGGElement | null> }) {
  return (
    <g ref={rocketRef} className="kid-silhouette">
      <circle r={35} fill="rgba(124,92,255,0.16)" filter="url(#mobile-offer-blur)" />
      <path d="M -29 0 Q -47 -7 -60 0 Q -47 7 -29 0 Z" fill="rgba(124,92,255,0.78)" />
      <path d="M -29 0 Q -42 -3.4 -51 0 Q -42 3.4 -29 0 Z" fill="rgba(255,255,255,0.86)" />
      <g fill="#0C0C13" stroke="rgba(183,164,255,0.72)" strokeWidth={1} strokeLinejoin="round">
        <path d="M -7 -9 L -19 -21 Q -23 -23 -24 -19 L -22 -9 Z" />
        <path d="M -7 9 L -19 21 Q -23 23 -24 19 L -22 9 Z" />
        <path d="M -23 -5 L -31 -4 Q -33 0 -31 4 L -23 5 Z" />
        <path d="M 35 0 C 29 -8 15 -11 1 -11 L -18 -10 Q -24 -10 -24 -6 L -24 6 Q -24 10 -18 10 L 1 11 C 15 11 29 8 35 0 Z" />
      </g>
      <circle cx={24} cy={0} r={4} fill="rgba(124,92,255,0.92)" />
      <circle cx={25} cy={-1} r={1.3} fill="rgba(255,255,255,0.88)" />
      <path d="M -7 -10.4 C -8.5 -18 -4 -21.6 1.5 -21.9 C 8 -22.3 13 -16.6 17.5 -10.4 Z" fill="rgba(167,145,255,0.42)" />
      <circle cx={1.2} cy={-17} r={3.8} fill="#0C0C13" />
    </g>
  );
}

function MobileJourney({
  wrapRef,
  items,
  mode,
  onLaunch,
}: {
  wrapRef: React.RefObject<HTMLDivElement | null>;
  items: JourneyItem[];
  mode: JourneyMode;
  onLaunch: (index: number) => void;
}) {
  const pathRef = useRef<SVGPathElement>(null);
  const flownRef = useRef<SVGPathElement>(null);
  const worldRef = useRef<SVGGElement>(null);
  const routeLayerRef = useRef<SVGGElement>(null);
  const planetLayerRef = useRef<SVGGElement>(null);
  const rocketRef = useRef<SVGGElement>(null);
  const [mission, setMission] = useState(0);

  useEffect(() => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const path = pathRef.current;
    const wrap = wrapRef.current;
    if (!path || !wrap) return;
    const total = path.getTotalLength();
    let shownMission = -1;
    let raf = 0;

    const update = () => {
      const rect = wrap.getBoundingClientRect();
      const denominator = rect.height - window.innerHeight;
      const progress = denominator > 0 ? Math.min(1, Math.max(0, -rect.top / denominator)) : 0;
      const camera = progress * (MOBILE_WORLD_H - MOBILE_VIEW_H);
      const point = path.getPointAtLength(progress * total);
      const ahead = path.getPointAtLength(Math.min(total, progress * total + 8));
      const angle = (Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180) / Math.PI;
      worldRef.current?.setAttribute("transform", `translate(0 ${-camera})`);
      rocketRef.current?.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
      flownRef.current?.setAttribute("stroke-dasharray", `${progress * total} ${total}`);

      const nextMission = Math.min(items.length - 1, Math.floor(progress * items.length));
      if (nextMission !== shownMission) {
        shownMission = nextMission;
        setMission(nextMission);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items.length, wrapRef]);

  const item = items[mission];
  const resetParallax = () => {
    routeLayerRef.current?.setAttribute("transform", "translate(0 0)");
    planetLayerRef.current?.setAttribute("transform", "translate(0 0)");
  };
  const handleParallax = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
    const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    // The route barely moves, planets move farther, and the canvas stars react
    // to the same pointer independently. Tiny depth differences are enough.
    routeLayerRef.current?.setAttribute("transform", `translate(${(x * 2.5).toFixed(2)} ${(y * 2.5).toFixed(2)})`);
    planetLayerRef.current?.setAttribute("transform", `translate(${(x * 7).toFixed(2)} ${(y * 7).toFixed(2)})`);
  };
  return (
    <div
      className="absolute inset-0 z-10 overflow-hidden md:hidden"
      onPointerMove={handleParallax}
      onPointerLeave={resetParallax}
      onPointerCancel={resetParallax}
    >
      <svg viewBox={`0 0 390 ${MOBILE_VIEW_H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id="mobile-offer-blur" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <radialGradient id="mobile-offer-planet-0" cx="30%" cy="25%" r="80%">
            <stop offset="0%" stopColor="#f7e0c6" /><stop offset="44%" stopColor="#c78f72" /><stop offset="100%" stopColor="#2a1737" />
          </radialGradient>
          <radialGradient id="mobile-offer-planet-1" cx="30%" cy="25%" r="82%">
            <stop offset="0%" stopColor="#ded3f6" /><stop offset="46%" stopColor="#8b73bd" /><stop offset="100%" stopColor="#17102b" />
          </radialGradient>
          <radialGradient id="mobile-offer-planet-2" cx="30%" cy="25%" r="82%">
            <stop offset="0%" stopColor="#edfaff" /><stop offset="44%" stopColor="#8ec4e1" /><stop offset="100%" stopColor="#14203f" />
          </radialGradient>
          {MOBILE_PLANETS.map((planet, index) => (
            <clipPath key={index} id={`mobile-offer-clip-${index}`}>
              <circle r={planet.r} />
            </clipPath>
          ))}
          <radialGradient id="mobile-limb" cx="35%" cy="30%" r="80%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="88%" stopColor="rgba(5,3,14,0.55)" />
            <stop offset="100%" stopColor="rgba(3,2,10,0.9)" />
          </radialGradient>
          <linearGradient id="mobile-rim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.06)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id="mobile-ring-warm" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(244,206,166,0.05)" />
            <stop offset="30%" stopColor="rgba(238,190,150,0.5)" />
            <stop offset="70%" stopColor="rgba(180,120,120,0.35)" />
            <stop offset="100%" stopColor="rgba(244,206,166,0.05)" />
          </linearGradient>
          <linearGradient id="mobile-ring-ice" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(180,230,255,0.04)" />
            <stop offset="35%" stopColor="rgba(190,235,255,0.5)" />
            <stop offset="70%" stopColor="rgba(150,160,255,0.32)" />
            <stop offset="100%" stopColor="rgba(180,230,255,0.04)" />
          </linearGradient>
          <linearGradient id="mobile-sheen-warm">
            <stop offset="0%" stopColor="rgba(255,238,214,0)" />
            <stop offset="42%" stopColor="rgba(255,238,214,0)" />
            <stop offset="50%" stopColor="rgba(255,244,226,0.22)" />
            <stop offset="58%" stopColor="rgba(255,238,214,0)" />
            <stop offset="100%" stopColor="rgba(255,238,214,0)" />
            <animateTransform attributeName="gradientTransform" type="rotate" from="0 0.5 0.5" to="360 0.5 0.5" dur="14s" repeatCount="indefinite" />
          </linearGradient>
          <linearGradient id="mobile-sheen-ice">
            <stop offset="0%" stopColor="rgba(210,242,255,0)" />
            <stop offset="42%" stopColor="rgba(210,242,255,0)" />
            <stop offset="50%" stopColor="rgba(228,248,255,0.45)" />
            <stop offset="58%" stopColor="rgba(210,242,255,0)" />
            <stop offset="100%" stopColor="rgba(210,242,255,0)" />
            <animateTransform attributeName="gradientTransform" type="rotate" from="0 0.5 0.5" to="360 0.5 0.5" dur="18s" repeatCount="indefinite" />
          </linearGradient>
          <linearGradient id="mobile-sheen-violet">
            <stop offset="0%" stopColor="rgba(214,200,255,0)" />
            <stop offset="42%" stopColor="rgba(214,200,255,0)" />
            <stop offset="50%" stopColor="rgba(224,212,255,0.55)" />
            <stop offset="58%" stopColor="rgba(214,200,255,0)" />
            <stop offset="100%" stopColor="rgba(214,200,255,0)" />
            <animateTransform attributeName="gradientTransform" type="rotate" from="0 0.5 0.5" to="360 0.5 0.5" dur="10s" repeatCount="indefinite" />
          </linearGradient>
        </defs>
        <g ref={worldRef}>
          <g ref={routeLayerRef}>
            <path ref={pathRef} d={MOBILE_ROUTE} fill="none" stroke="rgba(205,194,255,0.32)" strokeWidth={1.5} strokeDasharray="3 9" strokeLinecap="round" />
            <path ref={flownRef} d={MOBILE_ROUTE} fill="none" stroke="rgba(124,92,255,0.82)" strokeWidth={1.8} strokeLinecap="round" strokeDasharray="0 9999" />
          </g>
          <g ref={planetLayerRef}>
            {MOBILE_PLANETS.map((planet, index) => <MobilePlanet key={index} planet={planet} index={index} active={mission === index} />)}
          </g>
          <MobileRocket rocketRef={rocketRef} />
        </g>
      </svg>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item.name}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="absolute bottom-16 right-5 z-20 w-[min(78%,300px)]"
        >
          <div className="mobile-transmission-line pointer-events-none absolute -top-14 right-6 h-14 w-px" aria-hidden>
            <span className="absolute -left-[3px] -top-1 h-2 w-2 rounded-full bg-accent shadow-[0_0_12px_rgba(124,92,255,0.95)]" />
          </div>
          <div className="mobile-transmission-panel rounded-xl border border-accent/35 bg-[#0a0a0d]/82 p-3.5 shadow-[0_0_32px_rgba(124,92,255,0.18)] backdrop-blur-md">
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-accent">
              Incoming transmission · {mode === "portfolio" ? "Capability" : "Mission"} 0{mission + 1}
            </p>
            <h3 className="mt-1 font-[family-name:var(--font-display)] text-base font-bold leading-tight text-foreground">
              {item.name}
            </h3>
            <p className="mt-1 line-clamp-1 text-[11px] text-muted">{item.promise}</p>
            {mode === "portfolio" && (
              <ul className="mt-2 space-y-1">
                {item.scope.map((scopeItem) => (
                  <li key={scopeItem} className="flex gap-1.5 text-[10px] leading-snug text-muted">
                    <span className="shrink-0 text-accent">✦</span>
                    <span>{scopeItem}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 pt-2 text-[11px] text-muted">
              {item.price && <span>{item.price}</span>}<span>{item.metaValue}</span>
            </div>
            {mode === "studio" && item.proof && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("open-work", { detail: item.proof?.workId }))}
                className="mt-2 flex w-full items-center justify-between text-left text-[11px] text-muted transition-colors active:text-accent"
              >
                <span>{item.proof.label}</span><span className="text-accent">→</span>
              </button>
            )}
            {(mode === "studio" || item.proof?.workId) && (
              <button
                type="button"
                onClick={() => {
                  if (mode === "portfolio" && item.proof?.workId) {
                    window.dispatchEvent(new CustomEvent("open-work", { detail: item.proof.workId }));
                    return;
                  }
                  onLaunch(mission);
                }}
                className="mt-2.5 w-full rounded-md bg-accent py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-background shadow-[0_0_22px_rgba(124,92,255,0.35)]"
              >
                {mode === "portfolio" ? `${item.proof?.label} →` : "Initiate launch →"}
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="absolute bottom-6 right-6 z-30 font-[family-name:var(--font-display)] text-xs text-faint">
        <span className="text-accent">{mode === "portfolio" ? "Capability" : "Mission"} 0{mission + 1}</span> / 03
      </div>
    </div>
  );
}

/* ================= the journey ================= */
export default function OffersJourney({ mode }: { mode: JourneyMode }) {
  const items = mode === "portfolio" ? PORTFOLIO_ITEMS : STUDIO_ITEMS;
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const flownRef = useRef<SVGPathElement>(null);
  const rocketRef = useRef<SVGGElement>(null);
  const flameRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPolylineElement>(null);
  const sparkRefs = useRef<(SVGCircleElement | null)[]>([]);
  const haloRefs = useRef<(SVGGElement | null)[]>([]);
  const rockRefs = useRef<(SVGGElement | null)[]>([]);
  const startLenRef = useRef(0);

  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [endVisible, setEndVisible] = useState(false);
  /** Which offer the launch console is open for; -1 = generic (journey's end). */
  const [launchFor, setLaunchFor] = useState<number | -1 | null>(null);

  useEffect(() => {
    const handler = () => setLaunchFor(-1);
    window.addEventListener("open-launch", handler);
    return () => window.removeEventListener("open-launch", handler);
  }, []);

  useEffect(() => {
    const path = pathRef.current;
    const wrap = wrapRef.current;
    // The phone gets its own focused vertical flight scene below. Do not keep
    // running the wide desktop flight engine invisibly behind it.
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (!path || !wrap) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const total = path.getTotalLength();

    // Arc-length where the visible ride begins (path point nearest START_AT).
    let startLen = 0;
    {
      let bd = Infinity;
      for (let i = 0; i <= 400; i++) {
        const s = (i / 400) * total;
        const q = path.getPointAtLength(s);
        const d = (q.x - START_AT.x) ** 2 + (q.y - START_AT.y) ** 2;
        if (d < bd) {
          bd = d;
          startLen = s;
        }
      }
    }
    startLenRef.current = startLen;

    // Find each planet's fraction along the path (closest-approach point).
    const fracs = PLANETS.map((pl) => {
      let best = 0;
      let bd = Infinity;
      for (let i = 0; i <= 400; i++) {
        const s = (i / 400) * total;
        const p = path.getPointAtLength(s);
        const d = (p.x - pl.cx) ** 2 + (p.y - pl.cy) ** 2;
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      return best / total;
    });

    // Cursor parallax targets + cursor in scene (viewBox) coordinates
    let pmx = 0;
    let pmy = 0;
    let sceneMx = -9999;
    let sceneMy = -9999;
    const onMove = (e: MouseEvent) => {
      pmx = (e.clientX / window.innerWidth) * 2 - 1;
      pmy = (e.clientY / window.innerHeight) * 2 - 1;
      // Invert the preserveAspectRatio="slice" mapping.
      const sc = Math.max(window.innerWidth / VW, window.innerHeight / VH);
      sceneMx = (e.clientX - (window.innerWidth - VW * sc) / 2) / sc;
      sceneMy = (e.clientY - (window.innerHeight - VH * sc) / 2) / sc;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    // Drifting debris state (position + cursor-repel offset per rock)
    const rocks = DEBRIS.map((d) => ({
      x: d.x0,
      y: d.y,
      speed: d.speed,
      ox: 0,
      oy: 0,
    }));

    type SparkP = { x: number; y: number; vx: number; vy: number; age: number; life: number };
    const sparks: SparkP[] = [];
    const trail: { x: number; y: number }[] = [];

    let disp = startLen; // displayed arc-length (lerped toward target)
    let lastDeg = 0;
    let cmx = 0;
    let cmy = 0;
    let lastCard: number | null = null;
    let lastEnd = false;
    let lastNow = performance.now();

    let raf: number;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      // Progress measured fresh each frame — immune to stale layout offsets
      // from Lenis, HMR, or sections above changing height.
      const r = wrap.getBoundingClientRect();
      const denom = r.height - window.innerHeight;
      const progress =
        denom > 0 ? Math.min(1, Math.max(0, -r.top / denom)) : 0;
      const targetLen = startLen + progress * (total - startLen);
      disp = reduced ? targetLen : disp + (targetLen - disp) * 0.09;
      if (Math.abs(targetLen - disp) < 0.15) disp = targetLen;
      const p = disp / total;
      const speed = Math.abs(targetLen - disp);

      // --- rocket position + heading ---
      const pt = path.getPointAtLength(disp);
      const ahead = path.getPointAtLength(Math.min(disp + 22, total));
      if (ahead.x !== pt.x || ahead.y !== pt.y) {
        lastDeg = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
      }
      const deg = lastDeg;
      rocketRef.current?.setAttribute(
        "transform",
        `translate(${pt.x} ${pt.y}) rotate(${deg})`,
      );
      if (flameRef.current) {
        flameRef.current.style.opacity = String(
          Math.min(1, 0.25 + speed * 0.12),
        );
      }

      // --- flown route (solid line over the dashed plan) ---
      flownRef.current?.setAttribute("stroke-dasharray", `${disp} ${total}`);

      // --- comet trail ---
      const lastT = trail[0];
      if (!lastT || Math.hypot(pt.x - lastT.x, pt.y - lastT.y) > 4) {
        trail.unshift({ x: pt.x, y: pt.y });
        if (trail.length > 24) trail.pop();
        trailRef.current?.setAttribute(
          "points",
          trail.map((t) => `${t.x},${t.y}`).join(" "),
        );
      }

      // --- exhaust sparks ---
      if (!reduced && speed > 1.2 && sparks.length < 30) {
        const rad = (deg * Math.PI) / 180;
        const cosd = Math.cos(rad);
        const sind = Math.sin(rad);
        for (let i = 0; i < 2; i++) {
          sparks.push({
            x: pt.x - cosd * 34,
            y: pt.y - sind * 34,
            vx: -cosd * (70 + Math.random() * 80) + (Math.random() - 0.5) * 46,
            vy: -sind * (70 + Math.random() * 80) + (Math.random() - 0.5) * 46,
            age: 0,
            life: 0.35 + Math.random() * 0.4,
          });
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.age >= s.life) sparks.splice(i, 1);
      }
      sparkRefs.current.forEach((el, i) => {
        if (!el) return;
        const s = sparks[i];
        if (!s) {
          el.setAttribute("opacity", "0");
          return;
        }
        const a = 1 - s.age / s.life;
        el.setAttribute("cx", String(s.x));
        el.setAttribute("cy", String(s.y));
        el.setAttribute("r", String(1.2 + a * 1.6));
        el.setAttribute("opacity", String(a * 0.85));
      });

      // --- debris: drift left→right, repel from the cursor (hero-star feel) ---
      if (!reduced) rocks.forEach((rk, i) => {
        const el = rockRefs.current[i];
        if (!el) return;
        rk.x += rk.speed * dt;
        if (rk.x > VW + 150) {
          rk.x = -150;
          rk.ox = 0;
          rk.oy = 0;
        }
        const dx = rk.x + rk.ox - sceneMx;
        const dy = rk.y + rk.oy - sceneMy;
        const distSq = dx * dx + dy * dy;
        if (distSq < 120 * 120 && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const f = ((120 - dist) / 120) * 3.2;
          rk.ox += (dx / dist) * f;
          rk.oy += (dy / dist) * f;
        }
        rk.ox *= 0.92;
        rk.oy *= 0.92;
        el.setAttribute(
          "transform",
          `translate(${rk.x + rk.ox} ${rk.y + rk.oy})`,
        );
      });

      // --- planet halos brighten on approach; parallax drift ---
      cmx += (pmx - cmx) * 0.04;
      cmy += (pmy - cmy) * 0.04;
      PLANETS.forEach((pl, i) => {
        const g = haloRefs.current[i];
        if (!g) return;
        const near = Math.max(0, 1 - Math.abs(p - fracs[i]) / 0.14);
        g.style.setProperty("--near", String(near));
        g.setAttribute(
          "transform",
          `translate(${pl.cx + cmx * pl.depth} ${pl.cy + cmy * pl.depth})`,
        );
      });

      // --- card + ending visibility (state changes are rare) ---
      let card: number | null = null;
      let bestD = WINDOW;
      fracs.forEach((f, i) => {
        const d = Math.abs(p - f);
        if (d < bestD) {
          bestD = d;
          card = i;
        }
      });
      if (card !== lastCard) {
        lastCard = card;
        setActiveCard(card);
      }
      const end = p > 0.9;
      if (end !== lastEnd) {
        lastEnd = end;
        setEndVisible(end);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  /** Click a planet → fly the rocket there. */
  const flyTo = (i: number) => {
    const wrap = wrapRef.current;
    const path = pathRef.current;
    if (!wrap || !path) return;
    const total = path.getTotalLength();
    let best = 0;
    let bd = Infinity;
    for (let k = 0; k <= 400; k++) {
      const s = (k / 400) * total;
      const pp = path.getPointAtLength(s);
      const d = (pp.x - PLANETS[i].cx) ** 2 + (pp.y - PLANETS[i].cy) ** 2;
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    const rect = wrap.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = wrap.offsetHeight - window.innerHeight;
    const sl = startLenRef.current;
    const frac = Math.max(0, (best - sl) / (total - sl));
    window.scrollTo({
      top: top + frac * scrollable,
      behavior: "smooth",
    });
  };

  return (
    <div ref={wrapRef} id="services" className="relative" style={{ height: "450vh" }}>
      <section aria-labelledby="services-title" className="sticky top-0 h-svh overflow-hidden">
        <JourneyStars />

        {/* Edge vignette, same treatment as the sky map */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 78% 73% at 50% 49%, transparent 42%, rgba(3,3,6,0.45) 72%, rgba(0,0,2,0.92) 100%)",
          }}
          aria-hidden
        />

        {/* Header */}
        <div className="pointer-events-none absolute left-0 right-0 top-0 z-30 mx-auto w-full max-w-6xl px-6 pt-24 md:pt-28">
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-accent" />
            <p className="text-xs tracking-[0.3em] uppercase text-accent">
              {mode === "portfolio" ? "Technical capabilities" : "Productized offers"}
            </p>
          </div>
          <h2 id="services-title" className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold md:text-5xl">
            {mode === "portfolio" ? "Full-stack & Applied AI." : "Seen the sky."}
            <br />
            <span className="text-accent">
              {mode === "portfolio" ? "Engineered for production." : "Now let's put yours in it."}
            </span>
          </h2>
        </div>

        {/* ---- The scene (desktop) ---- */}
        <svg
          viewBox={`0 0 ${VW} ${VH}`}
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
        >
          <defs>
            {/* ----- shared shading ----- */}
            <radialGradient id="oj-limb" cx="35%" cy="30%" r="80%">
              <stop offset="55%" stopColor="rgba(0,0,0,0)" />
              <stop offset="88%" stopColor="rgba(5,3,14,0.55)" />
              <stop offset="100%" stopColor="rgba(3,2,10,0.9)" />
            </radialGradient>
            <linearGradient id="oj-rim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
              <stop offset="45%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
            <linearGradient id="oj-rim-ice" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(210,245,255,0.7)" />
              <stop offset="50%" stopColor="rgba(210,245,255,0.08)" />
              <stop offset="100%" stopColor="rgba(210,245,255,0)" />
            </linearGradient>

            {/* ----- planet bodies ----- */}
            <radialGradient id="oj-body-gas" cx="33%" cy="28%" r="85%">
              <stop offset="0%" stopColor="#f3ddc4" />
              <stop offset="38%" stopColor="#c99878" />
              <stop offset="72%" stopColor="#6b4460" />
              <stop offset="100%" stopColor="#241531" />
            </radialGradient>
            <radialGradient id="oj-body-rock" cx="33%" cy="28%" r="85%">
              <stop offset="0%" stopColor="#d8cdf2" />
              <stop offset="42%" stopColor="#8a76b8" />
              <stop offset="75%" stopColor="#453563" />
              <stop offset="100%" stopColor="#171028" />
            </radialGradient>
            <radialGradient id="oj-body-ice" cx="33%" cy="28%" r="85%">
              <stop offset="0%" stopColor="#e9fbff" />
              <stop offset="40%" stopColor="#93c8e2" />
              <stop offset="74%" stopColor="#41628f" />
              <stop offset="100%" stopColor="#131c38" />
            </radialGradient>
            <radialGradient id="oj-body-moon" cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#e8e4f4" />
              <stop offset="60%" stopColor="#9a8fb8" />
              <stop offset="100%" stopColor="#3a3252" />
            </radialGradient>

            {/* ----- halos ----- */}
            <radialGradient id="oj-halo-warm">
              <stop offset="0%" stopColor="rgba(244,196,148,0.16)" />
              <stop offset="55%" stopColor="rgba(196,120,110,0.06)" />
              <stop offset="100%" stopColor="rgba(196,120,110,0)" />
            </radialGradient>
            <radialGradient id="oj-halo-violet">
              <stop offset="0%" stopColor="rgba(146,116,255,0.17)" />
              <stop offset="55%" stopColor="rgba(124,92,255,0.06)" />
              <stop offset="100%" stopColor="rgba(124,92,255,0)" />
            </radialGradient>
            {/* Canopy glass: lit from the top-back so the dark pilot inside
                still reads as a silhouette at the scene's true size. */}
            <linearGradient id="oj-canopy-glass" x1="0" y1="0" x2="0.35" y2="1">
              <stop offset="0%" stopColor="rgba(196,176,255,0.55)" />
              <stop offset="100%" stopColor="rgba(140,110,255,0.30)" />
            </linearGradient>
            <radialGradient id="oj-halo-ice">
              <stop offset="0%" stopColor="rgba(150,220,255,0.15)" />
              <stop offset="55%" stopColor="rgba(120,180,255,0.05)" />
              <stop offset="100%" stopColor="rgba(120,180,255,0)" />
            </radialGradient>

            {/* ----- rings ----- */}
            <linearGradient id="oj-ring-warm" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(244,206,166,0.05)" />
              <stop offset="30%" stopColor="rgba(238,190,150,0.5)" />
              <stop offset="70%" stopColor="rgba(180,120,120,0.35)" />
              <stop offset="100%" stopColor="rgba(244,206,166,0.05)" />
            </linearGradient>
            <linearGradient id="oj-ring-ice" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(180,230,255,0.04)" />
              <stop offset="35%" stopColor="rgba(190,235,255,0.5)" />
              <stop offset="70%" stopColor="rgba(150,160,255,0.32)" />
              <stop offset="100%" stopColor="rgba(180,230,255,0.04)" />
            </linearGradient>

            {/* ----- circulating ring sheens: a bright zone sweeps around ----- */}
            <linearGradient id="oj-sheen-warm">
              <stop offset="0%" stopColor="rgba(255,238,214,0)" />
              <stop offset="42%" stopColor="rgba(255,238,214,0)" />
              <stop offset="50%" stopColor="rgba(255,244,226,0.22)" />
              <stop offset="58%" stopColor="rgba(255,238,214,0)" />
              <stop offset="100%" stopColor="rgba(255,238,214,0)" />
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                from="0 0.5 0.5"
                to="360 0.5 0.5"
                dur="14s"
                repeatCount="indefinite"
              />
            </linearGradient>
            <linearGradient id="oj-sheen-violet">
              <stop offset="0%" stopColor="rgba(214,200,255,0)" />
              <stop offset="42%" stopColor="rgba(214,200,255,0)" />
              <stop offset="50%" stopColor="rgba(224,212,255,0.55)" />
              <stop offset="58%" stopColor="rgba(214,200,255,0)" />
              <stop offset="100%" stopColor="rgba(214,200,255,0)" />
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                from="0 0.5 0.5"
                to="360 0.5 0.5"
                dur="10s"
                repeatCount="indefinite"
              />
            </linearGradient>
            <linearGradient id="oj-sheen-ice">
              <stop offset="0%" stopColor="rgba(210,242,255,0)" />
              <stop offset="42%" stopColor="rgba(210,242,255,0)" />
              <stop offset="50%" stopColor="rgba(228,248,255,0.45)" />
              <stop offset="58%" stopColor="rgba(210,242,255,0)" />
              <stop offset="100%" stopColor="rgba(210,242,255,0)" />
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                from="0 0.5 0.5"
                to="360 0.5 0.5"
                dur="18s"
                repeatCount="indefinite"
              />
            </linearGradient>

            {/* ----- clips: sphere bodies + ring front/back halves ----- */}
            <clipPath id="oj-clip-p1"><circle r={85} /></clipPath>
            <clipPath id="oj-clip-p2"><circle r={70} /></clipPath>
            <clipPath id="oj-clip-p3"><circle r={95} /></clipPath>
            <clipPath id="oj-clip-top"><rect x={-260} y={-260} width={520} height={260} /></clipPath>
            <clipPath id="oj-clip-bottom"><rect x={-260} y={0} width={520} height={260} /></clipPath>

            <filter id="oj-blur" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          {/* The planned route: a dashed survey line, like the star charts */}
          <path
            ref={pathRef}
            d={PATH_D}
            fill="none"
            stroke="rgba(200,190,255,0.22)"
            strokeWidth={1.5}
            strokeDasharray="3 10"
            strokeLinecap="round"
          />
          {/* The flown route: solid violet, revealed behind the rocket */}
          <path
            ref={flownRef}
            d={PATH_D}
            fill="none"
            stroke="rgba(124,92,255,0.5)"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeDasharray="0 99999"
          />

          {/* Meteor debris drifting across, behind the planets */}
          <DebrisField rockRefs={rockRefs} />

          {/* Planets (clickable — the rocket flies to them) */}
          {PLANETS.map((pl, i) => {
            const PlanetBody = PLANET_RENDER[i];
            const isActive = activeCard === i;
            return (
              <g
                key={i}
                ref={(el) => {
                  haloRefs.current[i] = el;
                }}
                transform={`translate(${pl.cx} ${pl.cy})`}
                className="pointer-events-auto cursor-pointer"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => flyTo(i)}
              >
                <PlanetBody hovered={hovered === i || isActive} />
                <text
                  x={pl.label.x - pl.cx}
                  y={pl.label.y - pl.cy}
                  textAnchor={pl.label.anchor}
                  className="select-none"
                  fill={isActive || hovered === i ? "#b7a4ff" : "rgba(230,230,242,0.5)"}
                  fontSize={13}
                  letterSpacing={4}
                  style={{ textTransform: "uppercase", transition: "fill 0.4s" }}
                >
                  {`0${i + 1} · ${items[i].name}`}
                </text>
              </g>
            );
          })}

          {/* Comet trail behind the rocket */}
          <polyline
            ref={trailRef}
            fill="none"
            stroke="rgba(167,140,255,0.3)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Exhaust spark pool */}
          {Array.from({ length: 30 }, (_, i) => (
            <circle
              key={i}
              ref={(el) => {
                sparkRefs.current[i] = el;
              }}
              r={1.5}
              opacity={0}
              fill={i % 3 === 0 ? "rgba(255,255,255,0.9)" : "rgba(159,130,255,0.9)"}
            />
          ))}

          {/* The kid riding the rocket — paper-cut silhouette, violet rim glow */}
          <g ref={rocketRef} className="kid-silhouette">
            {/* soft aura so the dark silhouette reads against open space */}
            <circle r={44} fill="url(#oj-halo-violet)" opacity={0.9} />
            {/* flame */}
            <g ref={flameRef} className="rocket-flame">
              <path d="M -31 0 Q -47 -7 -60 0 Q -47 7 -31 0 Z" fill="rgba(124,92,255,0.75)" />
              <path d="M -31 0 Q -42 -3.5 -51 0 Q -42 3.5 -31 0 Z" fill="rgba(255,255,255,0.85)" />
            </g>
            <g
              fill="#0C0C13"
              stroke="rgba(183,164,255,0.6)"
              strokeWidth={1}
              strokeLinejoin="round"
            >
              {/* fins */}
              <path d="M -8 -10 L -20 -22 Q -24 -25 -24.5 -21 L -23 -10 Z" />
              <path d="M -8 10 L -20 22 Q -24 25 -24.5 21 L -23 10 Z" />
              {/* nozzle */}
              <path d="M -24 -5 L -31 -4 Q -33 0 -31 4 L -24 5 Z" />
              {/* hull */}
              <path d="M 36 0 C 30 -8 16 -11 2 -11 L -18 -10 Q -24 -10 -24 -6 L -24 6 Q -24 10 -18 10 L 2 11 C 16 11 30 8 36 0 Z" />
            </g>
            {/* porthole — sits ahead of the canopy */}
            <circle cx={25} cy={0} r={4} fill="rgba(124,92,255,0.9)" />
            <circle cx={25.9} cy={-0.9} r={1.4} fill="rgba(255,255,255,0.85)" />
            {/* Jet-style bubble canopy: glass first, pilot inside it, then the
                arc and a highlight on top so the glass reads as being in front. */}
            <path d={`${CANOPY} Z`} fill="url(#oj-canopy-glass)" />
            <Pilot />
            <path
              d={CANOPY}
              fill="none"
              stroke="rgba(206,192,255,0.9)"
              strokeWidth={1.1}
              strokeLinecap="round"
            />
            <path
              d="M -4.6 -13.6 C -5.6 -18.2 -2.2 -20.4 0.8 -20.8"
              fill="none"
              stroke="rgba(255,255,255,0.5)"
              strokeWidth={0.9}
              strokeLinecap="round"
            />
          </g>

          {/* Mission cards, anchored in scene coordinates */}
          {PLANETS.map((pl, i) => (
            <foreignObject
              key={i}
              x={pl.card.x}
              y={pl.card.y}
              width={360}
              height={560}
              className="pointer-events-none overflow-visible"
            >
              <div className="pointer-events-auto">
                <AnimatePresence>
                  {activeCard === i && (
                    <MissionCard index={i} item={items[i]} mode={mode} onLaunch={setLaunchFor} />
                  )}
                </AnimatePresence>
              </div>
            </foreignObject>
          ))}
        </svg>

        {/* Journey's end: the bridge to Contact */}
        <AnimatePresence>
          {endVisible && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="absolute bottom-16 right-6 z-30 hidden max-w-xs text-right md:block lg:right-12"
            >
              <p className="text-sm leading-relaxed text-muted">
                {mode === "portfolio"
                  ? "Built across the stack. Proven in production."
                  : "Your project isn't on this map yet."}
              </p>
              {mode === "portfolio" ? (
                <a
                  href="#clients"
                  className="mt-3 inline-block rounded-lg border border-accent/40 bg-surface/70 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent backdrop-blur-sm transition-all duration-300 hover:bg-accent hover:text-background hover:shadow-[0_0_28px_rgba(124,92,255,0.45)]"
                >
                  See systems in orbit →
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setLaunchFor(-1)}
                  className="mt-3 inline-block rounded-lg border border-accent/40 bg-surface/70 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent backdrop-blur-sm transition-all duration-300 hover:bg-accent hover:text-background hover:shadow-[0_0_28px_rgba(124,92,255,0.45)]"
                >
                  Chart it with me →
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress */}
        <div className="absolute bottom-6 right-6 z-10 hidden font-[family-name:var(--font-display)] text-sm text-faint md:block">
          <span className="text-accent">
            {mode === "portfolio" ? "Capability" : "Mission"} {activeCard !== null ? `0${activeCard + 1}` : "——"}
          </span>{" "}
          / 03
        </div>

        <MobileJourney wrapRef={wrapRef} items={items} mode={mode} onLaunch={setLaunchFor} />
      </section>

      <LaunchModal
        open={launchFor !== null}
        mode={mode}
        offerName={
          launchFor !== null && launchFor >= 0 ? items[launchFor].name : null
        }
        missionIndex={launchFor !== null && launchFor >= 0 ? launchFor : null}
        onClose={() => setLaunchFor(null)}
      />
    </div>
  );
}
