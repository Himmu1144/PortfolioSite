"use client";

import dynamic from "next/dynamic";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { hero, identity } from "@/content";
import { staggerChild, staggerParent } from "@/components/motion";

// WebGL loads async after text paints; CSS gradient is the instant fallback
const ParticleField = dynamic(() => import("@/components/ParticleField"), {
  ssr: false,
});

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

export default function Hero() {
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    // Mount WebGL only after first paint, and never for reduced motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setWebgl(true), 300);
    return () => clearTimeout(t);
  }, []);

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

      <motion.div
        className="mx-auto w-full max-w-6xl px-6 pt-28 pb-16"
        variants={staggerParent}
        initial="hidden"
        animate="show"
      >
        <motion.p
          variants={staggerChild}
          className="mb-6 text-xs md:text-sm tracking-[0.25em] uppercase text-muted"
        >
          {identity.role} · {identity.location}
        </motion.p>

        <motion.h1
          variants={staggerChild}
          className="font-[family-name:var(--font-display)] max-w-4xl text-[2.75rem] leading-[1.04] font-bold md:text-7xl"
        >
          I build AI systems that{" "}
          <span className="text-accent">run real businesses.</span>
        </motion.h1>

        <motion.p
          variants={staggerChild}
          className="mt-7 max-w-xl text-lg text-muted"
        >
          {hero.subline}
        </motion.p>

        <motion.div variants={staggerChild} className="mt-10 flex flex-wrap gap-4">
          <a
            href={hero.ctaPrimary.href}
            className="rounded-lg bg-accent px-6 py-3 font-medium text-background hover:opacity-90 transition-opacity"
          >
            {hero.ctaPrimary.label}
          </a>
          <a
            href={hero.ctaSecondary.href}
            className="rounded-lg border border-border bg-surface/60 px-6 py-3 font-medium hover:border-accent transition-colors"
          >
            🎙️ {hero.ctaSecondary.label}{" "}
            <span className="placeholder">{hero.ctaSecondary.note}</span>
          </a>
        </motion.div>

        {/* Metrics strip — the credibility punch */}
        <motion.div
          variants={staggerChild}
          className="mt-20 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"
        >
          {hero.metrics.map((m) => (
            <div key={m.label} className="bg-surface px-6 py-5">
              <div className="font-[family-name:var(--font-display)] text-3xl font-bold text-foreground">
                <CountUp value={m.value} suffix={m.suffix} />
              </div>
              <div className="mt-1 text-sm text-muted">{m.label}</div>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
}
