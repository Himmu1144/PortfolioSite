"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * Intro splash: name staggers in letter by letter, accent line sweeps,
 * then the curtain slides up. Once per session; skipped for reduced motion.
 */

const NAME = "HIMANSHU SHARMA";

/** Module singleton so Hero can sync its entrance with the splash curtain. */
export const splashState = { active: false };

export default function Splash() {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (reduced) return;
    if (sessionStorage.getItem("splash-shown")) return;
    sessionStorage.setItem("splash-shown", "1");
    splashState.active = true;
    setShow(true);
    const t = setTimeout(() => {
      setShow(false);
      splashState.active = false;
    }, 2000);
    return () => clearTimeout(t);
  }, [reduced]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="overflow-hidden">
            <div className="flex">
              {NAME.split("").map((ch, i) => (
                <motion.span
                  key={i}
                  className="font-[family-name:var(--font-display)] text-2xl md:text-4xl font-bold tracking-[0.2em]"
                  initial={{ y: "110%", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    delay: 0.15 + i * 0.035,
                    duration: 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {ch === " " ? " " : ch}
                </motion.span>
              ))}
            </div>
          </div>
          <motion.div
            className="mt-6 h-px bg-accent"
            initial={{ width: 0 }}
            animate={{ width: "min(60vw, 320px)" }}
            transition={{ delay: 0.3, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
