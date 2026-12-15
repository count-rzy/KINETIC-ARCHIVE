import { chromium } from "playwright";
import { existsSync } from "node:fs";
import { join } from "node:path";
const installed = suffix => [process.env.LOCALAPPDATA,process.env.ProgramFiles,process.env["ProgramFiles(x86)"]]
  .some(p => p && existsSync(join(p,suffix)));
const channel = process.env.QA_BROWSER || (installed("Google/Chrome/Application/chrome.exe") ? "chrome" :
  installed("Microsoft/Edge/Application/msedge.exe") ? "msedge" : existsSync(chromium.executablePath()) ? "chromium" : "chrome");
export const launch = () => chromium.launch({channel, headless:true,
  args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
export const url = (process.env.QA_URL || "http://127.0.0.1:4173/KINETIC-ARCHIVE/").replace(/\/?$/, "/");
export const sizes = {desktop:{width:1920,height:1080}, mobile:{width:390,height:844}};
export async function pageFor(browser,device,errors,options={}){
  const page=await browser.newPage({viewport:sizes[device],hasTouch:device==="mobile",isMobile:device==="mobile",...options});
  const base = new URL(url);
  page.on("response", response=>{
    const path = new URL(response.url());
    if (path.origin === base.origin && (!path.pathname.startsWith(base.pathname) || response.status() >= 400)) {
      errors.push(response.status() + " " + path.pathname);
    }
  });
  page.on("pageerror",e=>{console.error(e);errors.push(e.message)});
  page.on("console",m=>{
    if(m.type()==="error" || /webgl|warning/i.test(m.text())) console.log(m.type(),m.text().slice(0,2500));
    if(m.type()==="error" || /GL_INVALID|THREE.WebGLProgram|WebGL: INVALID_|GL_OUT_OF_MEMORY|GL_FRAMEBUFFER_INCOMPLETE/i.test(m.text()))errors.push(m.text());
  });
  page.setDefaultTimeout(15000);
  return page;
}
export async function open(page) {
  await page.goto(url,{waitUntil:"domcontentloaded", timeout:160000});
  await page.locator("h1").waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(950);
}
export async function snap(page,path) {
  await page.screenshot({path:path+".png",timeout:35000,animations:"allow"});
}
