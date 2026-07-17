"use client";

import { useEffect, useState } from "react";
import { identity } from "@/content";

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-background/70 backdrop-blur-md border-b border-border"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <a
          href="#top"
          className="font-[family-name:var(--font-display)] font-bold tracking-wide"
        >
          himanshu<span className="text-accent">.</span>
        </a>
        <div className="hidden md:flex items-center gap-8 text-sm text-muted">
          <a href="#work" className="hover:text-foreground transition-colors">
            Work
          </a>
          <a
            href="#services"
            className="hover:text-foreground transition-colors"
          >
            Services
          </a>
          <a
            href="#contact"
            className="hover:text-foreground transition-colors"
          >
            Contact
          </a>
        </div>
        <a
          href={identity.calendar.startsWith("[") ? "#contact" : identity.calendar}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-background hover:opacity-90 transition-opacity"
        >
          Book a call
        </a>
      </nav>
    </header>
  );
}
