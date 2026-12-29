"use client";

import { useLocale } from "./Locale";
import dynamic from "next/dynamic";
import { local } from "@/lib/site";
import { Component, memo, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Github, Globe2, Move } from "lucide-react";
import { number, profile } from "@/data/profile";
import { Outside } from "./UI";
import { useVisible } from "./timing";
import { useFourthForm } from "./FourthForm";
import type { Sound } from "./Sound";

const Sculpture = dynamic(() => import("./Sculpture"), { ssr: false });
const objects = ["Flux Knot", "Infinity Loop", "Orbital Bloom"];

class SceneBoundary extends Component<{ children: ReactNode; fallback: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.fallback(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const Dial = memo(function Dial() {
  return <svg viewBox="0 0 600 600" className="dial" fill="none" aria-hidden>
    <circle cx="300" cy="300" r="266" stroke="#458eff" strokeOpacity=".24"/>
    <circle cx="300" cy="300" r="241" stroke="#689ef8" strokeOpacity=".24" strokeDasharray="2 7"/>
    <circle cx="300" cy="300" r="286" stroke="#729ee9" strokeOpacity=".12"/>
    <path d="M0 300h600M300 0v600" stroke="#6298e9" strokeOpacity=".23" strokeDasharray="2 5"/>
    <g stroke="#75acff">
      {Array.from({ length: 120 }, (_, i) =>
        <path key={i} d={i % 5 ? "M300 26v4" : "M300 18v12"} strokeOpacity={i % 5 ? .38 : .75}
          transform={"rotate(" + i * 3 + " 300 300)"}/>)}
    </g>
    <g stroke="#3087ff" strokeWidth="2">
      <path d="M64 140 A285 285 0 0 1 154 55M561 415 A285 285 0 0 1 468 530"/>
      <path d="M300 7v15M300 578v15M7 300h15M578 300h15"/>
    </g>
    <g fill="#70c7ff">
      <circle cx="64" cy="140" r="3.2"/><circle cx="561" cy="415" r="3.2"/>
    </g>
    <g stroke="#7cacfc" strokeWidth="1.4" opacity=".65">
      <path d="M48 55h14m-7 -7v14M538 55h14m-7 -7v14M48 545h14m-7 -7v14M538 545h14m-7 -7v14"/>
    </g>
    <path fill="#ff5065" d="M471 69l9 7-13 7Z"/>
  </svg>;
});

function Location() {
  const {t} = useLocale();
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Yerevan", hour: "2-digit", minute: "2-digit" });
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return <span className="location mono"><Globe2 size={16}/> {t(profile.city)}, AM <time>{time}</time></span>;
}

type StageProps = { reduced: boolean; paused: boolean; sound: Sound };

export function Stage({ reduced, paused, sound }: StageProps) {
  const {t} = useLocale();
  const [shape, setShape] = useState(0);
  const [capable, setCapable] = useState<boolean>();
  const controls = useRef({ x: 0, y: 0, turn: 0, pitch: 0 }).current;
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLDivElement>(null);
  const visible = useVisible(stage);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { if (visible) setMounted(true); }, [visible]);
  const { charge, phase, overlay } = useFourthForm(reduced, sound);
  const found = phase === "revealed" || (phase === "disintegrating" && charge.replaying);
  const active = visible && !paused;
  const cancel = () => {
    const id = drag.current?.id;
    drag.current = null;
    if (id !== undefined && object.current?.hasPointerCapture(id)) object.current.releasePointerCapture(id);
    charge.reset();
    sound.audio.current?.score.stop();
  };
  useEffect(() => {
    if (!active || !capable) { cancel(); return; }
    const hide = () => { if (document.hidden) cancel(); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", cancel);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, [active, capable, charge]);

  const status = (ok: boolean) => {
    if (!ok) {
      cancel();
      object.current?.classList.remove("live");
    }
    setCapable(ok);
  };

  const rotate = (step: number) => {
    controls.turn += step;
    const angle = Math.atan2(Math.sin(controls.turn), Math.cos(controls.turn));
    object.current?.setAttribute("aria-valuenow", String(Math.round(angle * 180 / Math.PI)));
  };
  const change = (step: number) => {
    cancel();
    controls.pitch = 0;
    rotate(-controls.turn);
    setShape(n => (n + step + objects.length) % objects.length);
  };

  return <>
    <div className="hero-stage" ref={stage}>
      <Dial/>
      <div className="object" ref={object} role={capable ? "slider" : "img"}
        aria-label={(found ? "The Unbound" : objects[shape]) + t(capable ? " rotation in degrees. Drag or use arrow keys." : " metallic sculpture")}
        tabIndex={capable ? 0 : undefined} aria-valuenow={capable ? 0 : undefined}
        aria-valuemin={capable ? -180 : undefined} aria-valuemax={capable ? 180 : undefined}
        onKeyDown={e => {
          if (!capable || e.altKey || e.ctrlKey || e.metaKey) return;
          const steps: Record<string, number> = {
            ArrowRight: .25, ArrowUp: .25, ArrowLeft: -.25, ArrowDown: -.25,
            Home: -Math.PI - controls.turn, End: Math.PI - controls.turn,
          };
          if (e.key in steps) { e.preventDefault(); rotate(steps[e.key]); }
        }}
        onPointerDown={e => {
          if (!capable || !e.isPrimary || e.button !== 0) return;
          if (!active || document.hidden || !e.isTrusted || drag.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          if (e.currentTarget.hasPointerCapture(e.pointerId)) charge.begin(e.timeStamp);
        }}
        onPointerMove={e => {
          if (!capable || !e.isPrimary) return;
          if (drag.current) {
            if (e.pointerId !== drag.current.id) return;
            const yaw = (e.clientX - drag.current.x) * .011;
            const pitch = (e.clientY - drag.current.y) * .009;
            rotate(yaw);
            controls.pitch += pitch;
            drag.current.x = e.clientX;
            drag.current.y = e.clientY;
            if (active && !document.hidden && e.isTrusted && (e.buttons & 1) &&
                e.currentTarget.hasPointerCapture(e.pointerId)) charge.move(yaw, pitch, e.timeStamp);
          } else if (!reduced && e.pointerType === "mouse") {
            controls.x = e.clientX / innerWidth - .75;
            controls.y = e.clientY / innerHeight - .5;
          }
        }}
        onPointerLeave={() => { controls.x = controls.y = 0; }}
        onPointerUp={e => {
          if (e.pointerId === drag.current?.id) { drag.current = null; charge.end(); }
        }}
        onPointerCancel={e => { if (e.pointerId === drag.current?.id) cancel(); }}
        onLostPointerCapture={e => { if (e.pointerId === drag.current?.id) cancel(); }}>
        <img className="still" aria-hidden alt="" src={local("/figure-" + shape + ".webp")} fetchPriority="high" draggable={false}/>
        {mounted && <SceneBoundary fallback={() => status(false)}>
          <Sculpture shape={shape} controls={controls} reduced={reduced} active={active} status={status} charge={charge} syncSound={sound.sync}/>
        </SceneBoundary>}
      </div>
      {capable && phase === "idle" && <span className="drag-label mono"><Move size={14}/> {t("Drag to rotate")}</span>}
      {capable && overlay}
    </div>
    <div className="figure-controls">
      <span className="figure-caption mono" aria-live="polite" aria-atomic="true">
        {found ? <><b>{t("Form 00")}</b> // The Unbound<span className="sr-only">{t(". You found the fourth form.")}</span></>
          : <><b>{t("Fig.")} {number(shape + 1)}</b><i/>{objects[shape]}</>}
      </span>
      <button className="round" onClick={() => change(-1)} aria-label={t("Previous sculpture")}><ArrowLeft/></button>
      <button className="round" onClick={() => change(1)} aria-label={t("Next sculpture")}><ArrowRight/></button>
    </div>
  </>;
}

export function Hero({ reduced, paused, sound }: StageProps) {
  const {t, language} = useLocale();
  const orbitRef = useRef<SVGSVGElement>(null);
  const orbitVisible = useVisible(orbitRef);
  const orbitActive = orbitVisible && !reduced && !paused;
  return <section id="home" tabIndex={-1} className="hero" aria-labelledby="identity">
    <div className="shell hero-layout">
      <div className="hero-copy">
        <div className="eyebrow mono">
          <svg ref={orbitRef} className="hero-orbit" viewBox="0 0 30 18" fill="none" aria-hidden="true" focusable="false">
            <ellipse cx="14" cy="9" rx="12.5" ry="5.5" transform="rotate(-29 14 9)" stroke="currentColor" strokeWidth="1.5"/>
            <circle cx="14" cy="9" r="2.5" fill="currentColor"/>
            {orbitActive ? <circle key="moving" className="hero-orbit-satellite" cx="0" cy="0" r="1.8" fill="#d7eaff">
              <animateMotion dur="7s" repeatCount="indefinite"
                path="M24.933 2.94 A12.5 5.5 -29 1 1 3.067 15.06 A12.5 5.5 -29 1 1 24.933 2.94"/>
            </circle> : <circle key="still" className="hero-orbit-satellite" cx="24.933" cy="2.94" r="1.8" fill="#d7eaff"/>}
          </svg>
          {profile.alias} <span>/</span> {profile.handle}</div>
        <h1 id="identity" aria-label={language === "ru" ? "Сурен Айвазян" : profile.name}>{language === "ru" ? "Сурен" : "Suren"}<br/>{language === "ru" ? "Айвазян" : "Ayvazyan"}<i aria-hidden/></h1>
        <p className="role">{t(profile.role)}</p>
        <p className="disciplines">{t("Creative Engineering")} <i aria-hidden/> {t("AI Engineering")}</p>
        <div className="actions">
          <a className="primary" href="#work">{t("Explore my work")} <ArrowDownRight size={20}/></a>
          <Outside className="github chip" href={profile.github}><Github size={18}/> GitHub <ArrowUpRight size={16}/></Outside>
        </div>
      </div>
      <Stage reduced={reduced} paused={paused} sound={sound}/>
      <div className="hero-foot">
        <a className="scroll-link mono" href="#about"><ArrowDown size={17}/> {t("Scroll to explore")}</a>
        <Location/>
      </div>
    </div>
  </section>;
}
