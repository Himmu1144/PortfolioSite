/**
 * Single source of truth for ALL site content.
 * Placeholders use the [BRACKET] convention — grep "[" here to audit what's
 * still missing before launch. Phase 2 (Eddy agent) will read this same file.
 */

export const identity = {
  name: "Himanshu Sharma",
  role: "Full-stack & AI developer",
  location: "India · working US/EU hours",
  email: "himmu1144@gmail.com",
  linkedin: "[LINKEDIN-URL]",
  github: "[GITHUB-URL]",
  calendar: "[CALENDAR-URL]",
  demoNumber: "[DEMO-NUMBER]", // Zorrow voice agent live demo line
};

export const hero = {
  headlineLine1: "I build AI systems",
  headlineLine2: "that run real businesses.", // line 2 rendered in accent
  stat: {
    value: 10600,
    suffix: "+",
    tail: "leads handled by my AI systems — in production",
  },
  ctaPrimary: { label: "See the work", href: "#work" },
  ctaSecondary: { label: "Call my AI agent", href: "#work", note: "[DEMO-NUMBER]" },
};

export type WorkCategory = {
  id: string;
  name: string;
  tag: string;
  blurb: string;
  metric?: { value: string; label: string };
  image: string; // placeholder until real screenshots/renders provided
  constellation: { points: [number, number][]; path: string };
};

export const workCategories: WorkCategory[] = [
  {
    id: "ai-voice-agents",
    name: "AI Voice Agents",
    tag: "LiveKit · live demo",
    blurb:
      "A platform for creating and deploying AI voice agents on a LiveKit realtime pipeline. Call the demo line and talk to one.",
    image: "[IMG-VOICE]",
    // A microphone drawn in stars: capsule head, stem, base
    constellation: {
      points: [
        [38, 16],
        [50, 10],
        [62, 16],
        [66, 32],
        [62, 46],
        [50, 52],
        [38, 46],
        [34, 32],
        [50, 64],
        [38, 74],
        [62, 74],
      ],
      path: "M50 10 L62 16 L66 32 L62 46 L50 52 L38 46 L34 32 L38 16 Z M50 52 L50 64 M38 74 L50 64 L62 74",
    },
  },
  {
    id: "ai-automations",
    name: "AI Automations",
    tag: "n8n · WhatsApp · AI APIs",
    blurb:
      "Workflow automations wired into real operations — n8n / Make pipelines, WhatsApp Business API flows with Meta approvals handled, OpenAI / Gemini / Claude integrations.",
    image: "[IMG-AUTOMATIONS]",
    // A workflow network: hub star with spokes to an outer ring of nodes
    constellation: {
      points: [
        [50, 46],
        [50, 14],
        [78, 30],
        [80, 62],
        [50, 82],
        [20, 62],
        [22, 30],
      ],
      path: "M50 46 L50 14 M50 46 L78 30 M50 46 L80 62 M50 46 L50 82 M50 46 L20 62 M50 46 L22 30 M50 14 L78 30 L80 62 L50 82 L20 62 L22 30 Z",
    },
  },
  {
    id: "crm-systems",
    name: "CRM Systems",
    tag: "OnlyBigCars · LexTalk · in production",
    blurb:
      "Custom CRMs used daily by real sales teams — OnlyBigCars with the full WhatsApp lifecycle automated, and LexTalk for event management.",
    metric: { value: "10,600+", label: "leads managed" },
    image: "[IMG-CRM]",
    // A sales funnel: wide star row narrowing to a single spout star
    constellation: {
      points: [
        [20, 16],
        [50, 12],
        [80, 16],
        [35, 38],
        [65, 38],
        [44, 58],
        [56, 58],
        [50, 78],
      ],
      path: "M20 16 L50 12 L80 16 M20 16 L35 38 L44 58 L50 78 M80 16 L65 38 L56 58 L50 78 M35 38 L65 38",
    },
  },
  {
    id: "web-saas",
    name: "Web & SaaS & Apps",
    tag: "VahanOne · live",
    blurb: "[VAHANONE-DETAILS] — live SaaS products, built and shipped.",
    image: "[IMG-SAAS]",
    // A browser window: star rectangle, top bar, two tab-dot stars
    constellation: {
      points: [
        [18, 24],
        [50, 20],
        [82, 24],
        [82, 48],
        [82, 72],
        [50, 76],
        [18, 72],
        [18, 48],
        [27, 31],
        [37, 31],
      ],
      path: "M18 24 L50 20 L82 24 L82 48 L82 72 L50 76 L18 72 L18 48 Z M18 38 L82 38",
    },
  },
  {
    id: "internal-tools",
    name: "Internal Tools",
    tag: "[INTERNAL-TOOLS-TAG]",
    blurb: "[INTERNAL-TOOLS-DETAILS] — details coming.",
    image: "[IMG-TOOLS]",
    // A wrench: open C-shaped head, long diagonal handle
    constellation: {
      points: [
        [32, 16],
        [20, 26],
        [24, 40],
        [38, 36],
        [52, 52],
        [66, 66],
        [78, 80],
      ],
      path: "M32 16 L20 26 L24 40 L38 36 M38 36 L52 52 L66 66 L78 80 M32 16 L38 36",
    },
  },
  {
    id: "experiments",
    name: "Experiments",
    tag: "VibeSync · Mentos",
    blurb:
      "[PERSONAL-PROJECTS-DETAILS] — VibeSync, Mentos and other things built for the joy of it.",
    image: "[IMG-EXPERIMENTS]",
    // A lab flask: narrow neck flaring into a triangular body
    constellation: {
      points: [
        [44, 12],
        [56, 12],
        [44, 32],
        [56, 32],
        [28, 70],
        [72, 70],
        [38, 82],
        [62, 82],
      ],
      path: "M44 12 L56 12 M44 12 L44 32 L28 70 L38 82 L62 82 L72 70 L56 32 L56 12",
    },
  },
];

export type WorkProject = {
  id: string;
  name: string;
  tag: string;
  blurb: string; // one-liner for the hover preview
  metric?: { value: string; label: string };
  /** Unique constellation glyph: star points (0-100 space) + connecting path */
  constellation: { points: [number, number][]; path: string };
  expanded: {
    summary: string;
    highlights: string[];
    videos?: { placeholder: string; duration: string; label: string }[];
    cta?: { label: string; note: string };
    link?: string;
  };
};

export const workProjects: WorkProject[] = [
  {
    id: "voice",
    name: "AI Voice Agents",
    tag: "LiveKit · live demo",
    blurb: "A platform for creating and deploying AI voice agents.",
    constellation: {
      points: [
        [10, 60],
        [30, 40],
        [50, 60],
        [70, 35],
        [90, 50],
      ],
      path: "M10 60 L30 40 L50 60 L70 35 L90 50",
    },
    expanded: {
      summary:
        "A platform I built for creating and deploying AI voice agents, on a LiveKit realtime audio pipeline. Don't take my word for it — call the demo line and talk to one.",
      highlights: [
        "Create and deploy voice agents from a dashboard",
        "LiveKit-based realtime audio pipeline",
        "Currently being polished for public showing",
      ],
      cta: { label: "Call the live agent", note: "[DEMO-NUMBER]" },
    },
  },
  {
    id: "automations",
    name: "Automations",
    tag: "n8n · WhatsApp · AI APIs",
    blurb: "Workflow automations wired into real business operations.",
    constellation: {
      points: [
        [50, 12],
        [82, 32],
        [76, 68],
        [46, 84],
        [16, 62],
        [22, 28],
      ],
      path: "M50 12 L82 32 L76 68 L46 84 L16 62 L22 28 Z",
    },
    expanded: {
      summary:
        "AI workflow automation and integrations — n8n / Make pipelines, OpenAI / Gemini / Claude APIs, and WhatsApp Business API flows with Meta template approvals handled.",
      highlights: [
        "[AUTOMATIONS-LIST] — specific automation types to be added",
        "WhatsApp Business API: status-triggered flows, PDF generation & delivery",
        "Meta compliance & template approvals — no banned numbers",
      ],
    },
  },
  {
    id: "crm",
    name: "CRM Systems",
    tag: "OnlyBigCars · LexTalk · in production",
    blurb: "Custom CRMs used daily by real sales teams.",
    metric: { value: "10,600+", label: "leads managed" },
    constellation: {
      points: [
        [14, 18],
        [86, 18],
        [62, 52],
        [52, 84],
        [42, 52],
      ],
      path: "M14 18 L86 18 L62 52 L52 84 L42 52 L14 18",
    },
    expanded: {
      summary:
        "OnlyBigCars: custom CRM for a car-servicing chain — 10,600+ leads managed, with the full WhatsApp lifecycle automated: welcome on new lead, appointment confirmations, reminders, auto-generated job-card and estimate PDFs, payment receipts, completion messages, and 6-month re-service campaigns. LexTalk: CRM for an event-management company — pipeline, client records, dashboards.",
      highlights: [
        "Live in production, used daily by sales teams",
        "WhatsApp Business API automation tied to lead status",
        "Auto-generated PDFs (job cards, estimates, receipts) sent via WhatsApp",
        "Admin panel, lead pipeline, telephony integration",
      ],
      videos: [
        { placeholder: "[LOOM-OBC]", duration: "55s", label: "OnlyBigCars demo" },
        { placeholder: "[LOOM-LEXTALK]", duration: "44s", label: "LexTalk walkthrough" },
      ],
    },
  },
  {
    id: "vahanone",
    name: "VahanOne",
    tag: "SaaS · live",
    blurb: "[VAHANONE-DETAILS] — a live SaaS product.",
    constellation: {
      points: [
        [14, 80],
        [40, 56],
        [62, 46],
        [86, 20],
        [76, 62],
      ],
      path: "M14 80 L40 56 L62 46 L86 20 M62 46 L76 62",
    },
    expanded: {
      summary: "[VAHANONE-DETAILS] — details and link coming.",
      highlights: [],
      link: "[VAHANONE-URL]",
    },
  },
  {
    id: "vibesync",
    name: "VibeSync",
    tag: "[VIBESYNC-TAG]",
    blurb: "[VIBESYNC-DETAILS]",
    constellation: {
      points: [
        [18, 70],
        [34, 28],
        [54, 54],
        [76, 24],
        [86, 64],
      ],
      path: "M18 70 L34 28 L54 54 L76 24 L86 64",
    },
    expanded: {
      summary: "[VIBESYNC-DETAILS] — details coming.",
      highlights: [],
    },
  },
  {
    id: "mentos",
    name: "Mentos",
    tag: "[MENTOS-TAG]",
    blurb: "[MENTOS-DETAILS]",
    constellation: {
      points: [
        [10, 76],
        [28, 28],
        [50, 58],
        [72, 26],
        [90, 74],
      ],
      path: "M10 76 L28 28 L50 58 L72 26 L90 74",
    },
    expanded: {
      summary: "[MENTOS-DETAILS] — details coming.",
      highlights: [],
    },
  },
];

export const offers = [
  {
    name: "AI Voice Receptionist",
    scope: [
      "Voice agent answering your business line 24/7",
      "Trained on your services, pricing, FAQs",
      "Books appointments into your calendar",
      "Call summaries delivered to you",
    ],
    price: "[PRICE-VOICE]",
    turnaround: "[TURNAROUND-VOICE]",
  },
  {
    name: "WhatsApp Automation Flow",
    scope: [
      "WhatsApp Business API setup + Meta template approvals",
      "Automated flows tied to your lead/order statuses",
      "PDF generation & delivery (invoices, estimates, receipts)",
      "Compliance handled — no banned numbers",
    ],
    price: "[PRICE-WHATSAPP]",
    turnaround: "[TURNAROUND-WHATSAPP]",
  },
  {
    name: "AI Workflow Automation",
    scope: [
      "n8n / Make workflow design & build",
      "OpenAI / Gemini / Claude API integrations",
      "Connected to your existing tools (CRM, sheets, email)",
      "Documented + handed over, or maintained monthly",
    ],
    price: "[PRICE-WORKFLOW]",
    turnaround: "[TURNAROUND-WORKFLOW]",
  },
];

export const howIWork = [
  {
    title: "Milestone-based payment",
    detail: "You pay per delivered milestone — not big upfront bets.",
  },
  {
    title: "Proof before payment",
    detail: "First working module delivered before most of the payment is due.",
  },
  {
    title: "US-hours availability",
    detail: "I overlap with US/EU working hours for calls and quick turnarounds.",
  },
  {
    title: "Async video updates",
    detail: "Short Loom updates on progress — see it working, don't read about it.",
  },
];

export const stack = [
  "Next.js",
  "React",
  "Node.js",
  "Python / FastAPI",
  "PostgreSQL",
  "MongoDB",
  "Tailwind",
  "LiveKit",
  "WhatsApp Business API",
  "OpenAI / Gemini / Claude APIs",
  "n8n / Make",
];
