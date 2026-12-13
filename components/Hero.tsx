"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, Move, Plus } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { indexOfWork } from "@/lib/shared";

const Sculpture = dynamic(() => import("./Sculpture"), { ssr: false });
const objects = ["Flux Knot", "Infinity Loop", "Orbital Bloom"];

export function Hero({ ready, reduced }: { ready: () => void; reduced: boolean }) {
  const [shape, setShape] = useState(0);
  const [active, setActive] = useState(true);
  const [capable, setCapable] = useState<boolean>();
  const controls = useRef({ x: 0, y: 0, turn: 0, pitch: 0 }).current;
  const drag = useRef<{x: number; y: number} | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCapable(true);
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    observer.observe(stage.current!);
    const move = (e: PointerEvent) => {
      if (reduced || e.pointerType !== "mouse") return;
      controls.x = (e.clientX / innerWidth - .5)*2;
      controls.y = (e.clientY / innerHeight - .5)*2;
    };
    window.addEventListener("pointermove", move);
    return () => { observer.disconnect(); window.removeEventListener("pointermove", move); };
  }, [controls, ready, reduced]);

  const change = (step: number) => {
    controls.turn = 0; controls.pitch = 0;
    setShape(n => (n + step + objects.length) % objects.length);
  };

  return <section id="index" className="hero shell" aria-label="Introduction">
    <div className="hero-copy">
      <div className="eyebrow mono"><span className="lamp" /> Digital exhibition <b>/</b> Vol. 01</div>
      <h1 aria-label="Kinetic Archive">
        <span className="mask"><span className="line">Kinetic<i aria-hidden className="slashes" /></span></span>
        <span className="mask"><span className="line">Archive</span></span>
      </h1>
      <p>An interactive archive of digital design,<br className="wide-break"/> motion studies, and spatial computing.</p>
      <a className="primary" href="#showcase">Explore archive <ArrowDownRight size={21} strokeWidth={2}/></a>
    </div>
    <div className="hero-stage" ref={stage}>
      <div className="guides" aria-hidden>
        <Plus/><Plus/><Plus/><Plus/>
        <div className="scale-lines"/>
      </div>
      <div className="object" data-cursor={capable ? "DRAG" : undefined}
        role={capable ? "slider" : "img"} aria-label={objects[shape] + (capable ? " • Drag or use arrow keys to rotate" : "")}
        tabIndex={capable ? 0 : undefined}
        aria-valuenow={capable ? 0 : undefined} aria-valuemin={capable ? -180 : undefined} aria-valuemax={capable ? 180 : undefined}
        onKeyDown={e => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            controls.turn += e.key === "ArrowLeft" ? -.25 : .25;
            e.currentTarget.setAttribute("aria-valuenow", String(Math.round(Math.atan2(Math.sin(controls.turn),Math.cos(controls.turn))*180/Math.PI)));
          }
        }}
        onPointerDown={e => {
          drag.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          controls.turn += (e.clientX - drag.current.x)*.011;
          controls.pitch += (e.clientY - drag.current.y)*.009;
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onLostPointerCapture={() => { drag.current = null; }}>
        {capable === false && <div className="still" style={{ backgroundImage: "url(/figure-" + shape + ".webp)" }}/>}
        <Sculpture {...{ shape, controls, reduced, active, ready }} status={setCapable} />
      </div>
      <div className="figure-caption mono" aria-live="polite">
        <span>Fig. {indexOfWork(shape + 1)}</span><i/>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={shape} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>{objects[shape]}</motion.span>
        </AnimatePresence>
      </div>
    </div>
    <div className="hero-foot flex items-center justify-between">
      <a className="scroll-link mono" href="#manifesto"><ArrowDown size={16}/> Scroll to explore</a>
      <div className="flex items-center slide-nav">
        <span className="drag-label mono">{capable && <><Move size={14} /> Drag to rotate</>}</span>
        <button className="round" onClick={() => change(-1)} aria-label="Previous sculpture"><ArrowLeft /></button>
        <button className="round" onClick={() => change(1)} aria-label="Next sculpture"><ArrowRight /></button>
      </div>
    </div>
  </section>;
}
