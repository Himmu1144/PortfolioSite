"use client";

import dynamic from "next/dynamic";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { hero, identity } from "@/content";
import { splashState } from "@/components/Splash";
import Magnetic from "@/components/Magnetic";
import { spotlight } from "@/components/motion";

// WebGL loads async after text paints; CSS gradient is the instant fallback
const ParticleField = dynamic(() => import("@/components/ParticleField"), {
  ssr: false,
});

const EASE = [0.22, 1, 0.36, 1] as const;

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

/** A headline line that rises out of an invisible mask, slightly rotated. */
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
    <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
      <motion.span
        className="block origin-left"
        initial={reduced ? false : { y: "115%", rotate: 2.5 }}
        animate={ready ? { y: 0, rotate: 0 } : {}}
        transition={{ delay, duration: 0.9, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero() {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    // Sync with the splash: start mid-curtain-lift so it reads as one motion
    const delay = splashState.active ? 1800 : 80;
    const t = setTimeout(() => setReady(true), delay);

    let t2: ReturnType<typeof setTimeout> | undefined;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      t2 = setTimeout(() => setWebgl(true), delay + 400);
    }
    return () => {
      clearTimeout(t);
      if (t2) clearTimeout(t2);
    };
  }, []);

  const fadeUp = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 26 },
    animate: ready ? { opacity: 1, y: 0 } : {},
    transition: { delay, duration: 0.7, ease: EASE },
  });

  return (
    <section
      id="top"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden"
    >
      {/* Fallback gradient (always present, WebGL layers on top) */}
      <div
        className="absolute inset-0 -z-20"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 30% 35%, rgba(124,92,255,0.08) 0%, transparent 70%)",
        }}
        aria-hidden
      />
      {webgl && <ParticleField />}

      <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-16">
        <motion.p
          {...fadeUp(0.05)}
          className="mb-6 text-xs md:text-sm tracking-[0.25em] uppercase text-muted"
        >
          {identity.role} · {identity.location}
        </motion.p>

        <h1 className="font-[family-name:var(--font-display)] max-w-4xl text-[2.75rem] leading-[1.06] font-bold md:text-7xl">
          <MaskedLine delay={0.1} ready={ready}>
            I build AI systems
          </MaskedLine>
          <MaskedLine delay={0.22} ready={ready}>
            that{" "}
            <span className="relative inline-block text-accent">
              run real businesses.
              {/* Underline draws itself after the line lands */}
              <motion.span
                className="absolute -bottom-1 left-0 h-[3px] w-full origin-left bg-accent/70"
                initial={reduced ? false : { scaleX: 0 }}
                animate={ready ? { scaleX: 1 } : {}}
                transition={{ delay: 1.15, duration: 0.8, ease: EASE }}
                aria-hidden
              />
            </span>
          </MaskedLine>
        </h1>

        <motion.p {...fadeUp(0.42)} className="mt-7 max-w-xl text-lg text-muted">
          {hero.subline}
        </motion.p>

        <motion.div {...fadeUp(0.54)} className="mt-10 flex flex-wrap gap-4">
          <Magnetic>
            <a
              href={hero.ctaPrimary.href}
              className="inline-block rounded-lg bg-accent px-6 py-3 font-medium text-background hover:opacity-90 transition-opacity"
            >
              {hero.ctaPrimary.label}
            </a>
          </Magnetic>
          <Magnetic strength={0.18}>
            <a
              href={hero.ctaSecondary.href}
              className="inline-block rounded-lg border border-border bg-surface/60 px-6 py-3 font-medium hover:border-accent transition-colors"
            >
              🎙️ {hero.ctaSecondary.label}{" "}
              <span className="placeholder">{hero.ctaSecondary.note}</span>
            </a>
          </Magnetic>
        </motion.div>

        {/* Metrics strip — the credibility punch */}
        <motion.div
          {...fadeUp(0.68)}
          className="mt-20 grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {hero.metrics.map((m) => (
            <div
              key={m.label}
              onMouseMove={spotlight}
              className="spotlight-card rounded-xl border border-border bg-surface px-6 py-5"
            >
              <div className="font-[family-name:var(--font-display)] text-3xl font-bold text-foreground">
                <CountUp value={m.value} suffix={m.suffix} />
              </div>
              <div className="mt-1 text-sm text-muted">{m.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
