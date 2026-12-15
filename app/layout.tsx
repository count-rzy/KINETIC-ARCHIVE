import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/plus-jakarta-sans";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./hero.css";
import "./sections.css";
import "./responsive.css";
import { profile } from "@/data/profile";
import { local, site } from "@/lib/site";

const title = profile.name + " / RZY — Full-Stack Developer";
const description = "Selected software by Suren Ayvazyan in Yerevan. Explore real-time messaging, local-first apps, interactive maps and WebGL experiments.";
const preview = { url: new URL("social.png", site), width: 1200, height: 630, alt: "Suren Ayvazyan / RZY and the metallic Flux Knot" };

export const metadata: Metadata = {
  metadataBase: site,
  title: { default: title, template: "%s — " + profile.name + " / RZY" },
  description,
  authors: [{ name: profile.name, url: profile.github }],
  openGraph: { type: "website", title, description, siteName: "RZY", images: [preview] },
  twitter: { card: "summary_large_image", title, description, images: [preview] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const artwork = {
    "--grain": "url(" + local("/film.svg") + ")",
    "--wave": "url(" + local("/print-1.webp") + ")",
  } as React.CSSProperties;
  return <html lang="en"><body style={artwork}>{children}</body></html>;
}
