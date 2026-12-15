"use client";
import { useEffect, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Pause, Play } from "lucide-react";
import { Flip } from "gsap/Flip";
import gsap from "gsap";
import { subscribe, useVisible } from "./timing";
import type { Sound } from "./Sound";

gsap.registerPlugin(Flip);

export function Field({reduced}:{reduced:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const point=useRef({x:.5,y:.5,force:1});
  const visible=useVisible(ref);
  useEffect(()=>{
    if(!visible)return;
    const canvas=ref.current!, g=canvas.getContext("2d");
    if (!g) return;
    let x=0,y=0,force=0,dirty=true;
    const resize=new ResizeObserver(()=>{dirty=true;});
    resize.observe(canvas);
    const stop=subscribe(()=>{
      const target=point.current;
      if(!dirty && Math.abs(target.x-x)+Math.abs(target.y-y)+Math.abs(target.force-force)<.001) return;
      const speed=reduced?1:.15;
      x+=(target.x-x)*speed; y+=(target.y-y)*speed; force+=(target.force-force)*speed;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(dirty) {
        const dpr=Math.min(2,window.devicePixelRatio);
        canvas.width=w*dpr;canvas.height=h*dpr;g.scale(dpr,dpr);dirty=false;
      }
      g.clearRect(0,0,w,h);
      for(let i=12;i<w;i+=17)for(let j=12;j<h;j+=17){
        const dx=i-w*x,dy=j-h*y;
        const pull=force*Math.exp(-(dx*dx+dy*dy)/7400);
        g.fillStyle="rgba("+(pull>.12?"72,194,255":"96,156,251")+","+(.58+pull*.42)+")";
        g.beginPath();g.arc(i+dx*pull*1.55,j+dy*pull*1.55,1.24+pull*2,0,Math.PI*2);g.fill();
      }
    });
    return ()=>{stop();resize.disconnect();};
  },[visible,reduced]);
  return <canvas ref={ref} className="pad" tabIndex={0} aria-label="Magnetic field. Use arrow keys to move." data-cursor="INSPECT"
    onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();point.current={x:(e.clientX-b.x)/b.width,y:(e.clientY-b.y)/b.height,force:1};}}
    onPointerLeave={()=>{point.current={x:.5,y:.5,force:1};}}
    onKeyDown={e=>{
      const p=point.current;
      if(!e.key.startsWith("Arrow"))return;e.preventDefault();
      const limit=(n:number)=>Math.min(.96,Math.max(.04,n));
      p.x=limit(p.x+(e.key==="ArrowRight"?.08:e.key==="ArrowLeft"?-.08:0));
      p.y=limit(p.y+(e.key==="ArrowDown"?.08:e.key==="ArrowUp"?-.08:0));
    }}/>;
}

function TypeLab({reduced}:{reduced:boolean}){
  const [values,setValues]=useState([650,-5,-3]);
  const sample=useRef<HTMLSpanElement>(null);
  const [align,setAlign]=useState(1);
  return <>
    <div className="alignment">{[AlignLeft,AlignCenter,AlignRight].map((Icon,i)=>
      <button key={i} aria-label={["Align left","Center text","Align right"][i]} aria-pressed={align===i}
        onClick={()=>{
          const state=Flip.getState(sample.current!);
          setAlign(i);
          if(!reduced) requestAnimationFrame(()=>Flip.from(state,{duration:.46,ease:"power3.out"}));
        }}><Icon size={16}/></button>)}</div>
    <div className="sample" style={{justifyContent:["flex-start","center","flex-end"][align]}}>
      <span ref={sample} style={{fontVariationSettings:'"wght" '+values[0]+', "slnt" '+values[1],letterSpacing:values[2]/100+"em"}}>Aa</span></div>
    {["Weight","Slant","Tracking"].map((name,i)=><label className="range mono" key={name}>
      {name}<input type="range" min={[300,-15,-10][i]} max={[1000,0,25][i]} value={values[i]}
        onChange={e=>setValues(values.map((n,j)=>j===i?+e.target.value:n))}/><output>{values[i]}</output>
    </label>)}
  </>;
}

function Spectrum({sound}:{sound:Sound}) {
  const svg=useRef<SVGSVGElement>(null);
  const visible=useVisible(svg);
  useEffect(()=>{
    if(!visible || !sound.playing || !sound.audio.current)return;
    const analyzer=sound.audio.current.analyzer, bins=new Uint8Array(analyzer.frequencyBinCount);
    const lines=Array.from(svg.current!.children);
    return subscribe(()=>{
      analyzer.getByteFrequencyData(bins);
      lines.forEach((el,i)=>{
        const k=Math.abs(i-32);
        const a=bins[k]*.18+2;
        el.setAttribute("y1",String(50-a));el.setAttribute("y2",String(50+a));
      });
    });
  },[visible,sound]);
  return <>
    <svg ref={svg} className="spectrum" viewBox="0 0 325 100" aria-hidden>
      {Array.from({length:65},(_,i)=>{
        const a=Math.round(3+Math.sin(i*.23)**2*29*Math.sin(i*.049));
        return <line key={String(sound.playing)+i} x1={2+i*5} x2={2+i*5} y1={50-a} y2={50+a}/>;
      })}
    </svg>
    <button className="chip" aria-pressed={sound.playing} onClick={sound.toggle}>
      {sound.playing?<Pause/>:<Play/>}{sound.failed?"Audio unavailable":sound.playing?"Pause synth":"Play synth"}
    </button></>;
}
function Telemetry() {
  const ref=useRef<HTMLDivElement>(null);
  const visible=useVisible(ref);
  useEffect(()=>{
    if(!visible)return;
    let frames=0, start=performance.now();
    const [fps,progress,coords,size]=Array.from(ref.current!.querySelectorAll("output"));
    const move=(e:PointerEvent)=>{coords.textContent=Math.round(e.clientX)+" / "+Math.round(e.clientY);};
    window.addEventListener("pointermove",move);
    const stop=subscribe(()=>{
      frames++;
      const now=performance.now();
      if(now-start<400)return;
      fps.textContent=String(Math.round(frames*1000/(now-start)));
      start=now;frames=0;
      progress.textContent=(100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)).toFixed(1)+"%";
      size.textContent=innerWidth+" × "+innerHeight;
    });
    return ()=>{window.removeEventListener("pointermove",move);stop();};
  },[visible]);
  return <div ref={ref} className="telemetry mono">
    {["Frames / sec","Scroll","Pointer X / Y","Viewport"].map(name=><div key={name}>{name}<output aria-live="off">—</output></div>)}
  </div>;
}
export function Lab({sound,reduced}:{sound:Sound;reduced:boolean}) {
  return <section id="lab" className="shell lower">
    <div className="section-tag mono">02 / Experiments</div><h2>Motion lab</h2>
    <div className="bento">
      <article><h3>Magnetic field</h3><Field reduced={reduced}/></article>
      <article><h3>Variable type</h3><TypeLab reduced={reduced}/></article>
      <article><h3>Wave synth</h3><Spectrum sound={sound}/></article>
      <article><h3>System telemetry</h3><Telemetry/></article>
    </div>
  </section>;
}
