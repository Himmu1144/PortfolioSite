"use client";

import { useEffect, useRef } from "react";
import PixelKid from "@/components/PixelKid";
import { skyState } from "@/components/skyState";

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
    };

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

        // ---- Feed the kid's arm: angle from his shoulder to the current star ----
        if (shots.length > 0) {
          const shoulderX = 150; // kid sits bottom-left; approximation is fine
          const shoulderY = h - 120;
          const shot = shots[0];
          skyState.angle =
            (Math.atan2(shot.y - shoulderY, shot.x - shoulderX) * 180) / Math.PI;
        } else {
          skyState.angle = null;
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

      {/* The hill — paper-cut ground for the kid */}
      <svg
        viewBox="0 0 260 44"
        className="kid-silhouette absolute -bottom-1 left-0 hidden w-[300px] md:block lg:w-[360px]"
        preserveAspectRatio="none"
      >
        <path
          d="M-10 44 L-10 22 Q60 2 130 18 Q200 32 270 26 L270 44 Z"
          fill="#050506"
        />
      </svg>

      {/* The pixel kid, standing on the hill, pointing at the stars */}
      <div className="absolute bottom-[34px] left-[84px] hidden md:block">
        <PixelKid />
      </div>
    </div>
  );
}
