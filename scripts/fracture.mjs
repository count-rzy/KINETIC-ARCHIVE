// Production preview, no clock overrides. Frames come from the browser compositor.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch, pageFor, url } from "./browser.mjs";
import { gesture } from "./form-input.mjs";

const browser = await launch(), errors = [], runs = [];
const dir = "qa-output/fracture";
const acts = ["earthquake", "fracture", "flight", "collapse", "unbound"];
const button = (page,name) => page.getByRole("button",{name,exact:true});
const wait = (page,name) => page.locator(`.form-panel[data-phase="${name}"]`).waitFor();

function instrument() {
  const contexts = new WeakSet();
  const counts = window.audit = { contexts:0, drawn:0, acts:[], layers:0, unlocks:[], frames:[], captured:0 };
  const events = new Map(["keydown","resize","scroll"].map(name => [name,new Set()]));
  const addEvent = window.addEventListener, removeEvent = window.removeEventListener;
  window.addEventListener = function(name, listener, options) {
    events.get(name)?.add(listener);
    return addEvent.call(this,name,listener,options);
  };
  window.removeEventListener = function(name, listener, options) {
    events.get(name)?.delete(listener);
    return removeEvent.call(this,name,listener,options);
  };
  window.eventCounts = () => Array.from(events.values(), set => set.size);
  const proto = WebGL2RenderingContext.prototype;
  const clear = proto.clear;
  proto.clear = function(...args) {
    if (!contexts.has(this)) { contexts.add(this); counts.contexts++; }
    counts.drawn++;
    return clear.apply(this,args);
  };
  for (const kind of ["Buffer","Program","Texture","VertexArray"]) {
    const alive = new Set(), add = proto["create"+kind], del = proto["delete"+kind];
    proto["create"+kind] = function(...args) {
      const obj = add.apply(this,args);
      if (obj) alive.add(obj);
      counts[kind] = alive.size;
      return obj;
    };
    proto["delete"+kind] = function(obj) {
      alive.delete(obj);
      counts[kind] = alive.size;
      return del.call(this,obj);
    };
  }
  document.addEventListener("pointerdown", e => {
    if (e.target.matches(".object")) counts.start = Date.now();
  });
  document.addEventListener("pointermove", e => {
    if (e.isTrusted && e.target.matches(".object") && e.target.hasPointerCapture(e.pointerId)) counts.captured++;
  });
  new MutationObserver(changes => {
    for (const {target,attributeName} of changes) {
      if (attributeName === "data-phase" && target.dataset.phase === "disintegrating") counts.unlocks.push(Date.now());
      if (attributeName !== "data-act") continue;
      counts.acts.push([target.dataset.act, Date.now()]);
      if (target.dataset.act === "earthquake") {
        counts.layers++;
        counts.pieces = target.querySelectorAll(".fault-piece").length;
        counts.invalid = target.querySelectorAll("canvas, [id], dialog").length;
        counts.frames = [];
        let last = counts.drawn;
        const measure = t => {
          if (!target.isConnected) return;
          counts.frames.push([t,counts.drawn-last]);
          last = counts.drawn;
          requestAnimationFrame(measure);
        };
        requestAnimationFrame(measure);
      }
    }
  }).observe(document,{subtree:true,attributes:true,attributeFilter:["data-act","data-phase"]});
}

async function layout(page) {
  return page.evaluate(() => ({
    url:location.href, history:history.length, y:scrollY,
    width:document.documentElement.scrollWidth, height:document.documentElement.scrollHeight,
    pinned:document.querySelectorAll(".pin-spacer").length,
    lenis:document.documentElement.classList.contains("lenis"),
    top:document.querySelector("header").getBoundingClientRect().top,
    fixed:getComputedStyle(document.querySelector("header")).position,
    sound:document.querySelector(".sound").getAttribute("aria-pressed"),
    canvases:document.querySelectorAll("canvas").length,
    listeners:window.eventCounts(),
  }));
}

async function run(device, route) {
  const mobile = device === "mobile", home = route === "home";
  const folder = dir + "/" + route + "-" + device;
  await mkdir(folder,{recursive:true});
  const page = await pageFor(browser,device,errors,mobile ? {} : {viewport:{width:1366,height:768}});
  await page.addInitScript(instrument);
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", frame => {
    void cdp.send("Page.screencastFrameAck",{sessionId:frame.sessionId}).catch(()=>{});
    frames.push({ time:frame.metadata.timestamp*1000, data:frame.data });
  });
  const photo = name => page.screenshot({path:folder+"/"+name+".png"});
  const gone = () => page.locator(".fracture, .fracture-skip").first().waitFor({state:"detached"});
  const settled = async () => { await wait(page,"revealed"); await gone(); await page.waitForTimeout(200); };
  const resources = () => page.evaluate(() => {
    const {contexts,Buffer,Program,Texture,VertexArray} = window.audit;
    return {contexts,Buffer,Program,Texture,VertexArray};
  });
  try {
    await page.goto(url + (home ? "" : "archive/"));
    await wait(page,"idle");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1600);
    const before = await layout(page);
    assert.equal(before.pinned, Number(home && !mobile));
    await photo("01-idle");
    const drag = await gesture(page,mobile);
    await drag.start();
    await drag.move(6900);
    await cdp.send("Page.startScreencast",{format:"jpeg",quality:96,everyNthFrame:1});
    await drag.move(6800);
    await drag.end();
    await settled();
    await cdp.send("Page.stopScreencast");
    await photo("08-restored");
    const trace = await page.evaluate(() => window.audit);
    assert.equal(trace.unlocks.length,1);
    assert.equal(trace.contexts,1);
    assert.equal(trace.invalid,0);
    assert.equal(trace.pieces,13);
    assert.ok(trace.captured>60);
    assert.deepEqual(trace.acts.map(a=>a[0]), acts);
    const start = trace.unlocks[0], ms = start-trace.start;
    assert.ok(ms>=9950 && ms<13700,"Unexpected spin duration " + ms);
    const shots = {};
    // Pick compositor frames within the observed acts. A slow frame can delay
    // the timeline while the wall clock advances. Keep the 160 ms capture limit.
    const targets = [0.87,0.57,0.82,0.35,0.43];
    const names = ["03-earthquake","04-fracture","05-flight","06-collapse","07-unbound"];
    const samples = trace.acts.map(([,begin],i) => {
      const end = trace.acts[i+1]?.[1] ?? begin+768;
      return [names[i], begin-start + (end-begin)*targets[i]];
    });
    for (const [name,offset] of [["02-charging",-2050],...samples]) {
      const diff = f => Math.abs(f.time-start-offset);
      const frame = frames.reduce((a,b) => diff(a)<diff(b) ? a : b);
      assert.ok(diff(frame)<160, name+" missed by "+Math.round(diff(frame))+"ms");
      shots[name] = Math.round(frame.time-start);
      await writeFile(folder+"/"+name+".jpg",Buffer.from(frame.data,"base64"));
    }
    frames.length = 0;
    assert.deepEqual(await layout(page),before);
    assert.ok(await page.locator(".figure-caption").getByText("Form 00").count());
    const initial = await resources();

    // Run at full speed again without image encoding for the frame sample.
    await button(page,"Replay").click();
    await wait(page,"disintegrating");
    await settled();
    const replay = await page.evaluate(() => window.audit);
    assert.equal(replay.layers,2);
    assert.deepEqual(replay.acts.slice(5).map(a=>a[0]),acts);
    const intervals = replay.frames.slice(1).map(([t],i)=>t-replay.frames[i][0]).sort((a,b)=>a-b);
    const duration = replay.frames.at(-1)[0]-replay.frames[0][0];
    const fps = +(1000*intervals.length/duration).toFixed(1);
    assert.ok(fps>0 && duration>2500);
    assert.ok(replay.frames.slice(3,12).every(([,clears])=>!clears),"Opaque plates must pause hidden WebGL");
    await button(page,"Replay").click();
    await page.locator(".fracture").waitFor();
    await page.keyboard.press("Escape");
    await settled();
    await button(page,"Replay").click();
    await page.getByRole("button",{name:/^Skip sequence/}).click();
    await settled();
    assert.deepEqual(await resources(),initial);
    assert.deepEqual(await layout(page),before);
    await button(page,"Restore sculpture").click();
    await wait(page,"idle");
    await photo("09-original");
    await button(page,"Next sculpture").click();
    await page.waitForFunction(()=>document.querySelector(".object canvas").dataset.render.startsWith("1,"));
    await button(page,"Previous sculpture").click();
    await page.waitForFunction(()=>document.querySelector(".object canvas").dataset.render.startsWith("0,"));
    const slider = page.locator(".object");
    await slider.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
    await page.locator(".fracture").waitFor();
    await page.keyboard.press("Escape"); await settled();
    assert.ok(await button(page,"Restore sculpture").evaluate(el=>el===document.activeElement));
    await page.keyboard.press("Enter"); await wait(page,"idle");

    await page.emulateMedia({ reducedMotion:"reduce" });
    await page.waitForTimeout(350);
    const count = await page.evaluate(()=>window.audit.layers);
    await slider.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
    await settled();
    assert.equal(await page.evaluate(()=>window.audit.layers),count);
    await button(page,"Restore sculpture").click();
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.waitForTimeout(600);
    await wait(page,"idle");
    await page.locator(".hero-copy .primary").click();
    await page.waitForFunction(selector=>Math.abs(document.querySelector(selector).getBoundingClientRect().top)<5,home?"#work":"#prints");
    if (home) {
      await button(page,"Next project").click();
      await page.waitForFunction(()=>document.querySelector(".cover").getBoundingClientRect().left<0);
      await page.locator(".brand").first().click();
      await page.waitForFunction(()=>scrollY<3);
    } else {
      await page.locator(".prints button").first().click();
      await page.locator("dialog").waitFor();
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({state:"detached"});
    }
    const result = {route,device,ms,shots,fps,p95ms:+intervals[Math.floor(intervals.length*.95)].toFixed(1),
      worstMs:+intervals.at(-1).toFixed(1),resources:initial,acts:trace.acts.map(([a,t])=>[a,t-start]),before};
    console.log("PASS",route,device,result);
    runs.push(result);
    await writeFile(folder+"/metrics.json",JSON.stringify(result,null,2));
  } catch(error) {
    console.error(route,device,error);
    errors.push(String(error));
    await photo("failure").catch(()=>{});
  } finally { await page.close(); }
}

try {
  for (const route of ["home","archive"]) for (const device of ["desktop","mobile"]) {
    if (!process.env.QA_CASE || process.env.QA_CASE === route+"-"+device) await run(device,route);
  }
  assert.ok(runs.length,"No successful captures");
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
  await writeFile(dir+"/results.json", JSON.stringify({runs,errors},null,2));
}
