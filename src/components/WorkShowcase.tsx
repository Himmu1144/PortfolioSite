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
    <svg viewBox="0 0 100 100" className="h-12 w-14 shrink-0 md:h-14 md:w-[4.5rem]">
      <motion.path
        d={cat.constellation.path}
        fill="none"
        stroke="#7c5cff"
        strokeWidth={1.2}
        initial={false}
        animate={{ pathLength: active ? 1 : 0, opacity: active ? 0.85 : 0 }}
        transition={{ duration: 0.6, ease: EASE }}
      />
      {cat.constellation.points.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          initial={false}
          animate={{
            r: active ? 2.4 : 0,
            fill: active ? "#b3a1ff" : "rgba(235,235,245,0.5)",
            opacity: active ? 1 : 0,
          }}
          transition={{ duration: 0.3, delay: active ? 0.08 * i : 0 }}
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

  const cat = workCategories[active];

  return (
    <div
      ref={wrapRef}
      id="work"
      className="relative"
      style={{ height: `${N * 100}vh` }}
    >
      <section className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <SparseStars />

        {/* Header */}
        <div className="relative mx-auto w-full max-w-6xl px-6 pt-24 md:pt-28">
          <p className="mb-2 text-xs tracking-[0.25em] uppercase text-accent">
            Selected work
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold md:text-4xl">
            Systems running in production.
          </h2>
        </div>

        {/* Body: category list + active card */}
        <div className="relative mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-6 pb-16 md:grid-cols-[1.15fr_0.85fr] md:gap-14">
          {/* Category list */}
          <div className="flex flex-col">
            {workCategories.map((c, i) => {
              const isActive = active === i;
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-4 py-2.5 transition-all duration-500 md:gap-6 md:py-3"
                  style={{ opacity: isActive ? 1 : 0.28 }}
                >
                  <span
                    className={`w-8 text-sm transition-colors duration-500 ${
                      isActive ? "text-accent" : "text-faint"
                    }`}
                  >
                    0{i + 1}
                  </span>
                  <span
                    className={`origin-left font-[family-name:var(--font-display)] text-[clamp(1.5rem,3.4vw,2.6rem)] font-bold uppercase leading-none tracking-tight transition-all duration-500 ${
                      isActive ? "scale-[1.04] text-accent" : "text-foreground"
                    }`}
                  >
                    {c.name}
                  </span>
                  <span className="hidden md:block">
                    <Constellation cat={c} active={isActive} />
                  </span>
                </div>
              );
            })}
          </div>

          {/* Active category card */}
          <div className="relative hidden md:block">
            <AnimatePresence mode="wait">
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="rounded-2xl border border-border bg-surface/80 p-5 backdrop-blur-sm"
              >
                {/* Image slot */}
                <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-surface-2">
                  <span className="placeholder">{cat.image}</span>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-xl font-bold">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-[11px] tracking-[0.15em] uppercase text-faint">
                      {cat.tag.startsWith("[") ? (
                        <span className="placeholder">{cat.tag}</span>
                      ) : (
                        cat.tag
                      )}
                    </p>
                  </div>
                  {cat.metric && (
                    <div className="shrink-0 text-right">
                      <div className="font-[family-name:var(--font-display)] text-lg font-bold text-accent">
                        {cat.metric.value}
                      </div>
                      <div className="text-[10px] text-muted">{cat.metric.label}</div>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {cat.blurb.startsWith("[") ? (
                    <span className="placeholder">{cat.blurb}</span>
                  ) : (
                    cat.blurb
                  )}
                </p>
                <button
                  onClick={() => setOpenCat(active)}
                  className="group mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent"
                >
                  View projects
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </button>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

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
