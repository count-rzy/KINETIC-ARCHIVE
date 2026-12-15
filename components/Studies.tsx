"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { local } from "@/lib/site";
import { Bookmark, Box } from "lucide-react";
import { studies, type Study } from "@/data/studies";
import { number } from "@/data/profile";
import { useVisible } from "./timing";
import { paint } from "./art";
import { Dialog } from "./Dialog";

function Artwork({ id, hover = false, wire = false }: { id: number; hover?: boolean; wire?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLImageElement>(null);
  const target = useRef<HTMLCanvasElement>(null);
  const point = useRef({ x: .5, y: .5 });
  const visible = useVisible(ref);
  const [over, setOver] = useState(false);
  const [failed, setFailed] = useState(false);
  const effect = hover && over && visible && !wire && !failed;

  useLayoutEffect(() => {
    const canvas = target.current;
    if ((wire || failed) && canvas?.getContext("2d")) paint(canvas, id, wire);
  }, [id, wire, failed]);

  useEffect(() => {
    const image = source.current, output = target.current;
    if (!effect || !image || !output?.getContext("2d")) return;
    let disposed = false;
    let stop: (() => void) | undefined;
    void Promise.all([import("./studio"), image.decode()]).then(([{ ripple }]) => {
      if (!disposed) stop = ripple(image, output, point.current);
    }).catch(() => { /* The static print remains visible without a shader. */ });
    return () => { disposed = true; stop?.(); };
  }, [effect]);

  return <div ref={ref} className="artwork" aria-hidden
    onPointerEnter={e => { if (e.pointerType === "mouse") setOver(true); }}
    onPointerLeave={() => setOver(false)}
    onPointerMove={e => {
      if (!effect) return;
      const rect = e.currentTarget.getBoundingClientRect();
      point.current.x = (e.clientX - rect.x) / rect.width;
      point.current.y = (e.clientY - rect.y) / rect.height;
    }}>
    {wire || failed ? <canvas width="960" height="960" ref={target}/> : <>
      <img alt="" loading="lazy" ref={source} src={local("/print-" + id + ".webp")} onError={() => setFailed(true)}/>
      {effect && <canvas ref={target} width="720" height="720"/>}
    </>}
  </div>;
}

export function Studies({ reduced, onModal }: { reduced: boolean; onModal: (value: boolean) => void }) {
  const [item, select] = useState<Study>();
  const [saved, setSaved] = useState<number[]>([]);
  const [wire, setWire] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      setSaved(studies.filter(s => localStorage.getItem("ka:saved:" + s.id) === "true").map(s => s.id));
    } catch { /* Art still works with storage disabled. */ }
  }, []);
  const bookmarked = item && saved.includes(item.id);
  const toggle = () => {
    if (!item) return;
    try {
      localStorage.setItem("ka:saved:" + item.id, String(!bookmarked));
      setSaved(bookmarked ? saved.filter(id => id !== item.id) : [...saved, item.id]);
      setError(false);
    } catch { setError(true); }
  };

  return <section id="prints" className="shell lower">
    <span className="section-tag mono">01 / Collection</span>
    <h2>Procedural studies</h2>
    <div className="prints">
      {studies.map(s => <button key={s.id} aria-label={"Inspect " + s.title} aria-haspopup="dialog" onClick={() => {
        select(s); setWire(false); setError(false); onModal(true);
      }}>
        <Artwork id={s.id} hover={!reduced && !item}/>
        <span className="study-label"><b className="mono">{number(s.id)}</b>{s.title}
          {saved.includes(s.id) && <Bookmark aria-label="Saved" size={18} fill="currentColor"/>}</span>
      </button>)}
    </div>
    {item && <Dialog label={"Study / " + number(item.id)} close={() => { select(undefined); onModal(false); }}>
      <div className="detail study">
        <Artwork id={item.id} wire={wire}/>
        <div>
          <span className="mono">{item.category}</span>
          <h2 id="dialog-title">{item.title}</h2>
          <p>{item.description}</p>
          <div className="actions">
            <button className="chip" aria-pressed={wire} onClick={() => setWire(!wire)}><Box size={17}/> Wireframe</button>
            <button className="chip" aria-pressed={bookmarked} onClick={toggle}>
              <Bookmark size={17}/>{bookmarked ? "Saved" : "Bookmark"}
            </button>
          </div>
          <p role="status">{error ? "Storage unavailable. Check browser permissions." : "Bookmarks stay in this browser."}</p>
        </div>
      </div>
    </Dialog>}
  </section>;
}
