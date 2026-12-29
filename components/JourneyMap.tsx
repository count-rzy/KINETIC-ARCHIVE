"use client";
import { useLocale } from "./Locale";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sections, number } from "@/data/profile";
import { locate, stopsAt } from "@/lib/route";
import "./journey.css";

const bends = [[0, 30], [.31, 10], [.63, 30], [.85, 16], [1, 23]];
const checkpointArt = {
  home: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 3.5c-6 3.4-6 13.6 0 17 6-3.4 6-13.6 0-17ZM4.4 8.4c4.8 3.5 10.4 3.5 15.2 0M4.4 15.6c4.8-3.5 10.4-3.5 15.2 0",
  about: "m10.5 3 10 14-15 3-2-6 7-11Zm0 0 2 11 8 3m-8-3-7 6m7-6-9 .1",
  work: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9m0-18v5l4 2.25v9",
  craft: "m3.5 13 8.5-9 8.5 5-8.5 9-8.5-5Zm0 0v4l8.5 5 8.5-9V9M12 18v4m-4.25-6.5 8.5-9M8 8.25l8.5 5",
  lab: "M12 2.5 20 11l-8 10.5L4 11l8-8.5Zm0 0-2.5 11.25L12 21.5m0-19 4 10-4 9m-8-10.5 5.5 2.75L16 12.5l4-1.5",
  contact: "m5 7 11.5-3.5 4 6.5-6 10.5-7 0L3.5 14 5 7Zm0 0 7.5 2.5 4-6m-4 6 8 .5m-8 0-5 10.5m5-10.5 2 10.5m-11-6.5 9-4.5",
} satisfies Record<(typeof sections)[number][0], string>;
const routePath = "M30 0 " + bends.slice(1).map(([end, x], i) => {
  const [start, previousX] = bends[i];
  const third = (end - start) / 3;
  return `C${previousX} ${(start + third) * 100} ${x} ${(end - third) * 100} ${x} ${end * 100}`;
}).join(" ");

function routeX(travel: number) {
  const next = bends.findIndex(([end], i) => i > 0 && travel <= end);
  const [start, from] = bends[next - 1];
  const [end, to] = bends[next];
  const t = (travel - start) / (end - start);
  // The cubic uses linear Y controls and flat X tangents at each bend.
  return from + (to - from) * t * t * (3 - 2 * t);
}

export function JourneyMap() {
  const {t} = useLocale();
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = root.current!;
    const nodes = sections.map(([id]) => document.getElementById(id)!);
    const links = el.querySelectorAll<HTMLAnchorElement>("#route-map a");
    let stops: ReturnType<typeof stopsAt> = [], limit = 1, last = -1, frame = 0;
    const update = () => {
      const { active, travel } = locate(stops, limit, window.scrollY);
      el.style.setProperty("--travel", String(travel));
      el.style.setProperty("--explorer-x", routeX(travel) + "px");
      el.closest("header")!.toggleAttribute("data-scrolled", scrollY > 20);
      if (active !== last) { setActive(active); last = active; }
    };
    const measure = () => {
      frame = 0;
      limit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      stops = stopsAt(nodes.map(node => node.getBoundingClientRect().top + scrollY), limit);
      links.forEach((link, i) => {
        const { position } = stops[i];
        link.style.setProperty("--point", String(position));
        link.style.setProperty("--stop-x", routeX(position) + "px");
      });
      update();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    for (const node of [...nodes, document.body]) resize.observe(node);
    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("pageshow", schedule);
    window.addEventListener("resize", schedule);
    ScrollTrigger.addEventListener("refresh", schedule);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("pageshow", schedule);
      window.removeEventListener("resize", schedule);
      ScrollTrigger.removeEventListener("refresh", schedule);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return <div ref={root} className="journey" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e => {
    if (e.key === "Escape" && open) { setOpen(false); toggle.current?.focus(); }
  }}>
    <nav aria-label={t("Main")} className="top-links">
      {sections.slice(1,-1).map(([id, label], i) => <a href={"#" + id} key={id}
        aria-current={active === i + 1 ? "location" : undefined}>{t(label)}</a>)}
    </nav>
    <button className="route-toggle" ref={toggle} aria-controls="route-map" aria-expanded={open}
      aria-label={t("Menu")} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    <nav id="route-map" aria-label={t("Journey map")} data-open={open}>
      <div className="rail">
        <svg className="route-stroke" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={routePath} vectorEffect="non-scaling-stroke"/>
        </svg>
        <svg className="route-stroke route-travelled" viewBox="0 0 40 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={routePath} vectorEffect="non-scaling-stroke"/>
        </svg>
        <div aria-hidden className="explorer"/>
        {sections.map(([id, label], i) => <a key={id} href={"#" + id} onClick={() => setOpen(false)}
          aria-current={active === i ? "location" : undefined} data-visited={active > i}>
          <svg className="route-figure" aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="11"/>
            <path d={checkpointArt[id]} stroke="currentColor" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span><b className="mono">{number(i)}</b> {t(label)}</span>
        </a>)}
      </div>
    </nav>
  </div>;
}
