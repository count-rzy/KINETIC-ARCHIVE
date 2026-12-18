// Observe real Web Audio scheduling in the static build without changing its clock.
import {launch,pageFor,url} from "./browser.mjs";
import {gesture} from "./form-input.mjs";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";

const browser=await launch(), errors=[], results=[];
const dir="qa-output/sound";
await mkdir(dir,{recursive:true});
const sequence=["earthquake","fracture","flight","collapse","unbound"];

function instrument(){
  const log=window.scoreLog={contexts:0,closed:0,active:0,peak:0,starts:[],acts:[],frames:[],nodes:0};
  const connections=new Set(), active=new Set();
  const connect=AudioNode.prototype.connect, disconnect=AudioNode.prototype.disconnect;
  AudioNode.prototype.connect=function(...args){
    const out=connect.apply(this,args);
    connections.add(this); log.nodes=connections.size;
    return out;
  };
  AudioNode.prototype.disconnect=function(...args){
    const out=disconnect.apply(this,args);
    if(!args.length)connections.delete(this);
    log.nodes=connections.size;
    return out;
  };
  const Base=window.AudioContext;
  window.AudioContext=class extends Base {
    constructor(...args){super(...args);window.ctx=this;log.contexts++}
    close(){
      log.closed++;
      // Closing ends the graph without necessarily dispatching 'ended'.
      // Count explicit disconnects independently from the source lifetime.
      for(const node of active) if(node.context===this)active.delete(node);
      log.active=active.size;
      log.nodesAtClose=log.nodes;
      sessionStorage.setItem("score-close",JSON.stringify([log.contexts,log.closed,log.nodes]));
      return super.close();
    }
  };
  // BufferSource overrides start() to take offset and duration arguments.
  for (const proto of [OscillatorNode.prototype,AudioBufferSourceNode.prototype]) {
    const start=proto.start;
    proto.start=function(...args){
      const node=document.querySelector(".fracture");
      log.starts.push({act:node?.dataset.act||null,at:performance.now(),kind:this.constructor.name,
        delay:(args[0]??this.context.currentTime)-this.context.currentTime});
      active.add(this);log.active=active.size;log.peak=Math.max(log.active,log.peak);
      this.addEventListener("ended",()=>{active.delete(this);log.active=active.size},{once:true});
      return start.apply(this,args);
    };
  }
  new MutationObserver(changes=>{
    for(const {target} of changes)log.acts.push([target.dataset.act,performance.now()]);
  }).observe(document,{subtree:true,attributes:true,attributeFilter:["data-act"]});
  function frame(t){
    if(document.querySelector(".fracture")) log.frames.push(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

async function inspect(route){
  const page=await pageFor(browser,"desktop",errors,{viewport:{width:1366,height:597}});
  const button=name=>page.getByRole("button",{name,exact:true});
  const state=()=>page.evaluate(()=>window.scoreLog);
  const waitAct=name=>page.locator(`.fracture[data-act="${name}"]`).waitFor();
  const reveal=()=>page.locator('[data-phase="revealed"]').waitFor();
  const begin=async()=>{
    await page.locator(".object").focus();
    await page.keyboard.press("Tab");await page.keyboard.press("Enter");
    await waitAct("earthquake");
  };
  const replay=async()=>{await button("Replay").click();await waitAct("earthquake")};
  const idle=async()=>{
    await page.waitForFunction(()=>window.scoreLog.active===12 && window.scoreLog.nodes===window.baseline);
  };
  const toggle=async enabled=>{
    await button("Ambient sound").click();
    await page.locator(`.sound[aria-pressed="${enabled}"]`).waitFor();
  };
  const trace=async (method,muted)=>{
    const first=await state();
    await method();await reveal();
    const current=await state(),acts=current.acts.slice(first.acts.length);
    const voices=current.starts.slice(first.starts.length),frames=current.frames.slice(first.frames.length);
    assert.deepEqual(acts.map(a=>a[0]),sequence);
    const groups=acts.map(([act])=>voices.filter(v=>v.act===act));
    assert.deepEqual(groups.map(g=>g.length),muted?[0,0,0,0,0]:[4,6,10,3,5]);
    const timing=muted?[]:groups.map((g,i)=>+(g[0].at-acts[i][1]).toFixed(2));
    if(!muted) {
      assert.equal(voices.length,28);
      assert.ok(groups.every(g=>Math.abs(g[0].delay)<.01));
      assert.ok(timing.every(d=>Math.abs(d)<50),"Audio scheduled outside visual frame "+timing);
    }
    const fps=+((frames.length-1)*1000/(frames.at(-1)-frames[0])).toFixed(1);
    const data={route,muted,voices:voices.length,timing,fps,peakSources:current.peak};
    console.log("PASS visual acts and voices",data);results.push(data);
  };
  try {
    await page.addInitScript(instrument);
    await page.goto(url+route,{timeout:120000});await page.locator(".object.live").waitFor({timeout:90000});
    await page.waitForTimeout(1300);
    await trace(begin,true);
    assert.equal((await state()).contexts,0);
    await button("Restore sculpture").click();
    await toggle(true);
    await page.evaluate(()=>{window.baseline=scoreLog.nodes});
    assert.equal((await state()).active,12);
    const input=await gesture(page);
    // Leave enough charge for a real pointer click even during a slow dev build.
    await input.start();await input.move(2500);
    await page.locator('[data-phase="charging"]').waitFor({timeout:1500});
    await page.waitForFunction(()=>scoreLog.active===15,undefined,{timeout:1500});
    await input.end();
    assert.equal((await state()).active,15);
    await button("Disable effects").click();await idle();
    await button("Enable effects").click();
    await trace(begin,false);
    await trace(replay,false);
    await idle();
    assert.equal((await state()).contexts,1);
    await replay();await waitAct("flight");
    await page.getByRole("button",{name:/^Skip sequence/}).click();
    await reveal();await idle();
    const stopped=(await state()).starts.length;
    await page.waitForTimeout(550);
    assert.equal((await state()).starts.length,stopped);
    await replay();await page.keyboard.press("Escape");await reveal();await idle();
    await replay();await reveal();await button("Restore sculpture").click();await idle();
    await begin();await waitAct("fracture");await button("Mute sound").click();
    await page.locator('.sound[aria-pressed="false"]').waitFor();
    await page.waitForFunction(()=>window.ctx.state==="closed");
    const off=await state();await reveal();
    assert.equal((await state()).starts.length,off.starts.length);
    assert.equal(off.contexts,off.closed);
    assert.equal(off.nodesAtClose,0);
    assert.equal(off.nodes,0);
    await button("Restore sculpture").click();
    await toggle(true);
    await idle();
    console.log("PASS mute, disabled, Skip, Escape, Replay, Restore and natural cleanup",route);
    const first=await state();
    await begin();
    await page.evaluate(async()=>{await ctx.suspend();});
    await page.waitForTimeout(70);
    await page.evaluate(async()=>{await ctx.resume()});
    await reveal();await idle();
    const resumed=(await state()).starts.slice(first.starts.length);
    const counts=sequence.map(act=>resumed.filter(v=>v.act===act).length);
    console.log("resume counts",counts);
    assert.equal(counts[0],4,"Duplicate earthquake after resume");
    assert.ok(counts.slice(1).every((n,i)=>n===0 || n===[6,10,3,5][i]));
    await button("Restore sculpture").click();
    await begin();await waitAct("flight");
    await page.evaluate(()=>{
      window.ext=document.querySelector(".object canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
      ext.loseContext();
    });
    await page.locator(".object:not(.live)").waitFor();await idle();
    await page.waitForTimeout(350);await page.evaluate(()=>ext.restoreContext());
    await page.locator(".object.live").waitFor();
    await toggle(false);await page.waitForFunction(()=>window.ctx.state==="closed");
    await toggle(true);
    await begin();
    const next=route ? url : url+"archive/";
    const previous=(await state()).contexts;
    await page.goto(next,{timeout:120000});
    assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem("score-close"))),[previous,previous,0]);
    await page.locator(".object.live").waitFor();
    assert.equal((await state()).contexts,0);
    console.log("PASS suspend, resume, WebGL loss, route cleanup",route);
  }catch(error){
    console.error("Sound state on failure",await page.evaluate(()=>({
      phase:document.querySelector(".form-panel")?.dataset.phase,
      state:window.ctx?.state,active:window.scoreLog.active,starts:window.scoreLog.starts.length,
      nodes:window.scoreLog.nodes,baseline:window.baseline
    })).catch(()=>null));
    throw error;
  }finally{await page.close()}
}
async function touchSpin(){
  const page=await pageFor(browser,"mobile",errors);
  try {
    await page.addInitScript(instrument);
    await page.goto(url+"archive/");
    await page.locator(".object.live").waitFor();
    await page.getByRole("button",{name:"Ambient sound"}).tap();
    await page.locator('.sound[aria-pressed="true"]').waitFor();
    await page.waitForTimeout(1000);
    const before=await page.evaluate(()=>scoreLog.nodes);
    const input=await gesture(page,true);
    await input.start();await input.move(13500);await input.end();
    await page.locator('[data-phase="revealed"]').waitFor();
    const stats=await page.evaluate(()=>scoreLog);
    assert.equal(stats.contexts,1);
    assert.deepEqual(stats.acts.map(a=>a[0]),sequence);
    const groups=sequence.map(act=>stats.starts.filter(s=>s.act===act).length);
    assert.deepEqual(groups,[4,6,10,3,5]);
    assert.equal(stats.starts.filter(s=>!s.act).length,15);
    await page.getByRole("button",{name:"Restore sculpture"}).tap();
    await page.waitForFunction(n=>scoreLog.active===12 && scoreLog.nodes===n,before);
    await page.getByRole("button",{name:"Ambient sound"}).tap();
    await page.waitForFunction(()=>ctx.state==="closed");
    assert.equal(await page.evaluate(()=>scoreLog.nodesAtClose),0);
    console.log("PASS touch charge to full audio sequence, 3 hum voices, 28 one-shot voices, clean restore");
  }finally{await page.close()}
}

try{
  for(const route of ["","archive/"]) await inspect(route);
  await touchSpin();
  assert.deepEqual(errors,[]);
}finally{
  await writeFile(dir+"/browser.json",JSON.stringify({results,errors},null,2));
  await browser.close();
}
