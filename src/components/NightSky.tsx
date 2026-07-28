"use client";

import { useEffect, useRef } from "react";

/**
 * Night-sky hero background:
 * - twinkling stars that repel the cursor and drift back home
 * - shooting stars that swerve AWAY from the cursor mid-flight
 * - a paper-cut kid silhouette on a hill, bottom-left, whose raised arm
 *   tracks the shooting stars as they cross the sky
 * Canvas 2D + one SVG; renders only while the hero is on screen.
 */

const DESKTOP_STAR_COUNT = 160;
const MOBILE_STAR_COUNT = 76;
const REPEL_R = 110;
const ACCENT = "124, 92, 255";

type Shot = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: { x: number; y: number }[];
  born: number;
};

export type CometRequest = {
  x: number;
  y: number;
  nonce: number;
};

export default function NightSky({ cometRequest }: { cometRequest?: CometRequest | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const armRef = useRef<SVGGElement>(null);
  const kidRef = useRef<SVGSVGElement>(null);
  const cometRequestRef = useRef<CometRequest | null>(null);

  useEffect(() => {
    cometRequestRef.current = cometRequest ?? null;
  }, [cometRequest]);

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
      // Phone canvases are expensive. A slightly lower pixel density still looks
      // sharp here because the field is made of glowing points, not fine detail.
      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Stars: home position + current offset (for repel)
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const stars = Array.from({ length: isMobile ? MOBILE_STAR_COUNT : DESKTOP_STAR_COUNT }, () => ({
      hx: Math.random(),
      hy: Math.random() * 0.82, // keep sky area, off the hill
      ox: 0,
      oy: 0,
      r: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.2,
      violet: Math.random() < 0.25,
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

    // Shooting stars
    let shots: Shot[] = [];
    let nextSpawn = performance.now() + 1200; // first one arrives quickly
    const spawn = (now: number, origin?: { x: number; y: number }) => {
      const fromLeft = Math.random() < 0.5;
      const speed = 420 + Math.random() * 220;
      const angle = (18 + Math.random() * 20) * (Math.PI / 180);
      shots.push({
        x: origin ? origin.x * w : fromLeft ? -40 : w * (0.25 + Math.random() * 0.75),
        y: origin ? origin.y * h : fromLeft ? h * (0.05 + Math.random() * 0.3) : -30,
        vx: Math.cos(angle) * speed * (fromLeft ? 1 : Math.random() < 0.5 ? 1 : -1),
        vy: Math.sin(angle) * speed,
        trail: [],
        born: now,
      });
      nextSpawn = now + 3500 + Math.random() * 4000;
    };

    let armRot = 0; // current arm rotation (deg, 0 = drawn pose)
    let lastCometNonce = 0;

    let raf: number;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      // Hero is pinned behind later sections — stop drawing once fully covered
      if (window.scrollY > window.innerHeight * 1.25) return;
      const t = now / 1000;

      ctx.clearRect(0, 0, w, h);

      // ---- Stars ----
      for (const s of stars) {
        const homeX = s.hx * w;
        const homeY = s.hy * h;

        // Repel from cursor
        const px = homeX + s.ox;
        const py = homeY + s.oy;
        const dx = px - mx;
        const dy = py - my;
        const distSq = dx * dx + dy * dy;
        if (distSq < REPEL_R * REPEL_R && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const f = ((REPEL_R - dist) / REPEL_R) * 3.2;
          s.ox += (dx / dist) * f;
          s.oy += (dy / dist) * f;
        }
        // Ease back home
        s.ox *= 0.92;
        s.oy *= 0.92;

        const tw = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const alpha = (0.25 + 0.6 * tw) * (s.violet ? 0.9 : 0.75);
        ctx.beginPath();
        ctx.arc(homeX + s.ox, homeY + s.oy, s.r * (0.8 + 0.3 * tw), 0, Math.PI * 2);
        ctx.fillStyle = s.violet
          ? `rgba(${ACCENT}, ${alpha})`
          : `rgba(235, 235, 245, ${alpha})`;
        ctx.fill();
      }

      if (!reduced) {
        // ---- Shooting stars ----
        const request = cometRequestRef.current;
        if (request && request.nonce !== lastCometNonce) {
          lastCometNonce = request.nonce;
          spawn(now, request);
        }
        if (now > nextSpawn && shots.length < 2) spawn(now);

        for (const shot of shots) {
          const dt = 1 / 60;
          // Swerve away from the cursor
          const dx = shot.x - mx;
          const dy = shot.y - my;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 0.01) {
            const f = ((180 - dist) / 180) * 2600 * dt;
            shot.vx += (dx / dist) * f;
            shot.vy += (dy / dist) * f;
          }
          shot.x += shot.vx * dt;
          shot.y += shot.vy * dt;

          shot.trail.unshift({ x: shot.x, y: shot.y });
          if (shot.trail.length > 24) shot.trail.pop();

          // Tail: fading violet-white streak
          for (let i = 0; i < shot.trail.length - 1; i++) {
            const a = (1 - i / shot.trail.length) * 0.8;
            ctx.beginPath();
            ctx.moveTo(shot.trail[i].x, shot.trail[i].y);
            ctx.lineTo(shot.trail[i + 1].x, shot.trail[i + 1].y);
            ctx.strokeStyle =
              i < 4
                ? `rgba(255,255,255,${a})`
                : `rgba(${ACCENT}, ${a * 0.85})`;
            ctx.lineWidth = Math.max(0.5, 2.4 * (1 - i / shot.trail.length));
            ctx.stroke();
          }
          // Head glow
          ctx.beginPath();
          ctx.arc(shot.x, shot.y, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255,255,255,0.95)";
          ctx.fill();
        }
        shots = shots.filter(
          (s) => s.x > -80 && s.x < w + 80 && s.y < h + 60 && now - s.born < 9000
        );

        // ---- Kid's arm tracks the nearest shooting star ----
        let target = 0;
        if (shots.length > 0 && kidRef.current) {
          const kidRect = kidRef.current.getBoundingClientRect();
          const canvasRect = canvas.getBoundingClientRect();
          const shoulderX = kidRect.left - canvasRect.left + kidRect.width * 0.45;
          const shoulderY = kidRect.top - canvasRect.top + kidRect.height * 0.4;
          const shot = shots[0];
          const deg =
            (Math.atan2(shot.y - shoulderY, shot.x - shoulderX) * 180) / Math.PI;
          // Arm is drawn pointing up-right (~-50°); rotate relative to that
          target = Math.max(-38, Math.min(38, deg + 50));
        }
        armRot += (target - armRot) * 0.055;
        if (armRef.current) {
          armRef.current.style.transform = `rotate(${armRot.toFixed(2)}deg)`;
        }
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
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* Deep-night tint at the top of the sky */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(26,22,54,0.35) 0%, transparent 45%)",
        }}
      />
      <canvas ref={canvasRef} className="h-full w-full" />

      {/* Horizon glow behind the hill */}
      <div
        className="absolute inset-x-0 bottom-0 h-[40%]"
        style={{
          background:
            "radial-gradient(ellipse 90% 100% at 30% 120%, rgba(124,92,255,0.13) 0%, rgba(124,92,255,0.04) 45%, transparent 75%)",
        }}
      />

      {/* The kid on the hill — paper-cut silhouette, gentle sway, pointing arm */}
      <svg
        ref={kidRef}
        viewBox="0 0 260 150"
        className="kid-silhouette absolute -bottom-1 left-0 w-[190px] opacity-85 sm:w-[240px] md:w-[300px] md:opacity-100 lg:w-[360px]"
      >
        {/* Hill */}
        <path
          d="M-10 150 L-10 128 Q60 108 130 124 Q200 138 270 132 L270 150 Z"
          fill="#0C0C13"
        />
        {/* Kid group (idle sway) */}
        <g className="kid-body" fill="#0C0C13">
          {/* Legs */}
          <path d="M96 122 L94 100 L102 100 L101 122 Q101 124 98.5 124 Q96 124 96 122 Z" />
          <path d="M106 121 L104 100 L112 100 L111 121 Q111 123 108.5 123 Q106 123 106 121 Z" />
          {/* Torso — slight lean back, looking up */}
          <path d="M93 102 Q91 82 97 74 Q102 68 108 72 Q114 76 113 88 Q112.5 96 112 102 Z" />
          {/* Left arm resting down */}
          <path d="M95 78 Q90 86 91 95 L95 96 Q96 88 99 81 Z" />
          {/* Head — tilted up toward the sky */}
          <circle cx="106" cy="64" r="8.2" />
          <path d="M100 68 Q104 72 110 70 L108 74 Q103 75 100 72 Z" />
          {/* Pointing arm — rotates to follow shooting stars */}
          <g
            ref={armRef}
            style={{ transformOrigin: "108px 76px", transformBox: "view-box" }}
          >
            <path d="M108 76 L124 58 Q126 56 127.5 57.5 Q129 59 127 61 L112 79 Z" />
            {/* Tiny hand */}
            <circle cx="126.5" cy="58.8" r="2.2" />
          </g>
        </g>
      </svg>
    </div>
  );
}
