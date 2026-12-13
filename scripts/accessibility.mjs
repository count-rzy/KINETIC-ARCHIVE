import {launch,pageFor,open,url} from "./browser.mjs";
import assert from "node:assert/strict";
import {mkdir,writeFile} from "node:fs/promises";
const browser=await launch(), errors=[],checks=[];
const dir="qa-output/"+(process.argv[2]||"development");
await mkdir(dir,{recursive:true});
const pass=message=>{checks.push(message);console.log("PASS",message);};
const page=await pageFor(browser,"mobile",errors,{reducedMotion:"reduce",deviceScaleFactor:3});
try {
  await page.addInitScript(()=>{
    const draw=WebGL2RenderingContext.prototype.drawElements;
    window.draws=0;
    WebGL2RenderingContext.prototype.drawElements=function(...args){
      window.draws++;
      return draw.apply(this,args);
    };
    const request=window.fetch;
    window.fetch=async function(...args){
      if(args[0]==="/api/guestbook" && args[1]?.method==="POST"){
        await new Promise(resolve=>setTimeout(resolve,900));
        throw Error("Injected offline submission");
      }
      return request.apply(this,args);
    };
  });
  await open(page);
  await page.locator(".object.live").waitFor();
  const before=await page.evaluate(()=>window.draws);
  await page.waitForTimeout(500);
  assert.equal(before,await page.evaluate(()=>window.draws));
  assert.ok(await page.locator(".object canvas").evaluate(c=>c.width/c.clientWidth<=2.01));
  await page.getByLabel("Next sculpture").tap();
  await page.waitForFunction(()=>document.querySelector(".object canvas").dataset.render.startsWith("1,"));
  assert.ok(await page.evaluate(()=>window.draws)>before);
  pass("Reduced motion freezes idle rendering, responds to input and limits a DPR 3 display to 2");
  for(const width of [320,390,768,1024,1366]){
    await page.setViewportSize({width,height:844});
    await page.waitForTimeout(250);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.ok(await page.evaluate(()=>{
      const header=document.querySelector("header").getBoundingClientRect();
      const h1=document.querySelector("h1").getBoundingClientRect();
      const title=document.querySelector(".hero-copy p").getBoundingClientRect();
      return header.bottom<h1.top && h1.bottom<title.top+4;
    }));
  }
  pass("Responsive widths 320, 390, 768, 1024 and 1366");
  await page.setViewportSize({width:390,height:844});
  await page.getByLabel("Menu").tap();
  await page.getByRole("navigation").getByText("Guestbook").tap();
  await page.waitForFunction(()=>Math.abs(document.querySelector("#guestbook").getBoundingClientRect().top)<5);
  await page.locator("#handle").fill("offline_test");
  await page.locator("#message").fill("Keep this draft");
  for(const c of ["Coral","Lilac","Amber","Mint","Cyan"]) {
    const badge=page.getByRole("button",{name:c,exact:true});await badge.tap();
    assert.equal(await badge.getAttribute("aria-pressed"),"true");
  }
  await page.getByRole("button",{name:"Post mark"}).tap();
  await page.getByText("@offline_test").waitFor();
  await page.getByText("Connection lost.",{exact:false}).waitFor();
  assert.equal(await page.locator("#message").inputValue(),"Keep this draft");
  assert.equal(await page.getByText("@offline_test").count(),0);
  pass("Mobile menu, color selection, optimistic insert and rollback after simulated connection failure");
  assert.deepEqual(errors,[]);
}finally{
  await writeFile(dir+"/accessibility.json",JSON.stringify({checks,errors},null,2));
  await browser.close();
}
