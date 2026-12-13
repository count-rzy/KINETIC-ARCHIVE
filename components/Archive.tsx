"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowUp, Menu, X } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { Hero } from "./Hero";
import { Cursor, Manifesto, Preloader, useScroll } from "./Motion";
import { useSound, type Sound } from "./Sound";
import { useMedia } from "./timing";
import type { Feed, Work } from "@/lib/shared";
import { Gallery } from "./Gallery";
import { Lab } from "./Lab";
import { Guestbook } from "./Guestbook";
import { JourneyMap } from "./JourneyMap";

function Brand() {
  return <a className="brand" href="#index" aria-label="Kinetic Archive home">
    <svg viewBox="0 0 45 32" fill="currentColor" aria-hidden><path d="M0 32 12.8 0h9.5L9.6 32Zm14 0L26.8 0h9.5L23.5 32Zm14 0 6.4-16L44 32Z"/></svg>
    <strong>Kinetic <b>//</b> Archive</strong></a>;
}
const sections = ["Index", "Showcase", "Lab", "Guestbook"];
function Header({ sound }: {sound: Sound}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("Index");
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const items = sections.map(name => document.getElementById(name.toLowerCase())!);
    const update = () => {
      setScrolled(scrollY > 24);
      const index = items.reduce((last,el,i) => el.getBoundingClientRect().top <= innerHeight*.4 ? i : last,0);
      setActive(sections[index]);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) { setOpen(false); document.querySelector<HTMLButtonElement>(".menu")?.focus(); }
    };
    update();
    window.addEventListener("scroll", update, { passive:true });
    window.addEventListener("keydown", escape);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("keydown", escape); };
  }, [open]);
  return <header className={scrolled || open ? "solid" : ""} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }}>
    <div className="shell topbar">
      <Brand />
      <nav className={open ? "expanded" : ""} id="navigation" aria-label="Main">
        {sections.map(name => <a key={name} href={"#" + name.toLowerCase()} aria-current={name === active ? "location" : undefined}
          onClick={() => setOpen(false)}>{name}</a>)}
      </nav>
      <div className="header-actions flex items-center">
        <JourneyMap closeMenu={() => setOpen(false)} />
        <button className="sound mono" aria-label="Ambient sound" aria-pressed={sound.playing} onClick={sound.toggle}>
          <span className="bars" aria-hidden><i/><i/><i/><i/><i/></span>
          {sound.failed ? "Unavailable" : sound.playing ? "Sound on" : "Sound off"}
        </button>
        <button className="menu round" aria-label="Menu" aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
  </header>;
}

export default function Archive({ works, initial }: { works: Work[]; initial: Feed }) {
  const sound = useSound();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const touch = useMedia("(hover: none), (pointer: coarse), (max-width: 800px)");
  const [loaded, setLoaded] = useState(false);
  const [entered, setEntered] = useState(false);
  const [modal, setModal] = useState(false);
  const finish = useCallback(() => setEntered(true), []);
  const ready = useCallback(() => setLoaded(true), []);
  useScroll(reduced, touch, modal || !entered);
  useEffect(() => {
    let abort = false;
    const timeout = window.setTimeout(ready, 8000);
    const minimum = new Promise(resolve => setTimeout(resolve, reduced ? 0 : 850));
    Promise.all([document.fonts.ready, minimum]).then(() => { if (!abort) setFonts(true); });
    return () => { abort = true; clearTimeout(timeout); };
  }, [ready,reduced]);
  const [fonts, setFonts] = useState(false);
  return <MotionConfig reducedMotion="user">
    <div className={entered ? "archive entered" : "archive"}>
      <Preloader done={fonts && loaded} finish={finish}/>
      {!touch && !reduced && <Cursor/>}
      <div className="grain" aria-hidden/>
      <Header sound={sound}/>
      <main>
        <Hero ready={ready} reduced={reduced}/>
        <Manifesto/>
        <Gallery works={works} native={touch || reduced} reduced={reduced} onModal={setModal}/>
        <Lab sound={sound} reduced={reduced}/>
        <Guestbook initial={initial}/>
      </main>
      <footer className="shell"><Brand/><span className="mono">© 2026 Kinetic Archive</span><a className="mono" href="#index">Back to top <ArrowUp size={16}/></a></footer>
    </div>
  </MotionConfig>;
}
