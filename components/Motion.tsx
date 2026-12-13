"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, Flip);

export function useScroll(reduced: boolean, touch: boolean, blocked: boolean) {
  const smooth = useRef<Lenis | null>(null);
  useLayoutEffect(() => {
    const words = gsap.utils.toArray<HTMLElement>(".manifesto-copy span");
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      words.forEach(word => word.style.removeProperty("color"));
      return;
    }
    const native = touch || matchMedia("(pointer: coarse), (hover: none), (max-width:800px)").matches;
    const lenis = native ? null : new Lenis({ lerp: .105, smoothWheel: true, anchors: true, allowNestedScroll: true });
    smooth.current = lenis;
    const tick = (seconds: number) => lenis?.raf(seconds * 1000);
    lenis?.on("scroll", ScrollTrigger.update);
    if (lenis) gsap.ticker.add(tick);
    // Journey links use pushState to keep native anchor jumps out of Lenis.
    let restoreFrame = 0;
    const restore = () => {
      cancelAnimationFrame(restoreFrame);
      const target = document.getElementById(location.hash.slice(1));
      if (target && history.state?.journey) {
        restoreFrame = requestAnimationFrame(() => lenis?.scrollTo(target, { immediate: true, force: true }));
      }
    };
    if (lenis) window.addEventListener("popstate", restore);
    const ctx = gsap.context(() => {
      gsap.fromTo(words, { color: "#27272A" }, { color: "#FFFFFF", ease: "none", stagger: .1, duration: .52,
        scrollTrigger: native
          ? { trigger: ".statement", start: "top 95%", end: "top 30%", scrub: .25 }
          : { trigger: ".statement", refreshPriority: 1, pin: true, start: "top top", end: "+=105%", scrub: .4, anticipatePin: 1 } });
    });
    let speed = 0, direction = 1, percent = 0, previous = scrollY;
    const bands = gsap.utils.toArray<HTMLElement>(".band");
    let inView = false;
    const observer = new IntersectionObserver(([entry]) => inView = entry.isIntersecting);
    observer.observe(bands[0].parentElement!);
    const move = (_: number, delta: number) => {
      if (!inView) return;
      const v = Math.max(-36,Math.min(36,lenis?.velocity ?? scrollY-previous));
      previous=scrollY;
      if (Math.abs(v) > .5) direction = Math.sign(v);
      speed += (v - speed)*.085;
      percent = (percent + (direction*.0019 + speed*.00034)*Math.min(48,delta) + 50) % 50;
      bands.forEach((el, i) => {
        el.style.transform = "translate3d(" + (i ? percent-50 : -percent) + "%,0,0) skewX(" + (i ? speed : -speed)*.32 + "deg)";
      });
    };
    gsap.ticker.add(move);
    const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      cancelAnimationFrame(raf); observer.disconnect(); gsap.ticker.remove(move); gsap.ticker.remove(tick);
      window.removeEventListener("popstate",restore); cancelAnimationFrame(restoreFrame);
      ctx.revert(); lenis?.destroy(); smooth.current = null;
      bands.forEach(el=>el.style.removeProperty("transform"));
    };
  }, [reduced,touch]);
  useEffect(() => {
    if (!blocked) return;
    smooth.current?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = prev; smooth.current?.start(); };
  }, [blocked, reduced, touch]);
}

export function Preloader({ done, finish }: { done: boolean; finish: () => void }) {
  const count = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0, wait = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const n = done ? 100 : Math.floor(97*(1-Math.exp(-(now-start)/650)));
      if (count.current) count.current.textContent = String(n).padStart(3,"0");
      if (!done) raf = requestAnimationFrame(draw);
      else wait = window.setTimeout(finish, 120);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); clearTimeout(wait); };
  }, [done, finish]);
  return <div className="curtain" aria-hidden><div/><div/><strong className="mono"><span ref={count}>000</span>%</strong></div>;
}

export function Cursor() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 460, damping: 34, mass: .38 });
  const sy = useSpring(y, { stiffness: 460, damping: 34, mass: .38 });
  const [label, setLabel] = useState("");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = e.target as HTMLElement;
      setVisible(!el.closest("input,textarea,[contenteditable]"));
      const target = el.closest<HTMLElement>("[data-cursor],a,button");
      const badge = target?.dataset.cursor;
      setLabel(badge || (target ? "active" : ""));
      x.set(e.clientX + (badge ? 24 : 0)); y.set(e.clientY + (badge ? 22 : 0));
    };
    const hide = () => setVisible(false);
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", hide);
    return () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", hide); };
  }, [x,y]);
  const badge = label && label !== "active";
  return <motion.div aria-hidden style={{ x: sx, y: sy, opacity: visible ? 1 : 0 }} className="cursor">
    <div className={badge ? "pill" : label}>{badge && label}</div></motion.div>;
}

export function Manifesto() {
  const statement = "We explore the space between design and technology. Here, type moves, surfaces respond, and every interaction leaves a trace.";
  return <section id="manifesto" aria-label="Manifesto">
    <div className="bands" aria-hidden>
      {["Motion design", "Creative code"].map((title,i) => <div key={title} className="band">
        {[0,1].map(n => <div key={n}>{title}<i>✳</i>{i === 0 ? "Spatial computing" : "Interaction"}<i>✳</i></div>)}
      </div>)}
    </div>
    <div className="shell statement">
      <div className="section-tag mono"><i/> 01 / Manifesto</div>
      <p className="manifesto-copy">{statement.split(" ").map((word,i) => <span key={i}>{word} </span>)}</p>
      <a className="mono" href="#showcase">[ View selected work ↓ ]</a>
    </div>
  </section>;
}
