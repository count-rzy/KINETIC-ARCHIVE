"use client";
import { useEffect, useRef } from "react";
import { useVisible } from "./timing";

type Point = [number,number];
type Route = {points:Point[]; lengths:number[]; length:number; offset:number; pace:number; brightness:number};

function route(points:Point[], index:number):Route {
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
  return {points,lengths,length:lengths.reduce((a,b)=>a+b,0),offset:(index*.61803398875)%1,pace: .11+(index%5)*.018,brightness:.62+(index%3)*.16};
}

function pointAt(r:Route, distance:number):Point {
  let d=Math.max(0,Math.min(r.length,distance));
  for(let i=0;i<r.lengths.length;i++){
    if(d<=r.lengths[i] || i===r.lengths.length-1){
      const a=r.points[i],b=r.points[i+1],k=r.lengths[i]>0?Math.min(1,d/r.lengths[i]):0;
      return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
    }d-=r.lengths[i];
  }
  return r.points[r.points.length-1];
}

function buildRoutes(w:number,h:number,cx:number,cy:number,chipWidth:number):Route[]{
  const result:Route[]=[];
  const gap=Math.min(17,Math.max(7,h*.038));
  const mobile=w<490;
  const laneCount=mobile?6:9;
  for(const side of [-1,1]){
    const xStart=cx+side*chipWidth*.13;
    const edge=side<0?0:w;
    const room=Math.max(20,Math.abs(edge-xStart));
    for(let i=0;i<laneCount;i++){
      const k=i/(laneCount-1);
      const sy=cy+(k-.5)*h*.30;
      const ey=h*(.11+k*.78);
      const ex=edge-side*(room*(.06+((i*7+3)%6)*.053));
      const x1=xStart+side*(room*(.15+((i+2)%3)*.035));
      const dy=ey-sy;
      const available=Math.max(12,Math.abs(ex-x1)-gap);
      const diagonal=Math.min(Math.abs(dy),available*.62);
      const y1=sy+Math.sign(dy)*diagonal;
      const x2=x1+side*diagonal;
      const points:Point[]=[[xStart,sy],[x1,sy],[x2,y1]];
      // Continue through one vertical jog when the end is much farther up/down.
      if(Math.abs(ey-y1)>2)points.push([x2,ey]);
      points.push([ex,ey]);
      result.push(route(points,result.length));
    }
  }

  // A small fan of underside connections adds negative-space detail below the package.
  for(let i=0;i<(mobile?3:5);i++){
    const k=i-(mobile?1:2), x=cx+k*gap*1.4;
    const y=Math.min(h*.82,cy+h*.17);
    const endY=h*(.91+(i%2)*.045);
    const endX=x+k*gap*2.2;
    result.push(route([[x,y],[x,y+gap*.6],[endX,endY-gap*.55],[endX,endY]],result.length));
  }
  return result.filter(r=>r.length>3);
}

/** Low copper bus continues from the package into the real whitespace beneath both columns. */
function buildBus(w:number,h:number,cx:number,artBottom:number,artHeight:number,contentBottom:number):Route[]{
  const routes:Route[]=[];
  const top=Math.max(artBottom,contentBottom)+8, bottom=h-16;
  const space=bottom-top;
  if(space<28)return routes;
  const lanes=Math.max(5,Math.min(9,Math.floor(space/13)));
  const gap=space/(lanes+1);
  const startY=artBottom-Math.max(16,artHeight*.15);
  const xStep=Math.min(12,Math.max(8,w*.008));
  for(let i=0;i<lanes;i++){
    const x=cx+(i-(lanes-1)*.5)*xStep;
    const y=top+(i+1)*gap;
    const bend=Math.min(38,Math.max(12,(y-startY)*.32));
    const sx=x+bend;
    const endX=w*(.67+((i*5+3)%7)*.045);
    const jog=Math.min(30,gap*1.14);
    // A subset fans out again into a smaller sheaf at the far right.
    const points:Point[]=[[x,startY],[x,y-bend],[sx,y]];
    if(i%3===0 && y+jog<bottom){
      const xb=Math.min(endX-60,w*(.54+i*.018));
      points.push([xb,y],[xb+jog,y+jog],[endX,y+jog]);
    }else points.push([endX,y]);
    routes.push(route(points,routes.length+20));
  }
  // Opposite edge of the bus, routed backwards from neighbouring pads.
  for(let i=0;i<5;i++){
    const x=cx-(lanes*.5+i*.8)*xStep;
    const y=top+space*(.14+i*.16);
    const bend=Math.min(32,Math.max(8,(y-startY)*.30));
    const endX=w*(.025+((i*3)%5)*.026);
    routes.push(route([[x,startY],[x,y-bend],[x-bend,y],[endX,y]],routes.length+20));
  }
  return routes;
}

export function CraftCircuit({reduced,variant="stage"}:{reduced:boolean;variant?:"stage"|"bus"}){
  const ref=useRef<HTMLCanvasElement>(null);
  const visible=useVisible(ref);
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext("2d");
    const section=canvas?.closest("#craft");
    const art=section?.querySelector<HTMLCanvasElement>(".craft-art");
    const list=section?.querySelector<HTMLElement>(".practices");
    if(!canvas||!ctx||!art||!list)return;
    const still=document.createElement("canvas"),base=still.getContext("2d");if(!base)return;
    let w=0,h=0,ratio=1,routes:Route[]=[],frame=0,last=0,phase=0;
    const line=(c:CanvasRenderingContext2D,points:Point[])=>{
      c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();
    };
    const paintBase=()=>{
      base.clearRect(0,0,w,h);
      base.lineCap="round";base.lineJoin="round";
      for(let i=0;i<routes.length;i++){
        const r=routes[i],end=r.points.at(-1)!;
        base.strokeStyle=variant==="bus"?(i%3===0?"#c79b4b78":"#bc914b50"):(i%4===0?"#c79b4b68":"#bc914b48");
        base.lineWidth=i%4===0?1.05:.85;line(base,r.points);
        base.beginPath();base.arc(...end,2.7,0,Math.PI*2);
        base.strokeStyle="#c5a05e8c";base.lineWidth=.8;base.stroke();
        base.beginPath();base.arc(...end,1.15,0,Math.PI*2);
        base.fillStyle="#a98548a0";base.fill();
      }
    };
    const draw=()=>{
      if(!w||!h)return;
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(still,0,0,still.width,still.height,0,0,w,h);
      if(reduced)return;
      const box=art.getBoundingClientRect(),center=(box.top+box.height*.5)/(window.innerHeight||1);
      const energy=Math.max(.18,1-Math.abs(center-.50)*1.8);
      ctx.lineJoin="round";ctx.lineCap="round";
      for(let i=0;i<routes.length;i++){
        const r=routes[i],t=(phase*r.pace+r.offset)%1;
        // Staggered bursts, with quiet intervals and a short tail following the path.
        if(t>.73)continue;
        const d=t/.73*r.length;
        const lead=pointAt(r,d),tail=Math.min(42,r.length*.29);
        const trail=Array.from({length:12},(_,j)=>pointAt(r,d-tail+tail*j/11));
        const power=(.45+energy*.55)*r.brightness;
        for(let j=1;j<trail.length;j++){
          const k=j/(trail.length-1);
          ctx.strokeStyle=`rgba(244,167,61,${power*k*k*.24})`;ctx.lineWidth=3.8;
          line(ctx,[trail[j-1],trail[j]]);
          ctx.strokeStyle=`rgba(255,215,142,${power*k*k*.9})`;ctx.lineWidth=1.1;
          line(ctx,[trail[j-1],trail[j]]);
        }
        ctx.beginPath();ctx.arc(...lead,2.15,0,Math.PI*2);ctx.fillStyle=`rgba(255,186,79,${power*.28})`;ctx.fill();
        ctx.beginPath();ctx.arc(...lead,.95,0,Math.PI*2);ctx.fillStyle=`rgba(255,237,191,${power})`;ctx.fill();
        if(t>.68){
          const end=r.points.at(-1)!;
          ctx.beginPath();ctx.arc(...end,3.4,0,Math.PI*2);ctx.strokeStyle=`rgba(255,211,120,${power*.8})`;ctx.lineWidth=.85;ctx.stroke();
        }
      }
    };
    const resize=()=>{
      w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
      ratio=Math.min(variant==="bus"?1:1.5,window.devicePixelRatio||1);
      canvas.width=still.width=Math.round(w*ratio);canvas.height=still.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      base.setTransform(still.width/w,0,0,still.height/h,0,0);
      const rect=art.getBoundingClientRect(),bounds=canvas.getBoundingClientRect();
      routes=variant==="bus"
        ?buildBus(w,h,rect.left-bounds.left+rect.width*.54,rect.bottom-bounds.top,rect.height,list.getBoundingClientRect().bottom-bounds.top)
        :buildRoutes(w,h,rect.left-bounds.left+rect.width*.50,rect.top-bounds.top+rect.height*.66,rect.width);
      paintBase();draw();
    };
    const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;};
    const tick=(now:number)=>{
      if(document.hidden||!visible||reduced){stop();return;}
      if(!last||now-last>=38){
        const dt=last?Math.min(85,now-last):38;last=now;phase+=dt/1000;draw();
      }
      frame=requestAnimationFrame(tick);
    };
    const resume=()=>{stop();if(visible&&!reduced&&!document.hidden)frame=requestAnimationFrame(tick);};
    const ro=new ResizeObserver(resize);ro.observe(canvas);ro.observe(art);if(variant==="bus")ro.observe(list);resize();resume();
    document.addEventListener("visibilitychange",resume);
    return()=>{stop();ro.disconnect();document.removeEventListener("visibilitychange",resume);};
  },[visible,reduced,variant]);
  return <canvas ref={ref} className={variant==="bus"?"craft-bus":"craft-circuit"} aria-hidden="true"/>;
}
