import { Reveal } from "@/components/motion";
import Splash from "@/components/Splash";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import WorkShowcase from "@/components/WorkShowcase";
import OffersJourney from "@/components/OffersJourney";
import ClientOrbit from "@/components/ClientOrbit";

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
      <Splash />
      <Nav />
      <Hero />

      {/* Everything after the hero rides OVER it as it shrinks and blurs away */}
      <div className="relative z-10 bg-background">
      <WorkShowcase />
      <OffersJourney />
      <ClientOrbit />
      <Shell id="process" step="Step 4" title="How I work" />
      <Shell id="contact" step="Step 4" title="Contact" />

      <footer className="mx-auto w-full max-w-6xl px-6 py-10 border-t border-border text-sm text-faint">
        © {new Date().getFullYear()} Himanshu Sharma
      </footer>
      </div>
    </main>
  );
}
