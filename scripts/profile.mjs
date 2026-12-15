import {launch,open,pageFor} from "./browser.mjs";
const browser=await launch(),errors=[];
try{
  const page=await pageFor(browser,"desktop",errors);
  await open(page);
  await page.mouse.move(60,600);
  await page.locator("#work").evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY));
  await page.waitForTimeout(850);
  console.log(await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll("main>section")].map(el=>[el.id,el.getBoundingClientRect().top+scrollY]))));
  const cdp=await page.context().newCDPSession(page);
  const longest=[];
  cdp.on("Tracing.dataCollected",({value})=>{
    for(const event of value) if(event.dur>10000)
      longest.push([event.ts,event.tid,event.name,Math.round(event.dur/1000),event.args?.data?.functionName||""]);
  });
  await cdp.send("Tracing.start",{categories:"devtools.timeline,blink,cc,renderer.scheduler,v8,toplevel,disabled-by-default-devtools.timeline",transferMode:"ReportEvents"});
  await page.evaluate(()=>{
    window.stalls=[];
    new PerformanceObserver(list=>{for(const e of list.getEntries()) window.stalls.push([scrollY,e.startTime,e.duration,e.renderStart-e.startTime,e.styleAndLayoutStart-e.startTime,e.firstUIEventTimestamp]);}).observe({type:"long-animation-frame"});
  });
  for(let i=0;i<42;i++) {await page.mouse.wheel(0,48);await page.waitForTimeout(26);}
  await page.waitForTimeout(900);
  const done=new Promise(resolve=>cdp.once("Tracing.tracingComplete",resolve));
  await cdp.send("Tracing.end");
  await done;
  console.log(await page.evaluate(()=>window.stalls));
  console.log(longest.filter(row=>row[2]==="GPUTask").sort((a,b)=>b[3]-a[3]).slice(0,4));
}finally{await browser.close();}
