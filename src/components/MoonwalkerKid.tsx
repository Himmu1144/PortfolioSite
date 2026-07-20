type MoonwalkerFrame = "idle" | "step-left" | "passing" | "step-right";

type MoonwalkerKidProps = {
  /** A deterministic pose makes the character easy to test and reuse in the walk loop. */
  frame?: MoonwalkerFrame;
  className?: string;
  label?: string;
};

type Pose = {
  bob: number;
  lean: number;
  frontLeg: string;
  backLeg: string;
  frontArm: string;
  backArm: string;
};

const poses: Record<MoonwalkerFrame, Pose> = {
  idle: {
    bob: 0,
    lean: 0,
    frontLeg: "M82 143 Q88 158 91 173 Q94 177 101 176 L108 174 Q110 171 107 169 L100 169 L94 142",
    backLeg: "M72 143 Q68 158 68 173 Q69 177 76 177 L83 176 Q85 173 82 171 L76 170 L81 143",
    frontArm: "M91 101 Q103 112 108 126 Q111 130 115 128 Q118 126 115 122 Q107 106 97 96",
    backArm: "M64 101 Q55 111 52 124 Q51 129 56 130 Q60 130 61 126 Q65 113 73 104",
  },
  "step-left": {
    bob: -2,
    lean: 2.5,
    frontLeg: "M82 143 Q95 157 106 167 Q110 171 117 168 L121 165 Q122 161 118 160 L112 161 L94 142",
    backLeg: "M72 143 Q64 159 57 169 Q55 174 61 177 L69 178 Q72 176 70 172 L65 169 L81 143",
    frontArm: "M91 101 Q103 108 112 116 Q116 119 119 116 Q121 112 117 109 Q104 95 97 94",
    backArm: "M64 101 Q56 114 56 130 Q57 134 62 133 Q65 132 64 127 Q64 114 73 104",
  },
  passing: {
    bob: 0,
    lean: 0.5,
    frontLeg: "M82 143 Q85 158 88 173 Q91 177 98 176 L105 174 Q106 171 103 169 L97 169 L94 142",
    backLeg: "M72 143 Q70 159 72 173 Q74 177 80 176 L87 174 Q88 171 85 169 L80 169 L81 143",
    frontArm: "M91 101 Q102 111 106 124 Q109 128 113 126 Q116 124 113 120 Q106 104 97 96",
    backArm: "M64 101 Q56 109 55 123 Q54 128 59 129 Q63 128 63 124 Q65 112 73 104",
  },
  "step-right": {
    bob: -1,
    lean: -2.5,
    frontLeg: "M82 143 Q76 158 69 169 Q67 174 73 177 L81 178 Q84 176 82 172 L77 169 L94 142",
    backLeg: "M72 143 Q84 157 96 167 Q100 171 107 168 L111 165 Q112 161 108 160 L102 161 L81 143",
    frontArm: "M91 101 Q101 114 102 130 Q103 134 108 133 Q111 132 110 127 Q108 112 97 94",
    backArm: "M64 101 Q54 108 48 118 Q46 122 50 125 Q54 126 57 122 Q64 110 73 104",
  },
};

/**
 * Ground Control's paper-cut astronaut. The four poses are intentionally
 * explicit instead of CSS-only transforms so foot placement remains tied to
 * distance travelled when the movement loop is added.
 */
export default function MoonwalkerKid({
  frame = "idle",
  className = "",
  label = "Paper-cut astronaut kid",
}: MoonwalkerKidProps) {
  const pose = poses[frame];

  return (
    <svg
      viewBox="0 0 160 190"
      className={`moonwalker-kid kid-silhouette ${className}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id="moonwalker-visor" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#bca8ff" stopOpacity="0.62" />
          <stop offset="0.47" stopColor="#4d347f" stopOpacity="0.16" />
          <stop offset="1" stopColor="#0c0c13" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <g transform={`translate(0 ${pose.bob}) rotate(${pose.lean} 80 140)`}>
        {/* backpack sits behind the suit like a separately cut piece of paper */}
        <path
          d="M53 86 Q43 89 43 105 L46 134 Q47 140 55 139 L68 135 L68 91 Z"
          fill="#09090f"
          stroke="rgba(143, 100, 255, 0.72)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M48 101 L62 98 M49 111 L63 108" stroke="rgba(166, 126, 255, 0.38)" strokeWidth="1.5" />

        {/* rear limb first keeps the paper-cut layering readable */}
        <path d={pose.backArm} fill="none" stroke="#0c0c13" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.backArm} fill="none" stroke="rgba(150, 113, 255, 0.38)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.backLeg} fill="none" stroke="#0c0c13" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.backLeg} fill="none" stroke="rgba(150, 113, 255, 0.32)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* soft, irregular suit silhouette */}
        <path
          d="M62 94 Q64 82 77 80 Q91 80 98 91 L101 135 Q96 146 82 147 Q66 147 60 136 Z"
          fill="#0c0c13"
          stroke="rgba(171, 136, 255, 0.78)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M65 111 Q80 116 98 109 M64 126 Q80 130 99 124" fill="none" stroke="rgba(173, 137, 255, 0.3)" strokeWidth="1.25" />
        <path d="M79 88 L80 139" stroke="rgba(186, 155, 255, 0.24)" strokeWidth="1.4" />
        <rect x="68" y="116" width="10" height="9" rx="2" fill="#171322" stroke="rgba(185, 149, 255, 0.56)" strokeWidth="1" />
        <circle cx="72" cy="120.5" r="1.2" fill="#9f7dff" />

        <path d={pose.frontLeg} fill="none" stroke="#0c0c13" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.frontLeg} fill="none" stroke="rgba(177, 142, 255, 0.62)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.frontArm} fill="none" stroke="#0c0c13" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d={pose.frontArm} fill="none" stroke="rgba(177, 142, 255, 0.62)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* oversized helmet: dark cut paper, violet rim, a small readable visor */}
        <path
          d="M52 65 Q52 42 70 29 Q87 18 106 30 Q120 39 120 61 Q120 78 106 86 L72 88 Q55 82 52 65 Z"
          fill="#0c0c13"
          stroke="rgba(166, 122, 255, 0.95)"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M60 60 Q62 43 76 36 Q91 29 104 38 Q112 44 112 58 Q111 71 103 76 Q87 80 72 76 Q61 71 60 60 Z"
          fill="url(#moonwalker-visor)"
          stroke="rgba(205, 191, 255, 0.54)"
          strokeWidth="1.65"
        />
        <path d="M67 48 Q77 36 91 38" fill="none" stroke="rgba(245, 242, 255, 0.48)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M55 70 Q62 84 73 87" fill="none" stroke="rgba(196, 170, 255, 0.48)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="110" cy="67" r="2.4" fill="#9c78ff" opacity="0.85" />
      </g>
    </svg>
  );
}

export type { MoonwalkerFrame };
