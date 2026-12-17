export async function gesture(page, touch = false) {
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
