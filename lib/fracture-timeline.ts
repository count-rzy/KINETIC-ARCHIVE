import type { Charge } from "./charge";

// One clock for both the picture and the score. The renderer can hold a
// frame, so cue boundaries are fractions of the reveal, never wall timers.
export function fractureAct(p: number) {
  return p < .21 ? "earthquake" : p < .36 ? "fracture" : p < .54 ? "flight" : p < .76 ? "collapse" : "unbound";
}

export type Act = ReturnType<typeof fractureAct>;
type Cue = Act | "charge" | "stop";
type State = Pick<Charge, "phase" | "reveal" | "skipped">;

export class CueTracker {
  private last: Cue | "tail" = "stop";

  // Charge is continuous. All other cues are edges. Never play a missed
  // impact when the listener enables sound halfway through the sequence.
  next({ phase, reveal, skipped }: State, reduced: boolean): Cue | null {
    let cue: Cue = "stop";
    if (!skipped && phase === "disintegrating") {
      const act = fractureAct(reveal);
      if (reduced) cue = "unbound";
      else if (act === "earthquake" || (this.last !== "stop" && this.last !== "charge" && this.last !== "tail")) cue = act;
    } else if (!skipped && phase === "revealed" && (this.last === "unbound" || this.last === "tail")) {
      this.last = "tail";
      return null; // Let the resonance ring out.
    } else if (!reduced && ["charging","anomaly","unstable","critical"].includes(phase)) {
      cue = "charge";
    }
    if (cue === this.last && cue !== "charge") return null;
    this.last = cue;
    return cue;
  }

  reset() { this.last = "stop"; }
}
