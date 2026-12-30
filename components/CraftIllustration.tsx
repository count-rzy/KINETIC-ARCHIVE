"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "./Locale";
import { useVisible } from "./timing";

const clamp = (n:number) => Math.max(0,Math.min(1,n));
const smooth = (n:number) => { const t=clamp(n); return t*t*(3-2*t); };
type Point = readonly [number,number];

/** An exploded CPU package, with a fixed camera and independently moving mechanical layers. */
export function paintCraftIllustration(ctx:CanvasRenderingContext2D,width:number,height:number,spread:number) {
  const s=Math.min(width*.29,height*.30);
  const cx=width*.50, cy=height*.59, e=clamp(spread);
  const turn=-.52, c=Math.cos(turn), sn=Math.sin(turn);
  const P=(x:number,y:number,z:number):Point=>{
    const u=x*c-y*sn, v=x*sn+y*c;
    return [cx+u*s,cy+v*s*.52-z*s*.85];
  };
  const polygon=(points:Point[],fill:string|CanvasGradient,edge?:string,lw=.7)=>{
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke();}
  };
  const quad=(x:number,y:number,w:number,h:number,z:number):Point[]=>[P(x,y,z),P(x+w,y,z),P(x+w,y+h,z),P(x,y+h,z)];
  const top=(x:number,y:number,w:number,h:number,z:number,fill:string|CanvasGradient,edge?:string)=>polygon(quad(x,y,w,h,z),fill,edge);
  const plate=(x:number,y:number,w:number,h:number,z:number,thickness:number,fill:string|CanvasGradient,front:string,side:string,edge?:string)=>{
    const [a,b,d,f]=quad(x,y,w,h,z), [a0,b0,d0,f0]=quad(x,y,w,h,z-thickness);
    polygon([f,d,d0,f0],front,edge,.5);
    polygon([b,d,d0,b0],side,edge,.5);
    polygon([a,b,b0,a0],side);
    polygon([a,b,d,f],fill,edge);
  };
  const stroke=(points:Point[],color:string,lw=.6)=>{
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.stroke();
  };
  const grad=(a:Point,b:Point,stops:[number,string][])=>{
    const g=ctx.createLinearGradient(...a,...b);stops.forEach(([stop,color])=>g.addColorStop(stop,color));return g;
  };
  ctx.clearRect(0,0,width,height);ctx.lineJoin="round";ctx.lineCap="round";
  const halo=ctx.createRadialGradient(cx,cy,s*.2,cx,cy,s*1.85);
  halo.addColorStop(0,"#12355145");halo.addColorStop(1,"#07132200");
  ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
  ctx.beginPath();ctx.ellipse(cx,cy+s*.74,s*1.35,s*.20,0,0,Math.PI*2);
  ctx.fillStyle="#02091070";ctx.fill();

  const zPins=-.34-e*.27, zBoard=-.13, zDie=.005+e*.48, zLid=.17+e*1.21;
  // When opened, faint machining alignment guides connect the corners.
  if(e>.04){
    const alpha=e*.38;ctx.globalAlpha=alpha;ctx.setLineDash([2,5]);
    for(const x of [-.92,.92])for(const y of [-.92,.92])stroke([P(x,y,zPins),P(x,y,zLid)],"#91bdd7");
    ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  // Gold LGA pads, with their thin ceramic carrier below the substrate.
  const gold=grad(P(-1,-1,zPins),P(1,1,zPins),[[0,"#92753f"],[.34,"#e2c485"],[.65,"#8f6d3f"],[1,"#c8a979"]]);
  plate(-.98,-.98,1.96,1.96,zPins,.052,"#263b43","#12262f","#112028","#567183");
  // Pad grid: central exclusion region, rounded metallic contacts.
  for(let iy=0;iy<14;iy++)for(let ix=0;ix<14;ix++){
    if(ix>=5&&ix<=8&&iy>=5&&iy<=8)continue;
    const x=-.865+ix*.133,y=-.865+iy*.133;
    top(x,y,.081,.079,zPins+.005,gold,"#ceb68750");
  }
  // PCB glass-fibre substrate and chamfered edges.
  const board=grad(P(-1,-1,zBoard),P(1,1,zBoard),[[0,"#326675"],[.5,"#15434d"],[1,"#1e505e"]]);
  plate(-1.08,-1.08,2.16,2.16,zBoard,.12,board,"#16333d","#102b35","#54808d");
  stroke([P(-1.05,1.08,zBoard-.045),P(1.08,1.08,zBoard-.045),P(1.08,-1.05,zBoard-.045)],"#a8c6b57a",.8);
  // Gold plated traces fan out around the die, with actual vias and SMD packages.
  for(let i=0;i<12;i++){
    const t=-.91+i*.165, inner=-.48+i*.087;
    stroke([P(t,-.98,zBoard+.004),P(t,-.72,zBoard+.004),P(inner,-.50,zBoard+.004),P(inner,-.34,zBoard+.004)],"#b7b17b8c",.65);
    stroke([P(t,.98,zBoard+.004),P(t,.72,zBoard+.004),P(inner,.50,zBoard+.004),P(inner,.34,zBoard+.004)],"#82bfc395",.7);
    stroke([P(-.98,t,zBoard+.004),P(-.73,t,zBoard+.004),P(-.49,inner,zBoard+.004),P(-.34,inner,zBoard+.004)],"#b7b17b8c");
    stroke([P(.98,t,zBoard+.004),P(.73,t,zBoard+.004),P(.49,inner,zBoard+.004),P(.34,inner,zBoard+.004)],"#82bfc395");
    for(const [x,y] of [[t,-.95],[t,.95],[-.95,t],[.95,t]]){
      const [px,py]=P(x,y,zBoard+.006);ctx.beginPath();ctx.ellipse(px,py,s*.013,s*.008,0,0,Math.PI*2);ctx.fillStyle="#edcd90";ctx.fill();
    }
  }
  for(let i=0;i<5;i++)for(const x of [-.79,.72]){
    const y=-.46+i*.21;
    plate(x,y,.10,.112,zBoard+.045,.028,"#a58c67","#493e30","#604f40","#c5ba9b");
  }
  top(-.43,-.39,.86,.78,zBoard+.011,"#252d36","#81a8bb");
  // Thermal interface and the silicon chip, laid out like multiple cores.
  plate(-.56,-.47,1.12,.94,zDie-.06,.045,"#223547","#121e2d","#233747","#698ca2");
  const silicon=grad(P(-.48,-.40,zDie),P(.48,.40,zDie),[[0,"#86c7ea"],[.22,"#3b6aab"],[.48,"#665b98"],[.70,"#258ca3"],[1,"#1b434d"]]);
  plate(-.49,-.40,.98,.80,zDie,.042,silicon,"#21354e","#0c2a42","#9dc4dd");
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=-.44+i*.20,y=-.35+j*.23;
    top(x,y,.17,.195,zDie+.004,i%2===0?"#1b3d6890":"#122f4b80","#9de9f24a");
    for(let k=0;k<4;k++)stroke([P(x+.024+k*.035,y+.02,zDie+.006),P(x+.024+k*.035,y+.17,zDie+.006)],"#a5d8e654",.38);
  }
  top(.37,-.35,.07,.655,zDie+.005,"#d3cff96a","#9dc4dd77");
  // Machined integrated heat spreader with bevels and brushed steel.
  const steel=grad(P(-1,-1,zLid),P(1,1,zLid),[[0,"#d4e2e7"],[.18,"#71828f"],[.42,"#aabcc6"],[.65,"#526675"],[1,"#849ba9"]]);
  const lidOutline=(z:number,w:number)=>{
    const q=.12;
    return [P(-w+q,-w,z),P(w-q,-w,z),P(w,-w+q,z),P(w,w-q,z),P(w-q,w,z),P(-w+q,w,z),P(-w,w-q,z),P(-w,-w+q,z)];
  };
  const lo=lidOutline(zLid-.12,.936),hi=lidOutline(zLid-.035,.96),face=lidOutline(zLid,.88);
  for(let i=0;i<8;i++){
    const k=(i+1)%8;polygon([lo[i],lo[k],hi[k],hi[i]],i<4?"#354c5d":"#253947","#8197a5",.45);
    polygon([hi[i],hi[k],face[k],face[i]],i<4?"#a4b4be":"#657b8a","#c7dae260",.5);
  }
  polygon(face,steel,"#d3e1e4ae",.7);
  // Hairline brushed surface; no numeric/index overlays.
  for(let i=0;i<29;i++){
    const t=-.78+i*.055;
    stroke([P(-.79,t,zLid+.002),P(.79,t,zLid+.002)],i%2?"#f0ffff18":"#24374616",.55);
  }
  // Discrete laser-etched processor identity.
  const origin=P(-.58,-.22,zLid+.005), ux=P(.42,-.22,zLid+.005), vy=P(-.58,.78,zLid+.005);
  ctx.save();ctx.transform((ux[0]-origin[0])/100,(ux[1]-origin[1])/100,(vy[0]-origin[0])/100,(vy[1]-origin[1])/100,origin[0],origin[1]);
  ctx.fillStyle="#203744";ctx.font="bold italic 43px sans-serif";ctx.fillText("RZY",0,33);ctx.font="12px monospace";ctx.letterSpacing="2px";ctx.fillText("KINETIC CORE",1,53);ctx.restore();
  stroke([P(-.73,.70,zLid+.005),P(-.73,.48,zLid+.005)],"#c8d8e4",1.1);
  stroke([P(-.73,.70,zLid+.005),P(-.52,.70,zLid+.005)],"#c8d8e4",1.1);
}

export function CraftIllustration({reduced}:{reduced:boolean}){
  const {language}=useLocale();
  const ref=useRef<HTMLCanvasElement>(null);
  const visible=useVisible(ref);
  useEffect(()=>{
    const canvas=ref.current!,ctx=canvas.getContext("2d");if(!ctx)return;
    let width=0,height=0,frame=0,last=0,current=.0,target=.0;
    const read=()=>{
      const box=canvas.getBoundingClientRect(),v=window.innerHeight||1;
      const center=(box.top+box.height*.50)/v;
      // Enter assembled, open in the centre of the viewport, reassemble on exit.
      // Uses only this canvas's viewport geometry, never accordion states.
      target=smooth((1.04-center)/.52)*smooth((center+.04)/.49);
    };
    const draw=()=>paintCraftIllustration(ctx,width,height,reduced?.70:current);
    const resize=()=>{
      width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
      const ratio=Math.min(1.5,window.devicePixelRatio||1);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      read();current=target;draw();
    };
    const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
    const tick=(now:number)=>{
      if(document.hidden||!visible||reduced){stop();return;}
      read();
      const dt=last?Math.min(70,now-last):16;last=now;
      const before=current;current+=(target-current)*(1-Math.exp(-dt/105));
      if(Math.abs(target-current)<.001)current=target;
      if(Math.abs(current-before)>.00015)draw();
      frame=requestAnimationFrame(tick);
    };
    const resume=()=>{stop();if(visible&&!reduced&&!document.hidden)frame=requestAnimationFrame(tick);};
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();resume();
    document.addEventListener("visibilitychange",resume);
    return()=>{stop();observer.disconnect();document.removeEventListener("visibilitychange",resume);};
  },[visible,reduced]);
  return <canvas ref={ref} className="craft-art" role="img" aria-label={language==="ru"?
    "Процессор в разобранном виде: крышка, кристалл, подложка и контакты. При прокрутке компоненты разъезжаются и собираются обратно.":
    "Exploded processor package: heat spreader, silicon die, substrate and contacts. Scrolling separates and reassembles its components."}/>;
}
