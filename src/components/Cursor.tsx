"use client";

import { useEffect, useRef, useState } from "react";

/**
 * dmind-style cursor: a single accent dot with slight follow-lag.
 * Over interactive elements AND text it expands into a large white disc
 * with difference blending — inverting whatever sits beneath it.
 * Desktop (fine pointer) only.
 */
export default function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setEnabled(true);

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let x = mx;
    let y = my;
    let raf: number;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };

    const loop = () => {
      // Slight lag gives the dot physical weight
      x += (mx - x) * 0.3;
      y += (my - y) * 0.3;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Invert over anything interactive OR textual — like dmind
    const INVERT_TARGETS =
      "a, button, [role='button'], input, textarea, label, [data-cursor], h1, h2, h3, h4, p, li, blockquote";
    const onOver = (e: MouseEvent) => {
      const el = e.target as Element;
      const hit = el.closest?.(INVERT_TARGETS);
      // Violet content needs the violet disc — white-difference over accent
      // drifts green/yellow.
      const accent = !!el.closest?.(".text-accent, .bg-accent");
      dotRef.current?.classList.toggle("cursor-invert", !!hit);
      dotRef.current?.classList.toggle("cursor-accent", accent);
    };
    const onDown = () => dotRef.current?.classList.add("cursor-press");
    const onUp = () => dotRef.current?.classList.remove("cursor-press");
    const onLeave = () => dotRef.current?.classList.add("cursor-hidden");
    const onEnter = () => dotRef.current?.classList.remove("cursor-hidden");

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
    };
  }, []);

  if (!enabled) return null;
  return <div ref={dotRef} className="cursor-dot" aria-hidden />;
}
