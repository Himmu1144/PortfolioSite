"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * dmind-style splash, shown on every load:
 * 1. "himanshu" staggers in
 * 2. violet dot falls from the top and bounces into place as the period
 * 3. the dot expands into a circle until the whole screen is violet
 * 4. the violet sheet slides up, revealing the hero mid-entrance
 * Skipped entirely for prefers-reduced-motion.
 */

const NAME = "himanshu";

/** Module singleton so Hero can sync its entrance with the splash curtain. */
export const splashState = { active: false };

const EASE = [0.76, 0, 0.24, 1] as const;

export default function Splash() {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(false);
  const [fill, setFill] = useState(false);

  useEffect(() => {
    if (reduced) return;
    splashState.active = true;
    setShow(true);
    const tFill = setTimeout(() => setFill(true), 1550); // dot starts expanding
    const tEnd = setTimeout(() => {
      setShow(false); // violet sheet slides up
      splashState.active = false;
    }, 2350);
    return () => {
      clearTimeout(tFill);
      clearTimeout(tEnd);
    };
  }, [reduced]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-background"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <div className="flex items-baseline">
            {/* Letters stagger in */}
            <span className="flex overflow-hidden">
              {NAME.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  className="font-[family-name:var(--font-display)] text-5xl md:text-7xl font-bold"
                  initial={{ y: "115%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    delay: 0.1 + i * 0.05,
                    duration: 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {ch}
                </motion.span>
              ))}
            </span>

            {/* The dot: falls in as the period, then expands to fill the screen */}
            <motion.span
              className="z-10 ml-2 block h-3 w-3 rounded-full bg-accent md:h-4 md:w-4"
              initial={{ y: "-55vh", opacity: 0 }}
              animate={
                fill
                  ? { y: 0, opacity: 1, scale: 500 }
                  : { y: 0, opacity: 1, scale: 1 }
              }
              transition={
                fill
                  ? { duration: 0.7, ease: EASE }
                  : {
                      delay: 0.85,
                      duration: 0.65,
                      type: "spring",
                      bounce: 0.55,
                    }
              }
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
