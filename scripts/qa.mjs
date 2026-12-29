import {launch,open,pageFor,snap,url} from "./browser.mjs";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";


const dir="qa-output/"+(process.argv[2]||"production");
await mkdir(dir,{recursive:true});
const browser=await launch(), errors=[],results={url,errors,scenarios:[]};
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
  try{
    await page.addInitScript(instrument);
    await open(page);
    await page.waitForSelector(".object.live");
    await shot("hero");
    results[device]=await measure(page);
    console.log(device,results[device]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.equal(results[device].contexts,1);
    assert.ok(results[device].sceneFps>0);
    assert.equal(await page.locator("h1").getAttribute("aria-label"),"Suren Ayvazyan");
    assert.equal(await page.locator(".pin-spacer").count(),mobile?0:1);
    assert.equal(await button("Ambient sound").getAttribute("aria-pressed"),"false");
    pass(device+" initial layout, identity, pinning, one WebGL context");
    if(mobile){
      await button("Menu").tap();await page.locator('#route-map[data-open=true]').waitFor();
      await button("Menu").tap();
    }else{
      const obj=page.locator(".object");
      await obj.hover(); await page.locator(".drag-label").waitFor();
      await page.mouse.down();await page.mouse.move(1580,420,{steps:10});await page.mouse.up();
      const angle=await obj.getAttribute("aria-valuenow");assert.notEqual(angle,"0");
      await obj.focus();await page.keyboard.press("ArrowLeft");
      assert.notEqual(await obj.getAttribute("aria-valuenow"),angle);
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
    await go("#about"); await shot("about");
    const draws=await page.evaluate(()=>window.stats.draws);
    await wait(350);
    assert.equal(draws,await page.evaluate(()=>window.stats.draws));
    pass(device+" pauses offscreen 3D");
    await go("#home");
    await page.locator(".hero-copy .primary").click();
    await page.waitForFunction(()=>Math.abs(document.getElementById("work").getBoundingClientRect().top)<4);
    await wait(450);
    await shot("work");
    const cards=page.locator(".project");
    const names=await cards.locator(".project-title h3").allTextContents();
    assert.deepEqual(names,["DevChat","Easy Learn","DEAD SIGNAL","Last Train","Kinetic Archive","Ventum","Interactive Atlas","FUTURE / ME"]);
    assert.equal(await cards.count(),names.length);
    const links=root=>root.locator(".project-links a").evaluateAll(nodes=>nodes.map(a=>[a.textContent.trim(),a.getAttribute("href")]));
    const decode=async root=>{
      const images=root.locator("img");
      assert.ok(await images.count());
      await images.evaluateAll(nodes=>Promise.all(nodes.map(img=>img.decode())));
    };
    const panel=page.getByRole("dialog");
    const next=button("Next project"), prev=button("Previous project");
    const shifted=async i=>page.waitForFunction(index=>{
      const first=document.querySelectorAll(".cover")[index], area=document.querySelector(".gallery-window");
      return Math.abs(first.getBoundingClientRect().x-area.getBoundingClientRect().x)<4;
    },i);
    await next.click();await shifted(1);
    await prev.click();await shifted(0);
    if(mobile){
      const cdp=await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:330,y:330}]});
      for(let i=1;i<=10;i++){
        await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:330-28*i,y:330}]});await wait(24);
      }
      await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await wait(750);
      assert.ok(await page.locator(".gallery-window").evaluate(el=>el.scrollLeft)>100);
      await page.locator(".gallery-window").evaluate(el=>el.scrollLeft=0);
    }else{
      await page.mouse.move(450,300);await page.mouse.wheel(0,530);await wait(1300);
      assert.ok((await cards.first().boundingBox()).x<0);
      await page.locator('.top-links a[href="#work"]').click();
      await page.waitForFunction(()=>Math.abs(document.getElementById("work").getBoundingClientRect().top)<4);
    }
    await shifted(0);
    pass(device+" manual gallery navigation");
    for(const [i,name] of names.entries()){
      if(i && await next.isEnabled()) {await next.click();await shifted(i);}
      const card=cards.nth(i), cover=card.locator(".cover"), last=i===names.length-1, future=name==="FUTURE / ME";
      for(const control of [cover,card.locator(".project-foot button")]){
        const label=await control.getAttribute("aria-label");
        assert.ok(label.includes(name));
        if(["DevChat","Easy Learn","DEAD SIGNAL","Last Train","Interactive Atlas"].includes(name) && await control.evaluate(el=>el.classList.contains("cover"))) assert.ok(label.startsWith(String(i+1).padStart(2,"0")+" – View "+name+" details"));
        else assert.ok(label.includes((await control.textContent()).trim()));
      }
      assert.equal(await card.locator(".project-links a[href^='https://github.com/'][aria-label]").count(),1);
      await decode(cover);
      if(mobile)await wait(190); // let the browser finish snapping before a real touch
      else await page.waitForFunction(()=>!document.documentElement.classList.contains("lenis-scrolling"));
      if(last){
        assert.ok(await next.isDisabled());
        assert.ok(await cover.evaluate(el=>Math.abs(el.getBoundingClientRect().right-el.closest(".gallery-window").getBoundingClientRect().right)<4));
        await shot("last");
      }
      const top=await page.evaluate(()=>scrollY);
      if(mobile)await page.touchscreen.tap(165,290);
      else {
        // Locator.click can scroll the pinned track before pointerdown. Hit the
        // visible cover directly so the assertion measures the dialog itself.
        const box=await cover.boundingBox();
        assert.ok(box);
        await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
      }
      await panel.waitFor();
      assert.equal(await panel.locator("h2").textContent(),name);
      const destinations=await links(card);
      assert.deepEqual(await links(panel),destinations);
      if(future)assert.deepEqual(destinations.map(([label])=>label),["Code","Live experience","Future Engine"]);
      if(name==="Ventum")assert.deepEqual(destinations,[["Code","https://github.com/Aramo03/ventum-project"],["Live site","https://ventum.am/"]]);
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await decode(panel);
      if(name==="DEAD SIGNAL"){
        assert.equal(await cover.locator(".signal-poster img").count(),1);
        assert.equal(await panel.locator(".signal-chapter img").count(),2);
        assert.match(await panel.textContent(),/Below the Signal/);
      }
      if(!i || future || last || name==="Ventum" || name==="DEAD SIGNAL"){
        if(future){
          const copy=await panel.textContent();
          assert.ok(copy.includes("Davit Ayvazyan") && copy.includes("Suren Ayvazyan"));
        }
        await wait(350);await shot(future?"future-me-detail":name==="Ventum"?"ventum-detail":name==="DEAD SIGNAL"?"dead-signal-detail":"detail");
        const close=button("Close details");
        assert.ok(await close.evaluate(el=>document.activeElement===el));
        await page.keyboard.press("Shift+Tab");
        assert.ok(await panel.locator("a[href]").last().evaluate(el=>document.activeElement===el));
        await page.keyboard.press("Tab");
        assert.ok(await close.evaluate(el=>document.activeElement===el));
        await page.keyboard.press("Escape");
      }else await button("Close details").click();
      await panel.waitFor({state:"detached"});
      assert.ok(await cover.evaluate(el=>document.activeElement===el));
      assert.ok(Math.abs((await page.evaluate(()=>scrollY))-top)<5,"Dialog must preserve scroll position");
    }
    pass(device+" all project images, dialogs, links, keyboard and focus restoration");
    await go("#craft");await shot("craft");
    await page.locator("summary").nth(3).click();
    assert.ok(await page.locator("details").nth(3).evaluate(el=>el.open));
    await page.locator("details").nth(3).getByRole("button").click();
    assert.equal(await panel.locator("h2").textContent(),"Kinetic Archive");
    await page.keyboard.press("Escape");
    await go("#lab");await shot("lab");
    const pad=page.locator(".pad");
    await pad.focus();await page.keyboard.press("ArrowRight");await pad.hover({position:{x:110,y:98}});
    await go("#contact");await shot("contact");
    assert.equal(await page.locator("#contact a").count(),3);
    await go("footer");await shot("footer");
    await page.locator("footer a").last().click();await page.waitForFunction(()=>scrollY<4);
    await wait(450);
    if(!mobile){
      await page.evaluate(()=>{
        window.lose=document.querySelector(".object canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
        window.lose.loseContext();
      });
      await page.waitForSelector(".object:not(.live) .still");await wait(450);await shot("lost");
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
  }finally{await page.close();}
}

try{
  for(const device of ["desktop","mobile"])await inspect(device);
  const page=await pageFor(browser,"desktop",errors,{reducedMotion:"reduce"});
  await page.addInitScript(()=>{
    const context=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...args){return args[0]==="webgl2"?null:context.apply(this,args);};
  });
  await open(page);
  await page.locator(".object canvas").waitFor({state:"attached"});
  await page.locator(".still").waitFor();
  await snap(page,dir+"/fallback");
  assert.equal(await page.locator(".pin-spacer,.object.live").count(),0);
  await page.getByLabel("Next sculpture").click();
  assert.match(await page.locator(".still").getAttribute("src"),/figure-1/);
  await page.locator(".still").evaluate(el=>el.decode());
  pass("WebGL unavailable and reduced motion");
  for(const route of ["api/guestbook","api/bookmarks"]){
    assert.equal((await page.request.get(url+route)).status(),404);
    assert.ok([404,405].includes((await page.request.fetch(url+route,{method:route.endsWith("guestbook")?"POST":"PUT"})).status()));
  }
  pass("No public guestbook or bookmark API");
} catch(e) {errors.push(String(e));console.error(e);}
finally{
  await writeFile(dir+"/results.json",JSON.stringify(results,null,2));
  await browser.close();
}
if(errors.length)process.exitCode=1;
