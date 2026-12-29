import {launch,pageFor,open,url,snap} from "./browser.mjs";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";

const browser=await launch(), errors=[],checks=[];
const dir="qa-output/"+(process.argv[2]||"production");
await mkdir(dir,{recursive:true});
const pass=message=>{checks.push(message);console.log("PASS",message);};
try {
  const page=await pageFor(browser,"mobile",errors,{reducedMotion:"reduce",deviceScaleFactor:3});
  await page.addInitScript(()=>{
    const draw=WebGL2RenderingContext.prototype.drawElements;
    window.draws=0;
    WebGL2RenderingContext.prototype.drawElements=function(...args){window.draws++;return draw.apply(this,args);};
  });
  await open(page);
  await page.locator(".object.live").waitFor();
  await page.waitForTimeout(300);
  const before=await page.evaluate(()=>window.draws);
  await page.waitForTimeout(500);
  assert.equal(before,await page.evaluate(()=>window.draws));
  assert.ok(await page.locator(".object canvas").evaluate(c=>c.width/c.clientWidth<=2.01));
  await page.getByLabel("Next sculpture").tap();
  await page.waitForFunction(()=>document.querySelector(".object canvas").dataset.render.startsWith("1,"));
  assert.ok(await page.evaluate(()=>window.draws)>before);
  assert.equal(await page.locator(".pin-spacer").count(),0);
  assert.ok(await page.locator(".manifesto-copy span").evaluateAll(els=>els.every(el=>!el.style.color)));
  pass("Reduced motion freezes idle WebGL, preserves rotation and text, caps DPR at 2");
  await page.getByLabel("Menu").tap();
  await page.getByRole("navigation",{name:"Journey map"}).getByText("Work").tap();
  await page.waitForFunction(()=>Math.abs(document.getElementById("work").getBoundingClientRect().top)<4);
  await page.getByLabel("Next project").tap();
  await page.locator(".cover").nth(1).tap();
  await page.locator("dialog").waitFor();
  assert.equal(await page.locator("dialog h2").textContent(),"Last Train");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({state:"detached"});
  await page.setViewportSize({width:768,height:1024});
  const last=page.locator(".cover").last();
  await last.scrollIntoViewIfNeeded();
  await last.focus();
  await page.waitForFunction(()=>document.querySelector(".paging button:last-child").disabled);
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>{
    const el=document.querySelector(".project:last-child .cover"), box=el.getBoundingClientRect();
    return document.activeElement===el && box.top>=document.querySelector("header").offsetHeight &&
      box.bottom<=innerHeight && box.right<=innerWidth && document.querySelector(".paging button:last-child").disabled;
  });
  await page.close();
  pass("Reduced-motion mobile menu, native paging and final card focus after rotation");

  for (const device of ["desktop","mobile"]) {
    const test=await pageFor(browser,device,errors);
    await open(test);
    const dimensions=device==="desktop"?[[1920,1080],[1440,900],[1366,700],[1024,768],[910,675],[900,700]]:
      [[320,568],[360,800],[390,844],[768,1024],[844,390]];
    for (const [width,height] of dimensions) {
      await test.setViewportSize({width,height});await test.waitForTimeout(480);
      const layout=await test.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const clipped=[...document.querySelectorAll("h1, h2, h3, .topbar, .actions")].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.innerText);
        return {
          overflow:document.documentElement.scrollWidth>innerWidth,
          title:rect("header").bottom<=rect("h1").top && rect("h1").bottom<rect(".role").top &&
            rect("h1").right<=innerWidth && rect("h1").x>=0,
          pinHeight:document.querySelector(".pinned")?.offsetHeight||0,
          nested:document.querySelectorAll("a button, button a, button button, a a").length,
          unnamed:[...document.querySelectorAll("button,a")].filter(el=>!el.textContent.trim()&&!el.getAttribute("aria-label")).length,
          clipped,
        };
      });
      assert.deepEqual(layout,{overflow:false,title:true,pinHeight:layout.pinHeight,nested:0,unnamed:0,clipped:[]},width+"px: "+JSON.stringify(layout));
      assert.ok(layout.pinHeight<=height+2,width+"px pinned content exceeds viewport: "+layout.pinHeight);
      await snap(test,dir+"/viewport-"+width);
      pass(width+"×"+height+" layout, heading, control names and pin height");
    }
    await test.close();
  }
  const keyboard=await pageFor(browser,"desktop",errors);
  await open(keyboard);
  await keyboard.keyboard.press("Tab");
  assert.ok(await keyboard.locator(".skip").evaluate(el=>el.matches(":focus-visible")));
  await keyboard.keyboard.press("Enter");
  await keyboard.waitForFunction(()=>Math.abs(document.querySelector("#work").getBoundingClientRect().top)<4);
  await keyboard.waitForTimeout(400);
  const names=await keyboard.locator(".project-title h3").allTextContents();
  assert.deepEqual(names,["DevChat","Easy Learn","DEAD SIGNAL","Last Train","Kinetic Archive","Ventum","Interactive Atlas","FUTURE / ME"]);
  assert.ok(names.includes("FUTURE / ME"));
  for(const [i,name] of names.entries()){
    const target=keyboard.locator(".cover").nth(i);
    for(let j=0;j<7 && !(await target.evaluate(el=>el===document.activeElement));j++)await keyboard.keyboard.press("Tab");
    assert.ok(await target.evaluate(el=>el.matches(":focus-visible")));
    await keyboard.waitForFunction(n=>{
      const r=document.querySelectorAll(".cover")[n].getBoundingClientRect();
      return r.left>=0 && r.right<=innerWidth && r.top>document.querySelector("header").offsetHeight;
    },i);
    await keyboard.keyboard.press("Enter");
    await keyboard.getByLabel("Close details").waitFor();
    assert.equal(await keyboard.locator("dialog h2").textContent(),name);
    await keyboard.keyboard.press("Escape");
    await keyboard.locator("dialog").waitFor({state:"detached"});
    assert.ok(await target.evaluate(el=>el===document.activeElement));
  }
  pass("Keyboard skip link, focus visibility and "+names.length+" project dialogs");
  await keyboard.close();
  const plain=await pageFor(browser,"desktop",errors,{javaScriptEnabled:false});
  await plain.goto(url);
  assert.deepEqual(await plain.locator(".project-title h3").allTextContents(),names);
  assert.ok(await plain.locator(".still").isVisible());
  await plain.locator(".hero-copy .primary").click();
  assert.ok(plain.url().endsWith("#work"));
  assert.ok(await plain.locator(".project-links a").first().isVisible());
  await plain.close();
  pass("Static HTML provides identity, sculpture still, project links and navigation without JavaScript");
  assert.deepEqual(errors,[]);
}finally{
  await writeFile(dir+"/accessibility.json",JSON.stringify({checks,errors},null,2));
  await browser.close();
}
