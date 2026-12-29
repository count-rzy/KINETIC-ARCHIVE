"use client";

import { useLocale } from "./Locale";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, Undo2 } from "lucide-react";
import { Charge, type Phase } from "@/lib/charge";
import type { Sound } from "./Sound";

export function useFourthForm(reduced: boolean, sound: Sound) {
  const {t} = useLocale();
  const [phase, setPhase] = useState<Phase>("idle");
  const [charge] = useState(() => new Charge(setPhase));
  const found = phase === "revealed";
  const busy = phase === "disintegrating";
  const disabled = phase === "disabled";

  useEffect(() => {
    if (!busy || reduced) return;
    const finish = () => charge.skip();
    const navigate = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") finish();
    };
    // A frozen view must never outlive the viewport it represents.
    window.addEventListener("keydown", navigate);
    window.addEventListener("resize", finish);
    window.addEventListener("scroll", finish);
    return () => {
      window.removeEventListener("keydown", navigate);
      window.removeEventListener("resize", finish);
      window.removeEventListener("scroll", finish);
    };
  }, [charge, busy, reduced]);

  const overlay = <div className="form-panel" data-phase={phase}>
    {busy && !reduced && createPortal(
      <>
      {sound.playing && <button className="fracture-skip fracture-mute" type="button"
        onPointerDown={e => e.preventDefault()} onClick={sound.toggle}>{t("Mute sound")}</button>}
      <button className="fracture-skip" type="button" onPointerDown={e => e.preventDefault()}
        onClick={() => charge.skip()} aria-keyshortcuts="Escape">{t("Skip sequence")} <kbd>Esc</kbd></button>
      </>,
      document.body
    )}
    <svg aria-hidden viewBox="0 0 600 600" className="form-meter" fill="none">
      <circle cx="300" cy="300" r="266" pathLength="1" strokeDasharray="1" transform="rotate(-90 300 300)"/>
    </svg>
    {found ? <div className="form-note mono">
      <strong>{t("You found the fourth form")}</strong>
      <span>{t("Liquid core / 3 orbital planes")}</span>
    </div> : (phase === "anomaly" || phase === "unstable" || phase === "critical" || busy) &&
      <div className="form-note mono"><strong>{t("Energy anomaly detected")}</strong></div>}
    <div className="form-actions">
      {!disabled && <button type="button" className={found ? "" : "form-key"}
        aria-disabled={busy || undefined}
        onKeyDown={event => { if (event.key === "Enter" && event.repeat) event.preventDefault(); }}
        onClick={() => {
          if (found) charge.reset();
          else if (!busy) charge.unlock(performance.now());
        }}>
        {found ? <><Undo2 size={14}/>{t("Restore sculpture")}</> : t("Reveal hidden form")}
      </button>}
      <button type="button" className={phase === "idle" ? "form-key" : ""}
        onKeyDown={event => { if (event.key === "Enter" && event.repeat) event.preventDefault(); }}
        onClick={() => found ? charge.unlock(performance.now(), true) : charge.reset(!disabled)}>
        {found ? <><RotateCcw size={14}/>{t("Replay")}</> : t(disabled ? "Enable effects" : "Disable effects")}
      </button>
    </div>
  </div>;

  return { charge, phase, overlay };
}
