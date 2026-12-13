"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Box, X } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { indexOfWork, type Work } from "@/lib/shared";
import { useVisible } from "./timing";
import { paint } from "./art";
import { ripple } from "./studio";

const prints = new Map<number,HTMLImageElement>();

function Artwork({id, hover=false, wire=false}: {id:number;hover?:boolean;wire?:boolean}) {
  const ref = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLCanvasElement>(null);
  const target = useRef<HTMLCanvasElement>(null);
  const visible = useVisible(ref);
  const [over, setOver] = useState(false);
  const point = useRef({x:.5,y:.5});
  const [ready,setReady]=useState(false);
  useLayoutEffect(() => {
    const canvas=source.current!;
    if(wire) { paint(canvas,id,true); return; }
    let print=prints.get(id);
    if(!print) {
      print=new Image();
      print.src="/print-"+id+".webp";
      prints.set(id,print);
    }
    const image=print;
    const show=()=>{
      if(image.naturalWidth) canvas.getContext("2d")!.drawImage(image,0,0);
      else paint(canvas,id,false);
      setReady(true);
    };
    if(image.complete) show();
    else {
      image.addEventListener("load",show); image.addEventListener("error",show);
      return ()=>{ image.removeEventListener("load",show); image.removeEventListener("error",show); };
    }
  }, [id,wire]);
  useEffect(() => {
    if (ready && visible && hover && over) return ripple(source.current!,target.current!,point.current);
  }, [visible,over,hover,ready]);
  return <motion.div ref={ref} className="artwork" layoutId={"image-"+id} aria-hidden
    onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}
    onPointerMove={e => {
      const b=e.currentTarget.getBoundingClientRect();
      point.current.x=(e.clientX-b.x)/b.width;point.current.y=(e.clientY-b.y)/b.height;
    }}>
    <canvas width="960" height="960" ref={source} />
    {hover && <canvas ref={target} width="720" height="720"/>}
  </motion.div>;
}

function Drawer({ item, close, saved, update }: {
  item:Work; close:()=>void; saved:boolean; update:(likes:number,saved:boolean)=>void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wire,setWire] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  },[]);
  async function toggle() {
    if(busy) return;
    setBusy(true); setError("");
    try {
      const visitor = localStorage.getItem("ka:visitor") || crypto.randomUUID();
      localStorage.setItem("ka:visitor",visitor);
      const response = await fetch("/api/bookmarks",{ method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({itemId:item.id,visitor,saved:!saved}) });
      if(!response.ok) throw new Error();
      const data = await response.json();
      localStorage.setItem("ka:saved:"+item.id,String(data.saved));
      update(data.likes,data.saved);
    } catch { setError("Could not save. Check your connection and browser storage."); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="drawer" aria-labelledby="work-title" data-lenis-prevent
    onKeyDown={e => {
      if(e.key!=="Tab")return;
      const controls=e.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled");
      const first=controls[0],last=controls[controls.length-1];
      if(e.shiftKey && document.activeElement===first) { e.preventDefault();last.focus(); }
      else if(!e.shiftKey && document.activeElement===last) { e.preventDefault();first.focus(); }
    }}
    onCancel={e => {e.preventDefault();close();}} onClick={e => {if(e.target===dialog.current)close();}}>
    <motion.article initial={{x:"12%",opacity:0}} animate={{x:0,opacity:1}} transition={{duration:.36,ease:[.2,.8,.2,1]}}>
      <div className="flex items-center justify-between mb-6">
        <span className="mono text-signal">Archive / {indexOfWork(item.id)}</span>
        <button className="round" onClick={close} aria-label="Close artwork"><X/></button>
      </div>
      <Artwork id={item.id} wire={wire}/>
      <h3 id="work-title">{item.title}</h3>
      <p>{item.description}</p>
      <dl className="mono">{[["Discipline",item.category],["Year",item.year],["Shader",item.shaderPreset],["Source","Procedural canvas"]].map(([label,value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="flex gap-2">
        <button className="chip" aria-pressed={wire} onClick={()=>setWire(!wire)}><Box/> Wireframe</button>
        <button className="chip" aria-pressed={saved} disabled={busy} onClick={toggle}>
          <Bookmark fill={saved?"currentColor":"none"}/>{saved?"Saved":"Bookmark"} · {item.likes}</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </motion.article>
  </dialog>;
}

type Props = {works:Work[]; native:boolean; reduced:boolean; onModal:(open:boolean)=>void};
export function Gallery({works,native,reduced,onModal}:Props) {
  const [cards,setCards] = useState(works);
  const [selected,select] = useState<number>();
  const [saved,setSaved] = useState<number[]>([]);
  const [current,setCurrent] = useState(0);
  const trigger = useRef<ScrollTrigger | null>(null);
  const frame = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null);
  const last = useRef<HTMLButtonElement | null>(null);
  const item = cards.find(c=>c.id===selected);
  useEffect(()=>{
    try { setSaved(works.filter(c=>localStorage.getItem("ka:saved:"+c.id)==="true").map(c=>c.id)); } catch {}
  },[works]);
  useLayoutEffect(()=>{
    const el=track.current!;
    if(native || matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse), (hover: none), (max-width:800px)").matches) return;
    const distance = () => el.scrollWidth - el.parentElement!.clientWidth;
    const ctx = gsap.context(()=>{
      const tween = gsap.to(el,{
        x:()=>-distance(), ease:"none",
        scrollTrigger:{ trigger:frame.current, pin:true,start:"top top",end:()=>"+="+distance(),
          invalidateOnRefresh:true,scrub:.38,anticipatePin:1,onUpdate:self=>setCurrent(Math.round(self.progress*(works.length-1))) },
      });
      trigger.current=tween.scrollTrigger!;
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    return ()=>{ctx.revert();trigger.current=null;};
  },[native,works.length]);
  const jump=useCallback((n:number)=>{
    const el=track.current!;
    const st=trigger.current;
    if(st) {
      window.scrollTo({top:st.start+(st.end-st.start)*n/(works.length-1),behavior:"instant"});
    } else {
      const card=el.children[n] as HTMLElement;
      el.parentElement!.scrollTo({left:card.offsetLeft-(el.children[0] as HTMLElement).offsetLeft,behavior:reduced?"instant":"smooth"});
    }
  },[reduced,works.length]);
  const close=()=>{select(undefined);onModal(false);requestAnimationFrame(()=>last.current?.focus({preventScroll:true}));};
  return <section id="showcase" aria-label="Showcase">
    <div className={"showcase-frame "+(native?"native":"")} ref={frame}>
      <div className="shell section-heading">
        <div><div className="section-tag mono"><i/> 02 / Showcase</div><h2>Selected works<sup>06</sup></h2></div>
        <div className="flex items-center gap-2">
          <button aria-label="Previous artwork" className="round" disabled={current===0} onClick={()=>jump(current-1)}><ArrowLeft/></button>
          <button aria-label="Next artwork" className="round" disabled={current===works.length-1} onClick={()=>jump(current+1)}><ArrowRight/></button>
        </div>
      </div>
      <div className="gallery-window" onScroll={e=>{
        const el=e.currentTarget;
        if(native) setCurrent(Math.round(el.scrollLeft/Math.max(1,el.scrollWidth-el.clientWidth)*(cards.length-1)));
      }}>
        <div ref={track} className="track">
          {cards.map((c,i)=><button key={c.id} className="work" aria-label={"View "+c.title}
            data-cursor="VIEW" onClick={e=>{last.current=e.currentTarget; select(c.id);onModal(true);}}
            onFocus={e=>{ if(!native && e.target.matches(":focus-visible") && e.currentTarget!==last.current) jump(i); }}>
            <Artwork id={c.id} hover={!native && !item}/>
            <span className="work-id mono">{indexOfWork(c.id)} / 06</span>
            {saved.includes(c.id) && <Bookmark className="saved" fill="currentColor" size={21}/>}
            <span className="work-label"><b>{c.title}</b><ArrowUpRight /></span>
            <span className="mono">{c.category} / {c.year}</span>
          </button>)}
        </div>
      </div>
      <div className="shell progress mono">{indexOfWork(current+1)}<div><i style={{transform:"translateX("+current*100+"%)"}}/></div>06</div>
    </div>
    {item && <Drawer item={item} saved={saved.includes(item.id)} close={close} update={(likes,isSaved)=>{
      setSaved(prev=>isSaved?[...prev,item.id]:prev.filter(n=>n!==item.id));
      setCards(prev=>prev.map(c=>c.id===item.id?{...c,likes}:c));
    }}/>}
  </section>;
}
