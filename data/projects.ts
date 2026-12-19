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
    summary: "An invite-only messenger for small groups, designed for phones.",
    status: "Pre-release · In development",
    stack: ["Next.js", "React", "Django", "DRF", "PostgreSQL", "Redis", "WebSockets"],
    insight: "Typing is fleeting. Read positions need to survive a reconnect.",
    detail: "Authenticated WebSockets carry messages and typing events. PostgreSQL keeps message history and read positions so a conversation can pick up on another device. The Liquid Glass interface scales back its effects on slower hardware. End-to-end encryption is still in development.",
    source: gh + "/DevChat/tree/dev",
    links: [{ label: "Overview", href: gh + "/DevChat" }],
    image: "/work/devchat.webp",
    alt: "Two overlapping translucent blue speech bubbles on a dotted grid",
    credit: "Original cover illustration",
  },
  {
    id: "last-train",
    name: "Last Train",
    summary: "A focus timer that turns work sessions into pixel-art train journeys.",
    status: "Experimental pre-release",
    stack: ["React", "Vite", "Django", "DRF", "SQLite", "PyInstaller"],
    insight: "The entire journey runs on the passenger’s computer.",
    detail: "The timer moves a train along a route, with planned breaks as station stops. The diary and travel statistics stay in a local SQLite profile. PyInstaller bundles the Django runtime for the portable Windows edition.",
    source: train,
    links: [{ label: "Windows release", href: train + "/releases/tag/v1.0.0-exp.1" }],
    image: "/work/last-train.png",
    alt: "Last Train’s focus timer inside a warmly lit pixel-art carriage",
    credit: "Last Train screenshot · Created by COUnT. Thanks to Sonya (Ryuko) for her contributions and guidance, and to Hayko (KernelPanicKid) for the Linux version.",
  },
  {
    id: "dead-signal",
    name: "DEAD SIGNAL",
    summary: "A short, PSX-style survival horror game set around a silent radio relay.",
    status: "Released · v1.0.0",
    stack: ["JavaScript", "Three.js", "WebGL", "Web Audio"],
    insight: "A forest built from a small set of rules.",
    detail: "The browser generates the trees, textures and sound effects around Relay 07. Low-poly silhouettes and layers of fog let the player read distances in the dark. The browser version uses a desktop keyboard and mouse.",
    source: signal,
    links: [
      { label: "Play on desktop", href: play + "blackout/" },
      { label: "Windows release", href: signal + "/releases/tag/v1.0.0" },
    ],
    image: "/work/dead-signal.jpg",
    alt: "DEAD SIGNAL title artwork with a moonlit forest and a red relay tower",
    credit: "Original cover art © 2026 Suren Ayvazyan · Apache 2.0",
  },
  {
    id: "atlas",
    name: "Interactive Atlas",
    summary: "An illustrated journey through the countries of Europe and Asia.",
    status: "Live",
    stack: ["JavaScript", "SVG", "HTML", "CSS"],
    insight: "One map, from a continent down to a capital.",
    detail: "JavaScript projects geographic coordinates into SVG paths and animates the viewBox between regions. The map and list share a selection, so a country is reachable even when its outline is tiny. All geographic data and images ship with the site.",
    source: gh + "/nice-atlas",
    links: [{ label: "Open atlas", href: play + "nice-atlas/" }],
    image: "/work/atlas.jpg",
    alt: "Geirangerfjord winding between mountains in Norway",
    credit: "Geirangerfjord from Ørnesvingen · Ximonic (Simo Räsänen)",
  },
  {
    id: "easy-learn",
    name: "Easy Learn",
    team: true,
    summary: "A team project that introduces programming through short missions.",
    status: "Team project · In development",
    stack: ["React", "Vite", "Django", "DRF", "SQLite"],
    insight: "The first challenge asks for a single change.",
    detail: "Our first HTML mission pairs a short explanation with an editor, progressive hints and server-side feedback. The learner wraps a greeting in a paragraph. Four worlds appear on the map, but only this first mission is playable. Further missions and progress tracking are planned.",
    source: "https://github.com/artushbagratunyan/easy-learn/tree/dev",
    links: [],
    image: "/work/easy-learn.webp",
    alt: "A violet isometric island floating beneath a pair of code brackets",
    credit: "Original cover illustration · Easy Learn is a team project",
  },
  {
    id: "kinetic",
    name: "Kinetic Archive",
    summary: "A creative coding exhibition of procedural prints, metal and motion.",
    status: "Interactive study",
    stack: ["Three.js", "React Three Fiber", "WebGL", "GSAP", "TypeScript"],
    insight: "A single renderer serves the whole exhibition.",
    detail: "The sculptures use custom reflections and baked occlusion. When the sculpture leaves the screen, the gallery can borrow its WebGL context for a ripple shader. The six studies also have a wireframe view that shows how their shapes were drawn.",
    source: gh + "/KINETIC-ARCHIVE",
    links: [{ label: "Open archive", href: "/archive/" }],
    image: "/print-1.webp",
    alt: "Phase Shift, a procedural ribbon of fine cyan and blue curves",
    credit: "Phase Shift · Procedural artwork by Suren Ayvazyan",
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
