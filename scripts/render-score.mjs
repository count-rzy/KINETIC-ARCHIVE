// Render the exact Web Audio graph in Chromium. No microphone or system
// audio capture. All WAVs and the listening page stay in ignored qa-output.
import { build } from "esbuild";
import { launch } from "./browser.mjs";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const root=fileURLToPath(new URL("../",import.meta.url));
const dir="qa-output/sound", rate=44100;
await mkdir(dir,{recursive:true});
const {outputFiles}=await build({
  stdin:{contents:'export {createMix} from "./components/Sound"; export {createFractureSound} from "./components/FractureSound"; export {REVEAL_MS} from "./lib/charge"',resolveDir:root},
  bundle:true,platform:"browser",globalName:"KineticAudio",format:"iife",write:false,tsconfig:root+"tsconfig.json",
});
function wav(bytes) {
  const header=Buffer.alloc(44);
  header.write("RIFF"); header.writeUInt32LE(bytes.length+36,4);
  header.write("WAVEfmt ",8); header.writeUInt32LE(16,16);
  header.writeUInt16LE(1,20); header.writeUInt16LE(2,22); header.writeUInt32LE(rate,24);
  header.writeUInt32LE(rate*4,28); header.writeUInt16LE(4,32); header.writeUInt16LE(16,34);
  header.write("data",36); header.writeUInt32LE(bytes.length,40);
  return Buffer.concat([header,bytes]);
}

async function render({rate,mode}) {
  const duration=16, onset=11;
  const context=new OfflineAudioContext(2,rate*duration,rate);
  const solo=mode==="solo" || mode==="skip" || mode==="restore";
  let score, mix;
  if (solo) {
    const master=context.createGain();master.gain.value=.67;master.connect(context.destination);
    score=KineticAudio.createFractureSound(context,master,context.createGain());
  } else {
    mix=KineticAudio.createMix(context);mix.enable();score=mix.score;
  }
  const steps=[];
  if(mode!=="ambient"){
    for(let i=1;i<200;i++) steps.push([1+i*.05,{phase:"charging",fraction:i/200}]);
    for(let i=0;i<64;i++) steps.push([onset+i*.05,{phase:"disintegrating",fraction:1,reveal:50*i/KineticAudio.REVEAL_MS}]);
    steps.push([onset+3.2,{phase:"revealed",fraction:1,reveal:1}]);
  }
  const events = steps.map(([at,state])=>context.suspend(at).then(()=>{
    if (at>=11.95 && mode==="skip") score.update({phase:"revealed",reveal:1,skipped:true},false);
    else if (at>=11.95 && mode==="mute") { if (at<12) mix.mute(); }
    else score.update(state,false);
    return context.resume();
  }));
  if (mode==="restore") events.push(context.suspend(14.25).then(()=>{
    score.update({phase:"idle",fraction:0,reveal:0},false);
    return context.resume();
  }));
  const rendered=await context.startRendering();
  await Promise.all(events);
  const left=rendered.getChannelData(0),right=rendered.getChannelData(1);
  const pcm=new DataView(new ArrayBuffer(left.length*4));
  let max=0, index=0, clipped=0, total=0, side=0, after=0;
  const bins=new Float64Array(duration*20);
  const stereo=new Float64Array(bins.length), balance=new Float64Array(bins.length);
  for (let i=0;i<left.length;i++) {
    const l=left[i],r=right[i],p=Math.max(Math.abs(l),Math.abs(r));
    if (p>max) {max=p;index=i;}
    if (!Number.isFinite(p) || p>=1) clipped++;
    total+=(l*l+r*r)/2;
    side+=(l-r)**2;
    const bin=Math.floor(i*20/rate);
    bins[bin]+=(l*l+r*r)/2;
    stereo[bin]+=(l-r)**2;
    balance[bin]+=l*l-r*r;
    if (i>=rate*(mode==="restore"?14.34:12.04)) after=Math.max(after,p);
    pcm.setInt16(i*4,Math.round(l*32767),true);
    pcm.setInt16(i*4+2,Math.round(r*32767),true);
  }
  const bytes=new Uint8Array(pcm.buffer);
  let binary="";
  for(let i=0;i<bytes.length;i+=24576) binary+=String.fromCharCode(...bytes.subarray(i,i+24576));
  if (mix) mix.dispose(); else score.dispose();
  // A full-program average includes silence and the centre-panned strike.
  // Inspect the moving voices and verify that different shards favour each ear.
  const sideRms=(a,b)=>Math.sqrt(stereo.slice(a,b).reduce((sum,x)=>sum+x,0)*20/(rate*(b-a)));
  const shards=balance.slice(244,255);
  return {base64:btoa(binary),peak:max,peakDb:20*Math.log10(max),peakAt:index/rate,clipped,
    risingSide:sideRms(100,220), shardSide:sideRms(244,255),
    shardRms:Math.sqrt(bins.slice(244,255).reduce((sum,x)=>sum+x,0)*20/(rate*11)),
    panLeft:Math.max(...shards)*20/rate, panRight:-Math.min(...shards)*20/rate,
    rms:Math.sqrt(total/left.length),side:Math.sqrt(side/left.length),after,
    bins:Array.from(bins,sum=>Math.sqrt(sum*20/rate))};
}

const browser=await launch(), results={};
try {
  const page=await browser.newPage();
  await page.addScriptTag({content:outputFiles[0].text});
  for(const mode of ["ambient","mix","solo","mute","skip","restore"]){
    const {base64,bins,...stats}=await page.evaluate(render,{mode,rate});
    console.log(mode,stats);
    assert.equal(stats.clipped,0);
    assert.ok(stats.peak>.1 && stats.peak<.92);
    if (["mute","skip","restore"].includes(mode)) assert.ok(stats.after<.0001);
    if (mode==="ambient") assert.equal(stats.side,0);
    if (mode==="solo"){
      assert.ok(stats.risingSide>.01 && stats.side/stats.rms>.3);
      assert.ok(stats.shardSide/stats.shardRms>.35,"Shard stereo separation relative to shard level");
      assert.ok(stats.panLeft>.00001 && stats.panRight>.00001);
      assert.ok(stats.peakAt>=11.67 && stats.peakAt<11.87);
      assert.ok(bins[190]>bins[40] && bins[310]<.001);
      for(const [a,b] of [[220,234],[234,244],[244,255],[255,269],[269,284]]) {
        assert.ok(Math.max(...bins.slice(a,b))>.01, "Missing cue at "+a/20);
      }
    }
    results[mode]={...stats,bins};
    const data=Buffer.from(base64,"base64");
    await writeFile(dir+"/"+mode+".wav",wav(data));
    if(mode==="solo") {
      for(const [n,a,b] of [["charge",1,11],["quake",11,11.7],["impact",11.7,12.2],
        ["shards",12.2,12.75],["collapse",12.75,13.45],["unbound",13.45,16]]){
        const excerpt=Buffer.from(data.subarray(Math.round(a*rate)*4,Math.round(b*rate)*4));
        // A short edge fade avoids cutting the waveform at a nonzero sample.
        for(let i=0;i<128;i++)for(const offset of [4*i,excerpt.length-4*(i+1)])for(const ch of [0,2])
          excerpt.writeInt16LE(Math.round(excerpt.readInt16LE(offset+ch)*i/128),offset+ch);
        await writeFile(dir+"/"+n+".wav",wav(excerpt));
      }
    }
  }
  await writeFile(dir+"/levels.json",JSON.stringify(results,null,2));
  const labels={mix:"Полный микс",ambient:"Только фон",solo:"Все эффекты без фона",charge:"Накопление энергии",quake:"Землетрясение",
    impact:"Удар",shards:"Разлёт металла",collapse:"Схлопывание",unbound:"The Unbound",mute:"Отключение всего звука",skip:"Пропуск эффектов",restore:"Возврат исходной скульптуры"};
  await writeFile(dir+"/index.html",`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>KINETIC / Sound review</title><style>body{margin:auto;max-width:950px;background:#050811;color:#edf4ff;padding:5vw;font:16px/1.6 system-ui;color-scheme:dark}h1{font-size:clamp(36px,6vw,76px);line-height:1;letter-spacing:-.06em}small,a{color:#77caff}label{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;border-block-start:1px solid #21334c;padding:14px 0}audio{width:min(100%,430px);height:40px}p{color:#b6c8e1}</style>
    <small>RZY / SOUND STUDY 03</small><h1>The Fracture</h1><p>Оригинальный синтез Web Audio · стерео 44,1 кГц. В полном миксе заряд начинается на 1-й секунде, землетрясение на 11-й. Сравните фон и эффекты при одинаковой громкости.</p>
    ${Object.entries(labels).map(([name,label])=>'<label>'+label+'<audio controls preload="metadata" src="'+name+'.wav"></audio></label>').join("")}
    <p>Пик полного микса ${results.mix.peakDb.toFixed(2)} dBFS · <a href="levels.json">Замеры</a></p>
    <script>document.addEventListener("play",event=>{for(const player of document.querySelectorAll("audio"))if(player!==event.target)player.pause()},true)</script></html>`);
} finally {await browser.close()}
