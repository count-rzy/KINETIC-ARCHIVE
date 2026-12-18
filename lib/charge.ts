// Angles are in radians (the same deltas the stage applies), times in milliseconds.
export const FULL = 10_000;
export const REVEAL_MS = 3_200;
export type Phase = "idle" | "charging" | "anomaly" | "unstable" | "critical" | "disintegrating" | "revealed" | "disabled";

const GRACE = 500;
const MIN_SPEED = 4.5;
const WINDOW = 45;
const MAX_GAP = 125;

function phaseAt(ms: number): Phase {
  if (ms >= 9500) return "critical";
  if (ms >= 6000) return "unstable";
  if (ms >= 3000) return "anomaly";
  return ms > 0 ? "charging" : "idle";
}

// Only move() credits time. Advancing the clock without samples can only
// discharge the dial or finish an already requested reveal.
export class Charge {
  phase: Phase = "idle";
  energy = 0;
  reveal = 0;
  replaying = false;
  skipped = false;
  private down = false;
  private previous = 0;
  private windowStart = 0;
  private x = 0;
  private y = 0;
  private speed = 0;
  private lastFast = -Infinity;
  private decayFrom = 0;
  private started = 0;

  constructor(private readonly changed: (phase: Phase) => void = () => {}) {}

  private transition(phase: Phase) {
    if (this.phase === phase) return;
    this.phase = phase;
    this.changed(phase);
  }

  private restart(now: number) {
    this.previous = this.windowStart = now;
    this.speed = this.x = this.y = 0;
    this.lastFast = -Infinity;
  }

  get locked() {
    return this.phase === "disintegrating" || this.phase === "revealed" || this.phase === "disabled";
  }

  get fraction() { return this.energy / FULL; }

  begin(now: number) {
    if (this.locked) return;
    this.down = true;
    this.restart(now);
  }

  end() { this.down = false; }

  move(dx: number, dy: number, now: number) {
    if (!this.down || this.locked) return;
    const dt = now - this.previous;
    const angle = Math.hypot(dx, dy);
    if (!Number.isFinite(now)) return;
    if (!(dt > 0 && dt <= MAX_GAP && angle <= 1.65 && angle <= .035 * dt)) {
      this.restart(Math.max(this.previous, now));
      return;
    }
    this.previous = now;
    this.x += dx;
    this.y += dy;
    const elapsed = now - this.windowStart;
    if (elapsed < WINDOW) return;

    // Net travel cancels high-frequency jitter, including on high-polling mice.
    // Reject isolated spikes after slow movement, stop crediting on slowdown.
    const rate = Math.hypot(this.x, this.y) * 1000 / elapsed;
    this.x = this.y = 0;
    this.windowStart = now;
    this.speed = .55 * Math.min(rate, 12) + .45 * this.speed;
    if (rate < MIN_SPEED) return;
    const sinceFast = now - this.lastFast;
    this.lastFast = now;
    if (sinceFast > 180 || this.speed < MIN_SPEED) return;
    this.advance(now);
    this.energy = Math.min(FULL, this.energy + Math.min(elapsed, MAX_GAP));
    this.decayFrom = now + GRACE;
    if (this.energy === FULL) this.unlock(now);
    else this.transition(phaseAt(this.energy));
  }

  advance(now: number, reduced = false, maxStep = Infinity) {
    if (this.phase === "disintegrating") {
      // Keep wall-clock drag/decay timing, but don't jump over a whole visual
      // act while the browser rasterizes the first frame or resumes the tab.
      const gap = now - this.started - this.reveal * REVEAL_MS;
      if (!reduced && gap > maxStep) this.started += gap - maxStep;
      this.reveal = Math.min(1, Math.max(0, (now - this.started) / (reduced ? 450 : REVEAL_MS)));
      if (this.reveal === 1) this.transition("revealed");
    } else if (this.energy && !this.locked && now > this.decayFrom) {
      this.energy = Math.max(0, this.energy - (now - this.decayFrom) * 1.5);
      this.decayFrom = now;
      this.transition(phaseAt(this.energy));
    }
  }

  skip() {
    if (this.phase !== "disintegrating") return;
    this.skipped = true;
    this.reveal = 1;
    this.transition("revealed");
  }

  unlock(now: number, replay = false) {
    if (replay ? this.phase !== "revealed" : this.locked) return;
    this.end();
    this.started = now;
    this.skipped = false;
    this.replaying = replay;
    this.energy = FULL;
    this.reveal = 0;
    this.transition("disintegrating");
  }

  reset(disabled = this.phase === "disabled") {
    this.end();
    this.replaying = false;
    this.skipped = false;
    this.energy = this.reveal = 0;
    this.transition(disabled ? "disabled" : "idle");
  }
}
