"use client";

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { hero, portfolioHero } from "@/content";
import { splashState } from "@/components/Splash";
import LightRain from "@/components/LightRain";
import NightSky, { type CometRequest } from "@/components/NightSky";

const EASE = [0.22, 1, 0.36, 1] as const;
const MOBILE_HEADLINES = {
  portfolio: ["I BUILD", "AI SYSTEMS", "THAT RUN", "REAL", "BUSINESSES."],
  studio: ["I BUILD", "AI SYSTEMS", "THAT RUN", "REAL", "BUSINESSES."],
} as const;

/**
 * Alternates the call CTA between its label and the demo number.
 *
 * The flip exists to catch the eye — but anyone who has decided to dial needs
 * the digits to hold still, so hovering freezes it on the number. Mobile never
 * needs that: the tel: link does the work there.
 *
 * Both strings occupy the same grid cell with an invisible sizer holding the
 * wider width, so the pill never resizes mid-rotation.
 */
function FlipLabel({ label, number, held }: { label: string; number: string; held: boolean }) {
  const reduced = useReducedMotion();
  const [showNumber, setShowNumber] = useState(false);

  useEffect(() => {
    if (reduced || held) return;
    const id = window.setInterval(() => setShowNumber((v) => !v), 3400);
    return () => window.clearInterval(id);
  }, [reduced, held]);

  const text = held || reduced ? number : showNumber ? number : label;
  const widest = label.length >= number.length ? label : number;

  return (
    <span className="grid">
      <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">
        {widest}
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={text}
          initial={reduced ? false : { y: "60%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? undefined : { y: "-60%", opacity: 0 }}
          transition={{ duration: 0.34, ease: EASE }}
          className="col-start-1 row-start-1 flex items-center justify-center whitespace-nowrap"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function CountUp({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!inView || reduced) return;
    const duration = 1400;
    const start = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduced]);

  return (
    <span ref={ref}>
      {display.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

/** A headline line that rises out of an invisible mask. */
function MaskedLine({
  children,
  delay,
  ready,
}: {
  children: React.ReactNode;
  delay: number;
  ready: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
      <motion.span
        className="block"
        initial={reduced ? false : { y: "115%" }}
        animate={ready ? { y: 0 } : {}}
        transition={{ delay, duration: 0.9, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero({ mode }: { mode: "portfolio" | "studio" }) {
  const heroContent = mode === "portfolio" ? portfolioHero : hero;
  const mobileHeadline = MOBILE_HEADLINES[mode];
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [cometRequest, setCometRequest] = useState<CometRequest | null>(null);
  const [skyDiscovered, setSkyDiscovered] = useState(false);
  /** Freezes the call CTA on the number while someone is reaching for it. */
  const [holdNumber, setHoldNumber] = useState(false);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  // dmind-style exit: hero stays pinned while the next section slides over it.
  // The hero is sticky (its own rect never moves), so we scrub against raw
  // scrollY over the first viewport-height of scrolling instead.
  const { scrollY } = useScroll();
  const [vh, setVh] = useState(800);
  useEffect(() => {
    const set = () => setVh(window.innerHeight);
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  const scale = useTransform(scrollY, [0, vh], [1, 0.88]);
  const blur = useTransform(scrollY, [0, vh], ["blur(0px)", "blur(14px)"]);
  const dim = useTransform(scrollY, [0, vh * 0.9], [1, 0.45]);

  useEffect(() => {
    // Sync with the splash: start mid-curtain-lift so it reads as one motion
    const delay = splashState.active ? 2400 : 80;
    const t = setTimeout(() => setReady(true), delay);
    return () => clearTimeout(t);
  }, []);

  const fadeUp = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 22 },
    animate: ready ? { opacity: 1, y: 0 } : {},
    transition: { delay, duration: 0.7, ease: EASE },
  });

  const launchComet = (x: number, y: number) => {
    if (reduced) return;
    setCometRequest({ x, y, nonce: Date.now() });
    setSkyDiscovered(true);
  };

  const handleHeroPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    // Desktop keeps its cursor-reactive constellation. On a phone, a tap in
    // the open sky is the equivalent moment of discovery.
    if (event.pointerType !== "touch" || reduced) return;
    if (event.target instanceof Element && event.target.closest("a, button")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    touchStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
  };

  const handleHeroPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || event.pointerType !== "touch") return;
    // Do not turn the start of a normal scroll gesture into an interaction.
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14) return;
    launchComet(
      Math.min(0.94, Math.max(0.06, (event.clientX - start.left) / start.width)),
      Math.min(0.7, Math.max(0.08, (event.clientY - start.top) / start.height)),
    );
  };

  return (
    <div id="top" className="sticky top-0 h-svh">
      <motion.section
        onPointerDown={handleHeroPointerDown}
        onPointerUp={handleHeroPointerUp}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
        style={reduced ? undefined : { scale, filter: blur, opacity: dim }}
        className="flex h-full flex-col items-center justify-center overflow-hidden"
      >
        <NightSky cometRequest={cometRequest} />
        <LightRain />

      <div className="mx-auto w-full max-w-6xl px-5 text-center sm:px-6">
        {/* One h1 only — the two lockups are breakpoint-swapped spans inside it,
            so crawlers see a single top-level heading instead of two. */}
        <h1 className="font-[family-name:var(--font-display)] font-bold uppercase tracking-tight text-[clamp(2.8rem,8.5vw,5.2rem)]">
          {/* Desktop stays a two-line statement. */}
          <span className="hidden leading-[1.02] md:block">
            <MaskedLine delay={0.1} ready={ready}>
              {heroContent.headlineLine1}
            </MaskedLine>
            <MaskedLine delay={0.24} ready={ready}>
              <span className="text-accent">{heroContent.headlineLine2}</span>
            </MaskedLine>
          </span>

          {/* On phones, these deliberate line breaks create the editorial
              lockup from the reference. */}
          <span className="block leading-[1.03] md:hidden">
            {mobileHeadline.map((line, index) => (
              <MaskedLine key={line} delay={0.1 + index * 0.11} ready={ready}>
                <span className={index >= 2 ? "text-accent" : undefined}>{line}</span>
              </MaskedLine>
            ))}
          </span>
        </h1>

        <motion.div
          {...fadeUp(0.5)}
          className="mx-auto mt-9 flex w-full max-w-[85%] flex-col items-stretch justify-center gap-3 sm:mt-12 sm:max-w-none sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
        >
          <a
            href={heroContent.ctaPrimary.href}
            className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full bg-accent px-8 py-4 font-medium text-background shadow-[0_1px_0_rgba(255,255,255,0.15)_inset] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:scale-[1.035] hover:shadow-[0_14px_40px_-10px_rgba(124,92,255,0.65)]"
          >
            {/* soft light sweep, one pass on hover */}
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_38%,rgba(255,255,255,0.35)_50%,transparent_62%)] transition-transform duration-700 ease-out group-hover:translate-x-full" aria-hidden />
            <span className="relative">{heroContent.ctaPrimary.label}</span>
            <span className="relative transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1">
              ↗
            </span>
          </a>
          <a
            href={heroContent.ctaSecondary.href}
            onMouseEnter={() => setHoldNumber(true)}
            onMouseLeave={() => setHoldNumber(false)}
            onFocus={() => setHoldNumber(true)}
            onBlur={() => setHoldNumber(false)}
            aria-label={`${heroContent.ctaSecondary.label} on ${heroContent.ctaSecondary.note}`}
            className="group inline-flex items-center justify-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-8 py-4 font-medium backdrop-blur-sm transition-[transform,border-color,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:scale-[1.035] hover:border-accent/70 hover:bg-accent/[0.08]"
          >
            <svg
              viewBox="0 0 24 24"
              width="21"
              height="21"
              fill="none"
              aria-hidden
              className="text-accent transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-[-8deg] group-hover:scale-110"
            >
              {/* handset */}
              <path
                d="M6.6 3.5c.5-.15 1.03.09 1.26.55l1.2 2.4c.2.42.12.92-.22 1.24l-1.1 1.03a.6.6 0 0 0-.13.7 9.5 9.5 0 0 0 4.02 4.02.6.6 0 0 0 .7-.13l1.03-1.1c.32-.34.82-.42 1.24-.22l2.4 1.2c.46.23.7.76.55 1.26l-.6 2a1.6 1.6 0 0 1-1.76 1.13C9.9 19.9 4.1 14.1 3.37 7.36A1.6 1.6 0 0 1 4.5 5.6z"
                fill="currentColor"
              />
              {/* signal waves */}
              <path
                d="M14.5 4.2a5.4 5.4 0 0 1 5.3 5.3M14.2 7.4a2.4 2.4 0 0 1 2.4 2.4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                className="origin-center transition-opacity duration-500 group-hover:opacity-100 opacity-70"
              />
            </svg>
            <FlipLabel
              label={heroContent.ctaSecondary.label}
              number={heroContent.ctaSecondary.note}
              held={holdNumber}
            />
          </a>
        </motion.div>


        {/* The one quiet proof line */}
        <motion.p {...fadeUp(0.68)} className="mt-7 hidden text-sm text-muted sm:mt-10 sm:block">
          {mode === "portfolio" ? (
            portfolioHero.proofLine
          ) : (
            <>
              <span className="font-[family-name:var(--font-display)] font-bold text-accent">
                <CountUp value={heroContent.stat.value} suffix={heroContent.stat.suffix} />
              </span>{" "}
              {heroContent.stat.tail}
            </>
          )}
        </motion.p>
      </div>

      <button
        type="button"
        onClick={() => launchComet(0.62, 0.26)}
        className={`hero-sky-cue absolute bottom-5 right-5 z-10 md:hidden ${skyDiscovered ? "is-discovered" : ""}`}
        aria-label="Launch a shooting star"
      >
        <span aria-hidden>✦</span>
        <span>tap the sky</span>
      </button>
      </motion.section>
    </div>
  );
}
