"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { number } from "@/data/profile";

const glyphs = [
  ["M-43-29H43V29H-43Z M-43-12H43 M-29-21h1m7 0h1m7 0h1",
   "M-29-3h25v20h-25z M8-3h22M8 5h22M8 13h13 M-29 22h59"],
  ["M-40-22c0-9 18-16 40-16s40 7 40 16S22-6 0-6s-40-7-40-16Z M-40-22v43c0 9 18 16 40 16s40-7 40-16v-43",
   "M-40-1c0 9 18 16 40 16s40-7 40-16 M-40 11c0 9 18 16 40 16s40-7 40-16 M-5 3h10"],
  ["M0-43 43-18 43 22 0 46-43 22-43-18Z M0-43V3L43 22 M0 3-43 22 M0 3 43-18 M0 3-43-18 M0 3V46",
   "M-24-7 0-21 24-7 24 10 0 24-24 10Z"],
  ["M-39-27-12-15 13-31 40-13 16 5 40 27 10 36-12 18-39 29-39-27 M-12-15-12 18 16 5 13-31 M-12-15 16 5 M-12 18 10 36",
   "M-39-27h.1 M-12-15h.1 M13-31h.1 M40-13h.1 M16 5h.1 M40 27h.1 M10 36h.1 M-12 18h.1 M-39 29h.1"],
  ["M0-43 39-28V0c0 21-18 35-39 46C-21 35-39 21-39 0v-28Z M-21-5-5 11 22-18",
   "M-25-19 0-29 25-19 M-26 15 0 32 26 15"],
] as const;

const nodes = [-72, -36, 0, 36, 72].map((deg,i)=>{
  const theta = deg * Math.PI / 180;
  return { x: 229 + 143 * Math.cos(theta), y: 113 + 96 * Math.sin(theta), i };
});

export function CraftDiagram({ active, title, visible }: {active:number; title:string; visible:boolean}) {
  const node = nodes[active];
  return <figure className="craft-diagram" data-active={active} data-visible={visible} aria-hidden="true">
    <svg viewBox="0 0 414 224" fill="none" focusable="false">
      <defs>
        <pattern id="craft-grid" width="23" height="23" patternUnits="userSpaceOnUse">
          <path d="M23 0H0V23" stroke="#82b8ff" strokeOpacity=".075"/>
        </pattern>
      </defs>
      <rect width="414" height="224" fill="url(#craft-grid)"/>
      <path d="M16 33V16h17M381 16h17v17M398 191v17h-17M33 208H16v-17" stroke="#729ed6" strokeOpacity=".6"/>
      <g className="craft-diagram-rings" transform="translate(124 113)">
        <circle r="82" stroke="#738daf" strokeOpacity=".16"/>
        <circle r="70" stroke="#7eb7ff" strokeOpacity=".26" strokeDasharray="1 6"/>
        <circle r="59" stroke="#59a2ff" strokeOpacity=".23"/>
        <path d="M-82 0H82M0-82V82" stroke="#8fb9f8" strokeOpacity=".11"/>
        <path d="M-74-35A82 82 0 0 1 28-77M74 35A82 82 0 0 1-28 77" stroke="#5baaff" strokeOpacity=".67"/>
        <g className="craft-diagram-rotor"><circle cx="0" cy="-82" r="2.9" fill="#9adaff"/></g>
      </g>
      <g transform="translate(124 113)" className="craft-glyph" key={active} stroke="#84caff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={glyphs[active][0]} pathLength="1"/>
        <path d={glyphs[active][1]} pathLength="1" strokeWidth={active===3?5:1.1} strokeOpacity=".8"/>
      </g>
      <path d="M206 113H229" stroke="#5baaff" strokeOpacity=".6"/>
      <g className="craft-connections">
        {nodes.map(({x,y,i}) => <g key={i} data-selected={i===active}>
          <path className="craft-branch" d={`M229 113 C269 113 270 ${y} ${x} ${y}`}/>
          <circle cx={x} cy={y} r="9" className="craft-node"/>
          <text x={x} y={y+.5} dominantBaseline="central" textAnchor="middle" className="craft-node-number">{number(i+1)}</text>
        </g>)}
      </g>
      <path key={active} className="craft-signal" d={`M206 113H229 C269 113 270 ${node.y} ${node.x} ${node.y}`} pathLength="1"/>
      <circle cx="206" cy="113" r="2.5" fill="#7dc9ff"/>
    </svg>
    <figcaption className="mono"><span><b>{number(active+1)}</b> / 05</span><span className="craft-diagram-caption" key={title}>{title}</span></figcaption>
  </figure>;
}

export function PracticeAccordion({ index, title, children, reduced, activate }:{
  index:number; title:string; children:ReactNode; reduced:boolean; activate:()=>void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const animation = useRef<Animation | null>(null);
  const requested = useRef(index===0);
  useEffect(()=>()=>{ animation.current?.cancel(); },[]);
  const toggle = (event: MouseEvent<HTMLElement>) => {
    const el=details.current;
    activate();
    if (!el || reduced || typeof el.animate!=="function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.current?.cancel();
      animation.current=null;
      if(el) el.style.overflow="";
      return;
    }
    event.preventDefault();
    const open=animation.current ? !requested.current : !el.open;
    requested.current=open;
    const start=el.getBoundingClientRect().height;
    animation.current?.cancel();
    el.open=true;
    const summary=el.querySelector("summary")!;
    const end=open?el.getBoundingClientRect().height:summary.getBoundingClientRect().height+1;
    el.style.overflow="hidden";
    const effect=el.animate([{height:start+"px"},{height:end+"px"}],{duration:320,easing:"cubic-bezier(.22,.72,.2,1)"});
    animation.current=effect;
    effect.onfinish=()=>{
      if(animation.current!==effect)return;
      el.open=open;
      el.style.overflow="";
      animation.current=null;
    };
  };
  return <details ref={details} open={index===0} style={{"--craft-index":index} as React.CSSProperties}
    onToggle={()=>{if(details.current?.open && !animation.current) {requested.current=true;activate();}}}>
    <summary onClick={toggle} onPointerEnter={activate} onFocus={activate}>
      <span className="mono">{number(index+1)}</span><h3>{title}</h3><Plus/>
    </summary>
    {children}
  </details>;
}
