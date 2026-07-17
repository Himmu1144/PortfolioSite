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
  headline: "I build AI systems that run real businesses.",
  subline:
    "Voice agents, WhatsApp automation, and CRMs — live in production, used daily by real teams. Not demos. Not prototypes.",
  metrics: [
    { value: 10600, suffix: "+", label: "leads managed in production" },
    { value: 2, suffix: "", label: "CRMs in daily use by real teams" },
    { value: 55, suffix: "s", label: "to see it working on video" },
  ],
  ctaPrimary: { label: "See the work", href: "#work" },
  ctaSecondary: { label: "Call my AI agent", href: "#voice", note: "[DEMO-NUMBER]" },
};

export type Project = {
  id: string;
  name: string;
  tag: string;
  status: string;
  summary: string;
  highlights: string[];
  metric?: { value: string; label: string };
  video?: { placeholder: string; duration: string };
  link?: string;
  depth: "flagship" | "medium" | "brief";
};

export const projects: Project[] = [
  {
    id: "onlybigcars",
    name: "OnlyBigCars CRM",
    tag: "WhatsApp automation · CRM",
    status: "Live in production — used daily by the sales team",
    summary:
      "Custom CRM for a car-servicing chain in India. Every stage of the lead lifecycle triggers automated WhatsApp Business API messages — from first contact to 6-month re-service campaigns.",
    highlights: [
      "Welcome message fires the moment a lead is created",
      "Appointment scheduling confirmations + pre-appointment reminders",
      "Auto-generated job-card PDF sent via WhatsApp",
      "Estimate PDF with costs, payment-due receipts, completion message",
      "6-month re-service reminder campaigns",
      "Admin panel, lead pipeline, status tracking, telephony integration",
    ],
    metric: { value: "10,600+", label: "leads managed" },
    video: { placeholder: "[LOOM-OBC]", duration: "55s" },
    depth: "flagship",
  },
  {
    id: "lextalk",
    name: "LexTalk CRM",
    tag: "CRM · Dashboards",
    status: "Live in production",
    summary:
      "Custom CRM for an event-management company — lead pipeline, client records, and dashboards their team works in every day.",
    highlights: ["Lead pipeline", "Client records", "Operational dashboards"],
    video: { placeholder: "[LOOM-LEXTALK]", duration: "44s" },
    depth: "medium",
  },
  {
    id: "voice-platform",
    name: "Zorrow Voice AI Platform",
    tag: "Voice AI · LiveKit",
    status: "Being polished for public showing",
    summary:
      "A platform for creating and deploying AI voice agents, built on LiveKit. Don't take my word for it — call the demo line and talk to one.",
    highlights: [
      "Create and deploy voice agents from a dashboard",
      "LiveKit-based realtime audio pipeline",
      "Live demo number you can call right now: [DEMO-NUMBER]",
    ],
    depth: "medium",
  },
  {
    id: "vahanone",
    name: "VahanOne",
    tag: "SaaS",
    status: "Live",
    summary: "[VAHANONE-DETAILS] — a live SaaS product.",
    highlights: [],
    link: "[VAHANONE-URL]",
    depth: "brief",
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
