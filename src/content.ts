/**
 * Single source of truth for ALL site content.
 * Placeholders use the [BRACKET] convention — grep "[" here to audit what's
 * still missing before launch. Phase 2 (Eddy agent) will read this same file.
 */

export const identity = {
  name: "Himanshu Sharma",
  role: "Full-stack & AI developer",
  location: "India · working US/EU hours",
  email: "himanshu@thesoloshipper.com",
  linkedin: "https://www.linkedin.com/in/himanshu-sharma-2b10ba21a/",
  github: "https://github.com/Himmu1144",
  twitter: "https://x.com/TheSoloShipper",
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

export type GalleryItem = {
  /** Image path, or the video file path when `type` is "video". */
  src: string;
  caption: string;
  /** "video" renders a lazy <video> (poster + preload=none); default is image. */
  type?: "video";
  /** Poster frame shown before a video plays — this is the only byte cost on load. */
  poster?: string;
  /** "contain" shows the whole image letterboxed (for app windows / non-16:9
   *  shots); default crops to fill (good for tall website screenshots). */
  fit?: "contain" | "cover";
};

export type CaseStudy = {
  /** Long-form summary shown at the top of the detail panel. */
  summary: string;
  stack?: string[];
  gallery?: GalleryItem[];
  /** Live demo / trial access shown as a credentials block. */
  access?: {
    url?: string;
    /** Optional label for the primary link row (defaults to "URL"). */
    urlLabel?: string;
    /** Secondary link (e.g. source repo) rendered as its own row. */
    repo?: string;
    repoLabel?: string;
    email?: string;
    pass?: string;
    note?: string;
  };
  /** Extra call-outs (e.g. "bring your own Twilio number"). */
  notes?: string[];
};

export type ProjectDetail = CaseStudy & {
  title: string;
  cover: string;
  /** Per-project status line shown in the detail-panel header (top-right). */
  tag?: string;
};

export type WorkCategory = {
  id: string;
  name: string;
  tag: string;
  blurb: string;
  metric?: { value: string; label: string };
  image: string; // placeholder until real screenshots/renders provided
  /** Real thumbnail for the sky-map preview card (public path). */
  cover?: string;
  /** Full case study rendered when the card is opened. */
  detail?: CaseStudy;
  /** Multiple projects within this category (overrides detail when present). */
  details?: ProjectDetail[];
  constellation: {
    points: [number, number][];
    path: string;
    /** Relative brightness when this constellation is active. */
    glow?: number;
  };
};

export const workCategories: WorkCategory[] = [
  {
    id: "ai-voice-agents",
    name: "AI Voice Agents",
    tag: "FastAPI · Deepgram · Twilio · live",
    blurb:
      "A full AI voice-agent SaaS — businesses build custom bots and run inbound & outbound calls on a realtime STT→LLM→TTS pipeline. Sold and running for a real client.",
    image: "[IMG-VOICE]",
    cover: "/work/voice/cover.jpg",
    details: [
      {
        title: "Zorrow Voice AI",
        cover: "/work/voice/cover.jpg",
        summary:
          "Built a complete AI voice-agent SaaS from scratch — businesses create custom voice bots (prompt, voice, LLM), run outbound calling campaigns from uploaded contact lists, and handle inbound calls, all through a real-time STT→LLM→TTS pipeline with very low latency. The dashboard shows live transcripts, recordings, and outcomes per call, with credit-based billing and completion webhooks built in. Sold and running for a real client.",
        stack: [
          "FastAPI",
          "React",
          "Supabase",
          "Deepgram Voice Agent API",
          "Twilio",
        ],
        gallery: [
          {
            src: "/work/voice/shot1.jpg",
            caption: "Platform overview — live call activity, credits, and campaign stats",
          },
          {
            src: "/work/voice/shot2.jpg",
            caption: "Build a voice agent — persona, goals, and initial message, configured in minutes",
          },
          {
            src: "/work/voice/shot3.jpg",
            caption: "Every call captured — recording, full transcript, and webhook delivery per contact",
          },
          {
            src: "/work/voice/shot4.jpg",
            caption: "Every call logged with duration, cost, and recording — inbound and outbound",
          },
          {
            src: "/work/voice/shot5.jpg",
            caption: "Bring your own Twilio number — connect it and assign an agent in one step",
          },
          {
            src: "/work/voice/shot6.jpg",
            caption: "Webhook & integrations — send every call's data to your own CRM or HubSpot",
          },
        ],
        access: {
          url: "app.zorrowlabs.com",
          email: "fedility@gmail.com",
          pass: "fedilitypass123",
          note: "Add your own Twilio number in the dashboard to place and receive real calls with the agent.",
        },
      },
    ],
    // Cancer — Y shape: ι at top, chain down to δ, branching to α and β
    constellation: {
      points: [
        [55, 5],   // ι Cnc — top
        [50, 32],  // γ Cnc (Asellus Borealis)
        [45, 52],  // δ Cnc (Asellus Australis) — junction
        [70, 78],  // α Cnc (Acubens) — lower right
        [15, 82],  // β Cnc (Tarf) — lower left
      ],
      path: "M55 5 L50 32 L45 52 M45 52 L70 78 M45 52 L15 82",
    },
  },
  {
    id: "ai-automations",
    name: "AI Automations",
    tag: "n8n · HubSpot · AI enrichment",
    blurb:
      "AI-enriched B2B lead pipelines wired into real sales operations — leads gathered and verified from the web, scored for confidence, and synced straight into the CRM.",
    image: "[IMG-AUTOMATIONS]",
    cover: "/work/automations/shot2.jpg",
    details: [
      {
        title: "AI Lead Enrichment Pipeline",
        cover: "/work/automations/shot2.jpg",
        tag: "B2B lead enrichment · client project",
        summary:
          "A client's sales team was losing time on incomplete B2B lead data. I built an automated enrichment pipeline: you choose the industry you want leads from, and the workflow gathers matching businesses from the web, verifies them by checking which ones have live websites, then scrapes those sites for the details sales actually needs and consolidates everything in one place. An AI step judges how closely the scraped data matches its source and attaches a confidence score — records at 85% or above sync straight through to HubSpot, while anything below that threshold is flagged for review instead of quietly polluting the CRM. Requests are spaced out so the scraping stays within limits. The client reported 80% faster lead qualification and 25% higher conversion, with the sales team spending their time on high-potential prospects instead of research.",
        stack: [
          "n8n",
          "HubSpot",
          "Google Sheets",
          "Web Scraping",
          "AI Confidence Scoring",
        ],
        gallery: [
          {
            src: "/work/automations/shot1.jpg",
            fit: "contain",
            caption:
              "Intake — HubSpot contacts and sheet updates trigger the pipeline, filtering for leads that need enrichment",
          },
          {
            src: "/work/automations/shot2.jpg",
            fit: "contain",
            caption:
              "Enrichment — scraped data is AI-scored for accuracy, then routed by an 85% confidence threshold back to Sheets and HubSpot",
          },
        ],
      },
    ],
    // Cassiopeia — W shape (5 stars zigzagging)
    constellation: {
      points: [
        [5, 60],   // β Caph
        [25, 20],  // α Schedar
        [48, 55],  // γ Navi
        [70, 15],  // δ Ruchbah
        [95, 50],  // ε Segin
      ],
      path: "M5 60 L25 20 L48 55 L70 15 L95 50",
    },
  },
  {
    id: "crm-systems",
    name: "CRM Systems",
    tag: "OnlyBigCars · 10,600+ leads · in production",
    blurb:
      "Custom CRM for a car-servicing chain — lead management, job cards, PDF estimates, and analytics across multiple workshops.",
    metric: { value: "10,600+", label: "leads managed" },
    image: "[IMG-CRM]",
    cover: "/work/crm/cover.jpg",
    details: [
      {
        title: "OnlyBigCars",
        cover: "/work/crm/cover.jpg",
        tag: "10,600+ leads · in production",
        summary:
          "OnlyBigCars runs multiple car-service garages and needed a CRM to manage leads from calls, WhatsApp, and referrals — track them through servicing, generate job cards, and report revenue across locations. I built: lead management with advanced filters, service history and status timelines, job card generation with line-item pricing, auto-generated PDF estimates, and an analytics dashboard tracking GMV and volume over time. The system manages 10,600+ leads across multiple workshops.",
        stack: [
          "Next.js",
          "PostgreSQL",
          "WhatsApp Business API",
          "CallerDesk",
          "Website Form Integration",
          "Admin Panel",
          "PDF Generation",
        ],
        gallery: [
          {
            src: "/work/crm/shot1.jpg",
            caption: "Lead management — 10,600+ leads with filters and status tracking",
          },
          {
            src: "/work/crm/shot2.jpg",
            caption: "Job card — service line items, pricing, and estimate generation",
          },
          {
            src: "/work/crm/shot3.jpg",
            caption: "Analytics — revenue and volume tracked over 16 months",
          },
          {
            src: "/work/crm/shot4.jpg",
            caption: "Auto-generated PDF estimate sent to customers",
          },
          {
            src: "/work/crm/shot5.png",
            caption: "Admin panel — manage workshops, users, and system settings",
          },
        ],
      },
      {
        title: "LexTalk World",
        cover: "/work/lextalk/cover.jpg",
        tag: "Legal conferences · in production",
        summary:
          "LexTalkWorld runs legal conferences across multiple cities and needed one system to manage speaker outreach, delegate registrations, sponsors, and automated follow-ups. I built a custom CRM with: Kanban pipelines per event, lead detail pages with full interaction history, rule-based email automation with merge tags, an analytics dashboard, role-based multi-user access, and bulk contact import. The team now manages thousands of contacts across multiple users without needing a developer for daily operations.",
        stack: [
          "Next.js",
          "PostgreSQL",
          "Email Automation",
          "Role-based Access",
          "Admin Panel",
        ],
        gallery: [
          {
            src: "/work/lextalk/shot1.jpg",
            caption: "Lead pipeline — Kanban view with drag-and-drop stages",
          },
          {
            src: "/work/lextalk/shot2.jpg",
            caption: "Lead detail — contact info, status timeline, email thread",
          },
          {
            src: "/work/lextalk/shot3.jpg",
            caption: "Email automation — templates with merge tags and trigger rules",
          },
          {
            src: "/work/lextalk/shot4.jpg",
            caption: "Admin dashboard — KPIs, pipeline funnel, leads by event",
          },
          {
            src: "/work/lextalk/shot5.jpg",
            caption: "User management — roles, status, and access control",
          },
        ],
      },
    ],
    // Leo — sickle (reversed question mark head) + triangle hindquarters
    constellation: {
      points: [
        [30, 68],  // α Leo (Regulus) — brightest, base of sickle
        [33, 50],  // η Leo
        [40, 32],  // γ Leo (Algieba)
        [32, 16],  // ζ Leo (Adhafera)
        [20, 12],  // μ Leo (Rasalas)
        [12, 26],  // ε Leo — sickle hook end
        [68, 42],  // δ Leo (Zosma)
        [90, 52],  // β Leo (Denebola) — tail
        [62, 72],  // θ Leo (Chertan)
      ],
      path: "M30 68 L33 50 L40 32 L32 16 L20 12 L12 26 M33 50 L68 42 L90 52 L62 72 L68 42 M62 72 L30 68",
    },
  },
  {
    id: "web-saas",
    name: "Web & SaaS & Apps",
    tag: "VahanOne · live",
    blurb:
      "SaaS platform to track vehicle RC, insurance, PUC and challans on live government data — with an AI inspection module that prices vehicles and flags damage. Built for a funded startup.",
    image: "[IMG-SAAS]",
    cover: "/work/vahanone/demo-poster.jpg",
    details: [
      {
        title: "VahanOne",
        cover: "/work/vahanone/demo-poster.jpg",
        tag: "Funded startup · live",
        summary:
          "Built a full SaaS platform for a funded startup. The product lets users track vehicle RC validity, insurance, PUC, and pending challans in one dashboard using live Indian government data. The AI inspection module takes a vehicle's RC number and photo, fetches vehicle details, predicts market price using a trained ML model, and marks damaged areas on the image. Built the complete stack: landing page, auth, dashboard, API integrations, and the AI inspection pipeline.",
        stack: [
          "Next.js",
          "Supabase",
          "FastAPI",
          "YOLOv8",
          "Gemini API",
          "Custom Dataset",
          "Vahan API",
        ],
        gallery: [
          {
            type: "video",
            src: "/work/vahanone/demo.mp4",
            poster: "/work/vahanone/demo-poster.jpg",
            caption:
              "Product walkthrough — dashboard with live vehicle data and the AI inspection module",
          },
        ],
      },
      {
        title: "AiEdukator",
        cover: "/work/aiedukator/demo-poster.jpg",
        tag: "Startup · live",
        summary:
          "Built an education platform covering the full NCERT question bank for classes 11–12 plus major government and entrance exams — UPSC, SSC, NEET, JEE and more — each with multiple mock tests. Students practice and study subject by subject in an organized way, with hand-built visual elements that make the questions more engaging than a plain paper. A Duolingo-style layer gamifies the experience with streaks and XP to keep learners coming back. Built the full stack: Next.js front end, Django back end, SEO optimization, Lottie animations, Razorpay payments, and an admin panel to manage question banks and papers.",
        stack: [
          "Next.js",
          "Django",
          "Supabase",
          "Razorpay",
          "Lottie",
          "SEO Optimization",
          "Admin Panel",
        ],
        access: { url: "aiedukator.com" },
        gallery: [
          {
            type: "video",
            src: "/work/aiedukator/demo.mp4",
            poster: "/work/aiedukator/demo-poster.jpg",
            caption:
              "Product walkthrough — NCERT and exam question banks, mock tests, and gamified streaks and XP",
          },
        ],
      },
    ],
    // Cygnus (Northern Cross) — long cross shape, wings spread
    constellation: {
      points: [
        [50, 5],   // Deneb (α) — tail
        [50, 38],  // γ Sadr — center cross
        [18, 30],  // ε Gienah — left wing
        [82, 30],  // δ — right wing
        [50, 68],  // η — lower body
        [50, 95],  // β Albireo — beak
      ],
      path: "M50 5 L50 38 L50 68 L50 95 M18 30 L50 38 L82 30",
    },
  },
  {
    id: "internal-tools",
    name: "Internal Tools",
    tag: "Automated reporting · in production",
    blurb:
      "An automated reporting system that pulls data from the CRM, iOS and Android apps, website and ad channels, then pushes scheduled business reports straight to the owner's WhatsApp.",
    image: "[IMG-TOOLS]",
    cover: "/work/internal-tools/shot2.jpg",
    details: [
      {
        title: "Automated Business Reports",
        cover: "/work/internal-tools/shot2.jpg",
        tag: "Car-servicing company · in production",
        summary:
          "A reporting system built for a car-servicing company whose data was spread across the CRM, their iOS and Android apps, the website, checkout, and paid and organic ad channels. It consolidates all of it and generates image reports automatically — three times a day (morning, afternoon and evening) plus monthly — and delivers them to the owner's WhatsApp, so the business can be read from a phone without anyone opening a dashboard. Each report breaks down lead volume by source with month-to-date figures against the previous month and the percentage change, conversion counts and rates per channel, lead quality split across retail, luxury, duplicate and test leads, and per-agent conversion performance for the day.",
        gallery: [
          {
            src: "/work/internal-tools/shot1.jpg",
            fit: "contain",
            caption:
              "Reports arrive on the owner's WhatsApp on schedule — no dashboard to open",
          },
          {
            src: "/work/internal-tools/shot2.jpg",
            caption:
              "Month-to-date order and lead flow by source, with change against the previous month",
          },
          {
            src: "/work/internal-tools/shot3.jpg",
            fit: "contain",
            caption:
              "Lead quality per source — retail, luxury, duplicate and test leads separated out",
          },
          {
            src: "/work/internal-tools/shot4.jpg",
            fit: "contain",
            caption:
              "Per-agent conversion performance for the day (names redacted)",
          },
        ],
      },
    ],
    // Corona Borealis — open semicircle arc (crown)
    constellation: {
      points: [
        [5, 65],   // θ CrB
        [18, 38],  // β Nusakan
        [38, 18],  // α Alphecca (brightest)
        [62, 20],  // γ CrB
        [80, 40],  // δ CrB
        [92, 65],  // ε CrB
      ],
      path: "M5 65 L18 38 L38 18 L62 20 L80 40 L92 65",
    },
  },
  {
    id: "experiments",
    name: "Own Products",
    tag: "VibeSync · Mentos",
    blurb:
      "VibeSync, Mentos and other things built for the joy of it — a VS Code extension that makes AI coding ambient, and more.",
    image: "[IMG-EXPERIMENTS]",
    cover: "/work/vibesync/demo-poster.jpg",
    details: [
      {
        title: "VibeSync",
        cover: "/work/vibesync/demo-poster.jpg",
        tag: "VS Code extension · 2,200+ downloads",
        summary:
          "A VS Code extension that turns AI coding into an ambient experience. It reads five states from your AI assistant — idle, thinking, editing, waiting for input, and complete — and maps each to real-world feedback: TP-Link Tapo smart lights shift color, a glow pulses around the editor, themed sound packs play on state changes, and a sidebar mascot reacts to the activity. It also tracks coding time with a calendar heatmap, hours, and commit counts, and ships five built-in themes plus custom colors. I built it for my own vibecoding sessions — it's now published with 2,200+ downloads.",
        stack: [
          "TypeScript",
          "VS Code Extension API",
          "TP-Link Tapo API",
          "Claude Code",
        ],
        access: {
          url: "open-vsx.org/extension/vibesynctech/vibesync",
          urlLabel: "Download",
          repo: "github.com/vibesynctech/vibesync",
          repoLabel: "Source",
          note: "Open source · 2,200+ downloads on Open VSX.",
        },
        gallery: [
          {
            type: "video",
            src: "/work/vibesync/demo.mp4",
            poster: "/work/vibesync/demo-poster.jpg",
            caption:
              "The room lights, screen glow, and sidebar mascot reacting live to the AI coding state",
          },
        ],
      },
      {
        title: "Mentos",
        cover: "/work/mentos/shot1.png",
        tag: "Windows app · 7,800+ downloads",
        summary:
          "A Windows app that autotypes your code anywhere while preserving indentation and syntax. Paste your code into Mentos, place the cursor wherever you need it, and it types the whole thing out with formatting intact. Built for the places where copy-paste is disabled — remote desktops, locked-down VDIs, and similar environments — where pasting code would otherwise mangle every indent. Published on Softpedia with 7,800+ downloads.",
        access: {
          url: "softpedia.com/get/Programming/File-Editors/Mentos.shtml",
          urlLabel: "Download",
          note: "7,800+ downloads on Softpedia.",
        },
        gallery: [
          {
            src: "/work/mentos/shot1.png",
            fit: "contain",
            caption:
              "Paste code, hit Mentos!, then place the cursor — it autotypes with indentation intact",
          },
        ],
      },
    ],
    // Gemini — two parallel lines from Castor & Pollux down to shared feet
    constellation: {
      points: [
        [32, 5],   // Castor (α)
        [52, 10],  // Pollux (β)
        [28, 32],  // τ Gem
        [55, 36],  // κ Gem
        [22, 58],  // ε Mebsuta
        [60, 60],  // δ Wasat
        [18, 85],  // μ Tejat
        [55, 90],  // γ Alhena
      ],
      path: "M32 5 L28 32 L22 58 L18 85 M52 10 L55 36 L60 60 L55 90 M32 5 L52 10 M28 32 L55 36",
    },
  },
];

/** Placeholder-only client data for the systems-in-orbit section. Replace each
 * bracketed value only after the corresponding client has approved its use. */
export type OrbitClient = {
  name: string;
  logo?: string;
  color: string;
  built: string;
  outcome?: string;
  /** Category id the "View case study" button opens. */
  workId?: string;
  /** Which project inside that category (matched on ProjectDetail.title).
   *  Without it the panel lands on the category's first project. */
  workProject?: string;
};

export const orbitClients: OrbitClient[] = [
  {
    name: "Fedility Soft Solutions",
    logo: "/clients/fidelity.png",
    color: "#F60016",
    built:
      "A voice-agent platform they use to build and deliver AI voice agents to their own clients.",
  },
  {
    name: "OnlyBigCars",
    logo: "/clients/onlybigcars.png",
    color: "#E71B22",
    built:
      "Custom CRM with WhatsApp automation, telephony integration and an admin panel. Also built their website.",
    outcome: "10,600+ leads in production",
    workId: "crm-systems",
    workProject: "OnlyBigCars",
  },
  {
    name: "LexTalk World",
    logo: "/clients/lextalkworld.png",
    color: "#F7CA00",
    built:
      "Custom CRM with email integration and automated follow-ups across their events.",
    workId: "crm-systems",
    workProject: "LexTalk World",
  },
  {
    name: "VahanOne",
    logo: "/clients/vahanone.png",
    color: "#C99E37",
    built:
      "SaaS for instant car price estimates from photos, plus full vehicle records (insurance, challan, PUC) from a registration number.",
    workId: "web-saas",
    workProject: "VahanOne",
  },
  {
    name: "StockGeeks",
    logo: "/clients/stockgeeks.png",
    color: "#13F41E",
    built:
      "Bloomberg-terminal-style AI stock analyst that tracks watchlists, reads news and reports, and cross-checks multiple LLMs for unbiased daily predictions. Also built their website.",
  },
  {
    name: "AiEdukator",
    logo: "/clients/aiedukator.png",
    color: "#417CE7",
    built:
      "A complete education platform for interactive study, practice and mock tests.",
    workId: "web-saas",
    workProject: "AiEdukator",
  },
  {
    name: "ClickAway Creators",
    logo: "/clients/clickaway.png",
    color: "#F77F1E",
    built:
      "Android and iOS apps for lawyers: event details, ticketing and in-app networking.",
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

/** Inbox the offer CTAs open a pre-filled draft to. */
export const inquiryEmail = "himanshu@thesoloshipper.com";

/**
 * Builds a `mailto:` with subject and body pre-filled, so a visitor only has to
 * fill the blanks and hit send. `mailto:` (not a Gmail-specific compose URL) so
 * it opens whatever mail app they actually use, on desktop and mobile alike.
 */
export function inquiryMailto(topic?: string) {
  const subject = topic ? `Project enquiry: ${topic}` : "New project enquiry";
  const body = [
    "Hi Himanshu,",
    "",
    topic
      ? `I'd like to talk about ${topic}.`
      : "I'd like to talk about a project.",
    "",
    "What my business does:",
    "What I need:",
    "Timeline:",
    "",
    "Thanks,",
  ].join("\r\n");
  return `mailto:${inquiryEmail}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

export type Offer = {
  name: string;
  /** One-line promise shown under the title. */
  promise: string;
  scope: string[];
  price: string;
  turnaround: string;
  /** Credibility line above the CTA. `workId` deep-links to that case study. */
  proof?: { label: string; value?: string; workId?: string };
};

export const offers: Offer[] = [
  {
    name: "AI Voice Agent Setup",
    promise:
      "Your business answers every call, 24/7, in a natural human voice.",
    scope: [
      "Custom voice agent trained on your business, scripts, and FAQs",
      "Books appointments straight into your calendar",
      "Call transcripts, recordings, and summaries after every call",
      "Handoff to a human when it matters, plus CRM/lead logging",
    ],
    price: "From $500 setup",
    turnaround: "5–7 days",
    proof: {
      label: "Call my live demo agent",
      value: "[DEMO-NUMBER]",
      workId: "ai-voice-agents",
    },
  },
  {
    name: "WhatsApp & Messaging Automation",
    promise:
      "Follow up with every lead automatically — where they actually reply.",
    scope: [
      "Official WhatsApp Business API setup and template approvals",
      "Status-triggered message flows (welcome, reminders, follow-ups, re-engagement)",
      "Auto-generated PDFs sent in-chat: quotes, invoices, receipts",
      "Connected to your CRM, or built into a new one",
    ],
    price: "From $500",
    turnaround: "5–7 days",
    proof: {
      label: "Running in production on 10,600+ leads",
      workId: "internal-tools",
    },
  },
  {
    name: "Custom CRM & AI Automation",
    promise: "The internal system your business actually runs on.",
    scope: [
      "Custom CRM: lead pipelines, role-based access, dashboards, reporting",
      "AI where it pays off: lead scoring, summaries, document extraction, drafting",
      "Workflow automation (n8n / Make) and third-party API integrations",
      "Rescue work: fix, secure, and productionize an app that was AI-built",
    ],
    price: "From $1,200",
    turnaround: "2–3 weeks",
    proof: { label: "See case studies", workId: "crm-systems" },
  },
];

export const howIWork = [
  {
    title: "Milestone based payment",
    detail:
      "Payment is split across delivered milestones, so you're never funding a big bet upfront.",
  },
  {
    title: "Proof before payment",
    detail:
      "First working module delivered before most of the payment is due except the small advance for project kickoff.",
  },
  {
    title: "US/EU hours availability",
    detail:
      "I overlap with US and EU working hours, so calls and quick turnarounds happen the same day.",
  },
  {
    title: "You see progress, not reports",
    detail:
      "Short video walkthroughs of what's actually built, plus a quick call whenever something needs a real conversation.",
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
