// Run against the local static preview. No clock overrides or application test hooks.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { launch, pageFor, snap, url } from "./browser.mjs";

const dir = "qa-output/secret";
await mkdir(dir, { recursive: true });
const browser = await launch(), errors = [], results = [];
const phase = (page, name) => page.locator(`.form-panel[data-phase="${name}"]`);
const button = (page, name) => page.getByRole("button", { name, exact: true });

function monitor() {
  // The original and core can overlap. Count the single scene clear, not meshes.
  const clear = WebGL2RenderingContext.prototype.clear;
  const contexts = new WeakSet();
  window.stats = { frames: 0, contexts: 0, phases: [], input: {} };
  WebGL2RenderingContext.prototype.clear = function (...args) {
    if (!contexts.has(this)) { contexts.add(this); window.stats.contexts++; }
    window.stats.frames++;
    return clear.apply(this, args);
  };
  document.addEventListener("pointerdown", e => {
    if (e.target.matches(".object")) {
      window.stats.input = { id: e.pointerId, type: e.pointerType, start: e.timeStamp, moves: 0 };
    }
  });
  document.addEventListener("pointermove", e => {
    if (e.isTrusted && e.target.matches(".object") && e.target.hasPointerCapture(e.pointerId)) window.stats.input.moves++;
  });
  new MutationObserver(changes => {
    for (const c of changes) window.stats.phases.push([c.target.dataset.phase, performance.now()]);
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-phase"] });
}

async function openStage(device, path = "archive/", options = {}) {
  const page = await pageFor(browser, device, errors, {
    ...device === "desktop" && { viewport: { width: 1366, height: 768 } }, ...options
  });
  await page.addInitScript(monitor);
  await page.goto(url + path);
  await page.locator(".object.live").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  return page;
}

async function gesture(page, touch = false) {
  const box = await page.locator(".object").boundingBox();
  const cx = box.x + box.width/2, y = box.y + box.height/2, a = box.width*.37;
  const cdp = touch && await page.context().newCDPSession(page);
  const send = (type, dx = 0) => cdp.send("Input.dispatchTouchEvent", {
    type: "touch" + type, touchPoints: ["End","Cancel"].includes(type) ? [] : [{ x: cx + dx, y }]
  });
  return {
    async start() {
      if (touch) return send("Start");
      await page.mouse.move(cx, y);
      await page.mouse.down();
    },
    async move(duration, speed = touch ? 610 : 760) {
      const start = performance.now();
      while (performance.now() - start < duration) {
        await page.waitForTimeout(12);
        const elapsed = performance.now() - start;
        const dx = a - Math.abs((elapsed*speed/1000 + a) % (4*a) - 2*a);
        if (touch) await send("Move", dx);
        else await page.mouse.move(cx + dx, y);
      }
    },
    end: () => touch ? send("End") : page.mouse.up(),
    cancel: () => send("Cancel"),
  };
}

async function spinAll(device) {
  const touch = device === "mobile";
  const page = await openStage(device);
  const drag = await gesture(page, touch);
  const photo = name => snap(page, dir + "/" + device + "-" + name);
  try {
    await photo("before");
    // Screenshot encoding can itself interrupt the input stream on software GL.
    await drag.start(); await drag.move(7500); await drag.end();
    await photo("charging");
    await button(page,"Disable effects").click();
    const angle = await page.locator(".object").getAttribute("aria-valuenow");
    await drag.start(); await drag.move(720); await drag.end();
    assert.notEqual(await page.locator(".object").getAttribute("aria-valuenow"), angle);
    await phase(page,"disabled").waitFor();
    await button(page,"Enable effects").click();
    await phase(page,"idle").waitFor();
    for (const [index, name] of ["Flux Knot", "Infinity Loop", "Orbital Bloom"].entries()) {
      if (index) await button(page, "Next sculpture").click();
      await page.waitForFunction(i => document.querySelector(".object canvas").dataset.render.startsWith(i + ","), index);
      assert.ok((await page.locator(".object").getAttribute("aria-label")).startsWith(name));
      const before = await page.evaluate(() => { window.stats.phases = []; return [window.stats.frames, performance.now()]; });
      await drag.start();
      await drag.move(13800);
      await drag.end();
      const state = await page.evaluate(() => ({ ...window.stats, now: performance.now(), tier: document.querySelector(".object canvas").dataset.quality }));
      const starts = state.phases.filter(([p]) => p === "disintegrating");
      console.log(device, name, state.input, state.phases.map(([p,t]) => [p, Math.round(t - state.input.start)]));
      assert.equal(state.contexts, 1);
      assert.equal(state.input.type, touch ? "touch" : "mouse");
      assert.ok(state.input.moves > 60);
      assert.equal(starts.length, 1);
      const ms = Math.round(starts[0][1] - state.input.start);
      assert.ok(ms >= 9950 && ms < 13800);
      for (const p of ["charging", "anomaly", "unstable", "critical"]) assert.ok(state.phases.some(([phase]) => phase === p));
      await phase(page,"revealed").waitFor();
      assert.equal(await page.locator(".object canvas").count(), 1);
      assert.match(await page.locator(".figure-caption").textContent(), /Form 00.*The Unbound/);
      const fps = +((state.frames - before[0])*1000/(state.now - before[1])).toFixed(1);
      assert.ok(fps > 0);
      results.push({ device, name, ms, sceneFps: fps, quality: state.tier, moves: state.input.moves });
      if (!index) {
        await photo("revealed");
        await button(page, "Replay").click();
        await phase(page,"disintegrating").waitFor();
        await phase(page,"revealed").waitFor();
        await drag.start(); await drag.move(720); await drag.end();
        assert.equal(await page.evaluate(() => window.stats.phases.filter(([p]) => p === "revealed").length), 2);
      }
      await button(page, "Restore sculpture").click();
      await phase(page,"idle").waitFor();
      assert.ok((await page.locator(".object").getAttribute("aria-label")).startsWith(name));
    }
    console.log("PASS", device, "trusted spins of all forms, replay and restore");
  } finally { await page.close(); }
}

async function verifyControls() {
  const page = await openStage("desktop");
  const object = page.locator(".object");
  const drag = await gesture(page);
  const idle = () => phase(page, "idle").waitFor({timeout:3000});
  const charged = () => phase(page, "charging").waitFor({timeout:2000});
  const energy = () => page.locator(".hero-stage").evaluate(el => Number(el.style.getPropertyValue("--energy")));
  async function partial() {
    await drag.start(); await drag.move(850); await charged();
  }
  await object.click();
  await drag.start(); await page.waitForTimeout(10200); await drag.end();
  await drag.start(); await drag.move(1800,145); await drag.end();
  await object.focus();
  for (const key of ["ArrowRight", "ArrowDown", "Home", "End"]) await page.keyboard.press(key);
  assert.equal(await energy(), 0);
  assert.deepEqual(await page.evaluate(() => window.stats.phases), []);
  await partial(); await drag.end();
  await page.waitForTimeout(100);
  const held = await energy();
  await page.waitForTimeout(200);
  assert.equal(await energy(), held);
  await page.waitForTimeout(440);
  assert.ok(await energy() < held);
  await idle();
  await partial();
  await object.evaluate(el => el.releasePointerCapture(window.stats.input.id));
  await page.mouse.move(300, 280); await drag.end();
  assert.equal(await phase(page,"idle").count(), 1);
  await partial(); await drag.end();
  await button(page,"Next sculpture").click();
  assert.equal(await phase(page,"idle").count(), 1);
  await partial(); await drag.end();
  await page.mouse.wheel(0, 1200);
  await page.waitForFunction(() => scrollY > 800);
  await idle();
  await page.evaluate(() => scrollTo(0,0));
  await page.waitForTimeout(400);
  console.log("PASS stationary hold, slow drags, clicks, keys, decay, lost capture, shape and scroll");

  async function lose() {
    await page.evaluate(() => {
      window.ext = document.querySelector(".object canvas").getContext("webgl2").getExtension("WEBGL_lose_context");
      window.ext.loseContext();
    });
    await page.locator(".object:not(.live) .still").waitFor();
    assert.equal(await page.locator(".form-panel").count(), 0);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.ext.restoreContext());
    await page.locator(".object.live").waitFor();
    await idle();
  }
  await partial(); await drag.end();
  await lose();
  await object.focus(); await page.keyboard.press("Tab"); await page.keyboard.press("Enter");
  await phase(page,"revealed").waitFor();
  await lose();
  await partial(); await drag.end();
  await page.locator(".archive-header .chip").click();
  await page.waitForURL(url+"#lab");
  await page.goBack(); await idle();
  await page.close();
  console.log("PASS context loss during charge and after reveal, recovery and archive round trip");

  const mobile = await openStage("mobile","archive/",{reducedMotion:"reduce"});
  const touch = await gesture(mobile,true);
  await touch.start(); await touch.move(1000);
  assert.equal(await phase(mobile,"charging").count(), 1);
  await touch.cancel();
  assert.equal(await phase(mobile,"idle").count(), 1);
  const slider = mobile.locator(".object");
  await slider.focus(); await mobile.keyboard.press("Tab");
  assert.ok(await button(mobile,"Reveal hidden form").evaluate(el => el.matches(":focus-visible") && el.offsetWidth > 80));
  await mobile.keyboard.press("Enter");
  await phase(mobile,"revealed").waitFor();
  await mobile.waitForTimeout(350);
  const frames = await mobile.evaluate(() => window.stats.frames);
  await mobile.waitForTimeout(500);
  assert.equal(await mobile.evaluate(() => window.stats.frames), frames);
  for (const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1024,768],[1440,900]]) {
    await mobile.setViewportSize({width,height});
    await mobile.waitForTimeout(250);
    const layout = await mobile.evaluate(() => {
      const rect = s => document.querySelector(s).getBoundingClientRect();
      const actions = rect(".form-actions"), note = rect(".form-note"), controls = rect(".figure-controls");
      return document.documentElement.scrollWidth <= innerWidth && (note.top >= rect(".actions").bottom - 1 || note.left > rect(".actions").right)
        && actions.left >= 0 && actions.right <= innerWidth && actions.bottom <= controls.top + 1
        && rect(".figure-caption").right < rect(".figure-controls button").left;
    });
    assert.ok(layout, width+"px archive controls must fit");
  }
  await mobile.keyboard.press("Enter");
  await phase(mobile,"idle").waitFor();
  await mobile.keyboard.press("Tab");
  assert.equal(await mobile.evaluate(() => document.activeElement.textContent), "Disable effects");
  await mobile.keyboard.press("Enter");
  assert.equal(await mobile.evaluate(() => document.activeElement.textContent), "Enable effects");
  await mobile.keyboard.press("Enter");
  assert.equal(await mobile.evaluate(() => document.activeElement.textContent), "Disable effects");
  await mobile.close();
  console.log("PASS touch cancellation, keyboard reveal, frozen reduced motion, six archive layouts and restore");

  for (const device of ["desktop","mobile"]) {
    const home = await openStage(device,"",{reducedMotion:"reduce"});
    await snap(home,dir + "/home-after-" + device);
    const input = await gesture(home,device==="mobile");
    await input.start(); await input.move(11000); await input.end();
    assert.equal(await home.locator(".form-panel").count(), 0);
    assert.equal(await home.locator(".hero-stage").evaluate(el => el.style.getPropertyValue("--energy")), "");
    assert.match(await home.locator(".figure-caption").textContent(), /Flux Knot/);
    await home.close();
  }
  const fallback = await pageFor(browser,"desktop",errors);
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(...args) {
      return args[0] === "webgl2" ? null : get.apply(this,args);
    };
  });
  await fallback.goto(url+"archive/");
  await fallback.locator(".object canvas").waitFor({state:"attached"});
  await button(fallback,"Next sculpture").click();
  await fallback.locator(".still").evaluate(el => el.decode());
  assert.equal(await fallback.locator(".object.live,.form-panel").count(), 0);
  await fallback.close();
  const broken = await openStage("desktop");
  const pointer = await gesture(broken);
  await pointer.start(); await pointer.move(650); await pointer.end();
  assert.equal(await phase(broken, "charging").count(), 1);
  await broken.evaluate(() => {
    const gl = document.querySelector(".object canvas").getContext("webgl2");
    gl.drawElements = () => { throw new Error("Intentional renderer fault"); };
  });
  await broken.locator(".object:not(.live) .still").waitFor();
  await broken.locator(".form-panel").waitFor({state:"detached"});
  await button(broken,"Next sculpture").click();
  assert.match(await broken.locator(".still").getAttribute("src"), /figure-1/);
  await broken.close();
  console.log("PASS sustained homepage rotation without secret, static fallback and simulated renderer error");
}

try {
  if (!process.argv.includes("--controls")) for (const device of ["desktop","mobile"]) await spinAll(device);
  if (!process.argv.includes("--spins")) await verifyControls();
  assert.deepEqual(errors, []);
} finally {
  console.table(results);
  if (results.length) await writeFile(dir + "/spins.json", JSON.stringify({results,errors}, null, 2));
  await browser.close();
}
