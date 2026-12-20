"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Bookmark, Box, Maximize2, MoveHorizontal, RotateCcw } from "lucide-react";
import { local } from "@/lib/site";
import { studies, type Study } from "@/data/studies";
import { number } from "@/data/profile";
import { useVisible } from "./timing";
import { paint } from "./art";
import { Dialog } from "./Dialog";

type Edition = { study: Study; value: number };
type Adjustment = Edition & { update: (value: number) => void };
const clamp = (n: number) => Math.max(-100, Math.min(100, Math.round(n)));

function Artwork({ study, value, hover = false, wire = false }: Edition & { hover?: boolean; wire?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const source = useRef<HTMLImageElement>(null);
  const target = useRef<HTMLCanvasElement>(null);
  const point = useRef({ x: .5, y: .5 });
  const visible = useVisible(ref);
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(false);
  const generated = wire || failed || value !== 0;
  const effect = hover && over && visible && !generated;
  const { id } = study;

  useLayoutEffect(() => {
    const canvas = target.current;
    if (!generated || !canvas?.getContext("2d")) return;
    const render = (preview: boolean) => {
      const size = preview ? 480 : 960;
      if (canvas.width !== size) canvas.width = canvas.height = size;
      paint(canvas, id, wire, value, preview);
    };
    if (wire || !value) { render(false); return; }
    // Coalesce pointer samples. Only the settled impression gets all the grain.
    const frame = requestAnimationFrame(() => render(true));
    const finish = window.setTimeout(() => {
      cancelAnimationFrame(frame);
      render(false);
    }, 150);
    return () => { cancelAnimationFrame(frame); clearTimeout(finish); };
  }, [id, value, generated, wire]);

  useEffect(() => {
    const image = source.current, output = target.current;
    if (!effect || !image || !output?.getContext("2d")) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    void Promise.all([import("./studio"), image.decode()]).then(([{ ripple }]) => {
      if (!disposed) stop = ripple(image, output, point.current, id);
    }).catch(() => { /* The static print remains visible without a shader. */ });
    return () => { disposed = true; stop?.(); };
  }, [effect, id]);

  return <span ref={ref} className="artwork" aria-hidden
    onPointerEnter={e => { if (e.pointerType === "mouse") setOver(true); }}
    onPointerLeave={() => setOver(false)}
    onPointerMove={e => {
      if (!effect) return;
      const rect = e.currentTarget.getBoundingClientRect();
      point.current.x = (e.clientX - rect.x) / rect.width;
      point.current.y = (e.clientY - rect.y) / rect.height;
    }}>
    {!failed && !wire && <img alt="" loading="lazy" draggable={false} ref={source}
      src={local("/print-" + id + ".webp")} onError={() => setFailed(true)}/>}
    {(generated || effect) && <canvas key={generated ? "print" : "light"} ref={target} width="720" height="720"/>}
  </span>;
}

function Scale({ study, value, update }: Adjustment) {
  const track = useRef<HTMLSpanElement>(null);
  const start = useRef(0);
  const position = (e: PointerEvent) => {
    const { left, width } = track.current!.getBoundingClientRect();
    const next = clamp(200 * (e.clientX - left) / width - 100);
    update(Math.abs(next) < 3 ? 0 : next);
  };
  return <div role="slider" aria-label={study.parameter} tabIndex={0} aria-valuemin={-100} aria-valuemax={100}
    aria-valuenow={value} aria-valuetext={value ? String(value) : "0, original edition"}
    aria-description="Use arrow keys to adjust. Press 0 to reset."
    className="print-scale" onKeyDown={e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = e.shiftKey ? 10 : 2;
      const keys: Record<string, number> = {
        ArrowLeft: value - n, ArrowDown: value - n, ArrowRight: value + n, ArrowUp: value + n,
        Home: -100, End: 100, "0": 0, PageUp: value + 20, PageDown: value - 20,
      };
      if (Object.hasOwn(keys, e.key)) { e.preventDefault(); update(clamp(keys[e.key])); }
    }}
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0) return;
      start.current = value;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (e.pointerType !== "touch") position(e);
    }}
    onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) position(e); }}
    onPointerCancel={e => { if (e.isPrimary) update(start.current); }}
    onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) position(e); }}>
    <span className="mono">{study.parameter}<b>{value > 0 ? "+" : ""}{value}</b></span>
    <span ref={track} className="print-ruler"><i style={{ left: (50 + value / 2) + "%" }}/></span>
  </div>;
}

function Plate({ study, value, update, saved, inspect, hover }: Adjustment & {
  saved: boolean; inspect: () => void; hover: boolean;
}) {
  const drag = useRef<{ id: number; start: number; width: number; value: number } | null>(null);
  const moved = useRef(false);
  const [first, second] = study.title.split(" ");
  const { id, title, color } = study;
  return <article id={"plate-" + id} className="plate" aria-labelledby={"title-" + id} tabIndex={-1}
    style={{ "--ink": color, "--detail": "url(" + local("/print-" + id + ".webp") + ")" } as CSSProperties}>
    <div className="plate-wall shell">
      <div className="plate-title">
        <div className="mono"><b>{number(id)} / 06</b><i/>{study.category}</div>
        <h3 id={"title-" + id}>{first} <em>{second}</em></h3>
      </div>
      <button type="button" className="impression" aria-label={"Inspect " + title} aria-haspopup="dialog"
        aria-describedby={"gesture-" + id}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0) return;
          moved.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, start: e.clientX, width: e.currentTarget.clientWidth, value };
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.start;
          if (!moved.current && Math.abs(dx) < 6) return;
          moved.current = true;
          update(clamp(d.value + dx * 220 / d.width));
        }}
        onPointerUp={e => {
          // A browser may suppress the first synthetic click following a
          // swipe. Accept the next genuine tap on release, once, and give
          // the dialog a focus origin even on touch-only browsers.
          if (e.pointerType !== "touch" || drag.current?.id !== e.pointerId || moved.current) return;
          moved.current = true;
          e.currentTarget.focus({ preventScroll: true });
          inspect();
        }}
        onPointerCancel={e => {
          if (drag.current?.id === e.pointerId) update(drag.current.value);
        }}
        onLostPointerCapture={e => { if (drag.current?.id === e.pointerId) drag.current = null; }}
        onClick={e => {
          if (e.detail && moved.current) return;
          e.currentTarget.focus({ preventScroll: true });
          inspect();
        }}>
        <Artwork study={study} value={value} hover={hover}/>
        <span className="inspect-label"><Maximize2 size={15}/> Inspect</span>
        {saved && <Bookmark className="saved-mark" aria-label="Saved" fill="currentColor"/>}
      </button>
      <div className="plate-notes">
        <p>{study.caption}</p>
        <Scale study={study} value={value} update={update}/>
        <div id={"gesture-" + id} className="gesture"><MoveHorizontal size={18}/>
          Drag the print or use the scale</div>
      </div>
    </div>
  </article>;
}

type Props = {
  reduced: boolean; onModal: (open: boolean) => void;
  values: number[]; onChange: (id: number, value: number) => void;
};

export function Studies({ reduced, onModal, values, onChange }: Props) {
  const [item, select] = useState<Study>();
  const [saved, setSaved] = useState<number[]>([]);
  const [wire, setWire] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      setSaved(studies.filter(s => localStorage.getItem("ka:saved:" + s.id) === "true").map(s => s.id));
    } catch { /* Art still works with storage disabled. */ }
  }, []);
  useEffect(() => {
    if (!item) return;
    const leave = () => { select(undefined); onModal(false); };
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, [item, onModal]);
  const bookmarked = item && saved.includes(item.id);
  const toggle = () => {
    if (!item) return;
    try {
      localStorage.setItem("ka:saved:" + item.id, String(!bookmarked));
      setSaved(bookmarked ? saved.filter(id => id !== item.id) : [...saved, item.id]);
      setError(false);
    } catch { setError(true); }
  };
  return <section id="prints" tabIndex={-1} aria-labelledby="prints-title">
    <h2 className="sr-only" id="prints-title">Six procedural studies</h2>
    <div className="prints">
      {studies.map((s, i) => <Plate key={s.id} study={s} saved={saved.includes(s.id)}
        value={values[i]} update={n => onChange(s.id, n)} hover={!reduced && !item} inspect={() => {
          select(s); setWire(false); setError(false); onModal(true);
        }}/>)}
    </div>
    {item && <Dialog label={"Study / " + number(item.id)} close={() => { select(undefined); onModal(false); }}>
      <div className="detail study" style={{ "--ink": item.color } as CSSProperties}>
        <Artwork study={item} value={values[item.id - 1]} wire={wire}/>
        <div>
          <span className="mono">{item.category}</span>
          <h2 id="dialog-title">{item.title}</h2>
          <p>{item.description}</p>
          <Scale study={item} value={values[item.id - 1]} update={n => onChange(item.id, n)}/>
          <div className="actions">
            <button className="chip" aria-pressed={wire} onClick={() => setWire(!wire)}><Box size={17}/> Wireframe</button>
            <button className="chip" aria-pressed={bookmarked} onClick={toggle}>
              <Bookmark size={17}/>{bookmarked ? "Saved" : "Bookmark"}
            </button>
            <button className="chip" disabled={!values[item.id - 1]} onClick={() => onChange(item.id, 0)}>
              <RotateCcw size={16}/> Reset</button>
          </div>
          <p role="status">{error ? "Storage unavailable. Check browser permissions." : "Bookmarks stay in this browser. Edits last until reload."}</p>
        </div>
      </div>
    </Dialog>}
  </section>;
}
