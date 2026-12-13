import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {launch,open,pageFor,snap,url} from "./browser.mjs";

await mkdir("qa-output",{recursive:true});
const browser=await launch(),errors=[];
const ids=["index","manifesto","showcase","lab","guestbook"];
try {
  for(const device of ["desktop","mobile"]){
    const mobile=device==="mobile";
    const page=await pageFor(browser,device,errors);
    const links=page.locator("#route-map a");
    const toggle=page.locator(".route-toggle");
    const position=()=>page.locator(".journey").evaluate(el=>+el.style.getPropertyValue("--travel"));
    const landed=async i=>{
      await page.waitForFunction(id=>{
        const node=document.getElementById(id);
        return Math.abs(node.getBoundingClientRect().top)<4 &&
          document.querySelector("#route-map [aria-current]")?.hash==="#"+id;
      },ids[i],{timeout:6000}).catch(async error=>{console.log(await page.evaluate(()=>[location.hash,scrollY,history.state?.journey,document.querySelector("#route-map [aria-current]")?.hash]));throw error;});
      console.log(device,ids[i],await position());
    };
    const visit=async i=>{
      if(mobile)await toggle.tap();
      if(i===1){
        await links.nth(i).focus();
        await page.keyboard.press("Enter");
      } else if(mobile) await links.nth(i).tap();
      else await links.nth(i).click();
      await landed(i);
    };
    await open(page);
    assert.equal(await links.count(),5);
    assert.ok(await page.locator(".object.live").count());
    assert.equal(await position(),0);
    if(mobile){
      await toggle.tap();await page.keyboard.press("Escape");
      assert.equal(await toggle.getAttribute("aria-expanded"),"false");
    }
    await visit(1);
    await visit(2);
    await page.goBack();await landed(1);
    await page.goForward();await landed(2);
    if(!mobile){
      const before=await position();
      await page.mouse.wheel(0,640);
      await page.waitForTimeout(1350);
      assert.ok(await position()>before);
      assert.ok((await page.locator(".work").first().boundingBox()).x<0);
      await page.mouse.move(250,160);
      await snap(page,"qa-output/journey-desktop");
    }
    await visit(3);
    if(mobile){
      await toggle.tap();
      await snap(page,"qa-output/journey-mobile");
      await toggle.tap();
    }
    await visit(4);
    await page.waitForTimeout(600);
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    await page.waitForFunction(()=>+document.querySelector(".journey").style.getPropertyValue("--travel")>.999);
    await page.evaluate(()=>document.querySelector(".feed").style.paddingBottom="850px");
    await page.waitForTimeout(450);
    assert.ok(await position()<.999);
    await page.setViewportSize(mobile?{width:375,height:750}:{width:1366,height:768});
    await page.waitForTimeout(600);
    await visit(0);
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForTimeout(600);
    await visit(2);
    assert.equal(await page.locator(".pin-spacer").count(),0);
    assert.equal(await page.locator("#route-map [aria-current]").evaluate(el=>getComputedStyle(el,"::before").animationName),"none");
    await page.reload();
    await page.waitForSelector(".entered");
    await page.waitForTimeout(500);
    await landed(2);
    assert.ok((await page.request.get(url+"/api/guestbook")).ok());
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log("PASS journey navigation, history, keyboard, endpoint, content growth, resize, reduced motion, reload, WebGL and API");
} finally {await browser.close();}
