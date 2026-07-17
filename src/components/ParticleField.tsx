"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Constellation field behind the hero: drifting particles that connect with
 * thin lines when close, and get gently pushed by the cursor — you can
 * physically stir the background. Deliberately low-contrast; text always wins.
 */

const COUNT = 170;
const CONNECT = 2.4;
const CONNECT_SQ = CONNECT * CONNECT;
const MAX_SEG = 600;
const REPEL_RADIUS = 2.4;

function Field() {
  const points = useRef<THREE.Points>(null);
  const lines = useRef<THREE.LineSegments>(null);
  const { viewport, pointer } = useThree();

  const data = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const homeX = new Float32Array(COUNT);
    const homeZ = new Float32Array(COUNT);
    const speed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      homeX[i] = (Math.random() - 0.5) * 22;
      homeZ[i] = (Math.random() - 0.5) * 6;
      pos[i * 3] = homeX[i];
      pos[i * 3 + 1] = (Math.random() - 0.5) * 13;
      pos[i * 3 + 2] = homeZ[i];
      speed[i] = 0.05 + Math.random() * 0.12;
    }
    const linePos = new Float32Array(MAX_SEG * 2 * 3);
    return { pos, homeX, homeZ, speed, linePos };
  }, []);

  useFrame((_, rawDelta) => {
    const pts = points.current;
    const lns = lines.current;
    if (!pts || !lns) return;
    const delta = Math.min(rawDelta, 0.05);

    const pa = pts.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pa.array as Float32Array;

    // Cursor position on the z≈0 plane
    const mx = (pointer.x * viewport.width) / 2;
    const my = (pointer.y * viewport.height) / 2;

    for (let i = 0; i < COUNT; i++) {
      let x = arr[i * 3];
      let y = arr[i * 3 + 1] + data.speed[i] * delta * 2; // slow upward drift
      let z = arr[i * 3 + 2];
      if (y > 6.8) y = -6.8;

      // Repel from cursor
      const dx = x - mx;
      const dy = y - my;
      const distSq = dx * dx + dy * dy;
      if (distSq < REPEL_RADIUS * REPEL_RADIUS && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const force = ((REPEL_RADIUS - dist) / REPEL_RADIUS) * 3.2 * delta;
        x += (dx / dist) * force;
        y += (dy / dist) * force;
      }

      // Gentle pull back home (x/z only — y keeps drifting)
      x += (data.homeX[i] - x) * 0.5 * delta;
      z += (data.homeZ[i] - z) * 0.5 * delta;

      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    pa.needsUpdate = true;

    // Connect nearby particles with line segments
    const lp = data.linePos;
    let seg = 0;
    outer: for (let i = 0; i < COUNT; i++) {
      for (let j = i + 1; j < COUNT; j++) {
        const dx = arr[i * 3] - arr[j * 3];
        const dy = arr[i * 3 + 1] - arr[j * 3 + 1];
        const dz = arr[i * 3 + 2] - arr[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < CONNECT_SQ) {
          lp[seg * 6] = arr[i * 3];
          lp[seg * 6 + 1] = arr[i * 3 + 1];
          lp[seg * 6 + 2] = arr[i * 3 + 2];
          lp[seg * 6 + 3] = arr[j * 3];
          lp[seg * 6 + 4] = arr[j * 3 + 1];
          lp[seg * 6 + 5] = arr[j * 3 + 2];
          seg++;
          if (seg >= MAX_SEG) break outer;
        }
      }
    }
    const la = lns.geometry.attributes.position as THREE.BufferAttribute;
    la.needsUpdate = true;
    lns.geometry.setDrawRange(0, seg * 2);
  });

  return (
    <group>
      <points ref={points}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.05}
          color="#8f75ff"
          transparent
          opacity={0.65}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      <lineSegments ref={lines}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[data.linePos, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color="#7c5cff"
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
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
        <Field />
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
