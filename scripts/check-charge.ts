import assert from "node:assert/strict";
import { Charge, FULL, REVEAL_MS, type Phase } from "../lib/charge";

export function checkCharge() {
  const phases: Phase[] = [];
  const dial = new Charge(p => phases.push(p));
  let now = 0;
  const drag = (count: number, angle: number, dt = 10) => {
    for (let i = 0; i < count; i++) dial.move(angle, 0, now += dt);
  };
  dial.begin(now);
  dial.advance(now += 12000);
  drag(1200, .018); // slow
  drag(5, .13); // a single fast window between slow ones
  drag(40, .018);
  for (let i = 0; i < 12000; i++) drag(1, i % 2 ? .025 : -.025, 1);
  drag(300, 2.2, 50);
  drag(300, .9, 130);
  drag(300, .9, 0);
  drag(1, .7, 50);
  assert.equal(dial.energy, 0);
  dial.end();
  drag(1100, .1);
  assert.equal(dial.phase, "idle");

  dial.begin(now);
  drag(101, .08);
  assert.equal(dial.energy, 950);
  dial.end();
  dial.advance(now += 430);
  assert.equal(dial.energy, 950);
  dial.advance(now += 160);
  assert.equal(dial.energy, 800);
  dial.advance(now += 1000);
  assert.equal(dial.phase, "idle");
  dial.begin(now);
  drag(620, .08);
  dial.reset();
  drag(1000, .08);
  assert.equal(dial.energy, 0);

  phases.length = 0;
  dial.begin(now);
  drag(1000, .22); // even a very fast spin must earn the entire duration
  assert.equal(dial.phase, "critical");
  assert.ok(dial.energy < FULL);
  drag(5, .22);
  assert.equal(dial.energy, FULL);
  dial.unlock(now + 100);
  dial.advance(now += REVEAL_MS);
  dial.begin(now);
  drag(2000, .1);
  dial.unlock(now);
  assert.deepEqual(phases, ["charging", "anomaly", "unstable", "critical", "disintegrating", "revealed"]);
  dial.unlock(now, true);
  dial.advance(now += REVEAL_MS / 2);
  assert.equal(dial.reveal, .5);
  dial.reset(true);
  dial.begin(now);
  drag(1200, .08);
  dial.unlock(now);
  assert.equal(dial.phase, "disabled");
  assert.equal(dial.reveal, 0);
  dial.reset(false);
  dial.unlock(now);
  dial.advance(now += REVEAL_MS);
  assert.equal(dial.phase, "revealed");
  dial.reset();
  assert.equal(dial.phase, "idle");
  dial.skip();
  assert.equal(dial.phase, "idle");
  dial.unlock(now);
  dial.advance(now += 450, true);
  assert.equal(dial.phase, "revealed");
  dial.unlock(now, true);
  dial.skip();
  assert.equal(dial.reveal, 1);
  assert.equal(dial.phase, "revealed");
  dial.reset();
  assert.equal(dial.replaying, false);

  const delayed = new Charge();
  delayed.unlock(0);
  for (let t=40; t<=640; t+=40) delayed.advance(t,false,120);
  delayed.advance(1460,false,120); // stalled compositor at the fracture boundary
  assert.ok(delayed.reveal >= .21 && delayed.reveal < .36);
  for (let t=1500; t<=3900; t+=40) delayed.advance(t,false,120);
  assert.equal(delayed.phase,"revealed");

  // Sample rates spanning high-polling mice and coalesced mobile drags.
  for (const dt of [4, 8, 16, 33, 48, 80, 120]) {
    const spin = new Charge();
    spin.begin(0);
    let t = 0;
    while (!spin.locked && t < 11000) spin.move(0, .0067 * dt, t += dt);
    assert.equal(spin.phase, "disintegrating");
    assert.ok(t >= FULL && t <= FULL + 2 * Math.max(dt, 90));
  }
  console.log("PASS captured drag timing, jitter, gaps, decay, phases, lock, replay and reset");
}
