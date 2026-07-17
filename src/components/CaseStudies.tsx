"use client";

import { motion } from "framer-motion";
import { projects } from "@/content";
import { Reveal, spotlight, staggerChild, staggerParent } from "@/components/motion";

function LiveBadge({ status }: { status: string }) {
  const live = status.toLowerCase().includes("live");
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs text-muted">
      <span className="relative flex h-2 w-2">
        {live && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            live ? "bg-emerald-400" : "bg-amber-400"
          }`}
        />
      </span>
      {status}
    </span>
  );
}

function VideoSlot({
  placeholder,
  duration,
}: {
  placeholder: string;
  duration: string;
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-dashed border-border bg-surface-2">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-surface">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 text-accent">
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <p className="text-sm text-muted">
          {duration} demo video — <span className="placeholder">{placeholder}</span>
        </p>
      </div>
    </div>
  );
}

export default function CaseStudies() {
  const flagship = projects.find((p) => p.depth === "flagship")!;
  const rest = projects.filter((p) => p.depth !== "flagship");

  return (
    <section id="work" className="mx-auto w-full max-w-6xl px-6 py-28">
      <Reveal>
        <p className="mb-3 text-xs tracking-[0.25em] uppercase text-accent">
          Selected work
        </p>
        <h2 className="font-[family-name:var(--font-display)] text-4xl font-bold md:text-5xl">
          Systems running in production.
        </h2>
        <p className="mt-4 max-w-xl text-muted">
          Real businesses use these every day. Where there&apos;s a video, watch
          it — where there&apos;s a phone number, call it.
        </p>
      </Reveal>

      {/* Flagship: OnlyBigCars */}
      <Reveal className="mt-14" delay={0.1}>
        <div
          onMouseMove={spotlight}
          className="spotlight-card grid gap-10 rounded-2xl border border-border bg-surface p-8 md:grid-cols-2 md:p-12"
        >
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-faint">
              {flagship.tag}
            </p>
            <h3 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold">
              {flagship.name}
            </h3>
            <div className="mt-4">
              <LiveBadge status={flagship.status} />
            </div>
            <p className="mt-5 text-muted">{flagship.summary}</p>

            <motion.ul
              className="mt-6 space-y-2.5"
              variants={staggerParent}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
            >
              {flagship.highlights.map((h) => (
                <motion.li
                  key={h}
                  variants={staggerChild}
                  className="flex gap-3 text-sm text-muted"
                >
                  <span className="mt-0.5 text-accent">→</span>
                  {h}
                </motion.li>
              ))}
            </motion.ul>
          </div>

          <div className="flex flex-col justify-between gap-8">
            {flagship.video && (
              <VideoSlot
                placeholder={flagship.video.placeholder}
                duration={flagship.video.duration}
              />
            )}
            {flagship.metric && (
              <div className="rounded-xl border border-border bg-surface-2 px-6 py-5">
                <div className="font-[family-name:var(--font-display)] text-4xl font-bold text-accent">
                  {flagship.metric.value}
                </div>
                <div className="mt-1 text-sm text-muted">
                  {flagship.metric.label} — and counting
                </div>
              </div>
            )}
          </div>
        </div>
      </Reveal>

      {/* The other three */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {rest.map((p, i) => (
          <Reveal key={p.id} delay={0.08 * i}>
            <div
              onMouseMove={spotlight}
              className="spotlight-card flex h-full flex-col rounded-2xl border border-border bg-surface p-7"
              id={p.id === "voice-platform" ? "voice" : undefined}
            >
              <p className="text-xs tracking-[0.2em] uppercase text-faint">
                {p.tag}
              </p>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-bold">
                {p.name}
              </h3>
              <div className="mt-3">
                <LiveBadge status={p.status} />
              </div>
              <p className="mt-4 flex-1 text-sm text-muted">{p.summary}</p>

              {p.id === "voice-platform" ? (
                <a
                  href="#contact"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-background hover:opacity-90 transition-opacity"
                >
                  🎙️ Call the live agent{" "}
                  <span className="rounded bg-background/20 px-1.5">
                    [DEMO-NUMBER]
                  </span>
                </a>
              ) : p.video ? (
                <p className="mt-6 text-xs text-muted">
                  ▶ {p.video.duration} walkthrough —{" "}
                  <span className="placeholder">{p.video.placeholder}</span>
                </p>
              ) : (
                <p className="mt-6 text-xs text-muted">
                  <span className="placeholder">{p.link}</span>
                </p>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
