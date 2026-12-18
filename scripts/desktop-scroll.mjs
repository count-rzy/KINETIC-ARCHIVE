import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch, pageFor, url } from "./browser.mjs";

const browser=await launch(), errors=[], measurements=[];
const dir="qa-output/desktop-scroll";
await mkdir(dir,{recursive:true});

function inspect() {
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const frame=document.querySelector(".gallery-frame"), track=document.querySelector(".track");
  const spacer=document.querySelector(".pin-spacer");
  return {
    w:innerWidth,h:innerHeight,short:matchMedia("(max-height:660px)").matches,
    fine:matchMedia("(hover:hover) and (pointer:fine)").matches,
    native:!document.documentElement.classList.contains("lenis"),
    pin:document.querySelectorAll(".pin-spacer").length,
    span:spacer ? spacer.offsetHeight-frame.offsetHeight : 0,
    travel:track.scrollWidth-track.clientWidth,
    x:rect(".project").left,y:scrollY,top:rect(".gallery-frame").top,
    mode:getComputedStyle(frame).position, height:frame.offsetHeight,
    gap:rect(".section-heading").top-rect("header").bottom,
    bottom:rect(".progress").bottom, overflow:document.documentElement.scrollWidth-innerWidth,
    last:document.querySelector(".project:last-child").getBoundingClientRect().right,
    controls:[...document.querySelectorAll(".project-foot")].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1),
    unlocked:getComputedStyle(document.documentElement).overflowY!=="hidden"
  };
}
const settle=async page=>{
  await page.waitForTimeout(420);
  await page.waitForFunction(()=>!document.documentElement.classList.contains("lenis-scrolling"));
};
async function go(page,selector,offset=0) {
  await page.waitForFunction(()=>!document.documentElement.classList.contains("lenis-scrolling"));
  await page.evaluate(([s,d])=>scrollBy(0,document.querySelector(s).getBoundingClientRect().top+d),[selector,offset]);
  await settle(page);
}
async function words(page) {
  const count=()=>page.locator(".manifesto-copy span").evaluateAll(els=>{
    const red=els.map(el=>Number(getComputedStyle(el).color.match(/\d+/)[0]));
    return {lit:red.filter(n=>n>=242).length,ordered:red.every((n,i)=>!i||n<=red[i-1])};
  });
  await go(page,".manifesto-copy", -page.viewportSize().height*.86);
  const samples=[await count()];
  for(const n of [.33,.56]) {
    await page.mouse.wheel(0,Math.round(page.viewportSize().height*n));
    await page.waitForTimeout(1150);
    samples.push(await count());
  }
  assert.ok(samples.every(s=>s.ordered) && samples[0].lit<samples[1].lit && samples[1].lit<samples[2].lit,JSON.stringify(samples));
  return samples.map(s=>s.lit);
}
try {
  const page=await pageFor(browser,"desktop",errors,{viewport:{width:1366,height:597}});
  await page.goto(url);
  await page.evaluate(()=>document.fonts.ready);
  await page.locator(".pin-spacer").waitFor();
  console.log("PASS sequentially lit words",await words(page));
  for (const [width,height] of [[1366,597],[1517,663],[1242,543],[1093,478],[1366,768],[1920,1080],[1024,600],[1366,360],[1366,597]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(650);
    await go(page,"#work",4);
    const a=await page.evaluate(inspect);
    assert.ok(a.unlocked && !a.native && a.overflow<=0,JSON.stringify(a));
    if(height===360) {
      assert.equal(a.pin,0);
      assert.equal(await page.locator(".track").evaluate(el=>getComputedStyle(el).transform),"none");
      await page.getByRole("button",{name:"Next project"}).click();
      await page.waitForFunction(()=>document.querySelector(".gallery-window").scrollLeft>50);
      await go(page,"#home");
      continue;
    }
    assert.equal(a.pin,1,JSON.stringify(a));
    assert.ok(a.height<=height+1 && Math.abs(a.span-a.travel)<=1,JSON.stringify(a));
    await page.mouse.move(180,220);
    await page.mouse.wheel(0,320);
    await settle(page);
    const b=await page.evaluate(inspect);
    assert.ok(b.mode==="fixed"&&Math.abs(b.top)<2&&b.gap>=0&&b.bottom<=height+1&&b.controls,JSON.stringify(b));
    assert.ok(a.x-b.x>220 && Math.abs((a.x-b.x)-(b.y-a.y))<3,JSON.stringify({a,b}));
    await go(page,"#work",a.travel-2);
    const end=await page.evaluate(inspect);
    assert.ok(end.last<=width && end.last>width*.8,JSON.stringify(end));
    measurements.push({width,height,distance:a.span,delta:a.x-b.x,bottom:b.bottom});
    console.log("PASS",width,height,"pin",a.span,"wheel",a.x-b.x);
  }
  // A real content change can make an otherwise suitable viewport too short.
  await go(page,"#work",4);
  const first = page.locator(".cover").first();
  await first.focus();
  await page.setViewportSize({width:1242,height:543});
  await page.waitForTimeout(750);
  assert.ok(await first.evaluate(el=>el===document.activeElement && el.getBoundingClientRect().left>=0));
  await page.keyboard.press("Enter");
  await page.locator("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({state:"detached"});
  assert.ok(await first.evaluate(el=>el===document.activeElement));
  await page.setViewportSize({width:1366,height:597});
  await settle(page);
  const description=page.locator(".project p").first();
  await description.evaluate(el=>el.style.minHeight="650px");
  await page.locator(".pin-spacer").waitFor({state:"detached"});
  await description.evaluate(el=>el.style.removeProperty("min-height"));
  await page.locator(".pin-spacer").waitFor();
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.waitForTimeout(700);
  const reduced=await page.evaluate(inspect);
  assert.ok(!reduced.pin && reduced.native && reduced.unlocked);
  assert.ok(await page.locator(".manifesto-copy span").evaluateAll(els=>els.every(el=>!el.style.color)));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.locator(".pin-spacer").waitFor();
  await page.close();
  for(const viewport of [{width:390,height:844},{width:1366,height:597}]) {
    const touch=await pageFor(browser,"mobile",errors,{viewport});
    await touch.goto(url);await touch.waitForTimeout(900);
    const state=await touch.evaluate(inspect);
    assert.ok(!state.pin && state.native && state.unlocked);
    await touch.close();
  }
  assert.deepEqual(errors,[]);
  console.log("PASS dynamic content, native fallback, reduced motion and coarse input");
}finally{
  await writeFile(dir+"/results.json",JSON.stringify({measurements,errors},null,2));
  await browser.close();
}
