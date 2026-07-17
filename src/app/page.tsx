import { Reveal } from "@/components/motion";

/**
 * Step 0: section shells only — each becomes a real component in Steps 1–4.
 * The shells prove the canvas, fonts, tokens, smooth scroll, and reveal motion.
 */

function Shell({
  id,
  step,
  title,
}: {
  id: string;
  step: string;
  title: string;
}) {
  return (
    <section
      id={id}
      className="mx-auto w-full max-w-6xl px-6 py-28 border-t border-border"
    >
      <Reveal>
        <p className="text-sm tracking-widest uppercase text-faint mb-3">
          {step}
        </p>
        <h2 className="font-[family-name:var(--font-display)] text-4xl md:text-5xl font-bold">
          {title}
        </h2>
        <p className="mt-4 text-muted">Coming in the next build step.</p>
      </Reveal>
    </section>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      {/* Step 1 will replace this hero shell */}
      <section className="mx-auto w-full max-w-6xl px-6 pt-40 pb-28">
        <p className="text-sm tracking-widest uppercase text-accent mb-4">
          Design system check
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-5xl md:text-7xl font-bold leading-[1.05]">
          I build AI systems that{" "}
          <span className="text-accent">run real businesses.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted">
          Voice agents, WhatsApp automation, and CRMs — live in production, used
          daily by real teams. Not demos. Not prototypes.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <a
            href="#work"
            className="rounded-lg bg-accent px-6 py-3 font-medium text-background hover:opacity-90 transition-opacity"
          >
            See the work
          </a>
          <a
            href="#voice"
            className="rounded-lg border border-border bg-surface px-6 py-3 font-medium text-foreground hover:border-accent transition-colors"
          >
            🎙️ Call my AI agent <span className="placeholder">[DEMO-NUMBER]</span>
          </a>
        </div>
      </section>

      <Shell id="work" step="Step 2" title="Case studies" />
      <Shell id="services" step="Step 3" title="Productized offers" />
      <Shell id="process" step="Step 4" title="How I work" />
      <Shell id="contact" step="Step 4" title="Contact" />

      <footer className="mx-auto w-full max-w-6xl px-6 py-10 border-t border-border text-sm text-faint">
        © {new Date().getFullYear()} Himanshu Sharma
      </footer>
    </main>
  );
}
