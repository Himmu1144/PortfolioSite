import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // The apex is canonical (see src/lib/site.ts, which feeds metadataBase,
      // the canonical tag, robots and the sitemap). Keeping this in code rather
      // than as a dashboard setting means the rule is version-controlled and
      // survives a project being recreated. Scoped by host, so it never fires
      // on localhost or on *.vercel.app.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.thesoloshipper.com" }],
        destination: "https://thesoloshipper.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
