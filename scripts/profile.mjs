import {launch,open,pageFor} from "./browser.mjs";
const browser=await launch(),errors=[];
try{
  const page=await pageFor(browser,"desktop",errors);
  await open(page);
  await page.mouse.move(60,600);
  if(process.argv.includes("--feed"))await page.addStyleTag({content:".feed article{transform:none!important;opacity:1!important}"});
  if(process.argv.includes("--no-form"))await page.addStyleTag({content:"form {visibility:hidden!important}"});
  if(process.argv.includes("--layer"))await page.addStyleTag({content:".guest-grid form{contain:layout style;transform:translateZ(0)}"});
  if(process.argv.includes("--flat"))await page.addStyleTag({content:".guest-grid form{contain:none;border-radius:0}.guest-grid fieldset [aria-pressed=true]{outline:none;box-shadow:0 0 0 3px #111,0 0 0 4px #aaa}"});
  if(process.argv.includes("--plain"))await page.addStyleTag({content:".guest-grid form{contain:none}.guest-grid .handle,.guest-grid textarea{border-radius:0;background:#0d0e10}"});
  if(process.argv.includes("--colors"))await page.addStyleTag({content:"form fieldset,form .primary{visibility:hidden}"});
  if(process.argv.includes("--inputs"))await page.addStyleTag({content:"form .handle,form textarea{visibility:hidden}"});
  if(process.argv.includes("--remaining"))await page.addStyleTag({content:".guest-grid form{background:none;border-color:transparent;contain:none}form label,form legend{visibility:hidden}"});
  if(process.argv.includes("--custom"))await page.addStyleTag({content:".guest-grid textarea{resize:none;appearance:none}.handle input{appearance:none}"});
  if(process.argv.includes("--empty"))await page.addStyleTag({content:".guest-grid input::placeholder,.guest-grid textarea::placeholder{color:transparent}"});
  if(process.argv.includes("--area"))await page.addStyleTag({content:".guest-grid textarea{visibility:hidden}"});
  await page.evaluate(()=>scrollTo(0,6050));
  await page.waitForTimeout(850);
  console.log(await page.evaluate(()=>Object.fromEntries(["#lab","#guestbook",".feed",".feed article",".handle","textarea","fieldset","footer"].map(s=>[s,document.querySelector(s).getBoundingClientRect().top+scrollY]))));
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
