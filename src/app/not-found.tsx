import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  // A 404 should never be indexed, but it should still be crawlable.
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="mb-5 flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-accent">
        <span className="h-px w-8 bg-accent" />
        LOST IN ORBIT
      </p>
      <h1 className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-[-0.055em] text-foreground sm:text-6xl">
        404
      </h1>
      <p className="mt-4 max-w-md text-base leading-7 text-muted">
        This page drifted off the map. Nothing here — but the work is one jump away.
      </p>
      <Link
        href="/"
        className="mt-9 inline-flex items-center gap-2 rounded-full bg-accent px-8 py-4 font-medium text-background transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.035]"
      >
        Back to home
        <span aria-hidden>↗</span>
      </Link>
    </main>
  );
}
