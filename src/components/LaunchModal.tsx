"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { inquiryEmail, inquiryMailto } from "@/content";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Never-changing store — `useSyncExternalStore` only needs it to tell client
 *  from server render. */
const subscribeNoop = () => () => {};

type Props = {
  open: boolean;
  mode: "portfolio" | "studio";
  /** Which offer the visitor clicked — carried in as a pre-set chip. */
  offerName?: string | null;
  missionIndex?: number | null;
  onClose: () => void;
};

type Phase = "form" | "launching" | "sent";

/** Posts the enquiry to the Brevo-backed route handler. */
async function sendEnquiry(payload: {
  name: string;
  email: string;
  brief: string;
  offer: string | null;
}) {
  const res = await fetch("/api/launch", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`send failed: ${res.status}`);
  return { ok: true as const };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SEND_FAILED =
  "Transmission failed — please email me directly using the link below.";

/** Fixed spark vectors so the burst is identical every launch. */
const SPARKS = [
  { x: -54, y: 26 },
  { x: -32, y: 40 },
  { x: -12, y: 34 },
  { x: 14, y: 42 },
  { x: 36, y: 28 },
  { x: 58, y: 38 },
  { x: -70, y: 14 },
  { x: 72, y: 18 },
];

/** The journey rocket, stood upright — canopy, pilot and all. */
function LaunchRocket() {
  return (
    <svg viewBox="-26 -34 52 78" className="h-28 w-20 overflow-visible" aria-hidden>
      {/* exhaust plume */}
      <path
        d="M -7 22 Q 0 46 7 22 Q 0 30 -7 22 Z"
        fill="rgba(124,92,255,0.75)"
        className="rocket-flame"
      />
      <path
        d="M -4 22 Q 0 38 4 22 Q 0 27 -4 22 Z"
        fill="rgba(255,255,255,0.9)"
        className="rocket-flame"
      />
      <g
        fill="#0C0C13"
        stroke="rgba(183,164,255,0.7)"
        strokeWidth={1}
        strokeLinejoin="round"
      >
        {/* fins */}
        <path d="M -8 8 L -18 22 Q -21 25 -21 20 L -18 8 Z" />
        <path d="M 8 8 L 18 22 Q 21 25 21 20 L 18 8 Z" />
        {/* hull */}
        <path d="M 0 -32 C 7 -22 10 -10 10 2 L 8 20 Q 0 23 -8 20 L -10 2 C -10 -10 -7 -22 0 -32 Z" />
      </g>
      {/* canopy + pilot, same language as the journey rocket */}
      <path
        d="M -6.6 -6 C -7.6 -14 -4 -18.6 0 -19 C 4.6 -19.4 7.6 -14 8.2 -6 Z"
        fill="rgba(170,145,255,0.45)"
      />
      <circle cx="0" cy="-11.5" r="3.1" fill="#0C0C13" />
      <path
        d="M -6.6 -6 C -7.6 -14 -4 -18.6 0 -19 C 4.6 -19.4 7.6 -14 8.2 -6"
        fill="none"
        stroke="rgba(206,192,255,0.9)"
        strokeWidth={1}
      />
    </svg>
  );
}

/** Rock silhouettes for the drifting debris — irregular so they read as rock. */
const ROCK_SHAPES = [
  [
    [-1, -0.55],
    [0.15, -1],
    [1, -0.2],
    [0.7, 0.75],
    [-0.35, 1],
    [-1, 0.35],
  ],
  [
    [-0.9, -0.7],
    [0.45, -0.95],
    [1, 0.1],
    [0.35, 0.9],
    [-0.7, 0.7],
  ],
] as const;

/**
 * The console's own sky: stars that repel from the cursor, meteor debris
 * drifting left→right, and the occasional shooting star — the same behaviour as
 * the hero / journey / orbit fields so the modal sits inside the world rather
 * than blanking it out.
 */
function ConsoleStars() {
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

    const stars = Array.from({ length: 190 }, () => ({
      hx: Math.random(),
      hy: Math.random(),
      ox: 0,
      oy: 0,
      r: 0.25 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.4,
      violet: Math.random() < 0.22,
    }));

    const rocks = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random(),
      y: 0.12 + Math.random() * 0.76,
      ox: 0,
      oy: 0,
      s: 5 + Math.random() * 7,
      vx: 0.012 + Math.random() * 0.016,
      spin: (Math.random() - 0.5) * 0.5,
      rot: Math.random() * Math.PI * 2,
      shape: ROCK_SHAPES[i % ROCK_SHAPES.length],
    }));

    let shooter: { x: number; y: number; vx: number; vy: number; life: number } | null =
      null;
    let nextShot = 1.5 + Math.random() * 4;

    let mx = -9999;
    let my = -9999;
    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mx = e.clientX - rect.left;
      my = e.clientY - rect.top;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let raf: number;
    let last = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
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
          ? `rgba(146,116,255,${0.12 + 0.34 * tw})`
          : `rgba(235,235,245,${0.1 + 0.3 * tw})`;
        ctx.fill();
      }

      for (const rk of rocks) {
        if (!reduced) {
          rk.x += rk.vx * dt;
          rk.rot += rk.spin * dt;
          if (rk.x > 1.08) rk.x = -0.08;
        }
        const px = rk.x * w;
        const py = rk.y * h;
        const dx = px + rk.ox - mx;
        const dy = py + rk.oy - my;
        const distSq = dx * dx + dy * dy;
        if (distSq < 14400 && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const f = ((120 - dist) / 120) * 2.8;
          rk.ox += (dx / dist) * f;
          rk.oy += (dy / dist) * f;
        }
        rk.ox *= 0.93;
        rk.oy *= 0.93;

        ctx.save();
        ctx.translate(px + rk.ox, py + rk.oy);
        ctx.rotate(rk.rot);
        ctx.beginPath();
        rk.shape.forEach(([vx, vy], i) => {
          const x = vx * rk.s;
          const y = vy * rk.s;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(12,12,19,0.92)";
        ctx.fill();
        ctx.strokeStyle = "rgba(150,120,255,0.42)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      if (!reduced) {
        nextShot -= dt;
        if (!shooter && nextShot <= 0) {
          shooter = {
            x: Math.random() * w * 0.5,
            y: Math.random() * h * 0.4,
            vx: 420 + Math.random() * 180,
            vy: 180 + Math.random() * 90,
            life: 1,
          };
          nextShot = 4 + Math.random() * 6;
        }
        if (shooter) {
          shooter.x += shooter.vx * dt;
          shooter.y += shooter.vy * dt;
          shooter.life -= dt * 0.85;
          if (shooter.life <= 0 || shooter.x > w + 60) {
            shooter = null;
          } else {
            const tail = 90;
            const nx = shooter.vx / Math.hypot(shooter.vx, shooter.vy);
            const ny = shooter.vy / Math.hypot(shooter.vx, shooter.vy);
            const g = ctx.createLinearGradient(
              shooter.x,
              shooter.y,
              shooter.x - nx * tail,
              shooter.y - ny * tail,
            );
            g.addColorStop(0, `rgba(226,218,255,${0.85 * shooter.life})`);
            g.addColorStop(1, "rgba(146,116,255,0)");
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(shooter.x, shooter.y);
            ctx.lineTo(shooter.x - nx * tail, shooter.y - ny * tail);
            ctx.stroke();
          }
        }
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}

export default function LaunchModal({
  open,
  mode,
  offerName,
  missionIndex,
  onClose,
}: Props) {
  const reduced = useReducedMotion();
  // SSR-safe "are we on the client yet" without setting state in an effect.
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [brief, setBrief] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const firstFieldRef = useRef<HTMLInputElement>(null);

  // Reset whenever it reopens so a second enquiry starts clean. Adjusting state
  // during render (React's documented pattern) rather than in an effect avoids
  // the extra commit — and the cascading-render lint rule.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPhase("form");
      setErrors({});
    }
  }

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => firstFieldRef.current?.focus(), 260);
    return () => clearTimeout(t);
  }, [open]);

  // Lock page scroll while the console is up.
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase !== "launching") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, phase]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Required";
    if (!EMAIL_RE.test(email)) next.email = "Enter a valid email";
    if (!brief.trim()) next.brief = "Tell me what you need";
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = { name, email, brief, offer: offerName ?? null };

    if (reduced) {
      try {
        await sendEnquiry(payload);
        setPhase("sent");
      } catch {
        setPhase("form");
        setErrors({ form: SEND_FAILED });
      }
      return;
    }

    // Ignition → liftoff runs on its own timeline; the request goes out
    // underneath it so the animation is never waiting on the network. If the
    // send fails we drop back to the form rather than faking a success.
    setPhase("launching");
    const sending = sendEnquiry(payload).then(
      () => true,
      () => false,
    );
    const [delivered] = await Promise.all([
      sending,
      new Promise((r) => setTimeout(r, 1800)),
    ]);
    if (delivered) {
      setPhase("sent");
    } else {
      setPhase("form");
      setErrors({ form: SEND_FAILED });
    }
  };

  if (!mounted) return null;

  const mission =
    typeof missionIndex === "number" ? `Mission 0${missionIndex + 1}` : "New mission";

  const field =
    "w-full rounded-lg border border-border bg-background/60 px-3 py-2.5 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-faint focus:border-accent focus:shadow-[0_0_0_3px_rgba(124,92,255,0.16)]";
  const label =
    "block text-[10px] font-medium uppercase tracking-[0.25em] text-faint";

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          data-lenis-prevent
          className="fixed inset-0 z-[95] flex items-center justify-center overflow-y-auto bg-background/50 p-4 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => phase !== "launching" && onClose()}
        >
          {/* The scene behind stays visible (blurred); this is the live layer on
              top of it — stars, drifting meteors, the odd shooting star. */}
          <ConsoleStars />

          {/* Liftoff — the rocket rises out of the console and clears frame,
              trailing the same violet comet tail as the journey. */}
          <AnimatePresence>
            {phase === "launching" && !reduced && (
              <motion.div
                className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2"
                initial={{ y: 250, opacity: 0 }}
                animate={{ y: -820, opacity: [0, 1, 1, 1, 0] }}
                transition={{
                  duration: 1.25,
                  delay: 0.5,
                  ease: [0.5, 0, 0.35, 1],
                  opacity: { times: [0, 0.12, 0.5, 0.85, 1], duration: 1.25, delay: 0.5 },
                }}
                aria-hidden
              >
                {/* comet tail, drawn under the rocket */}
                <span
                  className="absolute left-1/2 top-[88px] h-[420px] w-[3px] -translate-x-1/2 rounded-full"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(196,178,255,0.85), rgba(124,92,255,0.35) 35%, transparent 100%)",
                  }}
                />
                <LaunchRocket />
              </motion.div>
            )}
          </AnimatePresence>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Start a mission"
            onClick={(e) => e.stopPropagation()}
            initial={reduced ? false : { opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98, transition: { duration: 0.2 } }}
            transition={{ duration: 0.45, ease: EASE }}
            className="relative z-10 my-auto w-full max-w-[440px] overflow-hidden rounded-2xl border border-accent/30 bg-surface/95 shadow-[0_0_60px_rgba(124,92,255,0.16)] backdrop-blur-xl"
          >
            {/* HUD hairline across the top of the console */}
            <div
              className="h-px w-full bg-[linear-gradient(90deg,transparent,rgba(124,92,255,0.9),transparent)]"
              aria-hidden
            />

            {/* Engine glow building at the console base during ignition */}
            <AnimatePresence>
              {phase === "launching" && (
                <motion.div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 1, 1, 0.2] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.8, times: [0, 0.3, 0.6, 1] }}
                  style={{
                    background:
                      "radial-gradient(ellipse 55% 100% at 50% 100%, rgba(196,178,255,0.55) 0%, rgba(124,92,255,0.35) 35%, transparent 72%)",
                  }}
                  aria-hidden
                />
              )}
            </AnimatePresence>

            <div className={`p-6 ${phase === "launching" ? "lm-rumble" : ""}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-accent">
                    {mission}
                  </p>
                  <h3 className="mt-1.5 font-[family-name:var(--font-display)] text-xl font-bold leading-tight">
                    {offerName ?? (mode === "portfolio" ? "Start a conversation." : "Tell me what you're building")}
                  </h3>
                </div>
                {phase !== "launching" && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="-mr-1 -mt-1 shrink-0 rounded-full p-1.5 text-lg leading-none text-faint transition-colors hover:text-accent"
                  >
                    ✕
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                {phase === "sent" ? (
                  <motion.div
                    key="sent"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="py-8 text-center"
                  >
                    <span className="relative mx-auto mb-5 flex h-14 w-14 items-center justify-center">
                      <span className="absolute inset-0 animate-ping rounded-full bg-accent/25" />
                      <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-accent/50 bg-accent/10 text-accent">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </span>
                    <p className="font-[family-name:var(--font-display)] text-lg font-bold">
                      Transmission received.
                    </p>
                    <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">
                      I&apos;ll get back to you within 24 hours — usually sooner.
                    </p>
                    <button
                      type="button"
                      onClick={onClose}
                      className="mt-6 rounded-lg border border-border px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      Close
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={submit}
                    initial={false}
                    animate={
                      phase === "launching"
                        ? {
                            opacity: 0,
                            filter: "blur(4px)",
                            transition: { duration: 0.5, delay: 0.35 },
                          }
                        : { opacity: 1, filter: "blur(0px)" }
                    }
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                    className="mt-6 space-y-4"
                  >
                    <div>
                      <label className={label} htmlFor="lm-name">
                        Callsign
                      </label>
                      <input
                        id="lm-name"
                        ref={firstFieldRef}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className={`${field} mt-1.5`}
                        disabled={phase === "launching"}
                      />
                      {errors.name && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label className={label} htmlFor="lm-email">
                        Comms channel
                      </label>
                      <input
                        id="lm-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className={`${field} mt-1.5`}
                        disabled={phase === "launching"}
                      />
                      {errors.email && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.email}</p>
                      )}
                    </div>

                    <div>
                      <label className={label} htmlFor="lm-brief">
                        Mission brief
                      </label>
                      <textarea
                        id="lm-brief"
                        rows={3}
                        value={brief}
                        onChange={(e) => setBrief(e.target.value)}
                        placeholder={mode === "portfolio" ? "What would you like to discuss?" : "What you need, and roughly when."}
                        className={`${field} mt-1.5 resize-none`}
                        disabled={phase === "launching"}
                      />
                      {errors.brief && (
                        <p className="mt-1 text-[11px] text-red-400">{errors.brief}</p>
                      )}
                    </div>

                    {errors.form && (
                      <p
                        role="alert"
                        className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[12px] leading-relaxed text-red-300"
                      >
                        {errors.form}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={phase === "launching"}
                      className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg bg-accent py-3 text-xs font-semibold uppercase tracking-[0.2em] text-background transition-shadow duration-300 hover:shadow-[0_0_28px_rgba(124,92,255,0.5)] disabled:cursor-default"
                    >
                      {phase === "launching" ? (
                        <span className="tracking-[0.3em]">Ignition</span>
                      ) : (
                        <>
                          {/* Swept launch arrow. Bezier edges and a single concave
                              sweep underneath (rather than a cut V) keep it soft;
                              the round joins take the last hard corners off. */}
                          <svg
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="currentColor"
                            stroke="currentColor"
                            strokeWidth="1"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            aria-hidden
                            className="shrink-0"
                          >
                            <path d="M12 2.6 C13.3 7.6 16.6 15 19.4 20.3 C20 21.4 19 22.3 18 21.7 C15.6 20.4 13.6 19.7 12 19.7 C10.4 19.7 8.4 20.4 6 21.7 C5 22.3 4 21.4 4.6 20.3 C7.4 15 10.7 7.6 12 2.6 Z" />
                          </svg>
                          Initiate launch
                        </>
                      )}
                    </button>

                    <p className="text-center text-[11px] text-faint">
                      or email me directly at{" "}
                      <a
                        href={inquiryMailto(offerName ?? undefined)}
                        className="text-muted underline decoration-border underline-offset-2 transition-colors hover:text-accent"
                      >
                        {inquiryEmail}
                      </a>
                    </p>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Ignition sparks scattering off the console base */}
            <AnimatePresence>
              {phase === "launching" &&
                !reduced &&
                SPARKS.map((sp, i) => (
                  <motion.span
                    key={i}
                    className="pointer-events-none absolute bottom-6 left-1/2 h-1 w-1 rounded-full bg-accent"
                    initial={{ opacity: 0, x: 0, y: 0, scale: 1 }}
                    animate={{
                      opacity: [0, 1, 0],
                      x: sp.x,
                      y: sp.y,
                      scale: [1, 0.4],
                    }}
                    transition={{ duration: 0.7, delay: 0.45 + i * 0.03 }}
                    aria-hidden
                  />
                ))}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
