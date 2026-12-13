import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/recursive/full.css";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./sections.css";
import "./responsive.css";

export const metadata: Metadata = {
  title: "KINETIC // ARCHIVE — Vol. 01",
  description: "An interactive collection of digital design, motion experiments and spatial computing.",
};

export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
