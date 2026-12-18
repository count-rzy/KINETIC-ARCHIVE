import { useCallback, useEffect, useRef, useState } from "react";
import { createFractureSound } from "./FractureSound";
import type { Charge } from "@/lib/charge";

export function createMix(context: BaseAudioContext) {
  const analyzer = context.createAnalyser();
  analyzer.fftSize = 2048;
  const gain = context.createGain(), ambient = context.createGain();
  gain.gain.value = 0;
  ambient.connect(gain).connect(analyzer).connect(context.destination);
  const sources = [110, 164.81, 220.45, 277.18, 329.63, 493.88].flatMap((hz, i) => {
    const osc = context.createOscillator(), lfo = context.createOscillator();
    const amp = context.createGain(), depth = context.createGain();
    osc.frequency.value = hz;
    amp.gain.value = .065 - i * .008;
    depth.gain.value = amp.gain.value*.85;
    lfo.frequency.value = .057 + i*.019;
    lfo.connect(depth).connect(amp.gain);
    osc.connect(amp).connect(ambient);
    lfo.start(); osc.start();
    return [lfo,osc,depth,amp];
  });
  const score = createFractureSound(context,gain,ambient);
  return {
    analyzer, score,
    enable() { gain.gain.setTargetAtTime(.67,context.currentTime,.38); },
    mute() {
      const t = context.currentTime;
      const level = gain.gain.value;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(level,t);
      gain.gain.linearRampToValueAtTime(0,t+.024);
      score.stop();
    },
    dispose() {
      score.dispose();
      for (const node of sources) {
        if ("stop" in node) node.stop();
        node.disconnect();
      }
      ambient.disconnect(); gain.disconnect(); analyzer.disconnect();
    }
  };
}

type Session = ReturnType<typeof createMix> & { context: AudioContext };

export function useSound() {
  const audio = useRef<Session | null>(null);
  const closing = useRef(new Map<Session,number>());
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const close = useCallback((session: Session) => {
    clearTimeout(closing.current.get(session));
    closing.current.delete(session);
    session.context.onstatechange = null;
    session.dispose();
    void session.context.close();
  }, []);
  const toggle = useCallback(async () => {
    const previous = audio.current;
    if (previous) {
      audio.current = null;
      setPlaying(false);
      previous.mute();
      closing.current.set(previous,window.setTimeout(()=>close(previous),65));
      return;
    }
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const session = { context, ...createMix(context) };
      audio.current = session;
      context.onstatechange = () => {
        if (session.context.state !== "running") session.score.suspend();
      };
      await context.resume();
      if (audio.current !== session) return;
      session.enable();
      setFailed(false);
      setPlaying(true);
    } catch {
      if (context && audio.current?.context === context) { close(audio.current); audio.current = null; }
      else if (context && context.state !== "closed") void context.close();
      setFailed(true);
    }
  }, [close]);
  const sync = useCallback((state: Charge, reduced: boolean) => {
    const session = audio.current;
    if (session) session.score.update(state,reduced,session.context.state !== "running");
  }, []);
  useEffect(() => {
    const leave = () => {
      if (audio.current) close(audio.current);
      audio.current = null;
      for (const session of closing.current.keys()) close(session);
    };
    const hide = () => { leave(); setPlaying(false); };
    window.addEventListener("pagehide",hide);
    return () => { window.removeEventListener("pagehide",hide); leave(); };
  }, [close]);
  return { audio, playing, failed, toggle, sync };
}
export type Sound = ReturnType<typeof useSound>;
