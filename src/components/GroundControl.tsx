"use client";

import { memo, useEffect, useRef, useState } from "react";
import MoonwalkerKid, { type MoonwalkerFrame } from "@/components/MoonwalkerKid";
import { howIWork, identity } from "@/content";

const MIN_WORLD_WIDTH = 900;
const WORLD_SCALE = 1.1;
const START_FRACTION = 0.12;
const END_FRACTION = 0.88;
const MAX_SPEED = 278;
const MOVE_RESPONSE = 9.5;
const STOP_RESPONSE = 13;

type SceneSize = { width: number; height: number };
type Motion = { distance: number; velocity: number; facing: -1 | 1 };

const postLayout = [
  { x: 0.27, card: "upper-right" },
  { x: 0.43, card: "lower-left" },
  { x: 0.59, card: "upper-left" },
  { x: 0.74, card: "lower-left" },
] as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function worldWidthFor(viewportWidth: number) {
  if (viewportWidth < 768) return Math.max(420, viewportWidth * 1.08);
  return Math.max(MIN_WORLD_WIDTH, viewportWidth * WORLD_SCALE);
}

/** The upper limb of the moon, in section pixels. */
function terrainYAt(worldX: number, width: number, height: number) {
  const t = clamp(worldX / width, 0, 1);
  const broadArc = -height * 0.125 * Math.sin(Math.PI * t);
  const softUndulation = height * 0.021 * Math.sin(t * Math.PI * 5.1 + 0.45);
  const detail = height * 0.009 * Math.sin(t * Math.PI * 12.5);
  return height * 0.68 + broadArc + softUndulation + detail;
}

function terrainSlopeAt(worldX: number, width: number, height: number) {
  const sample = 2;
  return (
    (terrainYAt(worldX + sample, width, height) -
      terrainYAt(worldX - sample, width, height)) /
    (sample * 2)
  );
}

function terrainPath(width: number, height: number) {
  const points = Array.from({ length: 61 }, (_, index) => {
    const x = (index / 60) * width;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${terrainYAt(x, width, height).toFixed(1)}`;
  });
  return `${points.join(" ")} L${width} ${height + 90} L0 ${height + 90} Z`;
}

function terrainRimPath(width: number, height: number) {
  return Array.from({ length: 61 }, (_, index) => {
    const x = (index / 60) * width;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${terrainYAt(x, width, height).toFixed(1)}`;
  }).join(" ");
}

function walkingPath(start: number, end: number, width: number, height: number, travelled = end) {
  const finalX = clamp(travelled, start, end);
  const points = Array.from({ length: 25 }, (_, index) => {
    const progress = index / 24;
    const x = start + (finalX - start) * progress;
    const drift = Math.sin(progress * Math.PI * 6.1 + 0.3) * 20 + Math.sin(progress * Math.PI * 3.1) * 11;
    const y = terrainYAt(x, width, height) + 18 + drift;
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return points.join(" ");
}

/** Reuses the site's star-field behaviour: cursor repel radius 90, force 2.4, decay .92. */
function GroundStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: 148 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      offsetX: 0,
      offsetY: 0,
      radius: 0.35 + Math.random() * 0.95,
      phase: Math.random() * Math.PI * 2,
      speed: 0.18 + Math.random() * 0.55,
      violet: Math.random() < 0.29,
    }));

    let mouseX = -9999;
    let mouseY = -9999;
    const onMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = event.clientX - rect.left;
      mouseY = event.clientY - rect.top;
    };
    window.addEventListener("mousemove", onMove, { passive: true });

    let visible = true;
    let rafId = 0;
    type Shot = { x: number; y: number; vx: number; vy: number; age: number; life: number };
    let shots: Shot[] = [];
    let nextShot = performance.now() + 2800 + Math.random() * 3800;
    let previous = performance.now();
    const draw = (now: number) => {
      if (!visible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, width, height);
      const time = now / 1000;
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;

      for (const star of stars) {
        const x = star.x * width;
        const y = star.y * height;
        const dx = x + star.offsetX - mouseX;
        const dy = y + star.offsetY - mouseY;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < 90 * 90 && distanceSq > 0.01) {
          const distance = Math.sqrt(distanceSq);
          const force = ((90 - distance) / 90) * 2.4;
          star.offsetX += (dx / distance) * force;
          star.offsetY += (dy / distance) * force;
        }
        star.offsetX *= 0.92;
        star.offsetY *= 0.92;
        const twinkle = reduced
          ? 0.66
          : 0.5 + 0.34 * Math.sin(time * star.speed + star.phase);
        ctx.beginPath();
        ctx.arc(
          x + star.offsetX,
          y + star.offsetY,
          star.radius * (0.8 + twinkle * 0.26),
          0,
          Math.PI * 2,
        );
        ctx.fillStyle = star.violet
          ? `rgba(162,130,255,${0.13 + twinkle * 0.34})`
          : `rgba(246,244,255,${0.12 + twinkle * 0.32})`;
        ctx.fill();
      }

      if (!reduced) {
        if (now > nextShot && shots.length === 0) {
          const fromLeft = Math.random() < 0.5;
          shots.push({
            x: fromLeft ? width * 0.09 : width * 0.91,
            y: height * (0.06 + Math.random() * 0.2),
            vx: (fromLeft ? 1 : -1) * (330 + Math.random() * 130),
            vy: 125 + Math.random() * 75,
            age: 0,
            life: 1.08,
          });
          nextShot = now + 6500 + Math.random() * 6200;
        }
        for (const shot of shots) {
          shot.age += delta;
          shot.x += shot.vx * delta;
          shot.y += shot.vy * delta;
          const fade = Math.max(0, 1 - shot.age / shot.life);
          const tailX = shot.x - shot.vx * 0.055;
          const tailY = shot.y - shot.vy * 0.055;
          const gradient = ctx.createLinearGradient(shot.x, shot.y, tailX, tailY);
          gradient.addColorStop(0, `rgba(250,248,255,${0.92 * fade})`);
          gradient.addColorStop(1, "rgba(151,112,255,0)");
          ctx.strokeStyle = gradient;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shot.x, shot.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(shot.x, shot.y, 1.8 * fade + 0.35, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${fade})`;
          ctx.fill();
        }
        shots = shots.filter((shot) => shot.age < shot.life);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !rafId) rafId = requestAnimationFrame(draw);
    });
    observer.observe(canvas);
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />;
}

const MoonTerrain = memo(function MoonTerrain({ size }: { size: SceneSize }) {
  const width = worldWidthFor(size.width);
  const surface = terrainPath(width, size.height);
  const rim = terrainRimPath(width, size.height);

  const craters = [
    [0.06, 0.75, 30, 9],
    [0.16, 0.83, 53, 16],
    [0.25, 0.59, 20, 6],
    [0.36, 0.78, 34, 10],
    [0.47, 0.65, 26, 8],
    [0.58, 0.78, 56, 16],
    [0.69, 0.59, 19, 6],
    [0.78, 0.71, 40, 13],
    [0.9, 0.82, 28, 9],
  ] as const;

  return (
    <svg
      className="h-full overflow-visible"
      width={width}
      height={size.height}
      viewBox={`0 0 ${width} ${size.height}`}
      aria-hidden
    >
      <defs>
        <radialGradient id="gc-moon-body" cx="37%" cy="23%" r="88%">
          <stop offset="0%" stopColor="#a77dff" />
          <stop offset="31%" stopColor="#6841ca" />
          <stop offset="68%" stopColor="#26115d" />
          <stop offset="100%" stopColor="#0d0822" />
        </radialGradient>
        <radialGradient id="gc-moon-limb" cx="35%" cy="26%" r="83%">
          <stop offset="55%" stopColor="rgba(0,0,0,0)" />
          <stop offset="82%" stopColor="rgba(8,3,27,0.35)" />
          <stop offset="100%" stopColor="rgba(2,1,11,0.88)" />
        </radialGradient>
        <linearGradient id="gc-moon-rim" x1="5%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="rgba(210,190,255,0.88)" />
          <stop offset="34%" stopColor="rgba(154,109,255,0.72)" />
          <stop offset="80%" stopColor="rgba(83,39,190,0.14)" />
          <stop offset="100%" stopColor="rgba(14,7,43,0)" />
        </linearGradient>
        <filter id="gc-rim-glow" x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id="gc-moon-clip"><path d={surface} /></clipPath>
      </defs>

      <path d={surface} fill="url(#gc-moon-body)" />
      <g clipPath="url(#gc-moon-clip)">
        <ellipse cx={width * 0.2} cy={size.height * 0.9} rx={width * 0.35} ry={size.height * 0.32} fill="rgba(164,122,255,0.15)" />
        <ellipse cx={width * 0.74} cy={size.height * 0.76} rx={width * 0.43} ry={size.height * 0.4} fill="rgba(25,8,68,0.35)" />
        {craters.map(([x, y, rx, ry], index) => (
          <g key={index} transform={`translate(${width * x} ${size.height * y})`}>
            <ellipse rx={rx} ry={ry} fill="rgba(10,4,34,0.52)" />
            <ellipse cx={-rx * 0.1} cy={-ry * 0.24} rx={rx * 0.76} ry={ry * 0.62} fill="rgba(28,12,77,0.58)" />
            <path d={`M${-rx * 0.8} ${-ry * 0.1} Q0 ${-ry * 0.72} ${rx * 0.72} ${-ry * 0.22}`} fill="none" stroke="rgba(179,143,255,0.17)" strokeWidth="1.2" />
          </g>
        ))}
        {[0.18, 0.42, 0.67, 0.84].map((x, index) => (
          <g key={x} transform={`translate(${width * x} ${size.height * (0.74 - (index % 2) * 0.08)})`}>
            <path d="M-13 8 L-8 -8 L-2 2 L3 -13 L9 7" fill="#11072d" stroke="rgba(131,91,229,0.46)" strokeWidth="1.1" strokeLinejoin="round" />
          </g>
        ))}
      </g>
      <path d={surface} fill="url(#gc-moon-limb)" />
      <path d={rim} fill="none" stroke="url(#gc-moon-rim)" strokeWidth="2" filter="url(#gc-rim-glow)" />
      <path d={rim} fill="none" stroke="rgba(220,204,255,0.23)" strokeWidth="0.7" />
    </svg>
  );
});

function ProcessPost({
  index,
  x,
  terrainY,
  cardSide,
  active,
}: {
  index: number;
  x: number;
  terrainY: number;
  cardSide: (typeof postLayout)[number]["card"];
  active: boolean;
}) {
  const point = howIWork[index];
  const cardStyle =
    cardSide === "upper-right"
      ? { left: x + 86, top: terrainY - 188 }
      : cardSide === "upper-left"
        ? { left: x - 238, top: terrainY - 184 }
        : { left: x - (index === 3 ? 302 : 160), top: terrainY + 42 };

  return (
    <>
      <div
        className={`gc-post pointer-events-none absolute z-20 ${active ? "is-active" : ""}`}
        style={{ left: x - 20, top: terrainY - 78 }}
        aria-hidden
      >
        <span className="gc-post-orb" />
        <span className="gc-post-number">{String(index + 1).padStart(2, "0")}</span>
        <span className="gc-post-pole" />
        <span className="gc-post-base" />
      </div>
      <article
        className={`gc-info-card pointer-events-auto absolute z-30 w-[218px] ${active ? "is-active" : ""}`}
        style={cardStyle}
      >
        <span className="gc-card-tail" aria-hidden />
        <p className="text-sm font-semibold text-foreground">
          <span className="mr-1.5 text-accent">{String(index + 1).padStart(2, "0")} ·</span>
          {point.title}
        </p>
        <p className="mt-2 text-sm leading-5 text-muted">{point.detail}</p>
      </article>
    </>
  );
}

function ContactFinish({
  x,
  terrainY,
  arrived,
}: {
  x: number;
  terrainY: number;
  arrived: boolean;
}) {
  return (
    <div className="absolute z-30" style={{ left: x - 244, top: terrainY - 160 }}>
      <div className={`gc-contact-flag pointer-events-none absolute left-[110px] top-0 ${arrived ? "is-arrived" : ""}`} aria-hidden>
        <span className="gc-flag-glow" />
        <span className="gc-flag-orb" />
        <span className="gc-flag-pole" />
        <span className="gc-flag-cloth">CONTACT</span>
        <span className="gc-flag-base" />
      </div>
      <aside className={`gc-contact-card pointer-events-auto absolute left-0 top-[130px] w-[238px] ${arrived ? "is-arrived" : ""}`} aria-label="Contact details">
        <span className="gc-card-tail right-5 top-[-10px]" aria-hidden />
        <h3 className="text-base font-semibold text-foreground">Let&apos;s build something great.</h3>
        <a href={`mailto:${identity.email}`} className="gc-contact-link mt-4">
          <span aria-hidden>✉</span>
          {identity.email}
        </a>
        <a href="#contact" className="gc-contact-link">
          <span aria-hidden>in</span>
          {identity.linkedin}
        </a>
        <a href="#contact" className="gc-contact-link">
          <span aria-hidden>◖</span>
          {identity.github}
        </a>
        <a href="#contact" className="gc-contact-link">
          <span aria-hidden>□</span>
          {identity.calendar}
        </a>
      </aside>
    </div>
  );
}

/**
 * Section 4 — Ground Control. This pass builds the scene and walking physics;
 * the trust posts and finish flag are deliberately added after movement approval.
 */
export default function GroundControl() {
  const sectionRef = useRef<HTMLElement>(null);
  const motionRef = useRef<Motion>({ distance: 0, velocity: 0, facing: 1 });
  const inputRef = useRef(new Set<-1 | 1>());
  const reducedRef = useRef(false);
  const frameRef = useRef<MoonwalkerFrame>("idle");
  const renderedMotionRef = useRef({ distance: 0, facing: 1 as -1 | 1 });
  // A server-safe canvas keeps the moon visible before the browser measures it.
  const metricsRef = useRef<SceneSize>({ width: 1280, height: 720 });
  const [size, setSize] = useState<SceneSize>({ width: 1280, height: 720 });
  const [frame, setFrame] = useState<MoonwalkerFrame>("idle");
  const [reduced, setReduced] = useState(false);
  const [renderMotion, setRenderMotion] = useState({ distance: 0, facing: 1 as -1 | 1 });

  metricsRef.current = size;

  const renderWorldWidth = worldWidthFor(size.width);
  const renderPosition = renderWorldWidth * START_FRACTION + renderMotion.distance;
  const renderCameraX = clamp(size.width * 0.18 - renderPosition, size.width - renderWorldWidth, 0);
  const renderFootY = terrainYAt(renderPosition, renderWorldWidth, size.height);
  const renderTangent = Math.atan(terrainSlopeAt(renderPosition, renderWorldWidth, size.height)) * (180 / Math.PI);
  const kidHeight = size.width >= 640 ? 204 : 178;
  const maxDistance = renderWorldWidth * (END_FRACTION - START_FRACTION);
  const routeStart = renderWorldWidth * START_FRACTION;
  const routeEnd = renderWorldWidth * END_FRACTION;
  const activePost = postLayout.findIndex(({ x }) =>
    Math.abs(renderPosition - renderWorldWidth * x) < renderWorldWidth * 0.075,
  );
  const arrived = renderMotion.distance >= maxDistance - renderWorldWidth * 0.035;
  const worldTransform = `translate3d(${renderCameraX.toFixed(2)}px, 0, 0)`;
  const kidTransform = `translate3d(${(renderPosition + renderCameraX - 76).toFixed(2)}px, ${(renderFootY - kidHeight * 0.94).toFixed(2)}px, 0) rotate(${(renderTangent * 0.58).toFixed(2)}deg) scaleX(${renderMotion.facing})`;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const measure = () => {
      const rect = section.getBoundingClientRect();
      const next = { width: Math.round(rect.width), height: Math.round(rect.height) };
      setSize((current) =>
        current.width === next.width && current.height === next.height ? current : next,
      );
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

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

    let visible = true;
    let rafId = 0;
    let lastTime = performance.now();

    const paint = () => {
      const { width, height } = metricsRef.current;
      if (!width || !height) return;
      const motion = motionRef.current;
      const rendered = renderedMotionRef.current;
      if (Math.abs(rendered.distance - motion.distance) >= 0.25 || rendered.facing !== motion.facing) {
        const next = { distance: motion.distance, facing: motion.facing };
        renderedMotionRef.current = next;
        setRenderMotion(next);
      }

      const speed = Math.abs(motion.velocity);
      const nextFrame: MoonwalkerFrame =
        speed < 8
          ? "idle"
          : (["step-left", "passing", "step-right", "passing"] as MoonwalkerFrame[])[
              Math.floor(motion.distance / 17) % 4
            ];
      if (nextFrame !== frameRef.current) {
        frameRef.current = nextFrame;
        setFrame(nextFrame);
      }
    };

    const tick = (now: number) => {
      if (!visible) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
      const delta = Math.min((now - lastTime) / 1000, 0.045);
      lastTime = now;
      if (reducedRef.current) {
        motionRef.current.velocity = 0;
        paint();
        return;
      }

      const input = Array.from(inputRef.current).reduce((sum, direction) => sum + direction, 0);
      const targetVelocity = clamp(input, -1, 1) * MAX_SPEED;
      const response = input === 0 ? STOP_RESPONSE : MOVE_RESPONSE;
      const motion = motionRef.current;
      motion.velocity += (targetVelocity - motion.velocity) * Math.min(1, response * delta);
      if (Math.abs(motion.velocity) < 0.75 && input === 0) motion.velocity = 0;

      const { width } = metricsRef.current;
      const worldWidth = worldWidthFor(width);
      const maxDistance = worldWidth * (END_FRACTION - START_FRACTION);
      motion.distance = clamp(motion.distance + motion.velocity * delta, 0, maxDistance);
      if ((motion.distance === 0 && motion.velocity < 0) || (motion.distance === maxDistance && motion.velocity > 0)) {
        motion.velocity = 0;
      }
      if (Math.abs(motion.velocity) > 1) motion.facing = motion.velocity < 0 ? -1 : 1;
      paint();
    };

    const startLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    const stopLoop = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) startLoop();
      else stopLoop();
    }, { threshold: 0.18 });
    observer.observe(section);

    const keyDirection = (key: string): -1 | 1 | null => {
      if (key === "ArrowLeft" || key.toLowerCase() === "a") return -1;
      if (key === "ArrowRight" || key.toLowerCase() === "d") return 1;
      return null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = keyDirection(event.key);
      const rect = section.getBoundingClientRect();
      const sectionIsVisible = rect.bottom > window.innerHeight * 0.18 && rect.top < window.innerHeight * 0.82;
      if (direction === null || !sectionIsVisible || reducedRef.current) return;
      event.preventDefault();
      inputRef.current.add(direction);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const direction = keyDirection(event.key);
      if (direction === null) return;
      inputRef.current.delete(direction);
    };
    const clearInput = () => inputRef.current.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearInput);
    paint();
    startLoop();

    return () => {
      stopLoop();
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearInput);
    };
  }, [size]);

  const holdDirection = (direction: -1 | 1, pressed: boolean) => {
    if (reducedRef.current) return;
    if (pressed) inputRef.current.add(direction);
    else inputRef.current.delete(direction);
  };

  const nudge = (direction: -1 | 1) => {
    if (reducedRef.current) return;
    const width = metricsRef.current.width;
    const maxDistance = worldWidthFor(width) * (END_FRACTION - START_FRACTION);
    const motion = motionRef.current;
    motion.distance = clamp(motion.distance + direction * 56, 0, maxDistance);
    motion.velocity = direction * 112;
    motion.facing = direction;
    const next = { distance: motion.distance, facing: motion.facing };
    renderedMotionRef.current = next;
    setRenderMotion(next);
  };

  const buttonProps = (direction: -1 | 1) => ({
    type: "button" as const,
    disabled: reduced,
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      holdDirection(direction, true);
      nudge(direction);
    },
    onPointerUp: () => holdDirection(direction, false),
    onPointerCancel: () => holdDirection(direction, false),
    onPointerLeave: () => holdDirection(direction, false),
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      // Pointer presses already nudge on down; detail 0 is keyboard activation.
      if (event.detail === 0) nudge(direction);
    },
  });

  return (
    <section
      ref={sectionRef}
      id="process"
      data-snap-start
      tabIndex={0}
      aria-labelledby="ground-control-title"
      className="relative min-h-svh overflow-hidden border-t border-accent/15 bg-[#040309] outline-none max-md:min-h-[1240px]"
    >
      {/* Retains the existing nav target while contact is added at the finish flag. */}
      <span id="contact" className="absolute top-0" aria-hidden="true" />
      <GroundStars />
      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_78%_60%_at_52%_48%,transparent_30%,rgba(2,1,8,0.42)_80%,rgba(0,0,3,0.82)_100%)]" aria-hidden />

      <div className="absolute inset-0 z-[2] overflow-hidden max-md:inset-x-0 max-md:bottom-auto max-md:top-0 max-md:h-[100svh]">
        <div
          className="gc-world absolute inset-y-0 left-0 will-change-transform"
          style={{ transform: worldTransform, width: renderWorldWidth }}
        >
          <MoonTerrain size={size} />
          <svg
            className="pointer-events-none absolute inset-0 h-full overflow-visible"
            width={renderWorldWidth}
            height={size.height}
            viewBox={`0 0 ${renderWorldWidth} ${size.height}`}
            aria-hidden
          >
            <path
              d={walkingPath(routeStart, routeEnd, renderWorldWidth, size.height)}
              fill="none"
              stroke="rgba(187, 154, 255, 0.74)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="8 17"
            />
            {renderMotion.distance > 8 && (
              <path
                d={walkingPath(routeStart, routeEnd, renderWorldWidth, size.height, renderPosition)}
                fill="none"
                stroke="rgba(228, 211, 255, 0.74)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="3 17"
              />
            )}
          </svg>
          <div className="max-md:hidden">
            {postLayout.map((post, index) => {
            const x = renderWorldWidth * post.x;
            return (
              <ProcessPost
                key={howIWork[index].title}
                index={index}
                x={x}
                terrainY={terrainYAt(x, renderWorldWidth, size.height)}
                cardSide={post.card}
                active={activePost === index}
              />
            );
            })}
            <ContactFinish
              x={routeEnd}
              terrainY={terrainYAt(routeEnd, renderWorldWidth, size.height)}
              arrived={arrived}
            />
          </div>
        </div>
      </div>

      <div className="gc-kid pointer-events-none absolute left-0 top-0 z-10 h-[178px] w-[152px] origin-center will-change-transform sm:h-[204px] sm:w-[172px]" style={{ transform: kidTransform }}>
        <MoonwalkerKid frame={frame} className="h-full w-full" label="Astronaut kid walking on the moon" />
      </div>

      <div className="pointer-events-none absolute right-[18%] top-[15%] z-[3] h-28 w-28 rounded-full border border-accent/50 bg-[radial-gradient(circle_at_32%_28%,rgba(145,112,255,0.2),rgba(19,11,50,0.2)_57%,rgba(4,2,13,0.85)_72%)] shadow-[0_0_35px_rgba(110,78,255,0.2)] max-md:right-8 max-md:top-16 max-md:h-20 max-md:w-20" aria-hidden />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-6 pt-28 sm:px-10 sm:pt-32 lg:px-14 lg:pt-36">
        <div className="max-w-xl">
          <p className="mb-4 flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-accent sm:text-sm">
            <span className="h-px w-8 bg-accent" />
            GROUND CONTROL
          </p>
          <h2 id="ground-control-title" className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-[-0.055em] text-foreground sm:text-5xl lg:text-6xl">
            Let&apos;s build yours.
          </h2>
          <p className="mt-4 max-w-md text-base leading-7 text-muted sm:text-lg">
            From first step to launch — I&apos;m with you.
          </p>
        </div>
      </div>

      <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 sm:bottom-8 max-md:bottom-auto max-md:top-[calc(100svh-4.75rem)]" aria-label="Moon walk controls">
        <button {...buttonProps(-1)} className="gc-walk-button" aria-label="Walk left">
          <span aria-hidden>‹</span>
        </button>
        <p className="select-none whitespace-nowrap text-xs font-medium tracking-wide text-muted sm:text-sm">
          {reduced ? "motion reduced" : "← → to explore"}
        </p>
        <button {...buttonProps(1)} className="gc-walk-button" aria-label="Walk right">
          <span aria-hidden>›</span>
        </button>
      </div>

      <div className="relative z-30 mx-5 hidden pt-[100svh] pb-12 max-md:block">
        <div className="rounded-2xl border border-accent/20 bg-background/75 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">HOW I WORK</p>
          <div className="mt-4 space-y-3">
            {howIWork.map((point, index) => (
              <article key={point.title} className="rounded-xl border border-accent/20 bg-surface/85 p-4">
                <p className="text-sm font-semibold text-foreground">
                  <span className="mr-1.5 text-accent">{String(index + 1).padStart(2, "0")} ·</span>
                  {point.title}
                </p>
                <p className="mt-1.5 text-sm leading-5 text-muted">{point.detail}</p>
              </article>
            ))}
          </div>
        </div>
        <div id="contact-mobile" className="mt-4 rounded-2xl border border-accent/35 bg-surface/90 p-5 backdrop-blur-md">
          <p className="text-xs font-semibold tracking-[0.24em] text-accent">CONTACT</p>
          <h3 className="mt-2 text-lg font-semibold text-foreground">Let&apos;s build something great.</h3>
          <a href={`mailto:${identity.email}`} className="gc-contact-link mt-3">
            <span aria-hidden>✉</span>
            {identity.email}
          </a>
          <a href="#contact" className="gc-contact-link"><span aria-hidden>in</span>{identity.linkedin}</a>
          <a href="#contact" className="gc-contact-link"><span aria-hidden>◖</span>{identity.github}</a>
          <a href="#contact" className="gc-contact-link"><span aria-hidden>□</span>{identity.calendar}</a>
        </div>
      </div>
    </section>
  );
}
