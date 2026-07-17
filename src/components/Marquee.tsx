"use client";

import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import { useRef } from "react";
import { stack } from "@/content";

/** Infinite tech-stack ticker; direction/speed subtly reacts to scroll velocity. */

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

export default function Marquee() {
  const reduced = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smooth, [0, 1000], [0, 3], {
    clamp: false,
  });
  const direction = useRef(-1);

  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduced) return;
    const vf = velocityFactor.get();
    if (vf < 0) direction.current = 1;
    else if (vf > 0) direction.current = -1;
    let moveBy = direction.current * 0.0035 * delta;
    moveBy += moveBy * Math.abs(vf);
    baseX.set(baseX.get() + moveBy);
  });

  // Two identical halves so the -50% wrap is seamless
  const items = [...stack, ...stack];

  return (
    <div className="overflow-hidden border-y border-border py-4 select-none">
      <motion.div className="flex w-max whitespace-nowrap" style={{ x }}>
        {[0, 1].map((half) => (
          <div key={half} className="flex">
            {items.map((item, i) => (
              <span
                key={`${half}-${i}`}
                className="mx-6 text-sm tracking-[0.2em] uppercase text-faint"
              >
                {item} <span className="ml-6 text-accent/40">·</span>
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
