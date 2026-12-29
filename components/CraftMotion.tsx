"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { number } from "@/data/profile";

export function CraftIndex({ active, title, visible }: {active:number; title:string; visible:boolean}) {
  return <div className="craft-index" data-active={active} data-visible={visible} aria-hidden="true">
    <div className="craft-index-number" key={active}><span>{number(active+1)}</span><small>/ 05</small></div>
    <div className="craft-index-track">
      {Array.from({length:5},(_,i)=><span key={i} data-current={i===active} data-visited={i<active}/>)}
    </div>
    <div className="craft-index-caption mono" key={title}>{title}</div>
  </div>;
}

export function PracticeAccordion({ index, title, children, reduced, activate }:{
  index:number; title:string; children:ReactNode; reduced:boolean; activate:()=>void;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const animation = useRef<Animation | null>(null);
  const contentMotion = useRef<Animation | null>(null);
  const requested = useRef(index===0);
  useEffect(()=>()=>{ animation.current?.cancel(); contentMotion.current?.cancel(); },[]);
  useEffect(()=>{
    if(!reduced || !animation.current || !details.current)return;
    animation.current.cancel();
    contentMotion.current?.cancel();
    animation.current=null;
    details.current.open=requested.current;
    details.current.style.overflow="";
  },[reduced]);
  const toggle = (event: MouseEvent<HTMLElement>) => {
    const el=details.current;
    activate();
    if (!el || reduced || typeof el.animate!=="function" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.current?.cancel();
      contentMotion.current?.cancel();
      animation.current=null;
      if(el) el.style.overflow="";
      return;
    }
    event.preventDefault();
    const open=animation.current ? !requested.current : !el.open;
    requested.current=open;
    const start=el.getBoundingClientRect().height;
    const body=el.querySelector("summary + div") as HTMLDivElement;
    const opacity=el.open ? Number(getComputedStyle(body).opacity) : .25;
    animation.current?.cancel();
    contentMotion.current?.cancel();
    el.open=true;
    const summary=el.querySelector("summary")!;
    const end=open?el.getBoundingClientRect().height:summary.getBoundingClientRect().height+1;
    el.style.overflow="hidden";
    const timing={duration:430,easing:"cubic-bezier(.22,.72,.2,1)"};
    const effect=el.animate([{height:start+"px"},{height:end+"px"}],timing);
    contentMotion.current=body.animate([{opacity},{opacity:open?1:.12}],timing);
    animation.current=effect;
    effect.onfinish=()=>{
      if(animation.current!==effect)return;
      el.open=open;
      contentMotion.current?.cancel();
      contentMotion.current=null;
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
