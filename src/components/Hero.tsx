"use client";

import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { hero } from "@/content";
import { splashState } from "@/components/Splash";
import LightRain from "@/components/LightRain";
import NightSky from "@/components/NightSky";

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

export default function Hero() {
  const reduced = useReducedMotion();
  const [ready, setReady] = useState(false);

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

  return (
    <div id="top" className="sticky top-0 h-svh">
      <motion.section
        style={reduced ? undefined : { scale, filter: blur, opacity: dim }}
        className="flex h-full flex-col items-center justify-center overflow-hidden"
      >
        <NightSky />
        <LightRain />

      <div className="mx-auto w-full max-w-6xl px-6 pt-20 pb-16 text-center">
        <h1 className="font-[family-name:var(--font-display)] font-bold uppercase leading-[1.02] tracking-tight text-[clamp(2.4rem,6.8vw,5.2rem)]">
          <MaskedLine delay={0.1} ready={ready}>
            {hero.headlineLine1}
          </MaskedLine>
          <MaskedLine delay={0.24} ready={ready}>
            <span className="text-accent">{hero.headlineLine2}</span>
          </MaskedLine>
        </h1>

        <motion.div
          {...fadeUp(0.5)}
          className="mt-12 flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href={hero.ctaPrimary.href}
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-accent px-8 py-4 font-medium text-background shadow-[0_1px_0_rgba(255,255,255,0.15)_inset] transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:scale-[1.035] hover:shadow-[0_14px_40px_-10px_rgba(124,92,255,0.65)]"
          >
            {/* soft light sweep, one pass on hover */}
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(105deg,transparent_38%,rgba(255,255,255,0.35)_50%,transparent_62%)] transition-transform duration-700 ease-out group-hover:translate-x-full" aria-hidden />
            <span className="relative">{hero.ctaPrimary.label}</span>
            <span className="relative transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1">
              ↗
            </span>
          </a>
          <a
            href={hero.ctaSecondary.href}
            className="group inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-8 py-4 font-medium backdrop-blur-sm transition-[transform,border-color,background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:scale-[1.035] hover:border-accent/70 hover:bg-accent/[0.08]"
          >
            <span className="transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110">🎙️</span>
            {hero.ctaSecondary.label}
          </a>
        </motion.div>

        {/* The one quiet proof line */}
        <motion.p {...fadeUp(0.68)} className="mt-10 text-sm text-muted">
          <span className="font-[family-name:var(--font-display)] font-bold text-accent">
            <CountUp value={hero.stat.value} suffix={hero.stat.suffix} />
          </span>{" "}
          {hero.stat.tail}
        </motion.p>
      </div>
      </motion.section>
    </div>
  );
}
