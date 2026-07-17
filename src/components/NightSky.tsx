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

const STAR_COUNT = 160;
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

export default function NightSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const armRef = useRef<SVGGElement>(null);
  const hopRef = useRef<SVGGElement>(null);
  const kidRef = useRef<SVGSVGElement>(null);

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

    // Stars: home position + current offset (for repel)
    const stars = Array.from({ length: STAR_COUNT }, () => ({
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
    const spawn = (now: number) => {
      const fromLeft = Math.random() < 0.5;
      const speed = 420 + Math.random() * 220;
      const angle = (18 + Math.random() * 20) * (Math.PI / 180);
      shots.push({
        x: fromLeft ? -40 : w * (0.25 + Math.random() * 0.75),
        y: fromLeft ? h * (0.05 + Math.random() * 0.3) : -30,
        vx: Math.cos(angle) * speed * (fromLeft ? 1 : Math.random() < 0.5 ? 1 : -1),
        vy: Math.sin(angle) * speed,
        trail: [],
        born: now,
      });
      nextSpawn = now + 3500 + Math.random() * 4000;

      // The kid does an excited little hop when a star appears
      const hop = hopRef.current;
      if (hop) {
        hop.classList.remove("kid-hop");
        // restart the animation
        void (hop as unknown as HTMLElement).getBoundingClientRect?.();
        hop.classList.add("kid-hop");
        setTimeout(() => hop.classList.remove("kid-hop"), 700);
      }
    };

    let armRot = 0; // current arm rotation (deg, 0 = drawn pose)

    let raf: number;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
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

        // ---- Kid's arm: tracks stars, or idly wanders the sky when quiet ----
        let target = Math.sin(t * 0.45) * 7 + Math.sin(t * 0.13) * 4;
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
        className="kid-silhouette absolute -bottom-1 left-0 hidden w-[300px] md:block lg:w-[360px]"
      >
        {/* Hill */}
        <path
          d="M-10 150 L-10 128 Q60 108 130 124 Q200 138 270 132 L270 150 Z"
          fill="#050506"
        />
        {/* Kid group (idle sway) — real-kid proportions, back view */}
        <g className="kid-body" fill="#050506">
          <g ref={hopRef}>
          {/* Head — own subtle tilt animation, like he's scanning the sky */}
          <g className="kid-head">
            <ellipse cx="89" cy="53" rx="8" ry="8.6" />
            <path d="M81 50 Q80 44 84 45.5 Q84.5 42.5 88 43.5 Q90 41 92 44 Q95.5 43 95.5 46.5 Q98 47.5 96.5 51 L82 52 Z" />
            {/* Tiny ears peeking from behind */}
            <ellipse cx="81.5" cy="54" rx="1.6" ry="2.2" />
            <ellipse cx="96.3" cy="53.5" rx="1.5" ry="2.1" />
          </g>
          {/* Neck */}
          <path d="M86.5 60 L91.5 60 L91 65 L87 65 Z" />
          {/* Torso — jacket with sloped shoulders, slight lean, flared hem */}
          <path d="M79 68 Q80 64.5 84 64 L94 64 Q98 64.5 99 68 L100.5 86 Q101 95 97 96.5 L81 96.5 Q77 95 77.8 86 Z" />
          {/* Resting arm (left side), hanging with a small hand */}
          <path d="M79.5 67 Q75.5 70 75 79 Q74.6 87 76.5 92 L80 92 Q79 85 79.5 78 Q80 71 82 68 Z" />
          <circle cx="78" cy="93.5" r="2.4" />
          {/* Legs — natural stance, feet slightly apart */}
          <path d="M81 96.5 L80.5 121 Q80.5 123 83 123 L86 123 Q87.5 123 87.3 121 L87.8 96.5 Z" />
          <path d="M90.5 96.5 L90.8 121 Q90.8 123 93 123 L96 123 Q97.8 123 97.6 121 L96.8 96.5 Z" />
          {/* Shoes — small forward bumps */}
          <path d="M80.5 121 Q77.5 121.5 77.8 123.5 Q78 125 81 124.8 L86.5 124.5 L86.8 121.5 Z" />
          <path d="M90.8 121 L96.9 121.3 Q99.8 121.8 99.5 123.6 Q99.2 125.2 96.5 125 L91 124.6 Z" />
          {/* Pointing arm — tapered, bent at the elbow, ends in a finger; rotates to follow shooting stars */}
          <g
            ref={armRef}
            style={{ transformOrigin: "96px 69px", transformBox: "view-box" }}
          >
            <path d="M95 71 Q93.6 67.5 96.5 65.5 L103.5 57.5 L110.5 47 Q111.5 45.5 113 46.4 Q114.5 47.4 113.6 49 L107 59 L100.3 67.5 Q98.3 70.8 95 71 Z" />
            {/* Hand + pointing finger */}
            <circle cx="112.6" cy="47.6" r="2" />
            <path d="M113.4 46.2 L117 41.8 Q117.8 40.8 118.7 41.6 Q119.5 42.4 118.7 43.4 L115.2 47.6 Z" />
          </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
