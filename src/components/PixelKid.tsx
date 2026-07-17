"use client";

import { useEffect, useRef } from "react";
import { skyState } from "@/components/skyState";

/**
 * Pixel-art kid seen from behind, pointing at the sky. Two-frame idle bob,
 * and the pointing arm swaps pose (up-left / up / up-right) to follow
 * shooting stars via skyState. Drawn on a tiny canvas, upscaled crisp.
 */

const PX = 6; // screen pixels per sprite pixel
const W = 24;
const H = 21;

const PALETTE: Record<string, string> = {
  h: "#4a3b33", // hair
  H: "#6b5648", // hair highlight
  j: "#34345c", // jacket
  J: "#50508a", // jacket highlight
  p: "#242440", // pants
  s: "#d3a98c", // skin
  o: "#191922", // shoes
  r: "#8f75ff", // violet rim light (moonlit edge)
};

// Body, back view (pointing arm drawn separately)
const BODY = [
  "........................",
  "......rhhh..............",
  ".....rhHHhh.............",
  "....rhhHhhhh............",
  "....rhhhhhhh............",
  "....rhhhhhhh............",
  ".....hhhhhh.............",
  "......shhs..............",
  "......jjjj..............",
  "....jrjJjjj.............",
  "...rjjjJjjjj............",
  "...jjjjjjjjj............",
  "....jjjjjjjj............",
  "....jjjjjjjj............",
  ".....jjjjjj.............",
  ".....pppppp.............",
  ".....pp..pp.............",
  ".....pp..pp.............",
  ".....pp..pp.............",
  ".....oo..oo.............",
  "........................",
];

type Px = [number, number, string];

// Pointing-arm poses, from the right shoulder (~11,8)
const ARM_UP_RIGHT: Px[] = [
  [12, 8, "j"],
  [13, 7, "j"],
  [14, 6, "j"],
  [15, 5, "j"],
  [16, 4, "s"],
  [17, 3, "s"],
];
const ARM_UP: Px[] = [
  [11, 7, "j"],
  [12, 6, "j"],
  [12, 5, "j"],
  [12, 4, "j"],
  [12, 3, "s"],
  [12, 2, "s"],
];
const ARM_UP_LEFT: Px[] = [
  [10, 8, "j"],
  [9, 7, "j"],
  [8, 6, "j"],
  [7, 5, "j"],
  [6, 4, "s"],
  [5, 3, "s"],
];

export default function PixelKid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = W * PX;
    canvas.height = H * PX;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const pickArm = (): Px[] => {
      const a = skyState.angle;
      if (a === null) return ARM_UP_RIGHT; // default: pointing at the stars
      if (a > -45) return ARM_UP_RIGHT;
      if (a > -75) return ARM_UP;
      return ARM_UP_LEFT;
    };

    const render = () => {
      const bob = reduced ? 0 : frame % 2; // 1px idle bob
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let y = 0; y < BODY.length; y++) {
        for (let x = 0; x < BODY[y].length; x++) {
          const c = BODY[y][x];
          if (c === ".") continue;
          ctx.fillStyle = PALETTE[c];
          ctx.fillRect(x * PX, (y + bob) * PX, PX, PX);
        }
      }
      // Arm bobs with the body, one frame behind for a hint of follow-through
      for (const [x, y, c] of pickArm()) {
        ctx.fillStyle = PALETTE[c];
        ctx.fillRect(x * PX, (y + bob) * PX, PX, PX);
      }
    };

    render();
    const interval = window.setInterval(() => {
      frame++;
      render();
    }, 480);

    return () => clearInterval(interval);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-kid"
      style={{ width: W * PX, height: H * PX, imageRendering: "pixelated" }}
      aria-hidden
    />
  );
}
