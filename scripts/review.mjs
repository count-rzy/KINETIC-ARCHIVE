import {launch} from "./browser.mjs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const browser=await launch();
try{
  const page=await browser.newPage({viewport:{width:1250,height:900}});
  await page.goto(pathToFileURL(resolve("qa-output/report.html")).href);
  const images=await page.evaluate(async()=>{
    const imgs=Array.from(document.images);
    await Promise.all(imgs.map(el=>{el.loading="eager";return el.decode();}));
    return imgs.map(el=>[el.getAttribute("src"),el.naturalWidth,el.naturalHeight]);
  });
  for(const [src,w,h] of images){
    const mobile=src.includes("mobile");
    assert.equal(w,mobile?390:1920);assert.equal(h,mobile?844:1080);
  }
  await page.screenshot({path:"qa-output/report-cover.png"});
  await page.addStyleTag({content:"body{max-width:100%;padding:10px}p,h1,h2,h3,table,small,ul,body>a{display:none}.shots,.detail{gap:5px;margin-bottom:6px}img{border:none}"});
  const rows=await page.locator(".shots,.detail").all();
  for(let i=0;i<rows.length;i+=4) {
    await page.evaluate(start=>{
      const all=document.querySelectorAll(".shots,.detail");
      all.forEach((el,j)=>{el.style.display=j>=start && j<start+4?"grid":"none";});
      document.body.style.display="grid";document.body.style.gridTemplateColumns="1fr 1fr";document.body.style.gap="10px";
      document.querySelector("section").style.display="none";
    },i);
    await page.screenshot({path:"qa-output/review-"+i+".png",fullPage:true});
  }
  console.log("PASS",images.length,"original-size screenshots decoded");
}finally{await browser.close();}
