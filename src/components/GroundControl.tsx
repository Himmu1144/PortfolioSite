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

/* Mobile side-scroller world: the kid stays centered at KID_X while parallax
   layers translate by progress * TRAVEL * rate. All coords live in the
   390x570 viewBox; the ground line sits at GROUND_Y. */
const TRAVEL = 1400;
const KID_X = 195;
const GROUND_Y = 431;

const runnerFragments = [
  { p: 0.05, y: 368 }, { p: 0.085, y: 386 }, { p: 0.16, y: 354 }, { p: 0.2, y: 378 },
  { p: 0.25, y: 392 }, { p: 0.35, y: 360 }, { p: 0.4, y: 382 }, { p: 0.46, y: 370 },
  { p: 0.57, y: 392 }, { p: 0.62, y: 358 }, { p: 0.67, y: 374 }, { p: 0.78, y: 386 },
  { p: 0.84, y: 362 }, { p: 0.895, y: 378 },
] as const;

const runnerStars = Array.from({ length: 26 }, (_, index) => ({
  x: (index * 227) % 620,
  y: 150 + ((index * 131) % 230),
  r: 0.7 + ((index * 7) % 10) / 8,
  opacity: 0.35 + ((index * 17) % 55) / 100,
  twinkle: index % 3 === 0,
}));

const runnerDebris = [
  { x: 140, y: 556, s: 1.15 }, { x: 470, y: 566, s: 0.8 }, { x: 800, y: 552, s: 1.3 },
  { x: 1140, y: 568, s: 0.9 }, { x: 1490, y: 556, s: 1.2 }, { x: 1840, y: 566, s: 0.85 },
  { x: 2140, y: 553, s: 1.05 },
] as const;

const runnerFloaters = [
  { x: 360, y: 468, s: 0.7, d: "0s" }, { x: 1160, y: 452, s: 0.55, d: "1.3s" }, { x: 1960, y: 462, s: 0.8, d: "0.6s" },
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
const XIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden>
    <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.22-6.82-5.96 6.82H1.68l7.73-8.84L1.25 2.25H8.07l4.71 6.23zm-1.16 17.52h1.83L7.01 4.13H5.04z" />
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
        {arrived && <p className="gc-arrival-message">Happy to answer anything, even if you&apos;re just exploring. Just send a hi.</p>}
        <a href={`mailto:${identity.email}`} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><MailIcon /></span>{identity.email}</a>
        <a {...contactLink(identity.github)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><GithubIcon /></span>GitHub</a>
        <a {...contactLink(identity.twitter)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><XIcon /></span>X / Twitter</a>
        <a {...contactLink(identity.linkedin)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><LinkedInIcon /></span>LinkedIn</a>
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

function MobileMoonRunner({
  walker,
  signalsFound,
  arrived,
  reduced,
  onPress,
  onRelease,
  onNudge,
  onComplete,
}: {
  walker: Walker;
  signalsFound: number;
  arrived: boolean;
  reduced: boolean;
  onPress: (direction: Direction) => void;
  onRelease: (direction: Direction) => void;
  onNudge: (direction: Direction) => void;
  onComplete: () => void;
}) {
  // Reduced motion renders a static scene with everything unlocked and the
  // contact card shown, since the walk loop is disabled entirely.
  const progress = reduced ? 0 : walker.progress;
  const trail = reduced ? 1 : walker.trailProgress;
  const trailWorldX = KID_X + trail * TRAVEL;
  const collected = runnerFragments.filter((fragment) => trail >= fragment.p - 0.004).length;
  const shownSignals = reduced ? posts.length : signalsFound;
  const walking = !reduced && !arrived && walker.frame !== "idle";
  const showContact = arrived || reduced;
  const started = reduced || trail > 0.015;
  const activeIndex = showContact ? -1 : posts.findIndex((post) => Math.abs(post.progress - progress) < 0.07 && trail >= post.progress - 0.018);
  const transmission = activeIndex >= 0 ? howIWork[activeIndex] : null;

  const [flash, setFlash] = useState(false);
  const prevSignalsRef = useRef(signalsFound);
  useEffect(() => {
    const previous = prevSignalsRef.current;
    prevSignalsRef.current = signalsFound;
    if (reduced || signalsFound <= previous) return;
    if ("vibrate" in navigator) navigator.vibrate([16, 34, 24]);
    setFlash(true);
    const timer = window.setTimeout(() => setFlash(false), 620);
    return () => window.clearTimeout(timer);
  }, [signalsFound, reduced]);

  const prevCollectedRef = useRef(collected);
  useEffect(() => {
    const previous = prevCollectedRef.current;
    prevCollectedRef.current = collected;
    if (!reduced && collected > previous && "vibrate" in navigator) navigator.vibrate(9);
  }, [collected, reduced]);

  const arrivalBuzzRef = useRef(false);
  useEffect(() => {
    if (!arrived || reduced || arrivalBuzzRef.current) return;
    arrivalBuzzRef.current = true;
    if ("vibrate" in navigator) navigator.vibrate([24, 50, 34, 50, 70]);
  }, [arrived, reduced]);

  return (
    <div className="mobile-moon-runner absolute inset-0 z-10 overflow-hidden md:hidden">
      <div className="mobile-runner-hud" aria-label={`${shownSignals} of 4 signals found, ${collected} of ${runnerFragments.length} fragments collected`}>
        <div className="mobile-runner-signals">
          <span>SIGNALS</span>
          <strong>{String(shownSignals).padStart(2, "0")}<em>/04</em></strong>
          <span className="mobile-runner-pips" aria-hidden>{posts.map((post) => <i key={post.progress} className={trail >= post.progress - 0.018 ? "is-found" : ""} />)}</span>
        </div>
        <div className="mobile-runner-frags">
          <i aria-hidden>✦</i>
          <strong>{String(collected).padStart(2, "0")}<em>/{runnerFragments.length}</em></strong>
        </div>
      </div>

      <div className="mobile-runner-underlay" aria-hidden />
      <svg className="mobile-runner-world" viewBox="0 0 390 570" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          <linearGradient id="mr-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8f66ea" />
            <stop offset="0.07" stopColor="#54309c" />
            <stop offset="0.24" stopColor="#241056" />
            <stop offset="0.5" stopColor="#0d051f" />
            <stop offset="1" stopColor="#05020e" />
          </linearGradient>
          <radialGradient id="mr-planet" cx="30%" cy="25%" r="75%">
            <stop stopColor="#d2c0ff" stopOpacity="0.72" />
            <stop offset="0.52" stopColor="#7652d2" stopOpacity="0.32" />
            <stop offset="1" stopColor="#100626" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mr-planet2" cx="34%" cy="30%" r="72%">
            <stop stopColor="#b8d4ff" stopOpacity="0.6" />
            <stop offset="0.55" stopColor="#5a6fd8" stopOpacity="0.28" />
            <stop offset="1" stopColor="#0c0a26" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mr-beam" x1="0" y1="1" x2="0" y2="0">
            <stop stopColor="#c89cff" stopOpacity="0.5" />
            <stop offset="1" stopColor="#c89cff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mr-flag" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#a77aff" />
            <stop offset="1" stopColor="#6a3fd6" />
          </linearGradient>
          <linearGradient id="mr-trail" gradientUnits="userSpaceOnUse" x1={trailWorldX - 320} y1="0" x2={trailWorldX} y2="0">
            <stop stopColor="#b48cff" stopOpacity="0" />
            <stop offset="1" stopColor="#e0ccff" stopOpacity="0.9" />
          </linearGradient>
          <filter id="mr-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6" /></filter>
        </defs>

        {/* stars: slowest layer */}
        <g transform={`translate(${(-progress * TRAVEL * 0.15).toFixed(1)} 0)`}>
          {runnerStars.map((star, index) => (
            <circle
              key={index}
              className={star.twinkle ? "mobile-runner-star" : undefined}
              style={star.twinkle ? ({ "--tw-delay": `${(index % 7) * 0.4}s` } as CSSProperties) : undefined}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="#d9ccf5"
              opacity={star.opacity}
            />
          ))}
        </g>

        {/* distant planets */}
        <g transform={`translate(${(-progress * TRAVEL * 0.3).toFixed(1)} 0)`}>
          <circle cx="330" cy="205" r="74" fill="url(#mr-planet)" />
          <circle cx="330" cy="205" r="36" fill="#281058" opacity="0.5" />
          <circle cx="312" cy="190" r="11" fill="rgba(217,202,255,0.13)" />
          <circle cx="760" cy="176" r="30" fill="url(#mr-planet2)" />
          <ellipse cx="760" cy="176" rx="48" ry="10" fill="none" stroke="rgba(190,160,255,0.38)" strokeWidth="2" transform="rotate(-14 760 176)" />
        </g>

        {/* far hills */}
        <g transform={`translate(${(-progress * TRAVEL * 0.6).toFixed(1)} 0)`}>
          <path d="M -30 372 C 130 340 260 360 400 346 C 540 332 660 356 800 344 C 940 332 1060 354 1300 340 L 1300 575 L -30 575 Z" fill="#140b31" opacity="0.6" />
          <path d="M -30 394 C 110 362 230 380 360 366 C 490 352 600 376 730 364 C 860 352 960 374 1090 360 C 1200 350 1280 366 1300 364 L 1300 575 L -30 575 Z" fill="#0b0620" opacity="0.95" />
        </g>

        {/* main terrain: the world the kid walks through */}
        <g transform={`translate(${(-progress * TRAVEL).toFixed(1)} 0)`}>
          <path d="M -40 414 C 120 402 260 418 420 408 C 580 398 720 416 880 406 C 1040 396 1180 414 1340 404 C 1500 394 1650 412 1850 402 L 1850 760 L -40 760 Z" fill="#0a051d" opacity="0.9" />
          <path d="M -40 434 C 80 427 180 425 300 431 C 420 437 520 426 640 430 C 760 434 860 425 980 429 C 1100 433 1200 437 1320 429 C 1440 423 1540 433 1650 430 C 1730 428 1800 432 1850 430 L 1850 760 L -40 760 Z" fill="url(#mr-ground)" />
          <path d="M -40 434 C 80 427 180 425 300 431 C 420 437 520 426 640 430 C 760 434 860 425 980 429 C 1100 433 1200 437 1320 429 C 1440 423 1540 433 1650 430 C 1730 428 1800 432 1850 430" fill="none" stroke="rgba(216,196,255,0.55)" strokeWidth="1.5" />
          <path d="M -20 450 L 1840 450" stroke="rgba(239,229,255,0.16)" strokeWidth="1.2" strokeDasharray="2 12" />
          {([[120, 486, 26, 8], [340, 516, 34, 10], [560, 478, 16, 5], [820, 502, 30, 9], [1060, 530, 40, 12], [1290, 484, 20, 6], [1500, 512, 28, 8], [1720, 488, 22, 7]] as const).map(([cx, cy, rx, ry]) => (
            <g key={`${cx}-${cy}`}>
              <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="rgba(15,6,40,0.6)" />
              <ellipse cx={cx - rx * 0.12} cy={cy - ry * 0.3} rx={rx * 0.7} ry={ry * 0.55} fill="rgba(84,48,156,0.32)" />
            </g>
          ))}
          {!reduced && trail > 0.008 && (
            <>
              <path d={`M ${KID_X} 447 L ${trailWorldX.toFixed(1)} 447`} stroke="url(#mr-trail)" strokeWidth="6" strokeLinecap="round" opacity="0.35" filter="url(#mr-glow)" />
              <path d={`M ${KID_X} 447 L ${trailWorldX.toFixed(1)} 447`} stroke="url(#mr-trail)" strokeWidth="2" strokeLinecap="round" />
            </>
          )}
          {runnerFragments.map((fragment, index) => (
            <g key={fragment.p} className={`mobile-runner-frag ${trail >= fragment.p - 0.004 ? "is-collected" : ""}`} transform={`translate(${(KID_X + fragment.p * TRAVEL).toFixed(1)} ${fragment.y})`}>
              <g className="mobile-runner-frag-inner" style={{ "--frag-delay": `${(index % 5) * 0.42}s` } as CSSProperties}>
                <circle r="9" fill="rgba(190,150,255,0.3)" filter="url(#mr-glow)" />
                <path d="M 0 -6.5 L 1.8 -1.8 L 6.5 0 L 1.8 1.8 L 0 6.5 L -1.8 1.8 L -6.5 0 L -1.8 -1.8 Z" fill="#efe8ff" />
              </g>
            </g>
          ))}
          {posts.map((post, index) => {
            const found = trail >= post.progress - 0.018;
            const near = !reduced && Math.abs(post.progress - progress) < 0.07;
            return (
              <g key={post.progress} className={`mobile-runner-beacon ${found ? "is-found" : ""} ${near ? "is-near" : ""}`} transform={`translate(${(KID_X + post.progress * TRAVEL).toFixed(1)} ${GROUND_Y})`}>
                {found && <rect className="mobile-runner-beam" x="-16" y="-186" width="32" height="150" fill="url(#mr-beam)" />}
                <circle cy="-52" r={found ? 26 : 18} fill="rgba(151,112,255,0.22)" filter="url(#mr-glow)" />
                <path d="M -10 3 L 10 3 L 6 -5 L -6 -5 Z" fill="#1b0b3f" stroke="rgba(167,130,255,0.5)" strokeWidth="1" />
                <line y1="-5" y2="-46" stroke={found ? "#e5d8ff" : "#7150b7"} strokeWidth="2.4" />
                <circle cy="-52" r="7" fill={found ? "#efe8ff" : "#9b73ff"} />
                <circle cy="-52" r="3" fill={found ? "#a77aff" : "#351071"} />
                <text y="-70" textAnchor="middle">{String(index + 1).padStart(2, "0")}</text>
              </g>
            );
          })}
          {/* offset past the walk end so the flag stays visible beside the kid on arrival */}
          <g className={`mobile-runner-finish ${arrived ? "is-arrived" : ""}`} transform={`translate(${KID_X + TRAVEL + 85} ${GROUND_Y})`}>
            <circle cy="-58" r="40" fill="rgba(171,128,255,0.2)" filter="url(#mr-glow)" />
            <line y1="4" y2="-96" stroke="#cbb2ff" strokeWidth="3" />
            <path d="M 1 -96 L 54 -83 L 1 -70 Z" fill="url(#mr-flag)" stroke="rgba(236,226,255,0.8)" strokeWidth="1.2" />
            <path d="M -12 6 L 12 6" stroke="#8e62ed" strokeWidth="3" strokeLinecap="round" />
            <text y="-108" textAnchor="middle">CONTACT</text>
          </g>
        </g>

        {/* moon dust kicked up behind the kid's feet */}
        {walking && (
          <g className="mobile-runner-dust" transform={`translate(${KID_X} 427)`} style={{ "--mr-dir": walker.facing } as CSSProperties}>
            <circle cx="-6" r="3.2" fill="rgba(203,180,255,0.55)" />
            <circle cx="2" cy="1" r="4" fill="rgba(203,180,255,0.4)" />
            <circle cx="8" cy="-1" r="2.6" fill="rgba(203,180,255,0.5)" />
            <circle cx="-11" cy="1" r="2.2" fill="rgba(203,180,255,0.45)" />
          </g>
        )}

        {/* the kid, always centered — the world moves, not the character */}
        <g className="mobile-runner-kid-rig" transform={`translate(${KID_X} ${GROUND_Y})`}>
          <ellipse cy="7" rx="38" ry="8" fill="rgba(8,3,20,0.55)" />
          <g style={{ transform: `scaleX(${walker.facing})` }}>
            <svg x="-69" y="-154" width="138" height="164" overflow="visible">
              <MoonwalkerKid frame={reduced ? "idle" : walker.frame} className="h-full w-full" label="Astronaut walking on the moon" />
            </svg>
          </g>
        </g>

        {/* foreground debris: fastest layer, passes in front of the kid */}
        <g transform={`translate(${(-progress * TRAVEL * 1.3).toFixed(1)} 0)`}>
          {runnerDebris.map((rock) => (
            <g key={rock.x} transform={`translate(${rock.x} ${rock.y}) scale(${rock.s})`}>
              <path d="M -26 12 Q -32 -6 -12 -11 Q 8 -16 21 -4 Q 30 6 22 12 Z" fill="#070313" stroke="rgba(122,82,220,0.28)" strokeWidth="1.2" />
            </g>
          ))}
          {runnerFloaters.map((rock) => (
            <g key={rock.x} transform={`translate(${rock.x} ${rock.y}) scale(${rock.s})`}>
              <g className="mobile-runner-floater" style={{ "--float-delay": rock.d } as CSSProperties}>
                <path d="M -11 4 L -5 -7 L 7 -9 L 13 0 L 8 8 L -4 9 Z" fill="#150a33" stroke="rgba(150,113,255,0.35)" strokeWidth="1" />
              </g>
            </g>
          ))}
        </g>
      </svg>

      {transmission && (
        <div className="mobile-runner-holo" key={activeIndex} role="status">
          <p>TRANSMISSION {String(activeIndex + 1).padStart(2, "0")} · SIGNAL LOCKED</p>
          <h3>{transmission.title}</h3>
          <span>{transmission.detail}</span>
        </div>
      )}

      {!started && !showContact && (
        <div className="mobile-runner-brief" aria-hidden>
          <p>MOON RUNNER</p>
          <span>Hold <b>→</b> to walk. Find the four signals.</span>
        </div>
      )}

      <div className={`mobile-runner-flash ${flash ? "is-on" : ""}`} aria-hidden />
      {arrived && !reduced && <div className="mobile-runner-flare" aria-hidden />}

      {showContact && (
        <div className="mobile-runner-contact">
          <p>MISSION COMPLETE · CONTACT OPEN</p>
          <h3>Let&apos;s build yours.</h3>
          <a className="mobile-runner-contact-cta" href={`mailto:${identity.email}`}>Start a mission ↗</a>
          <div className="mobile-runner-contact-links">
            <a {...contactLink(identity.github)} aria-label="GitHub"><GithubIcon /></a>
            <a {...contactLink(identity.twitter)} aria-label="X (Twitter)"><XIcon /></a>
            <a {...contactLink(identity.linkedin)} aria-label="LinkedIn"><LinkedInIcon /></a>
          </div>
        </div>
      )}

      {!reduced && (
        <div className="mobile-runner-controls" aria-label="Moon runner controls">
          <button
            type="button"
            aria-label="Walk left"
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); onPress(-1); }}
            onPointerUp={() => onRelease(-1)}
            onPointerCancel={() => onRelease(-1)}
            onPointerLeave={() => onRelease(-1)}
            onClick={() => onNudge(-1)}
          >←</button>
          <div className="mobile-runner-controls-mid">
            {!arrived && <button type="button" className="mobile-runner-skip" onClick={onComplete}>Skip to contact</button>}
          </div>
          <button
            type="button"
            className={started ? undefined : "is-cue"}
            aria-label="Walk right"
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); onPress(1); }}
            onPointerUp={() => onRelease(1)}
            onPointerCancel={() => onRelease(1)}
            onPointerLeave={() => onRelease(1)}
            onClick={() => onNudge(1)}
          >→</button>
        </div>
      )}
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
  const scrubMobile = useCallback((progress: number) => {
    if (reducedRef.current) return;
    const motion = motionRef.current;
    const next = clamp(progress, 0, 1);
    motion.progress = next;
    motion.trailProgress = Math.max(motion.trailProgress, next);
    motion.velocity = 0;
    motion.facing = next < walker.progress ? -1 : 1;
    const frame: MoonwalkerFrame = Math.abs(next - walker.progress) > 0.008 ? "passing" : "idle";
    setWalker({ progress: next, trailProgress: motion.trailProgress, facing: motion.facing, frame });
    wakeLoopRef.current();
  }, [walker.progress]);
  const completeMobileMission = useCallback(() => scrubMobile(1), [scrubMobile]);

  return (
    <section ref={sectionRef} id="process" data-snap-start tabIndex={0} aria-labelledby="ground-control-title" className="relative min-h-svh overflow-hidden border-t border-accent/15 bg-[#040309] outline-none">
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

      <div ref={viewportRef} className="absolute inset-0 z-[2] hidden overflow-hidden md:block">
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

      <MobileMoonRunner
        walker={walker}
        signalsFound={signalsFound}
        arrived={arrived}
        reduced={reduced}
        onPress={press}
        onRelease={release}
        onNudge={nudge}
        onComplete={completeMobileMission}
      />

      <div className="pointer-events-none absolute left-6 top-28 z-20 max-w-xl sm:left-10 sm:top-32 lg:left-14 lg:top-36">
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-accent sm:text-sm"><span className="h-px w-8 bg-accent" />GROUND CONTROL</p>
        <h2 id="ground-control-title" className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.055em] text-foreground sm:text-5xl lg:text-6xl">Let&apos;s build yours.</h2>
        <p className="mt-4 max-w-md text-base leading-7 text-muted sm:text-lg">From first step to launch — I&apos;m with you.</p>
      </div>

      <div className={`gc-control-dock absolute bottom-6 left-7 z-30 hidden md:flex ${idleAttention ? "is-attention" : ""}`} aria-label="Moon walk controls">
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

      <div className="gc-signal-panel absolute bottom-6 right-7 z-30 hidden md:flex" aria-label={`${signalsFound} of 4 signals found`}>
        <span>SIGNALS</span>
        <strong>{signalsFound}<i>/4</i></strong>
        <span className="gc-signal-pips" aria-hidden>{posts.map((post) => <i key={post.progress} className={walker.trailProgress >= post.progress - 0.018 ? "is-found" : ""} />)}</span>
      </div>

      <div className="relative z-30 mx-5 hidden pt-[100svh] pb-12">
        <div className="rounded-2xl border border-accent/20 bg-background/75 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">HOW I WORK</p>
          <div className="mt-4 space-y-3">{howIWork.map((point, index) => <article key={point.title} className="rounded-xl border border-accent/20 bg-surface/85 p-4"><p className="text-sm font-semibold text-foreground"><span className="mr-1.5 text-accent">{String(index + 1).padStart(2, "0")} ·</span>{point.title}</p><p className="mt-1.5 text-sm leading-5 text-muted">{point.detail}</p></article>)}</div>
        </div>
        <div className="mt-4 rounded-2xl border border-accent/35 bg-surface/90 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">CONTACT</p><h3 className="mt-2 text-lg font-semibold text-foreground">Let&apos;s build something great.</h3>
          <a href={`mailto:${identity.email}`} className="gc-contact-link mt-3"><span className="gc-contact-icon" aria-hidden><MailIcon /></span>{identity.email}</a>
          <a {...contactLink(identity.github)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><GithubIcon /></span>GitHub</a>
          <a {...contactLink(identity.twitter)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><XIcon /></span>X / Twitter</a>
          <a {...contactLink(identity.linkedin)} className="gc-contact-link"><span className="gc-contact-icon" aria-hidden><LinkedInIcon /></span>LinkedIn</a>
        </div>
      </div>
    </section>
  );
}
