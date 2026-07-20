"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import MoonwalkerKid, { type MoonwalkerFrame } from "@/components/MoonwalkerKid";
import { howIWork, identity } from "@/content";

const SCENE_WIDTH = 1600;
const SCENE_HEIGHT = 900;
const MAX_VELOCITY = 0.235;
const ACCELERATION = 7.4;
const BRAKING = 10.5;

type Direction = -1 | 1;
type Walker = { progress: number; trailProgress: number; facing: Direction; frame: MoonwalkerFrame };
type Point = { x: number; y: number };
type Segment = { from: Point; c1: Point; c2: Point; to: Point; weight: number };

const routeSegments: Segment[] = [
  {
    from: { x: 150, y: 742 }, c1: { x: 204, y: 738 }, c2: { x: 245, y: 650 }, to: { x: 304, y: 671 }, weight: 0.12,
  },
  {
    from: { x: 304, y: 671 }, c1: { x: 378, y: 702 }, c2: { x: 466, y: 725 }, to: { x: 548, y: 694 }, weight: 0.18,
  },
  {
    from: { x: 548, y: 694 }, c1: { x: 633, y: 672 }, c2: { x: 677, y: 505 }, to: { x: 760, y: 505 }, weight: 0.22,
  },
  {
    from: { x: 760, y: 505 }, c1: { x: 838, y: 507 }, c2: { x: 947, y: 640 }, to: { x: 1042, y: 590 }, weight: 0.21,
  },
  {
    from: { x: 1042, y: 590 }, c1: { x: 1145, y: 543 }, c2: { x: 1333, y: 468 }, to: { x: 1452, y: 431 }, weight: 0.27,
  },
];

const routeD = `M ${routeSegments[0].from.x} ${routeSegments[0].from.y} ${routeSegments
  .map((segment) => `C ${segment.c1.x} ${segment.c1.y}, ${segment.c2.x} ${segment.c2.y}, ${segment.to.x} ${segment.to.y}`)
  .join(" ")}`;

const posts = [
  { anchor: { x: 304, y: 671 }, progress: 0.12, card: { x: 87, y: 389, width: 260, tail: "bottom-right" } },
  { anchor: { x: 548, y: 694 }, progress: 0.30, card: { x: 424, y: 737, width: 284, tail: "top" } },
  { anchor: { x: 760, y: 505 }, progress: 0.52, card: { x: 788, y: 252, width: 276, tail: "bottom-left" } },
  { anchor: { x: 1042, y: 590 }, progress: 0.73, card: { x: 872, y: 660, width: 298, tail: "top-right" } },
] as const;

const fireworkBursts = [
  { left: "58%", top: "19%", tone: "is-lilac" },
  { left: "76%", top: "14%", tone: "is-violet" },
  { left: "87%", top: "27%", tone: "is-ice" },
] as const;
const fireworkSparks = Array.from({ length: 16 }, (_, index) => ({
  angle: `${index * 22.5}deg`,
  distance: `${46 + (index % 4) * 11}px`,
  delay: `${(index % 5) * 24}ms`,
}));

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Placeholder URLs (still bracketed) resolve to a harmless anchor; real URLs
 *  open in a new tab. The visible label stays a friendly platform name. */
const contactLink = (url: string) =>
  url.startsWith("[")
    ? { href: "#contact" }
    : { href: url, target: "_blank", rel: "noopener noreferrer" };

const MailIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 7 12 13l8.5-6" />
  </svg>
);
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
    <path d="M4.98 3.5A2.5 2.5 0 1 1 0 3.5a2.5 2.5 0 0 1 4.98 0zM.5 8h4V24h-4zM8 8h3.8v2.2h.05c.53-1 1.83-2.2 3.77-2.2 4.03 0 4.78 2.65 4.78 6.1V24h-4v-6.9c0-1.65-.03-3.77-2.3-3.77-2.3 0-2.65 1.8-2.65 3.65V24H8z" />
  </svg>
);
const GithubIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden>
    <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58l-.02-2.05c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22l-.01 3.29c0 .32.22.7.83.58C20.56 22.29 24 17.8 24 12.5 24 5.87 18.63.5 12 .5z" />
  </svg>
);
const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="4.5" width="18" height="16" rx="2" />
    <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
  </svg>
);

function cubicPoint(segment: Segment, t: number): Point {
  const inverse = 1 - t;
  return {
    x:
      inverse ** 3 * segment.from.x +
      3 * inverse ** 2 * t * segment.c1.x +
      3 * inverse * t ** 2 * segment.c2.x +
      t ** 3 * segment.to.x,
    y:
      inverse ** 3 * segment.from.y +
      3 * inverse ** 2 * t * segment.c1.y +
      3 * inverse * t ** 2 * segment.c2.y +
      t ** 3 * segment.to.y,
  };
}

function cubicTangent(segment: Segment, t: number): Point {
  const inverse = 1 - t;
  return {
    x:
      3 * inverse ** 2 * (segment.c1.x - segment.from.x) +
      6 * inverse * t * (segment.c2.x - segment.c1.x) +
      3 * t ** 2 * (segment.to.x - segment.c2.x),
    y:
      3 * inverse ** 2 * (segment.c1.y - segment.from.y) +
      6 * inverse * t * (segment.c2.y - segment.c1.y) +
      3 * t ** 2 * (segment.to.y - segment.c2.y),
  };
}

function pointOnRoute(progress: number) {
  let cursor = 0;
  const safeProgress = clamp(progress, 0, 1);
  for (const segment of routeSegments) {
    if (safeProgress <= cursor + segment.weight) {
      const t = (safeProgress - cursor) / segment.weight;
      const point = cubicPoint(segment, t);
      const tangent = cubicTangent(segment, t);
      return { ...point, rotation: Math.atan2(tangent.y, tangent.x) * (180 / Math.PI) };
    }
    cursor += segment.weight;
  }
  const finalSegment = routeSegments[routeSegments.length - 1];
  const point = cubicPoint(finalSegment, 1);
  const tangent = cubicTangent(finalSegment, 1);
  return { ...point, rotation: Math.atan2(tangent.y, tangent.x) * (180 / Math.PI) };
}

function routeTrail(progress: number) {
  const points = Array.from({ length: 32 }, (_, index) => pointOnRoute((progress * index) / 31));
  return points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
}

/** Same cursor-repel star behaviour used by the other space scenes. */
function GroundStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    const stars = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.76,
      radius: 0.3 + Math.random() * 1.05,
      phase: Math.random() * Math.PI * 2,
      driftX: 0,
      driftY: 0,
      violet: Math.random() < 0.3,
    }));
    let pointerX = -9999;
    let pointerY = -9999;
    let visible = true;
    let frameId = 0;
    let lastShot = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const move = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = event.clientX - rect.left;
      pointerY = event.clientY - rect.top;
    };
    const draw = (now: number) => {
      if (!visible) {
        frameId = 0;
        return;
      }
      frameId = requestAnimationFrame(draw);
      context.clearRect(0, 0, width, height);
      for (const star of stars) {
        const x = star.x * width;
        const y = star.y * height;
        const dx = x + star.driftX - pointerX;
        const dy = y + star.driftY - pointerY;
        const distance = Math.hypot(dx, dy);
        if (distance < 90 && distance > 0.01) {
          const force = ((90 - distance) / 90) * 2.4;
          star.driftX += (dx / distance) * force;
          star.driftY += (dy / distance) * force;
        }
        star.driftX *= 0.92;
        star.driftY *= 0.92;
        const twinkle = reduced ? 0.62 : 0.52 + Math.sin(now / 1100 + star.phase) * 0.28;
        context.beginPath();
        context.arc(x + star.driftX, y + star.driftY, star.radius * (0.75 + twinkle * 0.25), 0, Math.PI * 2);
        context.fillStyle = star.violet
          ? `rgba(170,135,255,${0.14 + twinkle * 0.35})`
          : `rgba(249,247,255,${0.13 + twinkle * 0.34})`;
        context.fill();
      }
      if (!reduced && now - lastShot > 9000) {
        lastShot = now;
      }
      if (!reduced && now - lastShot < 650) {
        const age = (now - lastShot) / 650;
        const x = width * (0.78 + age * 0.11);
        const y = height * (0.13 + age * 0.13);
        const gradient = context.createLinearGradient(x, y, x - 78, y - 38);
        gradient.addColorStop(0, `rgba(250,248,255,${1 - age})`);
        gradient.addColorStop(1, "rgba(151,112,255,0)");
        context.strokeStyle = gradient;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - 78, y - 38);
        context.stroke();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frameId) frameId = requestAnimationFrame(draw);
    });

    resize();
    observer.observe(canvas);
    frameId = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", move);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />;
}

function ProcessPost({ index, active, visited }: { index: number; active: boolean; visited: boolean }) {
  const stop = posts[index];
  const content = howIWork[index];
  return (
    <>
      <div className={`gc-post ${active ? "is-near" : ""} ${visited ? "is-visited" : ""}`} style={{ left: stop.anchor.x, top: stop.anchor.y }} aria-hidden>
        <span className="gc-post-glow" />
        <span className="gc-post-orb" />
        <span className="gc-post-number">{String(index + 1).padStart(2, "0")}</span>
        <span className="gc-post-pole" />
        <span className="gc-post-base" />
      </div>
      <article
        className={`gc-note ${active ? "is-near" : ""} ${visited ? "is-visited" : ""}`}
        style={{ left: stop.card.x, top: stop.card.y, width: stop.card.width }}
      >
        <span className={`gc-note-tail is-${stop.card.tail}`} aria-hidden />
        <p className="gc-note-title"><span>{String(index + 1).padStart(2, "0")} ·</span>{content.title}</p>
        <p className="gc-note-copy">{content.detail}</p>
      </article>
    </>
  );
}

function ContactFinish({ arrived }: { arrived: boolean }) {
  return (
    <>
      <div className={`gc-finish ${arrived ? "is-arrived" : ""}`} aria-hidden>
        <span className="gc-finish-glow" />
        <span className="gc-finish-orb" />
        <span className="gc-finish-pole" />
        <span className="gc-finish-cloth">CONTACT</span>
        <span className="gc-finish-base" />
      </div>
      <aside className={`gc-contact-note ${arrived ? "is-arrived" : ""}`} aria-label="Contact details">
        <span className="gc-note-tail is-top-right" aria-hidden />
        <p className="gc-contact-eyebrow">{arrived ? "TRANSMISSION READY" : "GROUND CHANNEL"}</p>
        <h3>Let&apos;s build something great.</h3>
        {arrived && <p className="gc-arrival-message">Signal received. Let&apos;s make it real.</p>}
        <a href={`mailto:${identity.email}`} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><MailIcon /></span>{identity.email}</a>
        <a {...contactLink(identity.github)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><GithubIcon /></span>GitHub</a>
        <a {...contactLink(identity.linkedin)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><LinkedInIcon /></span>LinkedIn</a>
        <a {...contactLink(identity.calendar)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><CalendarIcon /></span>Book a call</a>
      </aside>
    </>
  );
}

function GroundCelebration({ active }: { active: boolean }) {
  return (
    <div className={`gc-celebration ${active ? "is-live" : ""}`} aria-hidden>
      {fireworkBursts.map((burst, burstIndex) => (
        <div
          key={burst.tone}
          className={`gc-firework ${burst.tone}`}
          style={{ left: burst.left, top: burst.top, "--burst-delay": `${burstIndex * 180}ms` } as CSSProperties}
        >
          {fireworkSparks.map((spark, sparkIndex) => (
            <span
              key={sparkIndex}
              style={{
                "--spark-angle": spark.angle,
                "--spark-distance": spark.distance,
                "--spark-delay": spark.delay,
              } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function GroundControl() {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef(new Set<Direction>());
  const reducedRef = useRef(false);
  const motionRef = useRef({ progress: 0, trailProgress: 0, velocity: 0, facing: 1 as Direction });
  const wakeLoopRef = useRef<() => void>(() => {});
  const [scale, setScale] = useState(0.8);
  const [reduced, setReduced] = useState(false);
  const [walker, setWalker] = useState<Walker>({ progress: 0, trailProgress: 0, facing: 1, frame: "idle" });
  const [toastMounted, setToastMounted] = useState(false);
  const [toastIn, setToastIn] = useState(false);
  const toastShownRef = useRef(false);
  const kid = pointOnRoute(walker.progress);
  const signalsFound = posts.filter((post) => walker.trailProgress >= post.progress - 0.018).length;
  const arrived = walker.trailProgress > 0.93;
  // Attention state: pulse the controls + the kid until the first move.
  const idleAttention = !reduced && walker.trailProgress < 0.001;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => {
      const rect = viewport.getBoundingClientRect();
      setScale(Math.min(rect.width / SCENE_WIDTH, rect.height / SCENE_HEIGHT));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    measure();
    return () => observer.disconnect();
  }, []);

  // Win toast: appear after the fireworks, hold ~3s, then slide back out.
  useEffect(() => {
    if (!arrived || toastShownRef.current) return;
    toastShownRef.current = true;
    const timers = [
      window.setTimeout(() => {
        setToastMounted(true);
        window.setTimeout(() => setToastIn(true), 40);
      }, 500),
      window.setTimeout(() => setToastIn(false), 6540),
      window.setTimeout(() => setToastMounted(false), 7120),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [arrived]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedRef.current = media.matches;
      setReduced(media.matches);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frameId = 0;
    let visible = true;
    let previous = performance.now();

    const paint = () => {
      const motion = motionRef.current;
      const speed = Math.abs(motion.velocity);
      const frame: MoonwalkerFrame = speed < 0.008
        ? "idle"
        : (["step-left", "passing", "step-right", "passing"] as MoonwalkerFrame[])[Math.floor(motion.progress / 0.028) % 4];
      motion.trailProgress = Math.max(motion.trailProgress, motion.progress);
      setWalker({ progress: motion.progress, trailProgress: motion.trailProgress, facing: motion.facing, frame });
    };
    const tick = (now: number) => {
      if (!visible) {
        frameId = 0;
        return;
      }
      frameId = requestAnimationFrame(tick);
      const delta = Math.min((now - previous) / 1000, 0.045);
      previous = now;
      const input = Array.from(inputRef.current).reduce((sum, direction) => sum + direction, 0);
      const target = reducedRef.current ? 0 : clamp(input, -1, 1) * MAX_VELOCITY;
      const response = input === 0 ? BRAKING : ACCELERATION;
      const motion = motionRef.current;
      motion.velocity += (target - motion.velocity) * Math.min(1, response * delta);
      if (Math.abs(motion.velocity) < 0.001 && input === 0) motion.velocity = 0;
      motion.progress = clamp(motion.progress + motion.velocity * delta, 0, 1);
      if ((motion.progress === 0 && motion.velocity < 0) || (motion.progress === 1 && motion.velocity > 0)) motion.velocity = 0;
      if (Math.abs(motion.velocity) > 0.004) motion.facing = motion.velocity < 0 ? -1 : 1;
      paint();
    };
    const stop = () => {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    };
    const start = () => {
      if (!visible || frameId) return;
      previous = performance.now();
      frameId = requestAnimationFrame(tick);
    };
    wakeLoopRef.current = start;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    }, { threshold: 0.16 });
    const directionFor = (key: string): Direction | null => {
      if (key === "ArrowLeft" || key.toLowerCase() === "a") return -1;
      if (key === "ArrowRight" || key.toLowerCase() === "d") return 1;
      return null;
    };
    const keyDown = (event: KeyboardEvent) => {
      const direction = directionFor(event.key);
      const rect = section.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.18;
      const target = event.target as HTMLElement | null;
      if (!direction || !inView || reducedRef.current || target?.matches("input, textarea, select")) return;
      event.preventDefault();
      inputRef.current.add(direction);
      start();
    };
    const keyUp = (event: KeyboardEvent) => {
      const direction = directionFor(event.key);
      if (direction) inputRef.current.delete(direction);
    };
    const clear = () => inputRef.current.clear();

    observer.observe(section);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clear);
    paint();
    start();
    return () => {
      stop();
      wakeLoopRef.current = () => {};
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clear);
    };
  }, []);

  const press = useCallback((direction: Direction) => {
    if (reducedRef.current) return;
    inputRef.current.add(direction);
    wakeLoopRef.current();
  }, []);
  const release = useCallback((direction: Direction) => inputRef.current.delete(direction), []);
  const nudge = useCallback((direction: Direction) => {
    if (reducedRef.current) return;
    const motion = motionRef.current;
    motion.progress = clamp(motion.progress + direction * 0.045, 0, 1);
    motion.trailProgress = Math.max(motion.trailProgress, motion.progress);
    motion.velocity = direction * 0.1;
    motion.facing = direction;
    setWalker({ progress: motion.progress, trailProgress: motion.trailProgress, facing: direction, frame: "passing" });
    wakeLoopRef.current();
  }, []);

  return (
    <section ref={sectionRef} id="process" data-snap-start tabIndex={0} aria-labelledby="ground-control-title" className="relative min-h-svh overflow-hidden border-t border-accent/15 bg-[#040309] outline-none max-md:min-h-[1240px]">
      <span id="contact" className="absolute top-0" aria-hidden />
      <GroundStars />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_90%_74%_at_50%_48%,transparent_28%,rgba(2,1,8,0.36)_78%,rgba(0,0,3,0.85)_100%)]" aria-hidden />
      <GroundCelebration active={arrived} />

      {toastMounted && (
        <div className={`gc-win-toast ${toastIn ? "is-in" : ""}`} role="status" aria-live="polite">
          <span className="gc-win-toast-text">
            <b>Congrats !!!</b>
            <em>You Have Saved The World 🌍</em>
          </span>
          <button
            type="button"
            className="gc-win-toast-close"
            aria-label="Dismiss"
            onClick={() => {
              setToastIn(false);
              window.setTimeout(() => setToastMounted(false), 580);
            }}
          >
            ✕
          </button>
        </div>
      )}

      <div ref={viewportRef} className="absolute inset-0 z-[2] overflow-hidden max-md:h-[100svh] max-md:bottom-auto">
        <div className="gc-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} aria-hidden>
            <defs>
              <linearGradient id="gc-moon-face" x1="8%" y1="14%" x2="76%" y2="100%">
                <stop offset="0" stopColor="#9b73ff" />
                <stop offset="0.3" stopColor="#5731af" />
                <stop offset="0.72" stopColor="#241059" />
                <stop offset="1" stopColor="#100727" />
              </linearGradient>
              <linearGradient id="gc-rim" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#d4c3ff" stopOpacity="0.9" />
                <stop offset="0.36" stopColor="#a879ff" stopOpacity="0.76" />
                <stop offset="1" stopColor="#5f34c6" stopOpacity="0.18" />
              </linearGradient>
              <radialGradient id="gc-planet" cx="32%" cy="26%" r="74%">
                <stop offset="0" stopColor="#aa8aff" stopOpacity="0.48" />
                <stop offset="0.52" stopColor="#32166f" stopOpacity="0.42" />
                <stop offset="1" stopColor="#05030f" stopOpacity="0.92" />
              </radialGradient>
              <filter id="gc-soft-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
              <clipPath id="gc-moon-clip"><path d="M -55 637 C 73 566, 204 564, 372 520 C 526 480, 657 533, 792 497 C 933 460, 1020 531, 1140 476 C 1272 416, 1381 458, 1655 486 L 1655 945 L -55 945 Z" /></clipPath>
            </defs>
            <circle cx="1288" cy="213" r="96" fill="url(#gc-planet)" opacity="0.88" />
            <circle cx="1255" cy="188" r="67" fill="rgba(163,128,255,0.12)" filter="url(#gc-soft-glow)" />
            <path d="M -50 610 C 115 542, 226 562, 376 493 C 508 433, 671 501, 802 438 C 922 381, 1014 488, 1160 420 C 1284 362, 1432 430, 1650 360 L 1650 650 L -50 650 Z" fill="#0a0620" opacity="0.88" />
            <path d="M -50 630 C 112 565, 220 579, 377 515 C 526 455, 664 535, 796 486 C 925 437, 1019 532, 1146 468 C 1278 402, 1415 470, 1650 425 L 1650 674 L -50 674 Z" fill="#17103d" opacity="0.96" />
            <path d="M -55 637 C 73 566, 204 564, 372 520 C 526 480, 657 533, 792 497 C 933 460, 1020 531, 1140 476 C 1272 416, 1381 458, 1655 486 L 1655 945 L -55 945 Z" fill="url(#gc-moon-face)" />
            <g clipPath="url(#gc-moon-clip)">
              <ellipse cx="235" cy="790" rx="242" ry="145" fill="rgba(192,159,255,0.12)" />
              <ellipse cx="943" cy="782" rx="465" ry="224" fill="rgba(12,4,48,0.42)" />
              <ellipse cx="1472" cy="638" rx="330" ry="215" fill="rgba(142,94,255,0.09)" />
              {[[170,716,35,10],[365,607,23,8],[470,811,52,17],[684,607,27,9],[870,758,56,16],[1190,700,35,10],[1345,577,28,8],[1484,717,56,17]].map(([cx, cy, rx, ry]) => (
                <g key={`${cx}-${cy}`}>
                  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="rgba(17,6,57,0.56)" />
                  <ellipse cx={cx - rx * 0.1} cy={cy - ry * 0.27} rx={rx * 0.72} ry={ry * 0.58} fill="rgba(54,26,119,0.53)" />
                </g>
              ))}
              <path d="M 110 790 L 126 759 L 139 782 L 156 745 L 173 794 M 1247 651 L 1263 622 L 1275 646 L 1295 610 L 1313 655" fill="none" stroke="rgba(23,8,67,0.9)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <path d="M -55 637 C 73 566, 204 564, 372 520 C 526 480, 657 533, 792 497 C 933 460, 1020 531, 1140 476 C 1272 416, 1381 458, 1655 486" fill="none" stroke="url(#gc-rim)" strokeWidth="4" />
            <path d={routeD} fill="none" stroke="rgba(213,192,255,0.4)" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 18" />
            {walker.trailProgress > 0.015 && <path d={routeTrail(walker.trailProgress)} fill="none" stroke="rgba(250,244,255,0.82)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 17" />}
          </svg>

          <div className="gc-desktop-info">
            {posts.map((post, index) => <ProcessPost key={howIWork[index].title} index={index} active={Math.abs(walker.progress - post.progress) < 0.075} visited={walker.trailProgress >= post.progress - 0.018} />)}
            <ContactFinish arrived={arrived} />
          </div>
          <div
            className={`gc-kid ${idleAttention ? "is-attention" : ""}`}
            data-progress={walker.progress.toFixed(3)}
            data-trail-progress={walker.trailProgress.toFixed(3)}
            data-frame={walker.frame}
            style={{ left: kid.x, top: kid.y, transform: `translate(-50%, -91%) rotate(${kid.rotation * 0.45}deg) scaleX(${walker.facing})` }}
          >
            {idleAttention && (
              <>
                <span className="gc-kid-ring" aria-hidden />
                <span className="gc-kid-hint" aria-hidden>
                  <span className="gc-kid-hint-label">Press</span>
                  <span className="gc-kid-hint-key">→</span>
                  <span className="gc-kid-hint-label">to move</span>
                </span>
              </>
            )}
            <MoonwalkerKid frame={walker.frame} className="h-full w-full" label="Astronaut kid walking on the moon" />
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute left-6 top-28 z-20 max-w-xl sm:left-10 sm:top-32 lg:left-14 lg:top-36">
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-accent sm:text-sm"><span className="h-px w-8 bg-accent" />GROUND CONTROL</p>
        <h2 id="ground-control-title" className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.055em] text-foreground sm:text-5xl lg:text-6xl">Let&apos;s build yours.</h2>
        <p className="mt-4 max-w-md text-base leading-7 text-muted sm:text-lg">From first step to launch — I&apos;m with you.</p>
      </div>

      <div className={`gc-control-dock absolute bottom-6 left-7 z-30 max-md:bottom-auto max-md:left-1/2 max-md:top-[calc(100svh-5.25rem)] max-md:-translate-x-1/2 ${idleAttention ? "is-attention" : ""}`} aria-label="Moon walk controls">
        <div className="gc-control-actions">
          <div className="flex items-center gap-2">
            <button type="button" disabled={reduced} className="gc-walk-button" aria-label="Walk left" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); press(-1); }} onPointerUp={() => release(-1)} onPointerCancel={() => release(-1)} onPointerLeave={() => release(-1)} onClick={() => nudge(-1)}><span aria-hidden>←</span></button>
            <button type="button" disabled={reduced} className="gc-walk-button" aria-label="Walk right" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); press(1); }} onPointerUp={() => release(1)} onPointerCancel={() => release(1)} onPointerLeave={() => release(1)} onClick={() => nudge(1)}><span aria-hidden>→</span></button>
          </div>
          <span className="gc-control-caption">
            <b>{reduced ? "STATIC MAP" : "WALK THE MOON"}</b>
            {!reduced && <span className="gc-key-row" aria-hidden><i>←</i><i>→</i><em>or</em><i>A</i><i>D</i></span>}
            <small>{reduced ? "ALL CARDS VISIBLE" : "MOVE TO UNLOCK CARDS"}</small>
          </span>
        </div>
        <p className="sr-only" aria-live="polite">{signalsFound} of 4 signals found.</p>
      </div>

      <div className="gc-signal-panel absolute bottom-6 right-7 z-30 max-md:bottom-auto max-md:right-4 max-md:top-[calc(100svh-9.75rem)]" aria-label={`${signalsFound} of 4 signals found`}>
        <span>SIGNALS</span>
        <strong>{signalsFound}<i>/4</i></strong>
        <span className="gc-signal-pips" aria-hidden>{posts.map((post) => <i key={post.progress} className={walker.trailProgress >= post.progress - 0.018 ? "is-found" : ""} />)}</span>
      </div>

      <div className="relative z-30 mx-5 hidden pt-[100svh] pb-12 max-md:block">
        <div className="rounded-2xl border border-accent/20 bg-background/75 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">HOW I WORK</p>
          <div className="mt-4 space-y-3">{howIWork.map((point, index) => <article key={point.title} className="rounded-xl border border-accent/20 bg-surface/85 p-4"><p className="text-sm font-semibold text-foreground"><span className="mr-1.5 text-accent">{String(index + 1).padStart(2, "0")} ·</span>{point.title}</p><p className="mt-1.5 text-sm leading-5 text-muted">{point.detail}</p></article>)}</div>
        </div>
        <div className="mt-4 rounded-2xl border border-accent/35 bg-surface/90 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">CONTACT</p><h3 className="mt-2 text-lg font-semibold text-foreground">Let&apos;s build something great.</h3>
          <a href={`mailto:${identity.email}`} className="gc-contact-link mt-3"><span className="gc-contact-icon" aria-hidden><MailIcon /></span>{identity.email}</a>
          <a {...contactLink(identity.github)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><GithubIcon /></span>GitHub</a>
          <a {...contactLink(identity.linkedin)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><LinkedInIcon /></span>LinkedIn</a>
          <a {...contactLink(identity.calendar)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><CalendarIcon /></span>Book a call</a>
        </div>
      </div>
    </section>
  );
}
