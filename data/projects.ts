import { profile } from "./profile";

export interface Project {
  id: string;
  name: string;
  summary: string;
  status: string;
  stack: readonly string[];
  insight: string;
  detail: string;
  source: string;
  links: readonly { label: string; href: string }[];
  image: string;
  alt: string;
  credit: string;
  chapterTwo?: { image: string; alt: string };
  brand?: { preview?: string; mark?: string; label: string; theme: "devchat" | "easy" | "atlas" };
  team?: boolean;
  collaborators?: readonly [string, string];
}

const gh = profile.github;
const train = gh + "/diamondtime-train";
const signal = gh + "/blackout";
const play = "https://count-rzy.github.io/";

export const projects = [
  {
    id: "devchat",
    name: "DevChat",
    summary: "An invite-only, mobile-first messenger for private one-to-one chats.",
    status: "Alpha source · Local only",
    stack: ["Next.js", "React", "Django", "DRF", "Channels", "PostgreSQL", "WebSockets"],
    insight: "Typing is fleeting. Read positions need to survive a reconnect.",
    detail: "Authenticated WebSockets deliver messages and typing events, while PostgreSQL retains message history and read positions. The mobile-first Liquid Glass interface adapts its effects to device performance. The alpha source is published for local development only: audited end-to-end encryption, attachments and production readiness remain open.",
    source: gh + "/DevChat",
    links: [{ label: "Local setup", href: gh + "/DevChat/blob/main/QUICKSTART.md" }],
    image: "/work/devchat-interface.webp",
    alt: "DevChat Midnight Glass interface with a sample one-to-one conversation",
    brand: { mark: "/work/devchat-mark.webp", label: "Your people. Your space.", theme: "devchat" },
    credit: "Original DevChat mark · Actual app UI with synthetic demo messages · Local alpha",
  },
  {
    id: "easy-learn",
    name: "Easy Learn",
    team: true,
    summary: "A complete 29-mission coding adventure across four worlds, ending in a final expedition.",
    status: "Released · v1.0.0",
    stack: ["React", "Vite", "Django", "DRF", "SQLite"],
    insight: "A mission is not complete until the server accepts it.",
    detail: "The v1.0.0 source release includes 29/29 missions: seven each for HTML, CSS, JavaScript and Python, plus a four-language final challenge. Server-side validation, bounded execution, isolated previews and persistent guest progress support guided learning. The automated acceptance recorded 146 Django and 96 frontend tests, with browser and security checks passing. I lead frontend, architecture and new learning content; Artush owns Django/API and data. A hosted service, physical-device checks and independent security review remain follow-up work.",
    source: "https://github.com/artushbagratunyan/easy-learn",
    links: [{ label: "Release", href: "https://github.com/artushbagratunyan/easy-learn/releases/tag/v1.0.0" }, { label: "Local demo", href: "https://github.com/artushbagratunyan/easy-learn/blob/main/Start-Presentation.cmd" }],
    image: "/work/easy-learn-interface.webp",
    alt: "Easy Learn’s real four-world map with HTML, CSS, JavaScript and Python destinations",
    brand: { mark: "/work/easy-learn-mark.png", label: "Four worlds. Learn by doing.", theme: "easy" },
    credit: "Original Easy Learn mark and actual world map UI · Local fixture preview · Team project",
  },
  {
    id: "dead-signal",
    name: "DEAD SIGNAL",
    summary: "Two chapters of first-person horror: a PSX forest and the cinematic bodycam sequel, Below the Signal.",
    status: "Released · I + II · v1.1.0",
    stack: ["JavaScript", "Three.js", "WebGL", "Web Audio"],
    insight: "Two chapters, two visual languages, one evolving threat.",
    detail: "Chapter I uses retro PSX-inspired procedural forest, fog, puzzles and radio audio around Relay 07. Chapter II — Below the Signal — shifts to a detailed quarry and industrial bunker with a bodycam-inspired camera, spatial audio, adjustable rendering quality and a noise-sensitive Listener that rewards stealth and distractions. Complete Chapter I to unlock the sequel. Both chapters are available in desktop browsers and the Windows / Android v1.1.0 release; Android verification in the project release notes used an emulator.",
    source: signal,
    links: [
      { label: "Play on desktop", href: play + "blackout/" },
      { label: "Windows / Android", href: signal + "/releases/tag/v1.1.0" },
    ],
    image: "/work/dead-signal.jpg",
    alt: "DEAD SIGNAL title artwork with a moonlit forest and a red relay tower",
    chapterTwo: { image: "/work/dead-signal-ii.webp", alt: "Below the Signal gameplay capture: underground receiver room with industrial cabinets and blue overhead lighting" },
    credit: "Chapter I cover and Chapter II gameplay capture © 2026 Suren Ayvazyan · Apache 2.0",
  },
  {
    id: "last-train",
    name: "Last Train",
    summary: "A focus timer that turns work sessions into pixel-art train journeys.",
    status: "Released · v1.5.0",
    stack: ["React", "Vite", "Django", "DRF", "SQLite", "PyInstaller"],
    insight: "The entire journey runs on the passenger’s computer.",
    detail: "Focus sessions advance the train through layered scenery, with planned breaks becoming station stops. The Railway Atlas, diary, journey statistics and cabin radio share a local SQLite profile. The Windows x64 portable release bundles its runtime through PyInstaller and provides separate start and stop launchers. Backups can be exported; in-app restoration is not supported yet.",
    source: train,
    links: [{ label: "Windows release", href: train + "/releases/tag/v1.5.0" }],
    image: "/work/last-train.png",
    alt: "Last Train’s focus timer inside a warmly lit pixel-art carriage",
    credit: "Last Train screenshot · Created by COUnT. Thanks to Sonya (Ryuko) for her contributions and guidance, and to Hayko (KernelPanicKid) for the Linux version.",
  },
  {
    id: "kinetic",
    name: "Kinetic Archive",
    summary: "A creative coding exhibition of procedural prints, metal and motion.",
    status: "Interactive study",
    stack: ["Three.js", "React Three Fiber", "WebGL", "GSAP", "TypeScript"],
    insight: "A single renderer serves the whole exhibition.",
    detail: "The sculptures use custom reflections and baked occlusion. When a sculpture leaves the screen, the gallery can borrow its WebGL context for a ripple shader. Six procedural prints expose their wireframes; Act II lets visitors bend the studies into Afterimage, an exportable composition.",
    source: gh + "/KINETIC-ARCHIVE",
    links: [{ label: "Open archive", href: "/archive/" }],
    image: "/print-1.webp",
    alt: "Phase Shift, a procedural ribbon of fine cyan and blue curves",
    credit: "Phase Shift · Procedural artwork by Suren Ayvazyan",
  },
  {
    id: "ventum",
    name: "Ventum",
    team: true,
    summary: "A shared brand gateway and multilingual storefront for textiles and baby products.",
    status: "Live site · Team project",
    stack: ["React", "Vite", "Django", "DRF", "i18next"],
    insight: "Two distinct storefronts, connected by a single gateway.",
    detail: "Ventum brings Textile and Baby into one shopping experience with separate catalogues and Armenian, English and Russian interfaces. I contributed to the store-choice gateway, its layout and motion, and backend API scaffolding, including JWT and admin analytics endpoints. The project was developed collaboratively; the live storefront is linked separately from the source repository.",
    source: "https://github.com/Aramo03/ventum-project",
    links: [{ label: "Live site", href: "https://ventum.am/" }],
    image: "/work/ventum.webp",
    alt: "Ventum’s live Textile and Baby gateway, with green woven fabric and a baby holding an adult’s finger",
    credit: "Ventum live storefront screenshot · 25 Dec 2026 · Team project",
  },
  {
    id: "atlas",
    name: "Interactive Atlas",
    summary: "An illustrated journey across three continents, 12 regions and 55 countries.",
    status: "Live",
    stack: ["JavaScript", "SVG", "HTML", "CSS"],
    insight: "One map, from a continent down to a capital.",
    detail: "JavaScript projects geographic coordinates into SVG paths and animates the viewBox between regions. Europe, Asia and North America share a map and country list, with a separate retro exploration of the United States. Geographic data and images ship locally; the site needs no backend.",
    source: gh + "/nice-atlas",
    links: [{ label: "Open atlas", href: play + "nice-atlas/" }],
    image: "/work/atlas-interface.webp",
    alt: "Nice Atlas’s actual European region selection and red country map",
    brand: { preview: "/work/atlas-preview.webp", label: "Every place has a story.", theme: "atlas" },
    credit: "Actual Nice Atlas interface · Natural Earth public-domain geographic data · MIT",
  },
  {
    id: "future-me",
    name: "FUTURE / ME",
    team: true,
    summary: "Davit Ayvazyan and I built his personal site around a steel W.",
    status: "Live · Collaboration",
    stack: ["React", "Vite", "JavaScript", "CSS", "SVG"],
    insight: "Three layers slide into place to form WaTY’s W. A thin red seam lights up the brushed steel.",
    detail: "The same red light glows between the blades. Take the turbine apart by touch or keyboard, then explore what Davit is learning and what we might build next.",
    source: "https://github.com/WaTY-R/future-me",
    links: [
      { label: "Live experience", href: "https://waty-r.github.io/future-me/" },
      { label: "Future Engine", href: "https://waty-r.github.io/future-me/more/" },
    ],
    image: "/work/future-me.webp",
    alt: "A glowing red slash joins WaTY’s brushed-steel W and the blades of the Future Engine.",
    credit: "W and Future Engine artwork",
    collaborators: ["Davit Ayvazyan (WaTY-R)", "Suren Ayvazyan (RZY)"],
  },
] as const satisfies readonly Project[];

export type ProjectId = typeof projects[number]["id"];
