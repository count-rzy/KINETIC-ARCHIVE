import ts from "typescript";
import {readFile, writeFile} from "node:fs/promises";
import {launch} from "./browser.mjs";

// Bake our canvas programs with the browser's 2D rasterizer, before a visitor scrolls.
const source=await readFile("components/art.ts","utf8");
const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.ESNext}}).outputText;
const browser=await launch();
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:js.replace("export function paint","window.paint = function paint")});
  for(let id=1;id<=6;id++){
    const uri=await page.evaluate(i=>{
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=960;
      window.paint(canvas,i,false);
      return canvas.toDataURL("image/webp",.95);
    },id);
    await writeFile("public/print-"+id+".webp",Buffer.from(uri.split(",")[1],"base64"));
  }
}finally{await browser.close();}
