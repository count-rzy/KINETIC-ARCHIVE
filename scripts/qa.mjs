import {launch,open,pageFor,snap,url} from "./browser.mjs";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const dir="qa-output/"+(process.argv[2]||"dev");
await mkdir(dir,{recursive:true});
const db=new PrismaClient(), browser=await launch(), errors=[],results={url,errors,scenarios:[]};
function pass(test){results.scenarios.push(test);console.log("PASS",test)}
function instrument(){
  window.stats={draws:0,contexts:0,loss:0,frame:0};
  const draw=WebGL2RenderingContext.prototype.drawElements;
  WebGL2RenderingContext.prototype.drawElements=function(...args) {
    if(args[1]>5000) window.stats.draws++; else window.stats.frame++;
    return draw.apply(this,args);
  };
  const original=HTMLCanvasElement.prototype.getContext;
  const contexts=new WeakSet();
  HTMLCanvasElement.prototype.getContext=function(...args) {
    const gl=original.apply(this,args);
    if(gl && args[0].startsWith("webgl") && !contexts.has(gl)) {
      contexts.add(gl);window.stats.contexts++;
      this.addEventListener("webglcontextlost",()=>window.stats.loss++);
    }
    return gl;
  };
}
async function measure(page) {
  return page.evaluate(()=>new Promise(resolve=>{
    const el=document.querySelector(".object canvas"),gl=el.getContext("webgl2");
    const renderer=gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL);
    const start=performance.now(), draws=window.stats.draws, intervals=[];
    let previous=start;
    function tick(){
      const t=performance.now();intervals.push(t-previous);previous=t;
      if(t-start<4000)return requestAnimationFrame(tick);
      const seconds=(t-start)/1000;
      const fps=+(intervals.length/seconds).toFixed(2);
      intervals.sort((a,b)=>a-b);
      resolve({renderer,seconds,frames:intervals.length,fps,sceneFps:+((window.stats.draws-draws)/seconds).toFixed(2),
        p95ms:+intervals[Math.floor(intervals.length*.95)].toFixed(2),slowFrames:intervals.filter(n=>n>25).length,
        quality:el.dataset.quality,dpr:devicePixelRatio,buffer:[el.width,el.height],contexts:window.stats.contexts});
    }
    requestAnimationFrame(tick);
  }));
}
async function inspect(device){
  const mobile=device==="mobile";
  const page=await pageFor(browser,device,errors);
  const shot=name=>process.argv.includes("--regression") && name!=="failure" ? Promise.resolve() : snap(page,dir+"/"+device+"-"+name);
  const wait=ms=>page.waitForTimeout(ms);
  const go=async(selector, offset=0)=>{
    await page.evaluate(([s,n])=>scrollBy(0,document.querySelector(s).getBoundingClientRect().top+n),[selector,offset]);
    await wait(780);
  };
  const button=name=>page.getByRole("button",{name,exact:true});
  let postId;
  const handle="qa."+Date.now();
  try{
    await page.addInitScript(instrument);
    await open(page);
    await page.waitForSelector(".object.live");
    await shot("hero");
    results[device]=await measure(page);
    console.log(device,results[device]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),mobile?390:1920);
    assert.equal(results[device].contexts,1);
    assert.ok(results[device].sceneFps>0);
    assert.equal(await page.locator(".cursor").count(),mobile?0:1);
    assert.equal(await page.locator(".pin-spacer").count(),mobile?0:2);
    assert.equal(await button("Ambient sound").getAttribute("aria-pressed"),"false");
    pass(device+" initial layout, cursor, pinning, one WebGL context");
    if(mobile){
      await button("Menu").tap();await page.locator("nav.expanded").waitFor();
      await button("Menu").tap();
    }else{
      const obj=page.locator(".object");
      await obj.hover(); await page.getByText("DRAG",{exact:true}).waitFor();
      await page.mouse.down();await page.mouse.move(1580,420,{steps:10});await page.mouse.up();
      await obj.focus();await page.keyboard.press("ArrowLeft");
      assert.notEqual(await obj.getAttribute("aria-valuenow"),"0");
      await page.mouse.move(4,4);
    }
    for(const n of [1,2,0]){
      await button("Next sculpture").click();
      await page.waitForFunction(i=>document.querySelector(".object canvas").dataset.render.startsWith(i+","),n);
      if(n && !mobile){await wait(700);await shot("figure-"+n);}
    }
    await button("Previous sculpture").click();await button("Next sculpture").click();
    pass(device+" sculpture navigation");
    await page.mouse.move(3,3);
    await go("#manifesto",mobile?-105:-140);await shot("bands");
    await go(".statement",mobile?-55:740);
    await shot("manifesto");
    const draws=await page.evaluate(()=>window.stats.draws);
    await wait(220);
    assert.equal(draws,await page.evaluate(()=>window.stats.draws));
    pass(device+" pauses offscreen 3D");
    await go("#index");
    await page.locator(".hero-copy a").click();
    await page.waitForFunction(()=>Math.abs(document.getElementById("showcase").getBoundingClientRect().top)<6);
    await wait(850);
    await shot("showcase");
    const cards=page.locator(".work");
    assert.equal(await cards.count(),6);
    if(!mobile){
      const start=await page.evaluate(()=>window.stats.frame);
      await cards.first().locator(".artwork").hover();
      await page.getByText("VIEW",{exact:true}).waitFor();
      await wait(550);
      assert.ok(await page.evaluate(()=>window.stats.frame)>start);
      pass("WebGL hover ripple");
    }
    await cards.first().click();
    await page.getByRole("dialog").waitFor();
    await wait(650);await shot("drawer");
    await button("Wireframe").click();await wait(280);
    await shot("wire");
    await button("Close artwork").focus();
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(()=>!!document.activeElement.closest("dialog")),true);
    await page.getByRole("button",{name:/Bookmark ·/}).click();
    await page.getByRole("button",{name:/Saved ·/}).waitFor({timeout:60000});
    await page.keyboard.press("Escape");
    await wait(400);
    assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector(".work")),true);
    await cards.first().click();
    await page.getByRole("button",{name:/Saved ·/}).click();
    await page.getByRole("button",{name:/Bookmark ·/}).waitFor();
    await button("Close artwork").click();await wait(400);
    pass(device+" wireframe, save, reopen, unsave, Escape, focus trap and return");
    await button("Next artwork").click();await wait(700);
    await button("Previous artwork").click();await wait(700);
    if(mobile){
      const cdp=await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y:366}]});
      for(let i=1;i<=10;i++){
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-29*i,y:366}]});await wait(20);
      }
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await wait(750);
      assert.ok(await page.locator(".gallery-window").evaluate(el=>el.scrollLeft)>100);
    }else{
      await page.mouse.move(450,300);await page.mouse.wheel(0,530);await wait(1300);
      assert.ok((await cards.first().boundingBox()).x<0);
    }
    for(let i=1;i<6;i++){
      if(mobile)await page.locator(".gallery-window").evaluate((el,n)=>el.scrollLeft=n*(el.scrollWidth-el.clientWidth)/5,i);
      else await page.evaluate(n=>{const el=document.querySelector("#showcase");scrollBy(0,el.getBoundingClientRect().top+n*(document.querySelector(".track").scrollWidth-innerWidth)/5);},i);
      await wait(630);
      if(i===5)await shot("last");
      await cards.nth(i).click();
      await page.getByRole("dialog").waitFor();
      await wait(480);
      const artwork=page.locator("dialog canvas").first();
      assert.ok(await artwork.evaluate(el=>el.getContext("2d").getImageData(0,0,el.width,el.height).data.some(c=>c>0)));
      await button("Close artwork").click();
      await wait(230);
    }
    pass(device+" gallery navigation, all six drawers");
    await page.mouse.move(4,4);await go("#lab");
    await shot("lab");
    const pad=page.locator(".pad");
    await pad.focus();await page.keyboard.press("ArrowRight");await pad.hover({position:{x:110,y:98}});
    const ranges=page.getByRole("slider").and(page.locator("input"));
    for(const input of await ranges.all()){await input.focus();await page.keyboard.press("End");}
    assert.equal(await ranges.count(),3);
    assert.deepEqual(await ranges.evaluateAll(inputs=>inputs.map(i=>i.value)),["1000","0","25"]);
    for(const name of ["Align right","Align left","Center text"]) { await button(name).click();await wait(460); }
    await go(".bento article:nth-child(3)",mobile?-115:-450);
    await button("Play synth").click();await wait(1050);
    assert.equal(await button("Ambient sound").getAttribute("aria-pressed"),"true");
    await page.waitForFunction(()=>Array.from(document.querySelectorAll(".spectrum line")).some(e=>+e.getAttribute("y1")<35 && !Number.isInteger(+e.getAttribute("y1"))));
    assert.notEqual(await page.locator(".telemetry output").first().textContent(),"—");
    await shot("synth");
    await button("Ambient sound").click();
    pass(device+" magnetic pad, variable font, Flip, audio analyser, telemetry");
    await go("#guestbook");await shot("guestbook");
    const field=page.locator("#message");
    await page.locator("#handle").fill(handle);
    await field.fill("Motion study • automated browser verification.");
    await button("Coral").click();
    const posted=page.waitForResponse(r=>r.url().endsWith("/api/guestbook") && r.request().method()==="POST",{timeout:60000});
    await button("Post mark").click();
    await page.locator(".feed").getByText("@"+handle).waitFor();
    const res=await posted, data=await res.json();assert.equal(res.status(),201);postId=data.id;
    assert.equal(data.badgeColor,"#FF3366");
    await page.getByText("Mark added.").waitFor();
    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForSelector(".entered");await go("#guestbook");
    await page.locator(".feed").getByText("@"+handle).waitFor();
    await button("Earlier notes").click();
    await page.waitForFunction(()=>document.querySelectorAll(".feed article").length>=6);
    await go("footer");await shot("footer");
    pass(device+" guestbook POST, persistence after reload and pagination");
    await page.locator("footer a").last().click();await page.waitForFunction(()=>scrollY<5);
    await wait(600);
    if(!mobile){
      await page.evaluate(()=>{
        window.lose=document.querySelector(".object canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
        window.lose.loseContext();
      });
      await page.locator(".still").waitFor();await wait(450);await shot("lost");
      await page.evaluate(()=>window.lose.restoreContext());
      await page.waitForSelector(".live");await wait(500);
      await shot("restored");
      for (const i of [1,2,0]) {
        await button("Next sculpture").click();
        await page.waitForFunction(n=>document.querySelector(".object canvas").dataset.render.startsWith(n+","),i);
        await wait(450);
      }
      pass("context loss and restoration");
    }
  }catch(err){
    console.error(device,err);errors.push(device+" "+err);
    await shot("failure").catch(()=>{});
  }finally{
    await db.guestbookEntry.deleteMany({where:{handle,...(postId?{id:postId}:{})}});
    const token=await page.evaluate(()=>localStorage.getItem("ka:visitor")).catch(()=>null);
    if(token)await page.request.put(url+"/api/bookmarks",{data:{itemId:1,visitor:token,saved:false}}).catch(()=>{});
    await page.close();
  }
}
try{
  for(const device of ["desktop","mobile"])await inspect(device);
  const page=await pageFor(browser,"desktop",errors,{reducedMotion:"reduce"});
  await page.addInitScript(()=>{
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){return args[0]==="webgl2"?null:context.apply(this,args);};
  });
  await open(page);
  await page.locator(".still").waitFor();
  await snap(page,dir+"/fallback");
  assert.equal(await page.locator(".cursor,.pin-spacer").count(),0);
  await page.getByLabel("Next sculpture").click();await page.waitForTimeout(500);
  assert.match(await page.locator(".still").getAttribute("style"),/figure-1/);
  pass("WebGL unavailable and reduced motion");
  const api=await page.request.post(url+"/api/guestbook",{data:{handle:"<x>",message:"<b>",badgeColor:"invalid"}});
  assert.equal(api.status(),422);
  pass("Zod rejects invalid input");
} catch(e) {errors.push(String(e));console.error(e);}
finally{
  await writeFile(dir+"/results.json",JSON.stringify(results,null,2));
  await db.$disconnect();await browser.close();
}
if(errors.length)process.exitCode=1;
