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
  "Full-stack and AI engineer building production systems across real-time voice, SaaS platforms, CRMs and business automation.";

/** Profiles used for schema.org `sameAs` and social verification. */
export const sameAs = [identity.github, identity.twitter, identity.linkedin];
