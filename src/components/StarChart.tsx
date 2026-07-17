"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { workProjects, type WorkProject } from "@/content";
import { Reveal } from "@/components/motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- sparse background stars (fewer than hero; cursor repel) ---------- */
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

/* ---------- constellation glyph: stars + lines that draw on hover ---------- */
function Constellation({
  project,
  active,
}: {
  project: WorkProject;
  active: boolean;
}) {
  return (
    <svg viewBox="0 0 100 100" className="h-14 w-16 shrink-0 md:h-16 md:w-20">
      <motion.path
        d={project.constellation.path}
        fill="none"
        stroke="#7c5cff"
        strokeWidth={1.2}
        initial={false}
        animate={{ pathLength: active ? 1 : 0, opacity: active ? 0.8 : 0 }}
        transition={{ duration: 0.55, ease: EASE }}
      />
      {project.constellation.points.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={active ? 2.4 : 1.8}
          initial={false}
          animate={{
            fill: active ? "#b3a1ff" : "rgba(235,235,245,0.6)",
            opacity: active ? 1 : 0.55,
          }}
          transition={{ duration: 0.3 }}
        />
      ))}
    </svg>
  );
}

/* ---------- shared bits ---------- */
function VideoSlot({
  placeholder,
  duration,
  label,
}: {
  placeholder: string;
  duration: string;
  label: string;
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-dashed border-border bg-surface-2">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 text-accent">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <p className="px-4 text-center text-xs text-muted">
          {label} · {duration} — <span className="placeholder">{placeholder}</span>
        </p>
      </div>
    </div>
  );
}

/* ---------- telescope kid: aims at the hovered row ---------- */
function TelescopeKid({ aimIndex }: { aimIndex: number | null }) {
  // Top row = steepest tilt; nothing hovered = relaxed mid angle
  const rot = aimIndex === null ? -30 : -12 - (5 - aimIndex) * 8;
  return (
    <svg
      viewBox="0 0 220 120"
      className="kid-silhouette pointer-events-none absolute -bottom-1 left-0 hidden w-[240px] md:block lg:w-[280px]"
      aria-hidden
    >
      {/* Hill */}
      <path d="M-10 120 L-10 102 Q70 84 140 100 Q190 110 230 106 L230 120 Z" fill="#050506" />
      <g fill="#050506">
        {/* Kid: standing, leaning into the telescope */}
        <circle cx="64" cy="52" r="7.4" />
        <path d="M58 58 Q55 70 57 84 Q57.5 88 61 88 L69 88 Q72 88 72 84 Q73 68 70 58 Z" />
        {/* Legs */}
        <path d="M59 88 L58 104 Q58 106 60.5 106 Q63 106 63 104 L63.5 88 Z" />
        <path d="M67 88 L67.5 104 Q67.5 106 70 106 Q72.5 106 72.5 104 L71.5 88 Z" />
        {/* Arm reaching to the scope */}
        <path d="M70 62 Q76 60 82 62 L82 66 Q76 64.5 70 66 Z" />
        {/* Tripod */}
        <path d="M88 70 L80 104 L82.5 104 L90 72 Z" />
        <path d="M88 70 L96 104 L93.5 104 L86 72 Z" />
        <path d="M87.5 70 L87.5 104 L89.5 104 L89.5 70 Z" />
        {/* Telescope tube — rotates toward the hovered row */}
        <g
          style={{
            transform: `rotate(${rot}deg)`,
            transformOrigin: "88px 68px",
            transformBox: "view-box",
            transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <path d="M84 65 L118 59 Q121 58.5 121 61 L121 63 Q121 65.5 118 65 L84 71 Q81 71.5 81 68.5 Q81 65.5 84 65 Z" />
          <path d="M118 58.5 L126 57 Q128 56.7 128 59 L128 61.5 Q128 63.8 126 63.5 L118 65.5 Z" />
        </g>
      </g>
    </svg>
  );
}

/* ---------- the section ---------- */
export default function StarChart() {
  const [hovered, setHovered] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [finePointer, setFinePointer] = useState(false);

  // Hover preview follows the cursor
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 260, damping: 28, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 260, damping: 28, mass: 0.6 });

  useEffect(() => {
    setFinePointer(window.matchMedia("(pointer: fine)").matches);
  }, []);

  const onSectionMouseMove = (e: React.MouseEvent) => {
    px.set(Math.min(e.clientX + 28, window.innerWidth - 320));
    py.set(Math.min(e.clientY + 20, window.innerHeight - 180));
  };

  const previewProject = hovered !== null ? workProjects[hovered] : null;
  const showPreview =
    finePointer && previewProject !== null && expanded !== hovered;

  return (
    <section
      id="work"
      className="relative overflow-hidden py-28"
      onMouseMove={finePointer ? onSectionMouseMove : undefined}
    >
      <SparseStars />

      <div className="relative mx-auto w-full max-w-6xl px-6">
        <Reveal>
          <p className="mb-3 text-xs tracking-[0.25em] uppercase text-accent">
            Selected work
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold md:text-5xl">
            Systems running in production.
          </h2>
          <p className="mt-4 max-w-xl text-muted">
            Real businesses use these every day. Where there&apos;s a video,
            watch it — where there&apos;s a phone number, call it.
          </p>
        </Reveal>

        {/* The catalog */}
        <div className="mt-16 border-t border-border">
          {workProjects.map((p, i) => {
            const isHovered = hovered === i;
            const isExpanded = expanded === i;
            const dimmed = hovered !== null && !isHovered && !isExpanded;
            return (
              <Reveal key={p.id} delay={0.05 * i}>
                <div
                  id={p.id === "voice" ? "voice" : undefined}
                  className="border-b border-border"
                >
                  {/* Row */}
                  <button
                    className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 py-6 text-left transition-opacity duration-300 md:grid-cols-[3rem_1fr_auto_minmax(10rem,auto)] md:gap-6 md:py-7"
                    style={{ opacity: dimmed ? 0.3 : 1 }}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => setExpanded(isExpanded ? null : i)}
                    aria-expanded={isExpanded}
                  >
                    <span className="text-sm text-faint">
                      0{i + 1}
                    </span>
                    <span
                      className={`font-[family-name:var(--font-display)] text-[clamp(1.7rem,4.5vw,3.4rem)] font-bold uppercase leading-none tracking-tight transition-colors duration-300 ${
                        isHovered || isExpanded ? "text-accent" : "text-foreground"
                      }`}
                    >
                      {p.name}
                    </span>
                    <span className="hidden md:block">
                      <Constellation project={p} active={isHovered || isExpanded} />
                    </span>
                    <span className="hidden text-right text-xs tracking-wide text-muted md:block">
                      {p.tag.startsWith("[") ? (
                        <span className="placeholder">{p.tag}</span>
                      ) : (
                        p.tag
                      )}
                    </span>
                  </button>

                  {/* Expanded case study */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-8 pb-10 md:grid-cols-2">
                          <div>
                            <p className="text-sm leading-relaxed text-muted">
                              {p.expanded.summary.startsWith("[") ? (
                                <span className="placeholder">
                                  {p.expanded.summary}
                                </span>
                              ) : (
                                p.expanded.summary
                              )}
                            </p>
                            {p.expanded.highlights.length > 0 && (
                              <ul className="mt-5 space-y-2">
                                {p.expanded.highlights.map((h) => (
                                  <li
                                    key={h}
                                    className="flex gap-3 text-sm text-muted"
                                  >
                                    <span className="mt-0.5 text-accent">→</span>
                                    {h.startsWith("[") ? (
                                      <span className="placeholder">{h}</span>
                                    ) : (
                                      h
                                    )}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {p.metric && (
                              <div className="mt-6 inline-block rounded-xl border border-border bg-surface px-5 py-4">
                                <span className="font-[family-name:var(--font-display)] text-3xl font-bold text-accent">
                                  {p.metric.value}
                                </span>
                                <span className="ml-2 text-sm text-muted">
                                  {p.metric.label}
                                </span>
                              </div>
                            )}
                            {p.expanded.cta && (
                              <a
                                href="#contact"
                                className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90"
                              >
                                🎙️ {p.expanded.cta.label}{" "}
                                <span className="rounded bg-background/20 px-1.5">
                                  {p.expanded.cta.note}
                                </span>
                              </a>
                            )}
                            {p.expanded.link && (
                              <p className="mt-6 text-xs text-muted">
                                <span className="placeholder">{p.expanded.link}</span>
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col gap-4">
                            {p.expanded.videos?.map((v) => (
                              <VideoSlot key={v.placeholder} {...v} />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* Floating hover preview */}
      <AnimatePresence>
        {showPreview && previewProject && (
          <motion.div
            className="pointer-events-none fixed left-0 top-0 z-30 w-[290px] rounded-xl border border-accent/40 bg-surface/95 p-4 backdrop-blur-sm"
            style={{ x: sx, y: sy }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            {previewProject.metric && (
              <div className="font-[family-name:var(--font-display)] text-xl font-bold text-accent">
                {previewProject.metric.value}{" "}
                <span className="text-sm font-normal text-muted">
                  {previewProject.metric.label}
                </span>
              </div>
            )}
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {previewProject.blurb.startsWith("[") ? (
                <span className="placeholder">{previewProject.blurb}</span>
              ) : (
                previewProject.blurb
              )}
            </p>
            <p className="mt-2 text-[10px] tracking-[0.2em] uppercase text-faint">
              Click to open
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <TelescopeKid aimIndex={hovered ?? expanded} />
    </section>
  );
}
