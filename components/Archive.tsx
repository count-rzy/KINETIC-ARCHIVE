"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowUpRight, Grid2X2, Move, X } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { number, profile } from "@/data/profile";
import { studies } from "@/data/studies";
import { local } from "@/lib/site";
import { Stage } from "./Hero";
import { Brand, Footer, SoundButton } from "./UI";
import { Lab } from "./Lab";
import { useSound, type Sound } from "./Sound";
import { useMedia } from "./timing";
import { Studies } from "./Studies";

function ArchiveHeader({ sound, values }: { sound: Sound; values: number[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // A narrow band through the viewport selects the plate. Native anchors
    // own scrolling and history, including deep links and Back/Forward.
    let observer: IntersectionObserver;
    const observe = () => {
      observer?.disconnect();
      const inset = Math.floor(innerHeight / 2) - 1;
      observer = new IntersectionObserver(entries => {
        const current = entries.find(e => e.isIntersecting);
        if (current) setActive(current.target.id);
      }, { rootMargin: "-" + inset + "px 0px" });
      document.querySelectorAll(".archive .hero, .archive .prints article, .archive #lab")
        .forEach(el => observer.observe(el));
    };
    observe();
    const close = () => setOpen(false);
    window.addEventListener("resize", observe);
    window.addEventListener("hashchange", close);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", observe);
      window.removeEventListener("hashchange", close);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!bar.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return <header ref={bar} className="exhibition-bar">
    <div className="shell topbar archive-header">
      <div className="archive-byline">
        <Brand href={local("/#home")}/>
        <span className="mono">{profile.name}</span>
      </div>
      <button className="plate-toggle" aria-expanded={open} aria-controls="plate-index"
        aria-label="Print index" onClick={() => setOpen(!open)} ref={toggle}>
        {open ? <X size={18}/> : <Grid2X2 size={17}/>}
      </button>
      <nav id="plate-index" className="plate-index" data-open={open} aria-label="Print index">
        <a href="#archive" onClick={() => setOpen(false)} className="index-start">00 Sculpture</a>
        {studies.map((s, i) => <a key={s.id} href={"#plate-" + s.id} onClick={() => setOpen(false)}
          aria-label={number(s.id) + " " + s.title}
          aria-current={active === "plate-" + s.id ? "location" : undefined}
          data-edited={values[i] !== 0}>
          <img src={local("/print-" + s.id + ".webp")} alt="" width="48" height="28"/>
          <span className="mono">{number(s.id)} {s.title}</span>
        </a>)}
        <a href="#lab-title" onClick={() => setOpen(false)} className="proof-link"
          aria-current={active === "lab" ? "location" : undefined} aria-label="07 Afterimage, Motion lab">
          <svg viewBox="-24 -15 48 30" aria-hidden fill="none">
            {studies.map((s, i) => <ellipse key={s.id} rx="18" ry="7" stroke={s.color}
              transform={`rotate(${(i - 3) * 9 + values[i] * .45})`}/>)}
          </svg>
          <span className="mono">07 Afterimage</span>
        </a>
      </nav>
      <div className="header-actions">
        <SoundButton sound={sound}/>
        <a className="chip" href={local("/#lab")}><ArrowLeft size={17}/> Portfolio</a>
      </div>
    </div>
  </header>;
}

export default function Archive() {
  const sound = useSound();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [modal, setModal] = useState(false);
  const [values, setValues] = useState(() => studies.map(() => 0));
  useEffect(() => {
    if (!modal) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = prev; };
  }, [modal]);

  return <MotionConfig reducedMotion="user">
    <a className="skip" href="#plate-1">Skip to first print</a>
    <ArchiveHeader sound={sound} values={values}/>
    <main className="archive">
      <section className="hero overture" id="archive" tabIndex={-1} aria-labelledby="archive-title">
        <div className="shell hero-layout">
          <div className="hero-copy">
            <div className="act-line mono"><i aria-hidden/>Act II <span/> Digital exhibition</div>
            <h1 id="archive-title">Kinetic <em>Archive</em></h1>
            <p>Shape six prints. Leave with a seventh.</p>
            <div className="actions">
              <a className="primary" href="#prints">Enter exhibition <ArrowDownRight size={19}/></a>
              <a className="lab-link" href="#lab">Motion lab <ArrowDown size={16}/></a>
            </div>
          </div>
          <img aria-hidden className="exposure" alt="" src={local("/exposure.webp")}/>
          <Stage reduced={reduced} paused={modal} sound={sound}/>
          <div className="opening-credit mono">
            <span>00</span><i aria-hidden/> Sculpture <span className="turn-hint"><Move size={14}/> Drag to rotate</span>
          </div>
        </div>
      </section>
      <Studies reduced={reduced} onModal={setModal} values={values}
        onChange={(id, value) => setValues(prev => prev[id - 1] === value ? prev :
          prev.map((v, i) => id === i + 1 ? value : v))}/>
      <Lab sound={sound} reduced={reduced} values={values} paused={modal}/>
      <div className="exit-line shell">
        <a href={local("/#lab")}>Return to <em>portfolio</em> <ArrowUpRight aria-hidden/></a>
      </div>
    </main>
    <Footer href="#archive"/>
  </MotionConfig>;
}
