"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { subscribe } from "./timing";
import "./journey.css";

const stops = [
  ["index", "Origin", "M0 -5 5 0 0 5 -5 0Z"],
  ["manifesto", "Manifesto", "M0 -5 5 4 -5 4Z"],
  ["showcase", "Archive", "M-4 -4H4V4H-4Z"],
  ["lab", "Motion lab", "M-5 0 -2.5 -4H2.5L5 0 2.5 4H-2.5Z"],
  ["guestbook", "Community", "M0 -4a4 4 0 1 1 0 8a4 4 0 1 1 0 -8"],
];
const route = "M22 14 C22 57 47 68 35 115 S6 171 19 228 S49 290 31 343 S14 391 24 434";

export function JourneyMap({closeMenu}: {closeMenu: () => void}) {
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open,setOpen] = useState(false);
  const [active,setActive] = useState(0);

  useEffect(() => {
    const el = root.current!;
    const path = el.querySelector<SVGPathElement>(".trajectory")!;
    const explorer = el.querySelector<SVGGElement>(".explorer")!;
    const length = path.getTotalLength();
    const sections = stops.map(([id]) => document.getElementById(id)!);
    const links = el.querySelectorAll<HTMLAnchorElement>("a");
    let dirty = true, previous = -1, current = 0;
    let bounds: number[] = [], distances: number[] = [];
    const invalidate = () => { dirty = true; };
    const observer = new ResizeObserver(invalidate);
    for (const node of [...sections, document.body]) observer.observe(node);
    const events = ["resize","pageshow","popstate","hashchange"];
    events.forEach(name => window.addEventListener(name,invalidate));
    ScrollTrigger.addEventListener("refresh",invalidate);

    const stop = subscribe(() => {
      const y = Math.max(0,scrollY);
      if (!dirty && y === previous) return;
      if (dirty) {
        const max = Math.max(1,document.documentElement.scrollHeight-innerHeight);
        bounds = sections.map(node=>Math.min(max,node.getBoundingClientRect().top + scrollY));
        // Reserve the final leg for scrolling through the feed, including newly loaded notes.
        const end = Math.max(.8,Math.min(1,bounds[4]/max));
        distances = stops.map((_,i)=>length*end*i/4);
        bounds.push(max);
        distances.push(length);
        links.forEach((link,i)=>{
          const p = path.getPointAtLength(distances[i]);
          link.style.left = p.x/52*100+"%";
          link.style.setProperty("--offset", p.x+"px");
          link.style.top = p.y/448*100+"%";
        });
        dirty = false;
      }
      previous = y;
      const at = sections.reduce((last,_,i)=>y+2 >= bounds[i] ? i : last,0);
      const fraction = Math.min(1,Math.max(0,(y-bounds[at])/Math.max(1,bounds[at+1]-bounds[at])));
      const d = distances[at]+fraction*(distances[at+1]-distances[at]);
      const p = path.getPointAtLength(d);
      const next = path.getPointAtLength(Math.min(length,d+1));
      const angle = Math.atan2(p.x-next.x,next.y-p.y)*180/Math.PI;
      explorer.setAttribute("transform", "translate("+p.x+" "+p.y+") rotate("+angle+")");
      links.forEach((link,i)=>link.toggleAttribute("data-here",Math.abs(distances[i]-d)<10));
      el.style.setProperty("--travel", String(d/length));
      if (at !== current) { current=at; setActive(at); }
    });
    return () => {
      stop(); observer.disconnect();
      events.forEach(name=>window.removeEventListener(name,invalidate));
      ScrollTrigger.removeEventListener("refresh",invalidate);
    };
  },[]);

  useEffect(()=>{
    if(!open) return;
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
    document.addEventListener("pointerdown",outside);
    return ()=>document.removeEventListener("pointerdown",outside);
  },[open]);

  return <div className="journey" ref={root} onBlur={e=>{
    if(!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e=>{
    if(e.key==="Escape" && open){setOpen(false);toggle.current?.focus();}
  }}>
    <button ref={toggle} className="route-toggle" aria-controls="route-map" aria-expanded={open}
      aria-label={"Journey map · "+stops[active][1]} onClick={()=>{closeMenu();setOpen(!open);}}>
      <svg viewBox="0 0 40 40" aria-hidden><circle cx="20" cy="20" r="16" pathLength="1"/></svg>
      0{active+1}
    </button>
    <div id="route-map" role="navigation" aria-label="Journey map" data-open={open}>
      <div className="route-line">
        <svg className="route-svg" viewBox="0 0 52 448" preserveAspectRatio="none" aria-hidden>
          <path d={route} className="trajectory"/>
          <path d={route} className="trail" pathLength="1"/>
          <g className="explorer"><path d="M0 10 -6 -6 0 -3 6 -6Z"/></g>
        </svg>
        {stops.map(([id,label,shape],i)=><a key={id} href={"#"+id}
          aria-label={"0"+(i+1)+" "+label} aria-current={i===active?"location":undefined}
          data-visited={i<active} onClick={e=>{
            if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
            // Lenis handles the anchor on desktop. Prevent a second native scroll.
            if(document.documentElement.classList.contains("lenis")){
              e.preventDefault();
              if(location.hash!=="#"+id) history.pushState({journey:id},"","#"+id);
            }
            if(open)toggle.current?.focus({preventScroll:true});
            setOpen(false);
          }}>
          <svg viewBox="-10 -10 20 20" aria-hidden><path d={shape}/></svg>
          <span>0{i+1} &nbsp;{label}</span>
        </a>)}
      </div>
    </div>
  </div>;
}
