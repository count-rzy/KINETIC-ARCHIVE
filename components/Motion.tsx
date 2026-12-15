"use client";
import { useCallback, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowDownRight } from "lucide-react";
import { sections } from "@/data/profile";
import { subscribe } from "./timing";

gsap.registerPlugin(ScrollTrigger);

export function useScroll(reduced: boolean, compact: boolean, blocked: boolean) {
  const entered = useRef(false);
  const smooth = useRef<Lenis | null>(null);
  const navigate = useCallback((y: number, immediate = false) => {
    if (smooth.current) smooth.current.scrollTo(y, { immediate, duration: .85, force: true });
    else window.scrollTo({ top: y, behavior: "instant" });
  }, []);

  useLayoutEffect(() => {
    const quiet = reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const native = compact || matchMedia("(pointer: coarse), (hover: none), (max-width: 900px), (max-height: 660px)").matches;
    const lenis = native || quiet ? null : new Lenis({ lerp: .11, smoothWheel: true, anchors: false });
    smooth.current = lenis;
    const untick = lenis && subscribe(seconds => lenis.raf(seconds * 1000));
    lenis?.on("scroll", ScrollTrigger.update);

    const ctx = gsap.context(() => {
      if (quiet) return;
      gsap.fromTo(".manifesto-copy span", { color: "#79889f" }, {
        color: "#f3f7ff", ease: "none", stagger: .1, duration: .52,
        scrollTrigger: { trigger: ".manifesto-copy", start: "top 87%", end: "bottom 60%", scrub: .24 },
      });
      gsap.utils.toArray<HTMLElement>(".band").forEach((band, i) => {
        gsap.fromTo(band, { xPercent: i ? -22 : -2 }, { xPercent: i ? -2 : -22, ease: "none",
          scrollTrigger: { trigger: ".bands", start: "top bottom", end: "bottom top", scrub: .2 } });
      });
    });

    // Native fragment navigation and Lenis must never compete for the same scroll.
    const target = (hash: string) => sections.some(([id]) => "#" + id === hash)
      ? document.getElementById(hash.slice(1)) : null;
    const jump = (el: HTMLElement, immediate: boolean) => {
      lenis?.resize();
      navigate(el.getBoundingClientRect().top + window.scrollY, immediate);
    };
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      const el = link && target(link.hash);
      if (!link || !el) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState({ journey: el.id }, "", link.hash);
      el.focus({ preventScroll: true });
      jump(el, false);
    };
    let frame = 0, disposed = false;
    const restore = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = target(location.hash);
        if (el) jump(el, true);
        else lenis?.scrollTo(scrollY, { immediate: true, force: true });
      });
    };
    document.addEventListener("click", click);
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    const initialHash = location.hash;
    void document.fonts.ready.then(() => {
      if (disposed) return;
      ScrollTrigger.refresh();
      lenis?.resize();
      if (!entered.current && initialHash && initialHash === location.hash) restore();
      entered.current = true;
    });
    return () => {
      disposed = true;
      document.removeEventListener("click", click);
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
      cancelAnimationFrame(frame);
      ctx.revert();
      untick?.();
      lenis?.destroy();
      smooth.current = null;
    };
  }, [reduced, compact, navigate]);

  useLayoutEffect(() => {
    if (!blocked) return;
    const instance = smooth.current;
    instance?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prev;
      instance?.start();
    };
  }, [blocked, compact, reduced]);

  return navigate;
}

export function Manifesto() {
  const statement = "I want to know what happens after a click. Where does the data go? What breaks if the connection drops? I build small experiments, test my assumptions and let the results change the design.";
  return <section id="about" tabIndex={-1} aria-labelledby="about-heading">
    <div className="shell statement">
      <h2 className="section-tag mono" id="about-heading">01 / About</h2>
      <p className="manifesto-copy">{statement.split(" ").map((word, i) => <span key={i}>{word} </span>)}</p>
      <a className="text-link" href="#work">Selected projects <ArrowDownRight size={19}/></a>
    </div>
    <div className="bands" aria-hidden>
      {["Creative engineering", "Interactive systems"].map((title, i) => <div key={title} className="band">
        {[0,1,2].map(n => <div key={n}>{title}<i>✳</i>{i ? "WebGL" : "Full-stack"}<i>✳</i></div>)}
      </div>)}
    </div>
  </section>;
}
