"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Dust-in-a-dark-room particle field behind the hero.
 * Slow drift + gentle parallax toward the cursor. Deliberately low-contrast.
 */

const COUNT = 900;

function Particles() {
  const points = useRef<THREE.Points>(null);
  const { viewport, pointer } = useThree();

  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22; // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14; // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8; // z depth
      speeds[i] = 0.02 + Math.random() * 0.06;
    }
    return { positions, speeds };
  }, []);

  useFrame((state, delta) => {
    const pts = points.current;
    if (!pts) return;

    // Slow upward drift, wrapping around
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      let y = pos.getY(i) + speeds[i] * delta * 2;
      if (y > 7) y = -7;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    // Gentle parallax toward cursor
    const targetX = pointer.x * 0.6;
    const targetY = pointer.y * 0.4;
    pts.rotation.y += (targetX * 0.15 - pts.rotation.y) * 0.02;
    pts.rotation.x += (-targetY * 0.1 - pts.rotation.x) * 0.02;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.035}
        color="#8f75ff"
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function ParticleField() {
  return (
    <div className="absolute inset-0 -z-10" aria-hidden>
      <Canvas
        camera={{ position: [0, 0, 8], fov: 60 }}
        dpr={[1, 1.5]}
        gl={{ antialias: false, powerPreference: "low-power" }}
      >
        <Particles />
      </Canvas>
      {/* Vignette pulls focus to the headline */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 35% 40%, transparent 0%, rgba(10,10,11,0.7) 75%, #0a0a0b 100%)",
        }}
      />
    </div>
  );
}
