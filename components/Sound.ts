import { useCallback, useEffect, useRef, useState } from "react";

export function useSound() {
  const audio = useRef<{ context: AudioContext; analyzer: AnalyserNode; gain: GainNode } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const toggle = useCallback(async () => {
    try {
      if (audio.current) {
        const { context, gain } = audio.current;
        audio.current = null;
        gain.gain.setTargetAtTime(0, context.currentTime, .045);
        window.setTimeout(() => void context.close(), 300);
        setPlaying(false);
        return;
      }
      const context = new AudioContext();
      const analyzer = context.createAnalyser();
      analyzer.fftSize = 2048;
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(analyzer).connect(context.destination);
      [110, 164.81, 220.45, 277.18, 329.63, 493.88].forEach((hz, i) => {
        const osc = context.createOscillator(), lfo = context.createOscillator();
        const amp = context.createGain(), depth = context.createGain();
        osc.frequency.value = hz;
        amp.gain.value = .065 - i * .008;
        depth.gain.value = amp.gain.value*.85;
        lfo.frequency.value = .057 + i*.019;
        lfo.connect(depth).connect(amp.gain);
        osc.connect(amp).connect(gain);
        lfo.start(); osc.start();
      });
      audio.current = { context, analyzer, gain };
      await context.resume();
      if (audio.current?.context !== context) return;
      gain.gain.setTargetAtTime(.67, context.currentTime, .38);
      setPlaying(true);
    } catch { setFailed(true); }
  }, []);
  useEffect(() => () => { void audio.current?.context.close(); }, []);
  return { audio, playing, failed, toggle };
}
export type Sound = ReturnType<typeof useSound>;
