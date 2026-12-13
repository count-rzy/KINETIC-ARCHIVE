import { chromium } from "playwright";
export const launch = () => chromium.launch({channel:"chrome", headless:true,
  args:["--enable-unsafe-swiftshader","--disable-background-timer-throttling"]});
export const url = process.env.QA_URL || "http://localhost:3000";
export const sizes = {desktop:{width:1920,height:1080}, mobile:{width:390,height:844}};
export async function pageFor(browser,device,errors,options={}){
  const page=await browser.newPage({viewport:sizes[device],hasTouch:device==="mobile",isMobile:device==="mobile",...options});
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
  await page.waitForSelector(".entered",{timeout:60000});
  await page.waitForTimeout(1550);
}
export async function snap(page,path) {
  await page.screenshot({path:path+".png",timeout:35000,animations:"allow"});
}
