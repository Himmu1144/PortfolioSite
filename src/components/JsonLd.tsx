import { identity } from "@/content";
import { SITE_URL, defaultDescription, sameAs, siteName } from "@/lib/site";

/**
 * Structured data for the home page. Server component — renders a single
 * <script> tag and nothing visible.
 *
 * Deliberately omits aggregateRating/review: there is no real review data, and
 * inventing it risks a manual action.
 */
export default function JsonLd() {
  const personId = `${SITE_URL}/#person`;
  const siteId = `${SITE_URL}/#website`;

  const graph = [
    {
      "@type": "Person",
      "@id": personId,
      name: identity.name,
      url: SITE_URL,
      email: `mailto:${identity.email}`,
      jobTitle: identity.role,
      description: defaultDescription,
      sameAs,
      knowsAbout: [
        "AI voice agents",
        "WhatsApp Business API automation",
        "Custom CRM development",
        "Workflow automation",
        "Full-stack web development",
      ],
    },
    {
      "@type": "WebSite",
      "@id": siteId,
      url: SITE_URL,
      name: siteName,
      description: defaultDescription,
      inLanguage: "en",
      publisher: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profilepage`,
      url: SITE_URL,
      name: siteName,
      isPartOf: { "@id": siteId },
      about: { "@id": personId },
      mainEntity: { "@id": personId },
    },
  ];

  return (
    <script
      type="application/ld+json"
      // Content is authored here, not user input — no injection surface.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }),
      }}
    />
  );
}
