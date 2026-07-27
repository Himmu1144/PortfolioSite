"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Magnetic from "@/components/Magnetic";
import { identity } from "@/content";

const LINKS = [
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "Process", href: "#process" },
  { label: "Contact", href: null }, // opens launch modal
];

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // dmind behavior: hide when scrolling down, reappear on the slightest scroll up
      if (y > lastY + 4 && y > 140) setHidden(true);
      else if (y < lastY - 2) setHidden(false);
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock page scroll while the overlay menu is open
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled && !open
            ? "bg-background/70 backdrop-blur-md border-b border-border"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <nav className="mx-auto grid h-18 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6">
          {/* MENU / CLOSE */}
          <button
            onClick={() => setOpen((v) => !v)}
            className="group flex w-fit items-center gap-3 text-sm font-medium tracking-[0.2em] uppercase"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className="flex flex-col gap-[5px]">
              <motion.span
                className="block h-[2px] w-6 bg-foreground"
                animate={open ? { rotate: 45, y: 3.5 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
              <motion.span
                className="block h-[2px] w-6 bg-foreground"
                animate={open ? { rotate: -45, y: -3.5 } : { rotate: 0, y: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            </span>
            <span className="hidden sm:inline">{open ? "Close" : "Menu"}</span>
          </button>

          {/* Wordmark */}
          <a
            href="#top"
            onClick={() => {
              setOpen(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="font-[family-name:var(--font-display)] text-lg font-bold tracking-wide cursor-pointer"
          >
            himanshu<span className="text-accent">.</span>
          </a>

          {/* LET'S TALK */}
          <div className="flex justify-end">
            <Magnetic strength={0.2}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(new CustomEvent("open-launch"));
                }}
                className="group flex items-center gap-2 text-sm font-medium tracking-[0.2em] uppercase hover:text-accent transition-colors"
              >
                <span className="hidden sm:inline">Let&apos;s talk</span>
                <span className="sm:hidden">Talk</span>
                <span className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </button>
            </Magnetic>
          </div>
        </nav>
      </header>

      {/* Full-screen overlay menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-30 bg-background/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="mx-auto flex h-full max-w-6xl flex-col justify-center px-6">
              <nav className="flex flex-col gap-2">
                {LINKS.map((link, i) => (
                  <span key={link.label} className="overflow-hidden">
                    <motion.a
                      href={link.href ?? undefined}
                      onClick={(e) => {
                        if (!link.href) {
                          e.preventDefault();
                          window.dispatchEvent(new CustomEvent("open-launch"));
                        }
                        setOpen(false);
                      }}
                      className="group flex w-fit cursor-pointer items-baseline gap-4 font-[family-name:var(--font-display)] text-5xl font-bold uppercase leading-tight md:text-7xl hover:text-accent transition-colors"
                      initial={{ y: "110%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "110%" }}
                      transition={{
                        delay: 0.06 + i * 0.07,
                        duration: 0.6,
                        ease: EASE,
                      }}
                    >
                      <span className="text-sm font-normal text-faint">
                        0{i + 1}
                      </span>
                      {link.label}
                      <span className="text-2xl text-accent opacity-0 transition-opacity group-hover:opacity-100">
                        ↗
                      </span>
                    </motion.a>
                  </span>
                ))}
              </nav>
              <motion.div
                className="mt-14 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.4, duration: 0.5, ease: EASE }}
              >
                <a
                  href={`mailto:${identity.email}`}
                  className="hover:text-foreground transition-colors"
                >
                  {identity.email}
                </a>
                <a
                  href={identity.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  Twitter
                </a>
                <a
                  href={identity.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  GitHub
                </a>
                <a
                  href={identity.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                >
                  LinkedIn
                </a>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
