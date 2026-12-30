"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "./Locale";
import { useVisible } from "./timing";

type Magnet = { x: number; y: number; strength: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const rest = (): Magnet => ({ x: .5, y: .5, strength: 0 });

/** A miniature machined iris. All motion belongs to the object, never to the list. */
export function paintCraftIllustration(ctx: CanvasRenderingContext2D, width: number, height: number, phase: number, magnet: Magnet) {
  const r = Math.min(width * .31, height * .45);
  const cx = width * .50, cy = height * .51;
  const spin = phase * .28;
  const tilt = .64 + (magnet.y - .5) * .5 * magnet.strength;
  const yaw = -.30 + (magnet.x - .5) * .44 * magnet.strength;
  const angle = -.22 + Math.sin(phase * .65) * .045;
  const breathe = .5 + .5 * Math.sin(phase * 2.2);
  const opening = .27 + .08 * breathe + .25 * magnet.strength;
  const TAU = Math.PI * 2;
  const cos = Math.cos, sin = Math.sin;
  const project = (x: number, y: number, z = 0) => {
    const a=x*cos(angle)-y*sin(angle), b=x*sin(angle)+y*cos(angle);
    const u=a*cos(yaw)+z*sin(yaw), q=-a*sin(yaw)+z*cos(yaw);
    const v=b*cos(tilt)-q*sin(tilt), d=b*sin(tilt)+q*cos(tilt);
    const k=1/(1-d*.19);
    return [cx+u*r*k,cy+v*r*k] as const;
  };
  const P = (rho:number, a:number, z=0) => project(rho*cos(a),rho*sin(a),z);
  const line=(p:readonly [number,number],move=false)=>move?ctx.moveTo(...p):ctx.lineTo(...p);
  const arc=(rho:number,z:number,from=0,to=TAU,move=true)=>{
    const n=Math.max(3,Math.ceil(Math.abs(to-from)*20));
    for(let i=0;i<=n;i++)line(P(rho,from+(to-from)*i/n,z),move&&i===0);
  };
  const ring=(outer:number,inner:number,z:number,fill:string|CanvasGradient,edge?:string)=>{
    ctx.beginPath();arc(outer,z);ctx.closePath();arc(inner,z,TAU,0);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill("evenodd");
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.65;ctx.stroke();}
  };
  const segment=(outer:number,inner:number,z:number,a:number,b:number,fill:string|CanvasGradient,edge?:string)=>{
    ctx.beginPath();arc(outer,z,a,b);arc(inner,z,b,a,false);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.6;ctx.stroke();}
  };
  const radial=ctx.createRadialGradient(cx,cy,r*.1,cx,cy,r*1.4);
  radial.addColorStop(0,"#234c7920");radial.addColorStop(.63,"#0c234139");radial.addColorStop(1,"#07132200");
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle=radial;ctx.fillRect(0,0,width,height);
  ctx.lineJoin="round";ctx.lineCap="round";

  const metal=ctx.createLinearGradient(cx-r*.95,cy-r*.72,cx+r*.92,cy+r*.83);
  metal.addColorStop(0,"#58778d");metal.addColorStop(.18,"#24384a");metal.addColorStop(.40,"#7292aa");metal.addColorStop(.52,"#334b61");metal.addColorStop(.8,"#102232");metal.addColorStop(1,"#526d84");
  const edge=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);
  edge.addColorStop(0,"#c7e2ec");edge.addColorStop(.25,"#5c869f");edge.addColorStop(.48,"#172b40");edge.addColorStop(.75,"#557991");edge.addColorStop(1,"#263b4d");

  // Backplate and stepped, milled sidewall, painted from back to front.
  ring(1.04,.63,-.25,"#102032","#385b77");
  for(let i=0;i<8;i++)ring(1.045-i*.006,.64,-.23+i*.025,i%2?"#273f55":"#152b3d");
  ring(1.03,.79,-.03,metal,"#698599");
  for(let i=0;i<12;i++){
    const a=TAU*i/12+.07;
    segment(1.075,.98,-.02,a,a+.19,"#2c4558","#6e8da0");
  }
  ring(1.015,.92,.03,edge,"#9db7c4");
  ring(.925,.80,.04,"#142b3c","#41657c");
  // Bearing channel, subtle electric-blue segments and machined tick marks.
  ring(.797,.745,.07,"#0c1722","#55788f");
  for(let i=0;i<36;i++){
    const a=i*TAU/36+spin;
    segment(.789,.754,.075,a,a+.040,i%6===0?"#8ddeff":"#406681");
  }
  for(let i=0;i<3;i++){
    const a=spin+TAU*i/3+.30;
    segment(.904,.86,.059,a,a+.52,"#285978");
    segment(.897,.88,.06,a+.04,a+.48,"#77bff3");
  }
  // Internal chamber: moving iris shutters. Overlap intentionally forms a helical aperture.
  ring(.742,.055,.05,"#081723");
  const well=ctx.createRadialGradient(cx,cy,r*.04,cx,cy,r*.62);
  well.addColorStop(0,"#07121c");well.addColorStop(.60,"#0b2033");well.addColorStop(1,"#234f72");
  ring(.727,0,.065,well);
  const count=8;
  for(let i=0;i<count;i++){
    const a=TAU*i/count+spin*.85;
    const finish=a+TAU/count+.49;
    const z=.09;
    const b=P(.724,a,z), d=P(opening,finish+.35,z);
    const cp1=P(.61,finish+.20,z),cp2=P(opening+.08,finish+.50,z);
    const cp3=P(opening+.13,a+.50,z),cp4=P(.54,a+.04,z);
    ctx.beginPath();line(b,true);arc(.723,z,a,finish,false);
    ctx.bezierCurveTo(...cp1,...cp2,...d);arc(opening,z,finish+.35,a+.72,false);
    ctx.bezierCurveTo(...cp3,...cp4,...b);ctx.closePath();
    const g=ctx.createLinearGradient(...b,...d);
    g.addColorStop(0,"#203449");g.addColorStop(.26,"#7297af");g.addColorStop(.39,"#9cafbc");g.addColorStop(.60,"#314b63");g.addColorStop(1,"#102838");
    ctx.fillStyle=g;ctx.fill();ctx.strokeStyle="#80a6bd";ctx.lineWidth=.66;ctx.stroke();
    ctx.beginPath();line(P(.65,a+.1,z+.002),true);ctx.quadraticCurveTo(...P(.48,a+.22,z+.002),...P(opening+.08,a+.68,z+.002));
    ctx.strokeStyle="#c7e7fa30";ctx.lineWidth=.8;ctx.stroke();
  }
  // Inner aperture: open dark core with a restrained blue rim.
  ctx.beginPath();arc(opening-.008,.105);ctx.closePath();
  ctx.fillStyle="#06101c";ctx.fill();ctx.strokeStyle="#6cbdf0";ctx.lineWidth=.8;ctx.stroke();
  ctx.beginPath();arc(opening-.013,.11,.6,2.0);ctx.strokeStyle="#80d4ff90";ctx.lineWidth=1.3;ctx.stroke();

  // Fixed front chassis and small fasteners, independent of motion in the shutters.
  ring(.806,.735,.133,metal,"#7a9cb1");
  ring(1.012,.945,.10,edge,"#6c889f");
  for(let i=0;i<6;i++){
    const a=TAU*i/6+.15;
    const [x,y]=P(.972,a,.116);
    ctx.beginPath();ctx.arc(x,y,Math.max(1.3,r*.017),0,TAU);ctx.fillStyle="#102638";ctx.fill();
    ctx.strokeStyle="#aac0cb88";ctx.lineWidth=.6;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-r*.009,y+r*.004);ctx.lineTo(x+r*.009,y-r*.004);ctx.strokeStyle="#7291aa";ctx.stroke();
  }
  ctx.beginPath();arc(1.01,.105,Math.PI*1.02,Math.PI*1.81);ctx.strokeStyle="#b8d6e6a0";ctx.lineWidth=1;ctx.stroke();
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
    const draw=()=>paintCraftIllustration(ctx,width,height,reduced?0:elapsed*.00065,reduced?rest():current.current);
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
      (reduced?"Механическая диафрагма":"Живая механическая диафрагма. Перемещайте курсор, касайтесь или используйте стрелки.") :
      (reduced?"Mechanical iris":"Living mechanical iris. Move the pointer, touch, or use the arrow keys.")}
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
