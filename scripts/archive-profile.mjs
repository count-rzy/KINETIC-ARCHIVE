// Reproducible local samples, without screenshots or a frame-rate threshold.
// Count rendered scenes separately from browser refresh callbacks.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch, pageFor, url } from "./browser.mjs";

const dir = "qa-output/second-act";
await mkdir(dir, { recursive: true });
const browser = await launch(), errors = [], reports = [];
try {
  for (const device of ["desktop", "mobile"]) {
    const page = await pageFor(browser, device, errors,
      device === "desktop" ? { viewport: { width: 1440, height: 900 } } : {});
    await page.addInitScript(() => {
      window.draws = 0;
      const clear = WebGL2RenderingContext.prototype.clear;
      WebGL2RenderingContext.prototype.clear = function (...args) {
        window.draws++;
        return clear.apply(this, args);
      };
      window.weaves = 0;
      const fill = CanvasRenderingContext2D.prototype.fill;
      CanvasRenderingContext2D.prototype.fill = function (...args) {
        if (this.canvas.classList.contains("pad")) window.weaves++;
        return fill.apply(this, args);
      };
    });
    await page.goto(url + "archive/");
    await page.locator(".object.live").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const report = await page.evaluate(async () => {
      const canvas = document.querySelector(".object canvas");
      const gl = canvas.getContext("webgl2");
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unavailable";
      const sample = (ms, animate) => new Promise(resolve => {
        const times = [], start = performance.now(), clears = window.draws, weaves = window.weaves;
        let previous = start;
        const tick = () => {
          const now = performance.now(), elapsed = now - start;
          times.push(now - previous);
          previous = now;
          animate?.(Math.min(1, elapsed / ms));
          if (elapsed < ms) return requestAnimationFrame(tick);
          times.sort((a, b) => a - b);
          const rate = frames => +(1000 * frames / elapsed).toFixed(1);
          resolve({
            ms: Math.round(elapsed), callbacks: times.length, rafHz: rate(times.length),
            webglClearsHz: rate(window.draws - clears), fieldDrawsHz: rate(window.weaves - weaves),
            p95ms: +times[Math.floor(times.length * .95)].toFixed(1),
            worstMs: +times.at(-1).toFixed(1), over25ms: times.filter(t => t > 25).length
          });
        };
        requestAnimationFrame(tick);
      });
      const hero = await sample(3000);
      const end = document.querySelector("#lab").getBoundingClientRect().top + scrollY;
      const scroll = await sample(7500, t => scrollTo(0, t * end));
      window.measureLab = () => sample(3500);
      return { renderer, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, hero, scroll };
    });
    await page.getByRole("button", { name: "Ambient sound" }).click();
    await page.locator(".sound[aria-pressed=true]").waitFor();
    await page.waitForTimeout(1200);
    const synth = await page.evaluate(() => window.measureLab());
    assert.ok(report.hero.webglClearsHz > 0 && synth.fieldDrawsHz > 0 && !synth.webglClearsHz);
    await page.getByRole("button", { name: "Ambient sound" }).click();
    await page.close();
    const result = { browser: browser.version(), device, ...report, synth };
    reports.push(result);
    console.log(result);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await writeFile(dir + "/archive-profile.json", JSON.stringify({ reports, errors }, null, 2));
}
