import type { Metadata } from "next";
import SiteExperience from "@/components/SiteExperience";

export const metadata: Metadata = {
  title: "AI Systems Studio",
  description:
    "AI voice agents, WhatsApp automation, custom CRMs and full-stack products built for real businesses by Himanshu Sharma.",
  alternates: { canonical: "/studio" },
  openGraph: {
    url: "/studio",
    title: "AI Systems Studio — Himanshu Sharma",
    description:
      "AI voice agents, WhatsApp automation, custom CRMs and full-stack products built for real businesses by Himanshu Sharma.",
  },
};

export default function StudioPage() {
  return <SiteExperience mode="studio" />;
}
