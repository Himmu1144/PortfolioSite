import { identity } from "@/content";

/**
 * Single source of truth for anything that needs an absolute URL: metadataBase,
 * canonical, Open Graph, sitemap, robots and JSON-LD. Changing the domain is a
 * one-line edit here (or a NEXT_PUBLIC_SITE_URL override at deploy time).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://thesoloshipper.com").replace(/\/$/, "");

export const siteName = "Himanshu Sharma";

export const defaultTitle = "Himanshu Sharma — Full-stack & AI Developer";

export const defaultDescription =
  "I build AI systems that run real businesses — voice agents, WhatsApp automation, and CRMs live in production. 10,600+ leads managed.";

/** Profiles used for schema.org `sameAs` and social verification. */
export const sameAs = [identity.github, identity.twitter, identity.linkedin];
