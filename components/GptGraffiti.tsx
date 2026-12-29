import { useLocale } from "./Locale";
import { useId } from "react";
import { Outside } from "./UI";

const turns = [0, 60, 120, 180, 240, 300];

export function GptGraffiti() {
  const {t} = useLocale();
  const strand = useId();

  return <Outside className="gpt-graffiti" href="https://count-rzy.github.io/GPT-EVOLUTION/"
    aria-label={t("GPT // EVOLUTION (opens in a new tab)")}>
    <svg className="gpt-knot" viewBox="0 0 52 44" fill="none" aria-hidden="true">
      <defs>
        <path id={strand} pathLength="1"
          d="M8.84 12.7 8.91 7.03q0-.47.42-.72l4.77-2.75c2.63-1.49 5.81-.37 7.16 2.07q.82 1.48.49 3.13"/>
      </defs>
      <g className="gpt-leader" stroke="currentColor" strokeLinecap="round">
        <path d="M5 28.5q6.6.5 11-4.5"/>
        <circle cx="2.9" cy="28.5" r="1.7"/>
      </g>
      <g transform="translate(12 4) rotate(-8 18 18) scale(1.5)" strokeLinecap="round" strokeLinejoin="round">
        <g className="gpt-ink">
          {turns.map(angle => <use key={angle} href={`#${strand}`} transform={`rotate(${angle} 12 12)`}/>)}
        </g>
        <g className="gpt-trace">
          {turns.map(angle => <use key={angle} href={`#${strand}`} transform={`rotate(${angle} 12 12)`}/>)}
        </g>
      </g>
    </svg>
    <span className="gpt-note">
      <svg className="gpt-whisper" viewBox="0 0 49 16" aria-hidden="true" fill="none"
        stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
        <path transform="rotate(-5 22 8)" d="m2 14 4-9m-1 3c4-6 8-4 5-1q-3 4-6 3m14-6q-7 0-5 3 6 1 0 4m12-7q-7 0-5 3 6 1 0 4m12-7q-7 0-5 3 6 1 0 4m10-9q-6 10-2 9l2-1m-4-5 7-1m-.5 6h.2m3-.3h.2m3-.4h.2"/>
      </svg>
      <span className="gpt-destination">
        GPT // EVOLUTION
        <svg className="gpt-arrow" viewBox="0 0 18 18" aria-hidden="true" fill="none"
          stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          <path className="gpt-arrow-stem" d="M4 14 15 3"/>
          <path className="gpt-arrow-tip" d="m9 3.6 6-.6-.6 6"/>
        </svg>
      </span>
    </span>
  </Outside>;
}
