"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";

export default function LenisProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Respect reduced-motion: native scroll, no smoothing
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.12,
      wheelMultiplier: 1,
    });

    let rafId: number;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    // Gentle proximity snap: when the user comes to rest only a little out of
    // alignment with a [data-snap-start] section (e.g. drifted a bit into the
    // next section), ease it back into place. Not a hard lock — larger,
    // deliberate scrolls sail past untouched, and tall pinned sections aren't
    // tagged so they never snap.
    const snapEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-snap-start]"),
    );
    let idle: ReturnType<typeof setTimeout> | undefined;
    let snapping = false;
    const onScroll = () => {
      if (snapping || snapEls.length === 0) return;
      clearTimeout(idle);
      idle = setTimeout(() => {
        const vh = window.innerHeight;
        const threshold = vh * 0.25; // only correct small drifts (~a quarter screen)
        for (const el of snapEls) {
          const top = el.getBoundingClientRect().top;
          if (Math.abs(top) > 1 && Math.abs(top) <= threshold) {
            snapping = true;
            lenis.scrollTo(el, {
              offset: 0,
              duration: 0.6,
              easing: (t) => 1 - Math.pow(1 - t, 3),
              onComplete: () => {
                snapping = false;
              },
            });
            break;
          }
        }
      }, 150);
    };
    lenis.on("scroll", onScroll);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(idle);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
