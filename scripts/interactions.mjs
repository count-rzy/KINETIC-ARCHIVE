import {launch,open,pageFor,url,snap} from "./browser.mjs";
import {writeFile,mkdir} from "node:fs/promises";
import assert from "node:assert/strict";

const dir="qa-output/"+(process.argv[2]||"production");
await mkdir(dir,{recursive:true});
const browser=await launch(),errors=[],checks=[];
const pass=test=>{checks.push(test);console.log("PASS",test)};
try{
  for(const device of ["desktop","mobile"]){
    const page=await pageFor(browser,device,errors);
    const button=name=>page.getByRole("button",{name,exact:true});
    const shot=async key=>{await page.waitForTimeout(400);await snap(page,dir+"/"+device+"-"+key);};
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      const unique=new WeakSet();
      window.metrics={gl:0,sound:0};
      HTMLCanvasElement.prototype.getContext=function(...args){
        const result=get.apply(this,args);
        if(result && args[0].startsWith("webgl") && !unique.has(result)){
          unique.add(result);window.metrics.gl++;
        }
        return result;
      };
      const audio=window.AudioContext;
      window.AudioContext=class extends audio{constructor(...args){super(...args);window.metrics.sound++;}};
    });
    await open(page);
    await page.locator(".scroll-link").click();
    await page.waitForFunction(()=>Math.abs(document.querySelector("#about").getBoundingClientRect().top)<5);
    const bands=()=>page.locator(".band").evaluateAll(els=>els.map(el=>new DOMMatrix(getComputedStyle(el).transform).m41));
    const first=await bands();
    await page.evaluate(()=>scrollBy(0,innerHeight*.55));await page.waitForTimeout(600);
    const after=await bands();
    assert.ok((after[0]-first[0])*(after[1]-first[1])<0);
    pass(device+" opposing scroll-linked bands");
    await page.locator("#lab a").click();
    await page.waitForURL(url+"archive/");
    await page.locator(".object.live").waitFor();
    assert.deepEqual(await page.evaluate(()=>window.metrics),{gl:1,sound:0});
    await shot("archive");
    await page.locator("a[href='#prints']").click();
    const prints=page.locator(".prints button");
    assert.equal(await prints.count(),6);
    await page.waitForTimeout(660);
    await shot("prints");
    if(device==="desktop"){
      const art=prints.first().locator(".artwork");
      await art.hover();
      await page.waitForFunction(()=>{
        const c=document.querySelector(".prints canvas:not([hidden])");
        return c?.getContext("2d").getImageData(355,355,10,10).data.some(v=>v>0);
      });
      assert.equal(await page.evaluate(()=>window.metrics.gl),1);
      pass("Archive ripple uses the existing WebGL context");
    }
    for(let i=0;i<6;i++){
      const print=prints.nth(i);
      await print.scrollIntoViewIfNeeded();
      await print.locator("img").evaluate(el=>el.decode());
      await print.focus();await page.keyboard.press("Enter");
      await button("Wireframe").click();
      await page.waitForFunction(()=>{
        const canvas=document.querySelector("dialog canvas");
        return canvas && !canvas.hidden && canvas.getContext("2d").getImageData(0,0,960,960).data.some(v=>v>55);
      });
      if(!i){
        await button("Bookmark").click();await button("Saved").waitFor();
        await shot("wireframe");
      }
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({state:"detached"});
      assert.ok(await print.evaluate(el=>document.activeElement===el));
    }
    await page.reload({waitUntil:"domcontentloaded"});
    await prints.first().locator('[aria-label="Saved"]').waitFor();
    await prints.first().click();
    await button("Saved").click();await button("Bookmark").waitFor();
    await button("Close details").click();
    pass(device+" wireframes, local bookmarks across reload and focus return");
    await page.locator("a[href='#lab']").click();
    const pad=page.locator(".pad");
    await pad.focus();await page.keyboard.press("ArrowRight");
    assert.ok(await pad.evaluate(c=>getComputedStyle(c).outlineStyle!=="none"));
    await shot("experiments");
    const ranges=page.locator('input[type="range"]');
    for(const input of await ranges.all()){await input.focus();await page.keyboard.press("End");}
    assert.deepEqual(await ranges.evaluateAll(inputs=>inputs.map(i=>i.value)),["1000","0","25"]);
    for(const name of ["Align right","Align left","Center text"]){
      await button(name).click();await page.waitForTimeout(470);
      assert.equal(await button(name).getAttribute("aria-pressed"),"true");
    }
    assert.equal(await page.evaluate(()=>window.metrics.sound),0);
    await button("Play synth").click();
    await page.waitForFunction(()=>Array.from(document.querySelectorAll(".spectrum line")).some(e=>!Number.isInteger(+e.getAttribute("y1"))));
    assert.equal(await button("Ambient sound").getAttribute("aria-pressed"),"true");
    await page.locator(".telemetry").scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector(".telemetry output").textContent!=="—");
    await shot("synth");await button("Ambient sound").click();
    pass(device+" magnetic field, variable font, Flip, user-initiated sound, spectrum and telemetry");
    await page.locator(".archive-header .chip").click();
    await page.waitForURL(url+"#lab");
    await page.waitForFunction(()=>Math.abs(document.getElementById("lab").getBoundingClientRect().top)<4);
    await page.close();
    pass(device+" return from archive to #lab under the same prefix");
  }
  assert.deepEqual(errors,[]);
}finally{
  await writeFile(dir+"/interactions.json",JSON.stringify({checks,errors},null,2));
  await browser.close();
}
