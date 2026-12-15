import { site } from "@/lib/site";
import { profile } from "@/data/profile";
import Portfolio from "@/components/Portfolio";

export const metadata = { alternates: { canonical: site.href } };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  alternateName: [profile.alias, "COUnT", profile.handle],
  url: site.href,
  jobTitle: profile.role,
  sameAs: [profile.github, profile.telegram],
};

export default function Page() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
    <Portfolio />
  </>;
}
