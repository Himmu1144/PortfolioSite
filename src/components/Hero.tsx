"use client";

import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { hero } from "@/content";
import { splashState } from "@/components/Splash";
import LightRain from "@/components/LightRain";
import NightSky from "@/components/NightSky";

const EASE = [0.22, 1, 0.36, 1] as const;

/** CTA whose fill ripples out from wherever the cursor enters. */
function RippleButton({
  href,
  fill,
  className,
  children,
}: {
  href: string;
  fill: string;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const setOrigin = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--ry", `${e.clientY - rect.top}px`);
  };
  return (
    <a ref={ref} href={href} onMouseEnter={setOrigin} className={`ripple-cta group ${className}`}>
      <span className="ripple-cta-fill" style={{ background: fill }} aria-hidden />
      <span className="ripple-cta-label">{children}</span>
    </a>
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
          <RippleButton
            href={hero.ctaPrimary.href}
            fill="var(--background)"
            className="rounded-full border border-accent bg-accent px-8 py-4 font-medium text-background [--tc:var(--accent)]"
          >
            {hero.ctaPrimary.label}
            <span className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              ↗
            </span>
          </RippleButton>
          <RippleButton
            href={hero.ctaSecondary.href}
            fill="var(--accent)"
            className="rounded-full border border-border bg-surface/60 px-8 py-4 font-medium [transition:border-color_300ms_ease] hover:border-accent [--tc:var(--background)]"
          >
            🎙️ {hero.ctaSecondary.label}
          </RippleButton>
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
