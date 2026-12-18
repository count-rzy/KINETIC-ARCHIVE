import { site } from "@/lib/site";
import { profile } from "@/data/profile";
import Portfolio from "@/components/Portfolio";

export const metadata = { alternates: { canonical: site.href } };

const identity = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": new URL("#profile", site).href,
  url: site.href,
  inLanguage: "en",
  mainEntity: {
    "@type": "Person",
    "@id": new URL("#suren-ayvazyan", site).href,
    name: profile.name,
    alternateName: [profile.alias, profile.handle, "COUnT", "Սուրեն Այվազյան"],
    url: site.href,
    jobTitle: profile.role,
    description: "Full-stack developer in Yerevan working on web applications, interactive maps and AI engineering.",
    homeLocation: { "@type": "Place", name: "Yerevan, Armenia" },
    sameAs: [profile.github, "https://www.linkedin.com/in/suren-ayvazyan-rzy/", profile.telegram],
  },
};

export default function Page() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(identity) }} />
    <Portfolio />
  </>;
}
