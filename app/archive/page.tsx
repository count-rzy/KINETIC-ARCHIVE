import { site } from "@/lib/site";
import type { Metadata } from "next";
import "@fontsource-variable/recursive/full.css";
import Archive from "@/components/Archive";
import "./archive.css";
import "./lab.css";

export const metadata: Metadata = {
  alternates: { canonical: new URL("archive/", site).href },
  title: "Kinetic Archive",
  description: "Six procedural prints, interactive sculptures and a motion lab by Suren Ayvazyan.",
  openGraph: {
    type: "website",
    url: new URL("archive/", site),
    title: "Kinetic Archive — Suren Ayvazyan",
    description: "Six procedural prints, interactive sculptures and a motion lab by Suren Ayvazyan.",
    images: [{ url: new URL("social.png", site), width: 1200, height: 630, alt: "Suren Ayvazyan / RZY portfolio artwork" }],
  },
};

export default function ArchivePage() {
  return <Archive/>;
}
