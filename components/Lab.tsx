"use client";
import { useLocale } from "./Locale";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Download, Pause, Play, RotateCcw } from "lucide-react";
import { Flip } from "gsap/Flip";
import gsap from "gsap";
import { governor, subscribe, useVisible } from "./timing";
import { proof, typeset, weave } from "./Afterimage";
import type { Sound } from "./Sound";

gsap.registerPlugin(Flip);

export function Field({reduced}:{reduced:boolean}) {
  const {t} = useLocale();
  const ref=useRef<HTMLCanvasElement>(null);
  const point=useRef({x:.5,y:.5,force:1});
  const visible=useVisible(ref);
  useEffect(()=>{
    if(!visible)return;
    const canvas=ref.current!, g=canvas.getContext("2d");
    if (!g) return;
    let x=0,y=0,force=0,dirty=true;
    const resize=new ResizeObserver(()=>{dirty=true;});
    resize.observe(canvas);
    const stop=subscribe(()=>{
      const target=point.current;
      if(!dirty && Math.abs(target.x-x)+Math.abs(target.y-y)+Math.abs(target.force-force)<.001) return;
      const speed=reduced?1:.15;
      x+=(target.x-x)*speed; y+=(target.y-y)*speed; force+=(target.force-force)*speed;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(dirty) {
        const dpr=Math.min(2,window.devicePixelRatio);
        canvas.width=w*dpr;canvas.height=h*dpr;g.scale(dpr,dpr);dirty=false;
      }
      g.clearRect(0,0,w,h);
      for(let i=12;i<w;i+=17)for(let j=12;j<h;j+=17){
        const dx=i-w*x,dy=j-h*y;
        const pull=force*Math.exp(-(dx*dx+dy*dy)/7400);
        g.fillStyle="rgba("+(pull>.12?"72,194,255":"96,156,251")+","+(.58+pull*.42)+")";
        g.beginPath();g.arc(i+dx*pull*1.55,j+dy*pull*1.55,1.24+pull*2,0,Math.PI*2);g.fill();
      }
    });
    return ()=>{stop();resize.disconnect();};
  },[visible,reduced]);
  return <canvas ref={ref} className="pad" tabIndex={0} aria-label={t("Magnetic field. Use arrow keys to move.")} data-cursor="INSPECT"
    onPointerMove={e=>{const b=e.currentTarget.getBoundingClientRect();point.current={x:(e.clientX-b.x)/b.width,y:(e.clientY-b.y)/b.height,force:1};}}
    onPointerLeave={()=>{point.current={x:.5,y:.5,force:1};}}
    onKeyDown={e=>{
      const p=point.current;
      if(!e.key.startsWith("Arrow"))return;e.preventDefault();
      const limit=(n:number)=>Math.min(.96,Math.max(.04,n));
      p.x=limit(p.x+(e.key==="ArrowRight"?.08:e.key==="ArrowLeft"?-.08:0));
      p.y=limit(p.y+(e.key==="ArrowDown"?.08:e.key==="ArrowUp"?-.08:0));
    }}/>;
}

function Spectrum({ sound, reduced, paused }: { sound: Sound; reduced: boolean; paused: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const visible = useVisible(svg);
  const { playing, audio } = sound;
  useEffect(() => {
    if (!visible || !playing || reduced || paused || !audio.current) return;
    const analyzer = audio.current.analyzer, bins = new Uint8Array(analyzer.frequencyBinCount);
    const lines = Array.from(svg.current!.children);
    let last = 0;
    return subscribe(time => {
      if (time - last < .033) return;
      last = time;
      analyzer.getByteFrequencyData(bins);
      lines.forEach((el, i) => {
        const a = bins[Math.abs(i-32)] * .18 + 2;
        el.setAttribute("y1", String(50-a));
        el.setAttribute("y2", String(50+a));
      });
    });
  }, [visible, playing, reduced, paused, audio]);

  return <div className="wave-synth">
    <button aria-pressed={playing} onClick={sound.toggle}>
      {playing ? <Pause size={16}/> : <Play size={16}/>}
      {sound.failed ? "Audio unavailable" : playing ? "Pause synth" : "Play synth"}
    </button>
    <svg ref={svg} className="spectrum" viewBox="0 0 325 100" aria-hidden>
      {Array.from({ length: 65 }, (_, i) => {
        const a = Math.round(3 + Math.sin(i*.23)**2 * 29 * Math.sin(i*.049));
        return <line key={String(playing && !reduced)+i} x1={2+i*5} x2={2+i*5} y1={50-a} y2={50+a}/>;
      })}
    </svg>
  </div>;
}

function Telemetry({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useVisible(ref);
  useEffect(() => {
    if (!visible || paused) return;
    let frames = 0, start = performance.now(), pointer = "—";
    const [fps, progress, coords, size] = Array.from(ref.current!.querySelectorAll("output"));
    const move = (e: PointerEvent) => { pointer = Math.round(e.clientX)+" / "+Math.round(e.clientY); };
    window.addEventListener("pointermove", move);
    const stop = subscribe(() => {
      frames++;
      const now = performance.now();
      if (now - start < 400) return;
      fps.textContent = String(Math.round(frames * 1000 / (now - start)));
      start = now;
      frames = 0;
      progress.textContent = (100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(1)+"%";
      coords.textContent = pointer;
      size.textContent = innerWidth+" × "+innerHeight;
    });
    return () => { window.removeEventListener("pointermove", move); stop(); };
  }, [visible, paused]);
  return <div ref={ref} className="telemetry mono" role="group" aria-label="System telemetry">
    {["Frames / sec", "Scroll", "Pointer X / Y", "Viewport"].map(name =>
      <div key={name}>{name}<output aria-live="off">—</output></div>)}
  </div>;
}

const start = { x: .72, y: .32 };
const defaults = [750, -6, -6];
const limit = (n: number) => Math.min(.98, Math.max(.02, n));
type LabProps = { sound: Sound; reduced: boolean; values: number[]; paused: boolean };

export function Lab({ sound, reduced, values, paused }: LabProps) {
  const studio = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sample = useRef<HTMLCanvasElement>(null);
  const before = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const target = useRef(start);
  const point = useRef({ ...start });
  const levels = useRef([0, 0, 0, 0, 0, 0]);
  const [word, setWord] = useState("Echo");
  const [axes, setAxes] = useState(defaults);
  const [align, setAlign] = useState(1);
  const [error, setError] = useState("");
  const visible = useVisible(canvas);
  const editing = useVisible(studio);
  const { playing, audio } = sound;

  useEffect(() => {
    if (!visible || paused) return;
    const el = canvas.current!, g = el.getContext("2d");
    if (!g) { setError("This browser cannot render the print."); return; }
    let dirty = true;
    let tier = navigator.hardwareConcurrency <= 4 ? 1 : 2;
    const measure = governor(tier);
    const resize = new ResizeObserver(() => { dirty = true; });
    resize.observe(el);
    const p = point.current;
    const synth = !reduced && playing ? audio.current?.analyzer : undefined;
    const bins = new Float32Array(synth?.frequencyBinCount ?? 0);
    const tones = [110, 164.81, 220.45, 277.18, 329.63, 493.88];
    const stop = subscribe((_, dt) => {
      const dx = target.current.x - p.x, dy = target.current.y - p.y;
      if (!dirty && !synth && dx === 0 && dy === 0) return;
      if (dirty) {
        const width = Math.min([900, 1200, 1800][tier], Math.round(el.clientWidth * devicePixelRatio));
        el.width = width;
        el.height = Math.round(width * 2 / 3);
        dirty = false;
      }
      const speed = reduced || Math.abs(dx) + Math.abs(dy) < .0005 ? 1 : 1 - Math.exp(-dt / 55);
      p.x += dx * speed;
      p.y += dy * speed;
      // Each band listens to one of the ambient mix's six oscillators.
      if (synth) {
        synth.getFloatFrequencyData(bins);
        tones.forEach((hz, i) => {
          const bin = Math.round(hz * synth.fftSize / synth.context.sampleRate);
          levels.current[i] = Math.min(1, 35 * 10 ** (bins[bin] / 20));
        });
        measure(performance.now(), next => { tier = next; dirty = true; });
      } else levels.current.fill(0);
      weave(g, p, values, levels.current, tier);
    });
    return () => { stop(); resize.disconnect(); };
  }, [visible, reduced, values, paused, playing, audio]);

  // On short screens the controls can still be in use below the preview.
  // Keep the type plate current for a download, without animating offscreen.
  useEffect(() => {
    if (!editing || paused) return;
    const text = sample.current!;
    let active = true;
    typeset(text, word, axes);
    const face = axes[0] + ' 48px "Recursive Variable"';
    if (!document.fonts.check(face, word)) {
      void document.fonts.load(face, word).then(() => {
        if (active) typeset(text, word, axes);
      }).catch(() => { /* Keep the fallback font. */ });
    }
    return () => { active = false; };
  }, [word, axes, editing, paused]);

  useLayoutEffect(() => {
    const text = sample.current!;
    if (before.current && visible && !reduced && !paused) {
      Flip.from(before.current, { duration: .4, ease: "power3.out" });
    }
    before.current = null;
    return () => { Flip.killFlipsOf(text); };
  }, [align, visible, reduced, paused]);

  const position = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    target.current = { x: limit((e.clientX-rect.x)/rect.width), y: limit((e.clientY-rect.y)/rect.height) };
  };
  const save = () => {
    const failed = () => setError("Could not save the print. Please try again.");
    setError("");
    try {
      if (!playing || reduced) levels.current.fill(0);
      proof(sample.current!, align, visible ? point.current : target.current, values, levels.current).toBlob(blob => {
        if (!blob) return failed();
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "kinetic-afterimage.png";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      });
    } catch { failed(); }
  };
  return <section id="lab" className="shell afterimage" tabIndex={-1} aria-labelledby="lab-title">
    <div className="afterimage-intro">
      <h2 id="lab-title">Motion <em>lab</em></h2>
      <p>Each study leaves a strand of light. Your adjustments shape all six into a seventh print.</p>
    </div>
    <div className="afterimage-studio" ref={studio}>
      <figure>
        <div className="afterimage-sheet">
          <canvas className="pad" ref={canvas} tabIndex={0}
            aria-label="Magnetic field. Use the arrow keys to bend the six strands. Home resets the field."
            onPointerDown={position}
            onPointerMove={position}
            onKeyDown={e => {
              if (e.metaKey || e.ctrlKey || e.altKey) return;
              if (e.key === "Home") { e.preventDefault(); target.current = start; return; }
              if (!e.key.startsWith("Arrow")) return;
              e.preventDefault();
              const { x, y } = target.current;
              target.current = {
                x: limit(x + (e.key === "ArrowRight" ? .06 : e.key === "ArrowLeft" ? -.06 : 0)),
                y: limit(y + (e.key === "ArrowDown" ? .06 : e.key === "ArrowUp" ? -.06 : 0))
              };
            }}/>
          <div className="afterimage-word" style={{ justifyContent: ["flex-start", "center", "flex-end"][align] }}>
            <canvas ref={sample} className="sample" aria-hidden/>
          </div>
        </div>
        <figcaption>Move the magnetic field by touch, pointer or arrow keys.</figcaption>
      </figure>
      <div className="afterimage-controls">
        <div className="afterimage-head">
          <h3>Afterimage</h3>
          <button aria-label="Reset type and field" title="Reset type and field" onClick={() => {
            target.current = start;
            setWord("Echo"); setAxes(defaults); setAlign(1); setError("");
          }}><RotateCcw size={18}/></button>
        </div>
        <div className="afterimage-type">
          <input type="text" aria-label="Print text, up to six characters" maxLength={6}
            value={word} placeholder="Add text" onChange={e => setWord(e.target.value)}/>
          <div className="alignment">{[AlignLeft, AlignCenter, AlignRight].map((Icon, i) =>
            <button key={i} aria-label={["Align left", "Center text", "Align right"][i]} aria-pressed={align === i}
              onClick={() => {
                if (i === align) return;
                if (visible && !reduced) before.current = Flip.getState(sample.current!);
                setAlign(i);
              }}><Icon size={18}/></button>)}</div>
        </div>
        {["Weight", "Slant", "Tracking"].map((name, i) =>
          <label key={name} className="range mono">
            {name}<input aria-label={name} type="range" min={[300, -15, -10][i]} max={[1000, 0, 25][i]} value={axes[i]}
              onChange={e => setAxes(axes.map((n, j) => j === i ? +e.target.value : n))}/>
            <output>{axes[i]}</output>
          </label>)}
        <Spectrum sound={sound} reduced={reduced} paused={paused}/>
        <button className="afterimage-save" onClick={save}>
          <Download size={17}/>Save print<span aria-hidden className="mono">PNG</span>
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
    <Telemetry paused={paused}/>
  </section>;
}
