import {launch,pageFor,open,snap} from "./browser.mjs";
import {writeFile} from "node:fs/promises";
const browser=await launch();
const errors=[];
try {
  for(const device of ["desktop","mobile"]) {
    const page=await pageFor(browser,device,errors);
    if(process.argv.includes("--posters")) await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,options){
        return original.call(this,type,type==="webgl2"?{...options,preserveDrawingBuffer:true}:options);
      };
    });
    await open(page);
    await page.waitForSelector(".object.live");
    const info=await page.evaluate(()=>{
      const canvas=document.querySelector(".object canvas");
      const gl=canvas?.getContext("webgl2");
      return [document.querySelector(".object").className,canvas?.width,canvas?.height,gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL),document.documentElement.scrollWidth];
    });
    console.log(device,info);
    await snap(page,"qa-output/revised-"+device);
    if(device==="desktop" && process.argv.includes("--social")) {
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.setViewportSize({width:1200,height:630});
      const style=await page.addStyleTag({content:`
        header,.figure-controls,.hero-foot,.drag-label,.actions {display:none}
        .hero {--size:554px;--base:0px;--head:0px}
        .hero-layout {min-height:630px}
        .hero h1 {font-size:112px}
        .eyebrow,.disciplines {font-size:19px}
        .role {font-size:30px}
      `});
      await page.waitForTimeout(600);
      await page.screenshot({path:"public/social.png"});
      await style.evaluate(el=>el.remove());
    }
    if(device==="desktop" && info[0].includes("live") && process.argv.includes("--posters")) {
      await page.setViewportSize({width:1780,height:1200});
      await page.emulateMedia({reducedMotion:"reduce"});
      for(let i=0;i<3;i++) {
        if(i) await page.getByLabel("Next sculpture").click();
        await page.waitForFunction(n=>document.querySelector(".object canvas").dataset.render?.startsWith(n+","),i);
        await page.waitForTimeout(400);
        const url=await page.evaluate(()=>new Promise(resolve=>{
          const canvas=document.querySelector(".object canvas");
          const grab=()=> {
            const ctx=document.createElement("canvas").getContext("2d");
            ctx.canvas.width=canvas.width;ctx.canvas.height=canvas.height;
            ctx.drawImage(canvas,0,0);
            if(ctx.getImageData(0,0,canvas.width,canvas.height).data.some(n=>n))resolve(ctx.canvas.toDataURL("image/webp",.96));
            else throw Error("Missing render");
          };
          requestAnimationFrame(grab);
        }));
        await writeFile("public/figure-"+i+".webp",Buffer.from(url.split(",")[1],"base64"));
      }
    }
    await page.close();
  }
}finally{await browser.close();}
if(errors.length)process.exitCode=1;
