"use client";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sections, number } from "@/data/profile";
import { locate, stopsAt } from "@/lib/route";
import "./journey.css";

export function JourneyMap() {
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
      el.closest("header")!.toggleAttribute("data-scrolled", scrollY > 20);
      if (active !== last) { setActive(active); last = active; }
    };
    const measure = () => {
      frame = 0;
      limit = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      stops = stopsAt(nodes.map(node => node.getBoundingClientRect().top + scrollY), limit);
      links.forEach((link, i) => link.style.setProperty("--point", String(stops[i].position)));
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
    <nav aria-label="Main" className="top-links">
      {sections.slice(1,-1).map(([id, label], i) => <a href={"#" + id} key={id}
        aria-current={active === i + 1 ? "location" : undefined}>{label}</a>)}
    </nav>
    <button className="route-toggle" ref={toggle} aria-controls="route-map" aria-expanded={open}
      aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    <nav id="route-map" aria-label="Journey map" data-open={open}>
      <div className="rail">
        <div className="trail" aria-hidden/>
        {sections.map(([id, label], i) => <a key={id} href={"#" + id} onClick={() => setOpen(false)}
          aria-current={active === i ? "location" : undefined} data-visited={active > i}>
          <i aria-hidden/><span><b className="mono">{number(i)}</b> {label}</span>
        </a>)}
        <div aria-hidden className="explorer"/>
      </div>
    </nav>
  </div>;
}
