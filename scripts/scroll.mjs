import { launch,open,pageFor } from "./browser.mjs";
import assert from "node:assert/strict";
import {writeFile,mkdir} from "node:fs/promises";
const browser=await launch(),errors=[];
const dir="qa-output/"+(process.argv[2]||"development");
await mkdir(dir,{recursive:true});
try{
  const page=await pageFor(browser,"desktop",errors);
  await open(page);
  await page.mouse.move(54,590);
  await page.waitForTimeout(1700);
  const max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
  await page.evaluate(()=>{
    window.samples=[];window.long=[];
    if(PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")){
      new PerformanceObserver(list=>{for(const e of list.getEntries()) window.long.push({y:scrollY,time:e.duration,script:e.scripts.map(s=>[s.invoker,s.duration,s.sourceFunctionName])});}).observe({type:"long-animation-frame"});
    }
    const frame=()=>{
      window.samples.push({time:performance.now(),y:scrollY});
      if(window.sampling)requestAnimationFrame(frame);
    };
    window.sampling=true;requestAnimationFrame(frame);
  });
  for(let i=0;i<170;i++){
    await page.mouse.wheel(0,Math.ceil((max+15)/170));
    await page.waitForTimeout(26);
  }
  await page.waitForTimeout(1100);
  const data=await page.evaluate(()=>{
    window.sampling=false;
    const array=window.samples, times=array.slice(1).map((item,i)=>item.time-array[i].time).sort((a,b)=>a-b);
    const duration=(array.at(-1).time-array[0].time)/1000;
    const parts=Object.fromEntries(["#index","#manifesto","#showcase","#lab","#guestbook"].map((s,i,all)=>{
      const position=id=>document.querySelector(id).getBoundingClientRect().top+scrollY;
      const segment=array.filter(item=>item.y>=position(s) && (i===all.length-1 || item.y<position(all[i+1])));
      return [s,segment.length>1?+((segment.length-1)*1000/(segment.at(-1).time-segment[0].time)).toFixed(2):null];
    }));
    return {parts,stalls:window.long.sort((a,b)=>b.time-a.time).slice(0,6),max:document.documentElement.scrollHeight-innerHeight,end:scrollY,seconds:duration,
      frames:times.length,fps:+(times.length/duration).toFixed(2),p95ms:+times[Math.floor(.95*times.length)].toFixed(2),
      longestMs:+times.at(-1).toFixed(2),over25ms:times.filter(v=>v>25).length};
  });
  console.log(data);
  await writeFile(dir+"/scroll.json",JSON.stringify(data,null,2));
  assert.ok(data.end>data.max*.98);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
