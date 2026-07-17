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

/* ---------- sparse background stars (cursor repel, few) ---------- */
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

    const stars = Array.from({ length: 70 }, () => ({
      hx: Math.random(),
      hy: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.5 + Math.random() * 1,
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 1,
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
          ? `rgba(124, 92, 255, ${0.2 + 0.4 * tw})`
          : `rgba(235, 235, 245, ${0.15 + 0.35 * tw})`;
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

/* ---------- constellation glyph ---------- */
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
      className="h-16 w-20 shrink-0 transition-[filter] duration-500"
      style={{
        filter: active
          ? "drop-shadow(0 0 6px rgba(124,92,255,0.8))"
          : "none",
      }}
    >
      {/* Lines: always faintly drawn; glow violet when active */}
      <motion.path
        d={cat.constellation.path}
        fill="none"
        initial={false}
        animate={{
          stroke: active ? "#a78fff" : "rgba(235,235,245,0.22)",
          strokeWidth: active ? 1.4 : 1,
          pathLength: 1,
          opacity: 1,
        }}
        transition={{ duration: 0.5, ease: EASE }}
      />
      {cat.constellation.points.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          initial={false}
          animate={{
            r: active ? 2.6 : 1.7,
            fill: active ? "#ffffff" : "rgba(235,235,245,0.75)",
            opacity: active ? 1 : 0.7,
          }}
          transition={{ duration: 0.3, delay: active ? 0.06 * i : 0 }}
        />
      ))}
    </svg>
  );
}

/* ---------- telescope kid placeholder (3D video-frame kid replaces this later) ---------- */
function TelescopeKid({ aimIndex }: { aimIndex: number }) {
  // Top category = steepest tilt, last = shallow
  const rot = -12 - (N - 1 - aimIndex) * 8;
  return (
    <svg
      viewBox="0 0 220 120"
      className="kid-silhouette pointer-events-none absolute -bottom-1 left-0 hidden w-[240px] md:block lg:w-[280px]"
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

/* ---------- the scroll-locked showcase ---------- */
export default function WorkShowcase() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [openCat, setOpenCat] = useState<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(N - 1, Math.max(0, Math.floor(v * N)));
    setActive(idx);
  });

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
      <section className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <SparseStars />

        {/* Header — dmind-style overline with rule */}
        <div className="relative mx-auto w-full max-w-6xl px-6 pt-24 md:pt-28">
          <div className="flex items-center gap-4">
            <span className="h-px w-12 bg-accent" />
            <p className="text-xs tracking-[0.3em] uppercase text-accent">
              Selected work
            </p>
          </div>
        </div>

        {/* Body: catalog rows — number | name | constellation | tag,
            with the compact card floating at the active row's height */}
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 pb-16 md:pl-20 lg:pl-28">
          {workCategories.map((c, i) => {
            const isActive = active === i;
            return (
              <div
                key={c.id}
                className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-4 py-3 md:grid-cols-[3rem_minmax(0,auto)_12rem_minmax(0,1fr)] md:gap-5 md:py-4"
              >
                <span
                  className={`text-sm transition-all duration-500 ${
                    isActive ? "text-foreground" : "text-faint opacity-40"
                  }`}
                >
                  0{i + 1}
                </span>
                <span
                  className={`origin-left font-[family-name:var(--font-display)] text-[clamp(1.6rem,3.8vw,3rem)] font-bold uppercase leading-none tracking-tight transition-all duration-500 ${
                    isActive
                      ? "text-accent"
                      : "text-foreground opacity-30"
                  }`}
                >
                  {c.name}
                </span>
                {/* Staircase: each constellation steps further right, descending diagonally.
                    The card anchors to the glyph itself so spacing is identical on every row. */}
                <span
                  className="relative hidden md:flex"
                  style={{ transform: `translateX(${i * 22}px)` }}
                >
                  <Constellation cat={c} active={isActive} />

                  <AnimatePresence>
                    {isActive && (
                      <motion.button
                        onClick={() => setOpenCat(i)}
                        initial={{ opacity: 0, x: 24, y: "-50%", scale: 0.96 }}
                        animate={{ opacity: 1, x: 0, y: "-50%", scale: 1 }}
                        exit={{ opacity: 0, x: 12, y: "-50%", scale: 0.97 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className="group absolute left-full top-1/2 z-10 ml-5 flex cursor-pointer items-center gap-4 text-left"
                      >
                        {/* The rectangular card */}
                        <span className="block w-[330px] rounded-xl border border-accent/40 bg-surface/95 p-3 shadow-[0_0_30px_rgba(124,92,255,0.12)] backdrop-blur-sm">
                          <span className="flex items-center gap-3">
                            {/* Thumbnail */}
                            <span className="relative flex h-[76px] w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2">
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
                            {/* Text */}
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

                        {/* Notched bold arrow OUTSIDE the card — the door to the category room */}
                        <svg
                          viewBox="0 0 48 48"
                          className="h-10 w-10 shrink-0 fill-accent drop-shadow-[0_0_10px_rgba(124,92,255,0.45)] transition-transform duration-300 group-hover:translate-x-1.5 group-hover:scale-110"
                          aria-hidden
                        >
                          <path d="M4 16 L20 16 L20 8 L44 24 L20 40 L20 32 L4 32 L12 24 Z" />
                        </svg>
                      </motion.button>
                    )}
                  </AnimatePresence>
                </span>

                {/* Tag on the far right — fades out on the active row */}
                <span
                  className={`hidden text-right text-xs tracking-wide text-muted transition-opacity duration-300 md:block ${
                    isActive ? "opacity-0" : "opacity-50"
                  }`}
                >
                  {c.tag.startsWith("[") ? (
                    <span className="placeholder">{c.tag}</span>
                  ) : (
                    c.tag
                  )}
                </span>
              </div>
            );
          })}
        </div>

        {/* Quiet subline between the kid and the counter */}
        <p className="absolute bottom-7 left-1/2 hidden w-max -translate-x-1/2 text-xs text-faint md:block">
          Real businesses use these every day — where there&apos;s a video,
          watch it; where there&apos;s a number, call it.
        </p>

        {/* Progress indicator */}
        <div className="absolute bottom-6 right-6 hidden font-[family-name:var(--font-display)] text-sm text-faint md:block">
          <span className="text-accent">0{active + 1}</span> / 0{N}
        </div>

        <TelescopeKid aimIndex={active} />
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

              {/* Placeholder — detailed project showcase to be designed */}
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
