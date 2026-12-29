import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = async key => JSON.parse(await readFile("qa-output/production/" + key + ".json", "utf8"));
const [results,scroll,accessibility,interactions] = await Promise.all(
  ["results","scroll","accessibility","interactions"].map(read)
);
const checks = [...results.scenarios, ...accessibility.checks, ...interactions.checks];
assert.deepEqual([...results.errors, ...accessibility.errors, ...interactions.errors], []);
const escape = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const image = (device,name) => '<img loading="lazy" alt="'+device+' '+name+'" src="production/'+device+'-'+name+'.png">';
const sections = ["hero","about","work","detail","last","future-me-detail","ventum-detail","dead-signal-detail","craft","lab","contact","archive","prints","wireframe","experiments","synth","footer"];
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>RZY Portfolio · Browser review</title>
<style>
body{background:#050811;color:#f2f5fc;font:16px/1.55 system-ui;margin:auto;max-width:1100px;padding:5vw}
h1{font-size:clamp(36px,5vw,80px);letter-spacing:-.05em;margin-bottom:12px}
h2{margin-top:50px;text-transform:capitalize}a{color:#76baff}li{margin-block:6px}
.shots{display:grid;grid-template-columns:4.9fr 1fr;gap:12px;align-items:start}
img{width:100%;border-radius:6px}table{border-collapse:collapse}th,td{padding:8px 20px 8px 0;text-align:left;border-bottom:1px solid #31435c}
</style>
<body>
<section><h1>RZY / Browser review</h1>
<p>Local build at ${escape(results.url)} · ${escape(results.desktop.renderer)}</p>
<table><tr><th>Viewport</th><th>Time sampled</th><th>WebGL contexts</th><th>Scene frames/s</th><th>Frame interval p95</th></tr>
${["desktop","mobile"].map(d=>{const m=results[d];return "<tr><td>"+d+"</td><td>"+m.seconds.toFixed(1)+" s</td><td>"+m.contexts+"</td><td>"+m.sceneFps+"</td><td>"+m.p95ms+" ms</td></tr>";}).join("")}
</table>
<p>Desktop scroll sample · ${scroll.frames} frames over ${scroll.seconds.toFixed(1)} s, ${scroll.fps} frames/s and ${scroll.p95ms} ms at p95. Mobile uses browser emulation on the same machine.</p>
<p><a href="production/results.json">Scene data</a> · <a href="production/scroll.json">Scroll data</a> · <a href="production/accessibility.json">Accessibility</a> · <a href="production/interactions.json">Archive</a></p>
<details><summary>${checks.length} checks</summary><ul>${checks.map(item=>"<li>"+escape(item)+"</li>").join("")}</ul></details></section>
${sections.map(name=>"<h2>"+name+"</h2><div class=shots>"+image("desktop",name)+image("mobile",name)+"</div>").join("")}
</body></html>`;
await writeFile("qa-output/report.html", html);
