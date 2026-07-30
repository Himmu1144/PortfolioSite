# PortfolioSite

Personal portfolio for Himanshu Sharma — live at **[thesoloshipper.com](https://thesoloshipper.com)**.

An interactive, space-themed single-page site: a night-sky hero, a constellation work map with case studies, a scroll-driven offers journey, a client solar system, and a playable moon-walk closer that leads into the contact console.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Framer Motion** for animation, **Lenis** for smooth scroll
- Hand-authored SVG and canvas scenes (no 3D engine)
- **Vercel** hosting + Web Analytics
- Contact form posts to a route handler that relays through **Brevo**

## Local development

```bash
npm install
npm run dev          # http://localhost:3000
```

To exercise the contact form locally, create `.env.local`:

```
BREVO_API_KEY=your-brevo-transactional-api-key
```

Without it, `POST /api/launch` returns a 500 by design. All `.env*` files are gitignored.

```bash
npm run build        # production build
npm run lint         # eslint
npx tsc --noEmit     # type check
```

## Layout

```
src/
  app/
    layout.tsx           root metadata, fonts, viewport
    page.tsx             composes the five sections
    opengraph-image.tsx  generated 1200x630 share card
    robots.ts            sitemap.ts
    api/launch/route.ts  contact form -> Brevo
  components/            one file per section, plus shared effects
  content.ts             single source of truth for all copy
  lib/site.ts            canonical origin and site constants
```

All visible copy lives in `src/content.ts`, so wording changes never require touching a component.

## Deploying

Deploys run from the CLI rather than a Git integration:

```bash
vercel --prod
```

`src/lib/site.ts` holds the canonical origin, which feeds `metadataBase`, the canonical tag, `robots.txt`, the sitemap and the JSON-LD. Override it per environment with `NEXT_PUBLIC_SITE_URL`.
