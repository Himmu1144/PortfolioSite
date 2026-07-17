"use client";

import { useEffect, useRef } from "react";

/**
 * "The Listening Waveform" — the hero background behaves like a voice agent
 * waiting for input. Idle: thin wave lines breathe slowly. Cursor: the wave
 * swells and glows around your hand, like a waveform hearing you speak.
 * Click: a pulse ripples outward through the lines.
 * Canvas 2D, one layer; waves idle-wander on touch devices.
 */

const LINE_FRACS = [0.32, 0.47, 0.62, 0.77]; // vertical positions of the 4 lines
const STEP = 7; // px between wave sample points
const ACCENT = "124, 92, 255"; // rgb of --accent

type Ripple = { x: number; y: number; t: number };

export default function ListeningWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Cursor state (lerped for weight); idle-wanders when no mouse
    let mx = w * 0.5;
    let my = h * 0.5;
    let tx = mx;
    let ty = my;
    let lastMove = 0;
    const ripples: Ripple[] = [];

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      tx = e.clientX - rect.left;
      ty = e.clientY - rect.top;
      lastMove = performance.now();
    };
    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= w && y >= 0 && y <= h) {
        ripples.push({ x, y, t: performance.now() });
        if (ripples.length > 5) ripples.shift();
      }
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });

    // Only animate while the hero is on screen
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    let raf: number;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;

      const t = now / 1000;

      // Idle: cursor target wanders on its own (also covers touch devices)
      if (now - lastMove > 2200) {
        tx = w * (0.5 + 0.32 * Math.sin(t * 0.35));
        ty = h * (0.5 + 0.12 * Math.sin(t * 0.22 + 1.4));
      }
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < LINE_FRACS.length; i++) {
        const baseY = h * LINE_FRACS[i];
        // How much this line "hears" the cursor (vertical proximity)
        const dy = baseY - my;
        const lineSwell = Math.exp(-(dy * dy) / (2 * 200 * 200));

        // Build the wave path
        ctx.beginPath();
        for (let x = 0; x <= w + STEP; x += STEP) {
          // Ambient breathing
          let y =
            Math.sin(x * 0.006 + t * 0.9 + i * 1.9) * 5 +
            Math.sin(x * 0.0023 - t * 0.55 + i * 0.8) * 8;

          // Swell around the cursor's x — the "hearing you" bump
          const dx = x - mx;
          const gauss = Math.exp(-(dx * dx) / (2 * 170 * 170));
          y +=
            gauss *
            lineSwell *
            Math.sin(x * 0.02 + t * 5 + i * 1.3) *
            34;

          // Click ripples travel outward and decay
          for (const r of ripples) {
            const age = (now - r.t) / 1000;
            if (age > 2.2) continue;
            const dist = Math.abs(x - r.x);
            const front = age * 480;
            const band = Math.exp(
              -((dist - front) * (dist - front)) / (2 * 55 * 55)
            );
            const vFall = Math.exp(
              -((baseY - r.y) * (baseY - r.y)) / (2 * 260 * 260)
            );
            y += band * vFall * Math.exp(-age * 2.1) * 46 *
              Math.sin(dist * 0.04 - age * 9);
          }

          if (x === 0) ctx.moveTo(x, baseY + y);
          else ctx.lineTo(x, baseY + y);
        }

        // Pass 1: faint base line, always visible
        ctx.strokeStyle = `rgba(${ACCENT}, ${0.1 + i * 0.015})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Pass 2: glow that lives near the cursor (gradient along x)
        const glowAlpha = 0.16 + 0.34 * lineSwell;
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        const gx = Math.max(0, Math.min(1, mx / w));
        const spread = 0.16;
        grad.addColorStop(Math.max(0, gx - spread * 2), `rgba(${ACCENT}, 0)`);
        grad.addColorStop(gx, `rgba(${ACCENT}, ${glowAlpha})`);
        grad.addColorStop(Math.min(1, gx + spread * 2), `rgba(${ACCENT}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    };

    if (reduced) {
      // Static calm lines, single frame
      for (let i = 0; i < LINE_FRACS.length; i++) {
        const baseY = h * LINE_FRACS[i];
        ctx.beginPath();
        for (let x = 0; x <= w + STEP; x += STEP) {
          const y = Math.sin(x * 0.006 + i * 1.9) * 5;
          if (x === 0) ctx.moveTo(x, baseY + y);
          else ctx.lineTo(x, baseY + y);
        }
        ctx.strokeStyle = `rgba(${ACCENT}, 0.12)`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      <canvas ref={canvasRef} className="h-full w-full" />
      {/* Floor glow — the violet horizon */}
      <div
        className="absolute inset-x-0 bottom-0 h-[45%]"
        style={{
          background:
            "radial-gradient(ellipse 85% 100% at 50% 115%, rgba(124,92,255,0.14) 0%, rgba(124,92,255,0.04) 45%, transparent 75%)",
        }}
      />
    </div>
  );
}
