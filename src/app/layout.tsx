import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import LenisProvider from "@/components/LenisProvider";
import Cursor from "@/components/Cursor";
import Grain from "@/components/Grain";
import { identity } from "@/content";
import { SITE_URL, defaultDescription, defaultTitle, siteName } from "@/lib/site";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: defaultTitle,
    // Any future route can set a bare title and inherit the brand suffix.
    template: `%s — ${siteName}`,
  },
  description: defaultDescription,
  applicationName: siteName,
  authors: [{ name: identity.name, url: SITE_URL }],
  creator: identity.name,
  publisher: identity.name,
  keywords: [
    "AI voice agents",
    "WhatsApp automation",
    "custom CRM development",
    "AI automation developer",
    "full-stack developer",
    "n8n automation",
    identity.name,
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName,
    url: SITE_URL,
    title: defaultTitle,
    description: defaultDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    creator: "@TheSoloShipper",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  // Add the Search Console token here once the property is verified:
  // verification: { google: "..." },
};

/** themeColor/colorScheme must be their own export — deprecated inside `metadata`. */
export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LenisProvider>{children}</LenisProvider>
        <Grain />
        <Cursor />
        {/* Vercel Web Analytics: cookieless page views, no consent banner needed.
            Only sends beacons in production. */}
        <Analytics />
      </body>
    </html>
  );
}
