import { ImageResponse } from "next/og";
import { hero, identity } from "@/content";

export const alt = "Himanshu Sharma — I build AI systems that run real businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Share card. Deliberately uses the default sans rather than Space Grotesk:
 * ImageResponse needs the font binary shipped alongside it, which is a fragile
 * extra dependency for a single static image.
 */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0a0b",
          padding: "72px 80px",
          position: "relative",
        }}
      >
        {/* violet bloom, mirrors the site's accent lighting */}
        <div
          style={{
            position: "absolute",
            top: -260,
            right: -160,
            width: 700,
            height: 700,
            borderRadius: 9999,
            background: "radial-gradient(circle, rgba(124,92,255,0.42) 0%, rgba(124,92,255,0) 70%)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 40, height: 3, background: "#7c5cff", display: "flex" }} />
          <div style={{ color: "#7c5cff", fontSize: 24, letterSpacing: 6, fontWeight: 600 }}>
            {identity.role.toUpperCase()}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ color: "#f4f4f5", fontSize: 82, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>
            {hero.headlineLine1}
          </div>
          <div style={{ color: "#7c5cff", fontSize: 82, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2 }}>
            {hero.headlineLine2}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* Satori needs an explicit display on anything with >1 child, so every
              leaf below holds exactly one pre-built string. */}
          <div style={{ color: "#a1a1aa", fontSize: 27, display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: "#f4f4f5", fontWeight: 700 }}>
              {`${hero.stat.value.toLocaleString("en-US")}${hero.stat.suffix}`}
            </span>
            <span>{hero.stat.tail}</span>
          </div>
          <div style={{ display: "flex", color: "#f4f4f5", fontSize: 30, fontWeight: 700 }}>
            <span>{identity.name.toLowerCase()}</span>
            <span style={{ color: "#7c5cff" }}>.</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
