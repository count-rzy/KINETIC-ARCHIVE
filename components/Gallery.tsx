"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { local } from "@/lib/site";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, type Project } from "@/data/projects";
import { number } from "@/data/profile";
import { Dialog } from "./Dialog";
import { Outside } from "./UI";

gsap.registerPlugin(ScrollTrigger);

function Links({ item }: { item: Project }) {
  return <div className="project-links">
    <Outside href={item.source} aria-label={item.name + " source code"}>Code <ArrowUpRight/></Outside>
    {item.links.map(({ href, label }) => href.startsWith("/") ?
      <a key={href} href={local(href)}>{label} <ArrowUpRight/></a> :
      <Outside key={href} href={href}>{label} <ArrowUpRight/></Outside>)}
  </div>;
}

function Credit({ item }: { item: Project }) {
  return <figcaption>{item.credit}
    {item.id === "atlas" && <> · <Outside href="https://commons.wikimedia.org/wiki/File:Geirangerfjord_from_%C3%98rnesvingen,_2013_June.jpg">Original</Outside>
      {" · "}<Outside href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</Outside></>}
    {item.id === "dead-signal" && <> · <Outside href={local("/work/dead-signal-LICENSE.txt")}>License</Outside>
      {" · "}<Outside href={local("/work/dead-signal-NOTICE.txt")}>Notice</Outside></>}
  </figcaption>;
}

export function ProjectDetails({ item, close }: { item: Project; close: () => void }) {
  return <Dialog close={close} label={"Project / " + number(projects.findIndex(p => p.id === item.id) + 1)}>
    <div className="detail">
      <figure><img src={local(item.image)} alt={item.alt}/><Credit item={item}/></figure>
      <div>
        <span className="status mono">{item.status}</span>
        <h2 id="dialog-title">{item.name}</h2>
        <p>{item.summary}</p>
        <h3>{item.insight}</h3>
        <p>{item.detail}</p>
        <p className="stack">{item.stack.join(" · ")}</p>
        <Links item={item}/>
      </div>
    </div>
  </Dialog>;
}

type Props = {
  native: boolean;
  reduced: boolean;
  select: (item: Project) => void;
  navigate: (y: number, immediate?: boolean) => void;
};

export function Gallery({ native, reduced, select, navigate }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const [current, setCurrent] = useState(0);
  const [limit, setLimit] = useState(projects.length - 1);
  const step = useRef(1);

  useLayoutEffect(() => {
    const el = track.current!, viewport = el.parentElement!;
    const distance = () => Math.max(0, el.scrollWidth - el.clientWidth);
    const measure = () => {
      step.current = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
      setLimit(Math.round(distance() / step.current));
    };
    measure();
    if (native) {
      const resize = new ResizeObserver(measure);
      resize.observe(viewport);
      setCurrent(Math.round(viewport.scrollLeft / step.current));
      return () => resize.disconnect();
    }
    const pin = frame.current!, shell = viewport.parentElement!;
    const cover = el.querySelector<HTMLElement>(".cover")!;
    let ctx: gsap.Context | undefined, frameId = 0;
    // ScrollTrigger temporarily removes the spacer during a refresh. A focused
    // descendant loses focus when its frame moves between parents.
    let focused: HTMLElement | null = null;
    const remember = () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && pin.contains(active)) focused = active;
    };
    const restore = () => {
      const target = focused;
      focused = null;
      if (!target?.isConnected || document.activeElement !== document.body) return;
      target.focus({ preventScroll: true });
      const st = trigger.current;
      const card = target.closest<HTMLElement>(".project");
      if (st && card) {
        const left = card.offsetLeft - (el.firstElementChild as HTMLElement).offsetLeft;
        const offset = window.scrollY - st.start;
        const nearest = Math.max(left + card.offsetWidth - viewport.clientWidth, Math.min(offset, left));
        if (Math.abs(nearest-offset)>1) navigate(st.start + nearest, true);
      }
    };
    const unpin = () => {
      remember();
      const offset = (trigger.current?.progress ?? 0) * distance();
      ctx?.revert();
      gsap.set(el, { clearProps: "transform" });
      ctx = undefined;
      trigger.current = null;
      pin.classList.remove("pinned");
      viewport.scrollLeft = offset;
      restore();
    };
    const fit = () => {
      // GSAP fixes the frame's height while pinned. Measure the flowing inner
      // shell instead, reserving space for the tallest card, header and paging.
      const style = getComputedStyle(pin);
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const room = Math.floor(innerHeight - padding - shell.offsetHeight + cover.offsetHeight - 2);
      const fits = room >= parseFloat(getComputedStyle(cover).minHeight) && distance() > 0;
      pin.style.setProperty("--cover-room", Math.max(0, room) + "px");
      measure();
      if (!fits) {
        if (ctx) { unpin(); ScrollTrigger.refresh(); }
        setCurrent(Math.round(viewport.scrollLeft / step.current));
        return;
      }
      if (!ctx) {
        remember();
        viewport.scrollLeft = 0;
        pin.classList.add("pinned");
        ctx = gsap.context(() => {
          const tween = gsap.to(el, {
            x: () => -distance(), ease: "none",
            scrollTrigger: {
              trigger: pin, pin: true, start: "top top", end: () => "+=" + distance(),
              invalidateOnRefresh: true, scrub: true, anticipatePin: 1,
              onRefreshInit: remember,
              onRefresh: () => { measure(); restore(); },
              onUpdate: st => setCurrent(Math.round((st.end - st.start) * st.progress / step.current)),
            },
          });
          trigger.current = tween.scrollTrigger!;
        });
      }
      ScrollTrigger.refresh();
    };
    const schedule = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(fit);
    };
    pin.classList.add("desktop-gallery");
    fit();
    const resize = new ResizeObserver(schedule);
    resize.observe(shell);
    window.addEventListener("resize", schedule);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frameId);
      if (ctx) unpin();
      pin.classList.remove("desktop-gallery");
      pin.style.removeProperty("--cover-room");
    };
  }, [native, navigate]);

  const jump = useCallback((index: number, immediate = false) => {
    const st = trigger.current;
    const distance = step.current * Math.max(0, Math.min(limit, index));
    if (st) navigate(Math.min(st.end, st.start + distance), immediate);
    else track.current!.parentElement!.scrollTo({ left: distance, behavior: reduced || immediate ? "instant" : "smooth" });
  }, [limit, navigate, reduced]);

  return <section id="work" tabIndex={-1} aria-labelledby="work-title">
    <div className="gallery-frame" ref={frame}>
      <div className="shell">
        <div className="section-heading">
          <div><span className="section-tag mono">02 / Work</span><h2 id="work-title">Selected projects</h2></div>
          <div className="paging">
            <button className="round" disabled={current === 0} aria-label="Previous project" onClick={() => jump(current - 1)}><ArrowLeft/></button>
            <button className="round" disabled={current >= limit} aria-label="Next project" onClick={() => jump(current + 1)}><ArrowRight/></button>
          </div>
        </div>
        <div className="gallery-window" onScroll={e => {
          if (!trigger.current) setCurrent(Math.round(e.currentTarget.scrollLeft / step.current));
        }}>
          <div className="track" ref={track}>
            {projects.map((item, i) => <article className="project" key={item.id}
              onFocus={e => {
                if (!e.target.matches(":focus-visible")) return;
                const visible = projects.length - limit;
                if (i < current || i >= current + visible) jump(i < current ? i : i - visible + 1, true);
              }}>
              <button className="cover" aria-label={"View " + item.name + " details"} aria-haspopup="dialog"
                onClick={() => select(item)}>
                <img loading="lazy" decoding="async" src={local(item.image)} alt={item.alt}/>
                <span className="mono">{number(i + 1)}</span><i><Plus size={21}/></i>
              </button>
              <div className="project-title"><h3>{item.name}</h3><span className="status mono">{item.status}</span></div>
              <p>{item.summary}</p>
              <span className="stack">{item.stack.join(" · ")}</span>
              <div className="project-foot">
                <button className="text-link" aria-haspopup="dialog" aria-label={"Inside " + item.name} onClick={() => select(item)}>Inside project <Plus size={16}/></button>
                <Links item={item}/>
              </div>
            </article>)}
          </div>
        </div>
        <div className="progress mono" aria-hidden>{number(current + 1)}
          {projects.length - limit > 1 && " – " + number(current + projects.length - limit)}<div>
          <i style={{ width: 100 / (limit + 1) + "%", transform: "translateX(" + current * 100 + "%)" }}/>
        </div>{number(projects.length)}</div>
      </div>
    </div>
  </section>;
}
