"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { local } from "@/lib/site";
import { useLocale } from "./Locale";
import { localizeProject } from "@/data/ru-projects";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { useInView } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { projects, type Project } from "@/data/projects";
import { number } from "@/data/profile";
import { Dialog } from "./Dialog";
import { GptGraffiti } from "./GptGraffiti";
import { Outside } from "./UI";

gsap.registerPlugin(ScrollTrigger);

function Links({ item }: { item: Project }) {
  const {t} = useLocale();
  return <div className="project-links">
    <Outside href={item.source} aria-label={item.name + t(" source code")}>{t("Code")} <ArrowUpRight/></Outside>
    {item.links.map(({ href, label }) => href.startsWith("/") ?
      <a key={href} href={local(href)}>{t(label)} <ArrowUpRight/></a> :
      <Outside key={href} href={href}>{t(label)} <ArrowUpRight/></Outside>)}
  </div>;
}

function Credit({ item }: { item: Project }) {
  const {t} = useLocale();
  return <figcaption>
    {item.collaborators && <strong>
      <span>{item.collaborators[0]}</span> × <span>{item.collaborators[1]}</span>
    </strong>}
    {item.credit}
    {item.id === "future-me" && <> · <Outside href={local("/work/future-me-LICENSE.txt")}>{t("MIT license")}</Outside></>}
    {item.id === "atlas" && <> · <Outside href="https://www.naturalearthdata.com/about/terms-of-use/">{t("Map data")}</Outside> · <Outside href={local("/work/atlas-LICENSE.txt")}>{t("License")}</Outside></>}
    {item.id === "last-train" && <> · <Outside href="https://github.com/count-rzy/diamondtime-train/blob/v1.5.0/front/public/art/rail-bridge.png">{t("Original bridge art")}</Outside> · <Outside href={local("/work/last-train-LICENSE.txt")}>{t("License")}</Outside> · <Outside href={local("/work/last-train-font-OFL.txt")}>{t("Font license")}</Outside></>}
    {item.id === "devchat" && <> · <Outside href={local("/work/devchat-LICENSE.txt")}>{t("License")}</Outside> · <Outside href="https://github.com/count-rzy/DevChat/blob/main/TRADEMARK.md">{t("Brand policy")}</Outside></>}
    {item.id === "easy-learn" && <> · <Outside href={local("/work/easy-learn-LICENSE.txt")}>{t("License")}</Outside></>}
    {item.id === "dead-signal" && <> · <Outside href={local("/work/dead-signal-LICENSE.txt")}>{t("License")}</Outside>
      {" · "}<Outside href={local("/work/dead-signal-NOTICE.txt")}>{t("Notice")}</Outside>
      {" · "}<Outside href="https://github.com/count-rzy/blackout/blob/v1.1.0/docs/chapter-ii/bodycam/receiver.jpg">{t("Chapter II capture")}</Outside>
      {" · "}<Outside href="https://github.com/count-rzy/blackout/blob/v1.1.0/below/CREDITS.md">{t("Asset credits")}</Outside></>}
  </figcaption>;
}

function BrandPoster({ item }: { item: Project }) {
  const {t} = useLocale();
  const brand = item.brand!;
  return <span className={"brand-poster brand-" + brand.theme}>
    {brand.theme === "atlas" ? <span className="brand-product">
      <img loading="lazy" decoding="async" src={local(brand.preview!)} alt={t("Map of the European regions, taken from Nice Atlas")}/>
    </span> : <span className="brand-product">
      <span className="brand-orbit" aria-hidden="true"/>
      <img loading="lazy" decoding="async" src={local(brand.mark!)} alt={item.name + t(" original logo")}/>
      <span className="brand-seal" aria-hidden="true">{brand.theme === "devchat" ? "DC / 01" : "EL / 04"}</span>
    </span>}
    <span className="brand-copy" aria-hidden="true">
      <span className="brand-kicker">{t(brand.theme === "devchat" ? "PRIVATE MESSENGER" : brand.theme === "easy" ? "THE CODING ADVENTURE" : "DISCOVER THE WORLD")}</span>
      {brand.theme === "atlas" ? <span className="atlas-logotype">Атлас<span>.</span></span> :
        <strong className="brand-wordmark">{brand.theme === "devchat" ? <>Dev<span>Chat</span></> : <>easy<span>learn</span></>}</strong>}
      <span className="brand-tagline">{t(brand.label)}</span>
      {brand.theme === "easy" ? <span className="brand-languages"><b>HTML</b><b>CSS</b><b>JS</b><b>PY</b></span> :
        brand.theme === "atlas" ? <span className="atlas-stats"><span><b>03</b> {t("CONTINENTS")}</span><span><b>12</b> {t("REGIONS")}</span><span><b>55</b> {t("COUNTRIES")}</span></span> :
        <span className="brand-edition"><i/> {t("INVITE ONLY / LIQUID GLASS")}</span>}
    </span>
  </span>;
}

function KineticPoster() {
  const {t} = useLocale();
  return <span className="kinetic-poster">
    <span className="kinetic-triptych">
      <span className="kinetic-plate"><img loading="lazy" decoding="async" src={local("/print-2.webp")} alt={t("Red Matter, a procedural red material study")}/><span aria-hidden="true"><b>02</b> RED MATTER</span></span>
      <span className="kinetic-plate"><img loading="lazy" decoding="async" src={local("/print-3.webp")} alt={t("Orbital Index, layered silver ellipses")}/><span aria-hidden="true"><b>03</b> ORBITAL INDEX</span></span>
      <span className="kinetic-plate"><img loading="lazy" decoding="async" src={local("/print-4.webp")} alt={t("Soft Static, a violet generative particle field")}/><span aria-hidden="true"><b>04</b> SOFT STATIC</span></span>
    </span>
    <span className="kinetic-poster-copy" aria-hidden="true">
      <span className="kinetic-poster-kicker">{t("ACT II")} <b/> {t("DIGITAL EXHIBITION / SIX PRINTS")}</span>
      <strong className="kinetic-poster-title">KINETIC <small>//</small> ARCHIVE</strong>
    </span>
  </span>;
}

function TrainPoster() {
  const {t} = useLocale();
  return <span className="train-poster">
    <img className="train-panorama" loading="lazy" decoding="async" src={local("/work/last-train-depot.webp")}
      alt={t("Original Last Train pixel-art railway depot, illuminated at night")}/>
    <span className="train-poster-copy" aria-hidden="true">
      <span className="train-poster-kicker">{t("✦ THE WORLD MOVES WHEN YOU DO")}</span>
      <strong className="train-poster-title">LAST TRAIN</strong>
      <span className="train-poster-tagline">{t("Make the journey count.")}</span>
      <span className="train-poster-route"><span>{t("DEPARTURE")}</span><span className="train-poster-track"/><span>{t("ARRIVAL")}</span></span>
    </span>
    <span className="train-emblem" aria-hidden="true">
      <svg viewBox="0 0 48 28" fill="currentColor" shapeRendering="crispEdges">
        <path d="M2 4h18v3h-2v9h5V9h10V7h-2V4h9v3h-2v3h3v8h3v3H2v-4h2V7H2zm6 4v6h6V8z" fillRule="evenodd"/>
        <path d="M6 21h8v4H6zm13 0h8v4h-8zm13 0h7v4h-7zM1 26h46v2H1zM30 0h6v2h-6zm-9 1h6v2h-6z"/>
      </svg>
      <span>V1.5.0</span>
    </span>
  </span>;
}

function SignalPoster({ item }: { item: Project }) {
  const {t} = useLocale();
  // A single full-bleed gameplay frame, presented as a theatrical title card.
  return <span className="signal-poster">
    <img loading="lazy" decoding="async" src={local(item.chapterTwo!.image)} alt={item.chapterTwo!.alt} width="1280" height="720"/>
    <span className="signal-frequency" aria-hidden="true">
      <svg width="24" height="16" viewBox="0 0 24 16" fill="none"><path d="M0 8h3l2-4 3 9 3-12 3 14 3-10 2 3h5" stroke="currentColor" strokeWidth="1.3"/></svg>
      87.6 MHz
    </span>
    <span className="signal-poster-copy" aria-hidden="true">
      <span className="signal-edition">{t("TWO CHAPTERS / ONE FREQUENCY")}</span>
      <strong className="signal-title">DEAD<span>SIGNAL</span></strong>
      <span className="signal-index"><span>I <b>RELAY 07</b></span><span>II <b>BELOW THE SIGNAL</b></span></span>
    </span>
  </span>;
}

function SignalChapters({ item }: { item: Project }) {
  const {t} = useLocale();
  return <div className="signal-chapters">
    <div className="signal-chapter">
      <img loading="lazy" decoding="async" src={local(item.image)} alt={item.alt} width="1280" height="720"/>
      <span>{t("CHAPTER I")} <strong>RELAY 07 / PSX</strong></span>
    </div>
    <div className="signal-chapter">
      <img loading="lazy" decoding="async" src={local(item.chapterTwo!.image)} alt={item.chapterTwo!.alt} width="1280" height="720"/>
      <span>{t("CHAPTER II")} <strong>BELOW THE SIGNAL / BODYCAM</strong></span>
    </div>
  </div>;
}

function FutureArt({ item }: { item: Project }) {
  const frame = useRef<HTMLSpanElement>(null);
  const visible = useInView(frame);
  // The complete still and the clipped rotor share one local texture.
  return <span className="future-art" ref={frame} data-visible={visible}>
    <img loading="lazy" decoding="async" src={local(item.image)} alt={item.alt} width="1440" height="900"/>
    <img loading="lazy" decoding="async" src={local(item.image)} alt="" className="rotor" width="1440" height="900"/>
  </span>;
}

function FutureConnection({ item }: { item: Project }) {
  const {t, language} = useLocale();
  // A lightweight interpretation of the WaTY × RZY identity bridge
  // from the published /more chapter. The rotor reuses the same cover texture.
  return <section className="future-identity" aria-label={t("WaTY and RZY collaboration")}>
    <div className="future-identity-heading">
      <span className="mono">{t("03 / Connection")}</span>
      <span className="mono">WaTY × RZY</span>
    </div>
    <Outside className="future-identity-link" href="https://waty-r.github.io/future-me/more/"
      aria-label={t("Explore the interactive WaTY and RZY connection on Future / Me")}>
      <span className="future-identity-plate future-identity-waty">
        <span className="future-identity-code mono">FM–01 <i aria-hidden="true"/></span>
        <strong>WaTY</strong>
        <span className="future-identity-person">{language === "ru" ? "Давит Айвазян" : "Davit Ayvazyan"}</span>
      </span>
      <span className="future-identity-coupler" aria-hidden="true">
        <span className="future-identity-rotor" style={{ backgroundImage: "url(" + local(item.image) + ")" }}/>
      </span>
      <span className="future-identity-plate future-identity-rzy">
        <span className="future-identity-code mono">FM–02 <i aria-hidden="true"/></span>
        <strong>RZY</strong>
        <span className="future-identity-person">{language === "ru" ? "Сурен Айвазян" : "Suren Ayvazyan"}</span>
      </span>
    </Outside>
    <p className="future-identity-caption">
      {t("Two identities joined by one mechanism. Explore the original interactive scene")}
      <ArrowUpRight aria-hidden="true" size={15}/>
    </p>
  </section>;
}

export function ProjectDetails({ item: source, close }: { item: Project; close: () => void }) {
  const {t, language} = useLocale();
  const item = localizeProject(projects.find(p=>p.id===source.id) ?? source, language);
  const future = item.id === "future-me";
  return <Dialog close={close} label={t("Project / ") + number(projects.findIndex(p => p.id === item.id) + 1)}>
    <div className={future ? "detail future-detail" : "detail"}>
      <figure>
        {future ? <FutureArt item={item}/> : item.chapterTwo ? <SignalChapters item={item}/> : <img src={local(item.image)} alt={item.alt}/>}
        <Credit item={item}/>
      </figure>
      <div>
        <span className="status mono">{item.status}</span>
        <h2 id="dialog-title">{item.name}</h2>
        <p>{item.summary}</p>
        {future ? <>
          <h3><span className="mono">01</span> {t("The mark")}</h3>
          <p>{item.insight}</p>
          <h3><span className="mono">02</span> Future Engine</h3>
        </> : <h3>{item.insight}</h3>}
        <p>{item.detail}</p>
        <p className="stack">{item.stack.join(" · ")}</p>
        <Links item={item}/>
      </div>
    </div>
    {future && <FutureConnection item={item}/>}
  </Dialog>;
}

type Props = {
  native: boolean;
  reduced: boolean;
  select: (item: Project) => void;
  navigate: (y: number, immediate?: boolean) => void;
};

export function Gallery({ native, reduced, select, navigate }: Props) {
  const {t, language} = useLocale();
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
      // On rotation, the sections above can shrink by more than a screen.
      // Keep a focused card in view without pulling readers back from elsewhere.
      let visible = false, width = viewport.clientWidth;
      const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
      visibility.observe(viewport);
      const resize = new ResizeObserver(() => {
        measure();
        const target = document.activeElement;
        if (visible && width !== viewport.clientWidth && target instanceof HTMLElement && viewport.contains(target)) {
          const box = target.getBoundingClientRect();
          if (box.bottom <= 0 || box.top >= innerHeight) {
            target.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
          }
        }
        width = viewport.clientWidth;
        setCurrent(Math.round(viewport.scrollLeft / step.current));
      });
      resize.observe(viewport);
      return () => { resize.disconnect(); visibility.disconnect(); };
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
          <div><span className="section-tag mono">{t("02 / Work")}</span><h2 id="work-title">{t("Selected projects")}</h2></div>
          <div className="paging">
            <button className="round" disabled={current === 0} aria-label={t("Previous project")} onClick={() => jump(current - 1)}><ArrowLeft/></button>
            <button className="round" disabled={current >= limit} aria-label={t("Next project")} onClick={() => jump(current + 1)}><ArrowRight/></button>
          </div>
        </div>
        <div className="gallery-window" onScroll={e => {
          if (!trigger.current) setCurrent(Math.round(e.currentTarget.scrollLeft / step.current));
        }}>
          <div className="track" ref={track}>
            {projects.map((source, i) => { const item = localizeProject(source, language); return <article className="project" key={item.id}
              onFocus={e => {
                if (!e.target.matches(":focus-visible")) return;
                const visible = projects.length - limit;
                if (i < current || i >= current + visible) jump(i < current ? i : i - visible + 1, true);
              }}>
              <button className={item.id === "future-me" ? "cover future-cover" : "cover"}
                aria-label={number(i + 1) + t(" – View ") + item.name + t(" details")} aria-haspopup="dialog"
                onClick={() => select(item)}>
                {item.id === "future-me" ? <FutureArt item={item}/> : item.id === "dead-signal" ? <SignalPoster item={item}/> : item.id === "last-train" ? <TrainPoster/> : item.id === "kinetic" ? <KineticPoster/> : item.brand ? <BrandPoster item={item}/> :
                  <img loading="lazy" decoding="async" src={local(item.image)} alt={item.alt}/>}
                <span className="mono">{number(i + 1)}</span><i><Plus size={21}/></i>
              </button>
              <div className="project-title"><h3>{item.name}</h3><span className="status mono">{item.status}</span></div>
              <p>{item.summary}</p>
              <span className="stack">{item.stack.join(" · ")}</span>
              <div className="project-foot">
                <button className="text-link" aria-haspopup="dialog" aria-label={t("Inside project ") + item.name} onClick={() => select(item)}>{t("Inside project")} <Plus size={16}/></button>
                <Links item={item}/>
              </div>
            </article>})}
          </div>
        </div>
        <div className="gallery-footer">
          <div className="progress mono" aria-hidden>{number(current + 1)}
            {projects.length - limit > 1 && " – " + number(current + projects.length - limit)}<div>
            <i style={{ width: 100 / (limit + 1) + "%", transform: "translateX(" + current * 100 + "%)" }}/>
          </div>{number(projects.length)}</div>
          <GptGraffiti/>
        </div>
      </div>
    </div>
  </section>;
}
