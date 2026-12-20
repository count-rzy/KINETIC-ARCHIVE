// Run against the static preview with node scripts/second-act.mjs.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { launch, pageFor, snap, url } from "./browser.mjs";

const dir = "qa-output/second-act", archive = url + "archive/";
await mkdir(dir, { recursive: true });
const browser = await launch(), errors = [];

// Compare the rendered image, independently of the control's announced value.
async function pixels(page, selector, before) {
  const sample = await page.waitForFunction(({ selector, before }) => {
    const source = document.querySelector(selector);
    if (!source?.width || !source.clientWidth) return false;
    if (source.closest(".artwork") && source.width !== 960) return false;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 48;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(source, 0, 0, 48, 48);
    const rgb = Array.from(ctx.getImageData(0, 0, 48, 48).data).filter((_, i) => i % 4 !== 3);
    if (!rgb.some(n => n > 45)) return false;
    if (before && !rgb.some((n, i) => Math.abs(n - before[i]) > 8)) return false;
    return rgb;
  }, { selector, before });
  const data = await sample.jsonValue();
  await sample.dispose();
  return data;
}

async function drag(page, mobile) {
  const art = page.locator("#plate-3 .artwork");
  await art.scrollIntoViewIfNeeded();
  const box = await art.boundingBox();
  const x = box.x + box.width * .25, y = box.y + box.height / 2;
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, dx) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y }]
    });
    await send("touchStart", 0);
    for (let i = 1; i <= 8; i++) await send("touchMove", box.width * i / 16);
    await send("touchEnd");
    await cdp.detach();
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + box.width / 2, y, { steps: 8 });
    await page.mouse.up();
    await page.mouse.move(2, 2);
  }
  await page.waitForFunction(() => Number(document.querySelector("#plate-3 [role=slider]").getAttribute("aria-valuenow")) !== 0);
  assert.equal(await page.locator("dialog").count(), 0, "A drag must not open details");
  const inspect = page.locator("#plate-3").getByRole("button", { name: /inspect/i });
  if (mobile) await inspect.tap();
  else await inspect.click();
  await page.locator("dialog").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  assert.ok(await inspect.evaluate(el => document.activeElement === el));
}

async function verticalPan(page) {
  const cdp = await page.context().newCDPSession(page);
  const slider = page.locator("#plate-3 [role=slider]");
  const before = await page.evaluate(() => scrollY);
  const box = await slider.boundingBox();
  const send = dy => cdp.send("Input.dispatchTouchEvent", {
    type: dy ? "touchMove" : "touchStart",
    touchPoints: [{ x: box.x + 25 + dy * .08, y: box.y + 28 - dy }]
  });
  await send(0);
  for (let dy = 12; dy <= 144; dy += 12) await send(dy);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
  await page.waitForFunction(y => scrollY > y + 30, before);
  assert.equal(await slider.getAttribute("aria-valuenow"), "0", "Scrolling over a scale must not edit it");
}

async function visit(device) {
  const mobile = device === "mobile";
  const page = await pageFor(browser, device, errors, mobile ?
    { reducedMotion: "reduce" } : { viewport: { width: 1440, height: 900 } });
  const shot = name => snap(page, dir + "/" + device + "-" + name);
  if (mobile) await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl") ? null : get.call(this, kind, ...args);
    };
  });
  await page.goto(archive + (mobile ? "#plate-3" : ""));
  await page.evaluate(() => document.fonts.ready);
  if (!mobile) {
    await page.locator(".object.live").waitFor();
    await shot("entry");
    await page.locator("a[href='#prints']").click();
    await page.waitForFunction(() => Math.abs(document.querySelector("#prints").getBoundingClientRect().top) < 5);
    const link = page.locator("#plate-index a[href='#plate-3']");
    await link.scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => scrollY);
    await link.click();
    await page.waitForURL(archive + "#plate-3");
    await page.locator("#plate-index a[href='#plate-3'][aria-current=location]").waitFor();
    await page.goBack();
    await page.waitForURL(archive + "#prints");
    await page.waitForFunction(y => Math.abs(scrollY - y) < 5, before);
    await page.goForward();
    await page.waitForURL(archive + "#plate-3");
  }
  await page.locator("#plate-index a[href='#plate-3'][aria-current=location]").waitFor({ state: "attached" });
  await page.waitForFunction(() => {
    const r = document.querySelector("#plate-3 .artwork").getBoundingClientRect();
    return r.top + r.height / 2 > document.querySelector("header").offsetHeight && r.top + r.height / 2 < innerHeight;
  });
  assert.equal(await page.locator(".pin-spacer, html.lenis").count(), 0);
  await drag(page, mobile);
  let unedited;
  if (mobile) {
    await page.locator("#plate-3 [role=slider]").press("0");
    await verticalPan(page);
    await page.locator("#lab .pad").scrollIntoViewIfNeeded();
    unedited = await pixels(page, "#lab .pad");
    await page.goto(archive + "#archive");
    await page.locator(".object canvas").waitFor({ state: "attached" });
    await page.locator(".still").evaluate(el => el.decode());
    assert.equal(await page.locator(".object.live, .form-panel").count(), 0);
    await shot("fallback");
    const toggle = page.getByRole("button", { name: "Print index" });
    await toggle.tap();
    await page.keyboard.press("Escape");
    assert.ok(await toggle.evaluate(el => el === document.activeElement && el.getAttribute("aria-expanded") === "false"));
    await toggle.tap();
    await page.locator("#plate-index a[href='#plate-1']").tap();
    await page.waitForURL(archive + "#plate-1");
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
  }
  console.log("PASS", device, mobile ? "direct link, reduced motion, touch and fallback" : "Back, Forward and mouse drag");

  for (let id = 1; id <= 6; id++) {
    const plate = page.locator("#plate-" + id), slider = plate.getByRole("slider");
    await plate.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await slider.press("Home");
    assert.equal(await slider.getAttribute("aria-valuenow"), "-100");
    const selector = "#plate-" + id + " .artwork canvas:not([hidden])";
    const before = await pixels(page, selector);
    await slider.press("End");
    assert.equal(await slider.getAttribute("aria-valuenow"), "100");
    await pixels(page, selector, before);
    await slider.press("0");
    assert.equal(await slider.getAttribute("aria-valuenow"), "0");
    await slider.press("ArrowRight");
    assert.ok(Number(await slider.getAttribute("aria-valuenow")) > 0);
    await slider.press(id % 2 ? "End" : "Home");
    assert.ok(await slider.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top >= document.querySelector("header").offsetHeight &&
        r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth;
    }), device + " plate " + id + " control clipped");
    if (id === 1 || id === 6) await shot("plate-" + id);
  }
  console.log("PASS", device, "six distinct pixel responses, keyboard bounds, reset and layout");

  if (mobile) {
    await page.getByRole("button", { name: "Print index" }).tap();
    await page.locator(".proof-link").tap();
    await page.waitForURL(archive + "#lab-title");
  } else {
    await page.locator("a[href='#lab']").click();
    await page.waitForURL(archive + "#lab");
  }
  const pad = page.locator("#lab .pad");
  await pad.scrollIntoViewIfNeeded();
  const field = await pixels(page, "#lab .pad", unedited);
  await pad.press("ArrowRight");
  await pixels(page, "#lab .pad", field);
  assert.equal(await page.locator("#lab input[type=range]").count(), 3);
  await shot("lab");
  await page.getByRole("textbox").fill("MWMWMW");
  await page.getByRole("slider", { name: "Tracking" }).press("End");
  await page.waitForFunction(() => {
    const text = document.querySelector(".afterimage-word canvas");
    const sheet = document.querySelector(".afterimage-sheet");
    return text.width > 1500 && Math.abs(text.getBoundingClientRect().width /
      sheet.getBoundingClientRect().width - text.width / 2160) < .001;
  });
  const [download] = await Promise.all([
    page.waitForEvent("download"), page.getByRole("button", { name: /save print/i }).click()
  ]);
  const png = await readFile(await download.path());
  assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2160, 1440]);
  console.log("PASS", device, "field response and 2160 × 1440 PNG download");
  await page.close();
}

try {
  for (const device of ["desktop", "mobile"]) await visit(device);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
