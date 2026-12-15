import { site } from "@/lib/site";
import type { Metadata } from "next";
import "@fontsource-variable/recursive/full.css";
import Archive from "@/components/Archive";
import "./archive.css";

export const metadata: Metadata = {
  alternates: { canonical: new URL("archive/", site).href },
  title: "Kinetic Archive",
  description: "Six procedural prints, interactive sculptures and a motion lab by Suren Ayvazyan.",
};

export default function ArchivePage() {
  return <Archive/>;
}
