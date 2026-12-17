import gsap from "gsap";
import { useEffect, useState, type RefObject } from "react";

export function subscribe(callback: (time: number, dt: number) => void) {
  const frame = (time: number, dt: number) => {
    if (!document.hidden) callback(time, Math.min(120, dt));
  };
  gsap.ticker.add(frame);
  return () => { gsap.ticker.remove(frame); };
}

export function useVisible(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [ref]);
  return visible;
}

export function useMedia(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = matchMedia(query);
    const update = () => setMatches(list.matches);
    update(); list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// Render tiers have separate degradation/recovery thresholds to avoid rapid oscillation.
export function governor(initialTier = 2) {
  let frames = 0, start = 0, good = 0, tier = initialTier;
  return (now: number, change: (tier: number) => void) => {
    if (!start || now-start > 3500) { start = now; frames = 0; return; }
    frames++;
    if (now - start < 1300) return;
    const rate = frames*1000/(now-start);
    const next = rate < 48 ? Math.max(0, tier-1) : rate > 57 && ++good >= 4 ? Math.min(2,tier+1) : tier;
    if (rate <= 57 || next !== tier) good = 0;
    if (tier !== next) { tier = next; change(tier); }
    start = now; frames = 0;
  };
}
