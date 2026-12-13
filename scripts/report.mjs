import { readFile,writeFile } from "node:fs/promises";
const read=async name=>JSON.parse(await readFile("qa-output/"+name+".json","utf8"));
const dev=await read("development/results"),prod=await read("production/results");
const scroll=await read("production/scroll"),baseline=await read("development/scroll");
const extras=await read("production/accessibility");
const interactions=await read("production/interactions");
const rows=(name,data)=>["desktop","mobile"].map((key,i)=>{
  const m=data[key];
  return `<tr><td>${name}</td><td>${i?"390 × 844":"1920 × 1080"}</td><td>${m.sceneFps}</td><td>${m.p95ms} ms</td><td>${m.slowFrames}</td><td>${m.frames} / ${m.seconds.toFixed(2)} s</td></tr>`;
}).join("");
const shots=[["hero","Opening sculpture"],["bands","Velocity marquee"],["manifesto","Manifesto"],["showcase","Selected works"],["last","End of track"],["drawer","Artwork drawer"],["wire","Wireframe"],["lab","Motion lab"],["synth","Live spectrum"],["guestbook","Guestbook"],["footer","Archive feed"]];
const figure=(url,name)=>`<a href="${url}.png"><img loading="lazy" alt="${name}" src="${url}.png"></a>`;
const cases=prod.scenarios.filter(item=>dev.scenarios.includes(item));
if(cases.length!==18 || extras.checks.length!==3 || interactions.checks.length!==6 ||
  [dev,prod,extras,interactions].some(s=>s.errors.length) || scroll.end<scroll.max*.98)
  throw Error("Verification data missing or unsuccessful");
const html=`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kinetic Archive — Verification</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:64px 5vw;max-width:1400px;background:#090a0d;color:#ebedf1;font:16px/1.6 system-ui,sans-serif}
h1,h2,h3{line-height:1.1;letter-spacing:-.045em}h1{font-size:clamp(46px,6vw,100px);margin:.4em 0}h2{font-size:clamp(30px,4vw,56px);margin:1.5em 0 .5em}
h3{margin-top:36px;font-size:23px}p,ul{color:#b9bdc7;max-width:85ch}strong{color:white}a,small,b{color:#00f0ff}small{font:14px monospace;letter-spacing:.1em}a{overflow-wrap:anywhere}
table{width:100%;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums}td,th{padding:14px;border-bottom:1px solid #30343a}th{color:#9dabb4;font-size:13px}section{overflow-x:auto}
.shots{display:grid;gap:14px;grid-template-columns:3.85fr 1fr;align-items:start}img{display:block;width:100%;border:1px solid #25282f;border-radius:6px}
.detail{display:grid;grid-template-columns:1fr 1fr;gap:14px}li{margin-bottom:.35em}
@media(max-width:620px){.shots,.detail{grid-template-columns:1fr}.shots a:last-child{max-width:300px;margin:auto}}
</style>
<small>VOL. 01 &nbsp; / &nbsp; BROWSER VERIFICATION</small><h1>KINETIC <b>//</b> ARCHIVE</h1>
<p>Next.js 15.5.29 • React 19 • Windows • Headless Chrome via Playwright • localhost:3000</p>
<p><strong>${cases.length} common scenario groups passed in development and production.</strong> Development recorded ${dev.errors.length} errors. Production recorded ${prod.errors.length}. The page uses one WebGL2 context. The separate context-loss test deliberately suspends and restores it.</p>
<h2>Performance</h2>
<p>${prod.desktop.renderer}. Both hero samples use DPR 1. The narrow viewport emulates touch on the same GPU. A real handset may behave differently. The test observes the browser frame callbacks and indexed geometry draws over four seconds. Intervals exceeding 25 ms are counted separately.</p>
<section><table><thead><tr><th>Build</th><th>Viewport</th><th>Hero FPS</th><th>Frame p95</th><th>Over 25 ms</th><th>Frames / time</th></tr></thead><tbody>${rows("Development",dev)}${rows("Production",prod)}</tbody></table></section>
<p><strong>Continuous desktop wheel scroll, production</strong> averaged ${scroll.fps} FPS over ${scroll.seconds.toFixed(2)} s. Frame p95 was ${scroll.p95ms} ms. ${scroll.over25ms} of ${scroll.frames} intervals took over 25 ms. The longest was ${scroll.longestMs} ms. The test reached ${scroll.end} of ${scroll.max} px. The production scroll test measures page callbacks across 170 wheel inputs and the final settling period. A locked 60 FPS throughout scrolling is unverified.</p>
<p>Development scroll average was ${baseline.fps} FPS. These are local observations. The browser does not verify physical display presentation, audio output, mobile hardware, Safari or Firefox.</p>
<p><a href="development/results.json">Development data</a> · <a href="production/results.json">Production data</a> · <a href="production/scroll.json">Scroll profile</a> · <a href="production/accessibility.json">Extra checks</a> · <a href="production/interactions.json">Interaction checks</a></p>
<p>Earlier development scroll samples averaged 54.11 FPS with another task running and 54.75 FPS in isolation. Profiling a production build then exposed a recurring GPU delay as the guestbook came into view. Rendering the form with native text-field decoration disabled removed the long task in the targeted comparison. The message field now sizes to its content in supporting browsers. Detailed numbers above come from full runs with the form visible.</p>
<h2>Implementation</h2>
<p>The GSAP ticker advances Lenis, manual Fiber frames, hover effects, spectrum and telemetry. ScrollTrigger owns desktop pinning. Framer Motion handles independent UI changes. Native touch scrolling and reduced motion bypass pinning. The gallery borrows the renderer when the sculpture is offscreen. A three-tier controller scales DPR, refraction and shader work using measured frame cadence.</p>
<p>Local fonts, Canvas2D prints and renders of the procedural 3D meshes keep the experience independent of media services. The guestbook and bookmark counts use Prisma with SQLite, Zod validation and process-local write limits. A writable single-server installation is assumed. There was no public deployment.</p>
<h2>Verified interactions</h2><ul>${[...cases,...extras.checks,...interactions.checks].map(label=>"<li>"+label+"</li>").join("")}</ul>
<p>Strict TypeScript, input validation, body limits, the limiter and adaptive tier transitions were also tested. The quality-controller unit test uses synthetic timing inputs, separate from all browser measurements.</p>
<h2>Visual review</h2>
<p>Open any capture at its original size. The initial inspection found tight headline spacing and a cropped slash. Follow-up checks caught a displaced gallery, a dim mobile manifesto, a blank drawer frame and a stalled spectrum. The captures below show the revised production pages.</p>
${shots.map(([id,label])=>`<h3>${label}</h3><div class="shots">${figure("production/desktop-"+id,label)}${figure("production/mobile-"+id,label+" mobile")}</div>`).join("")}
<h3>Additional sculptures</h3><div class="detail">${figure("production/desktop-figure-1","Infinity Loop")}${figure("production/desktop-figure-2","Orbital Bloom")}</div>
<h3>Simulated context loss and restoration</h3><div class="detail">${figure("production/desktop-lost","Local poster")}${figure("production/desktop-restored","Live renderer")}</div>
<h3>WebGL disabled and reduced motion enabled</h3>${figure("production/fallback","Reduced motion fallback")}
<h3>Initial inspection</h3><p>The following screenshots are from development before the fixes.</p><div class="shots">${figure("first-desktop","Early hero")}${figure("first-mobile","Early mobile hero")}</div></html>`;
await writeFile("qa-output/report.html",html);
