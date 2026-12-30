"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "./Locale";
import { useVisible } from "./timing";

type Magnet = { x: number; y: number; strength: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const rest = (): Magnet => ({ x: .5, y: .5, strength: 0 });

/** One continuous woven surface, independent of the accordion and its state. */
export function paintCraftIllustration(ctx: CanvasRenderingContext2D, width: number, height: number, phase: number, magnet: Magnet) {
  const scale = Math.min(width / 3.85, height / 1.88);
  const cx = width * .5, cy = height * .5;
  const pointerX = magnet.x * width, pointerY = magnet.y * height;
  const radius = Math.max(32, Math.min(width, height) * .39);
  const gradient = ctx.createLinearGradient(cx-scale*1.8, cy+scale*.25, cx+scale*1.8, cy-scale*.18);
  gradient.addColorStop(0,"rgba(22,69,157,.08)");
  gradient.addColorStop(.13,"#2d65c5");
  gradient.addColorStop(.36,"#70bae9");
  gradient.addColorStop(.53,"#d2eafb");
  gradient.addColorStop(.70,"#438cf2");
  gradient.addColorStop(.89,"#59c4ff");
  gradient.addColorStop(1,"rgba(31,79,170,.08)");
  ctx.clearRect(0,0,width,height);
  ctx.lineCap="round";
  ctx.lineJoin="round";

  const point = (t: number, u: number) => {
    // A tapered ribbon, with an evolving twist along its centreline.
    const tail = .24 + .76 * Math.pow(Math.max(0,1-t*t),.48);
    const twist = 3.65*t + .34*Math.sin(t*Math.PI) + .14*Math.sin(phase+t*1.4);
    const x = 1.52*t + .06*u*Math.sin(twist);
    const y = .34*Math.sin(t*Math.PI*1.23 + .25) + u*.48*tail*Math.cos(twist);
    const z = .29*Math.cos(t*2.85-.35) + u*.47*tail*Math.sin(twist);
    const perspective = 1/(1+z*.12);
    let px = cx + scale*x*perspective;
    let py = cy + scale*(y*.94-z*.34)*perspective;
    const dx=pointerX-px, dy=pointerY-py;
    const pull=magnet.strength*.57*Math.exp(-(dx*dx+dy*dy)/(radius*radius));
    px+=dx*pull; py+=dy*pull;
    return [px,py] as const;
  };

  // A few transverse filaments provide depth without introducing a diagram.
  ctx.strokeStyle="#579cde";
  ctx.lineWidth=.5;
  ctx.globalAlpha=.13;
  for(let k=0;k<16;k++){
    const t=-.94+1.88*k/15;
    ctx.beginPath();
    for(let j=0;j<=24;j++){
      const [x,y]=point(t,-1+2*j/24);
      if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle=gradient;
  for(let lane=0;lane<46;lane++){
    const u=-1+2*lane/45;
    const edge=lane===0||lane===45;
    ctx.lineWidth=edge?1.05:.62;
    ctx.globalAlpha=edge?.86:.45+.29*Math.cos(u*Math.PI*.5);
    ctx.beginPath();
    for(let k=0;k<=84;k++){
      const [x,y]=point(-1+2*k/84,u);
      if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}

export function CraftIllustration({ reduced }: { reduced: boolean }) {
  const {language} = useLocale();
  const ref=useRef<HTMLCanvasElement>(null);
  const visible=useVisible(ref);
  const target=useRef<Magnet>(rest());
  const current=useRef<Magnet>(rest());

  useEffect(()=>{
    const canvas=ref.current!, ctx=canvas.getContext("2d");
    if(!ctx)return;
    let width=0,height=0,ratio=1,frame=0,last=0,elapsed=0;
    const draw=()=>paintCraftIllustration(ctx,width,height,reduced?0:elapsed*.00028,reduced?rest():current.current);
    const resize=()=>{
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(!width||!height)return;
      ratio=Math.min(1.5,window.devicePixelRatio||1);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      draw();
    };
    const tick=(now:number)=>{
      if(document.hidden||!visible||reduced)return;
      if(!last||now-last>=30){
        const delta=last?Math.min(65,now-last):30;last=now;elapsed+=delta;
        const blend=1-Math.exp(-delta/95),p=current.current,q=target.current;
        p.x+=(q.x-p.x)*blend;p.y+=(q.y-p.y)*blend;p.strength+=(q.strength-p.strength)*blend;
        draw();
      }
      frame=requestAnimationFrame(tick);
    };
    const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
    const resume=()=>{
      stop();
      if(visible&&!reduced&&!document.hidden)frame=requestAnimationFrame(tick);
    };
    if(reduced)current.current=rest();
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    resize();resume();
    document.addEventListener("visibilitychange",resume);
    return ()=>{stop();observer.disconnect();document.removeEventListener("visibilitychange",resume);};
  },[visible,reduced]);

  const move=(event: React.PointerEvent<HTMLCanvasElement>)=>{
    if(reduced)return;
    const rect=event.currentTarget.getBoundingClientRect();
    target.current={x:clamp((event.clientX-rect.x)/rect.width),y:clamp((event.clientY-rect.y)/rect.height),strength:1};
  };
  const release=()=>{target.current.strength=0;};
  return <canvas ref={ref} className="craft-art" tabIndex={reduced?-1:0}
    aria-label={language==="ru"?
      (reduced?"Абстрактная иллюстрация из световых нитей":"Магнитная световая иллюстрация. Перемещайте курсор, касайтесь или используйте стрелки.") :
      (reduced?"Abstract light-filament illustration":"Magnetic light illustration. Move the pointer, touch, or use the arrow keys.")}
    onPointerMove={move} onPointerDown={move} onPointerLeave={release} onPointerCancel={release}
    onPointerUp={e=>{if(e.pointerType==="touch")release();}} onBlur={release}
    onKeyDown={e=>{
      if(reduced||e.metaKey||e.ctrlKey||e.altKey)return;
      if(e.key==="Escape"){release();return;}
      if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
      e.preventDefault();
      const p=target.current;
      target.current={x:clamp(p.x+(e.key==="ArrowRight"?.09:e.key==="ArrowLeft"?-.09:0)),
        y:clamp(p.y+(e.key==="ArrowDown"?.09:e.key==="ArrowUp"?-.09:0)),strength:1};
    }}/>;
}
