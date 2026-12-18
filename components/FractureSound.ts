import type { Charge } from "@/lib/charge";
import { CueTracker, type Act } from "@/lib/fracture-timeline";

type Group = { gate: GainNode; sources: Set<AudioScheduledSourceNode> };
type Voice = { pitch: AudioParam; level: AudioParam };
type Stroke = {
  from: number; to?: number; volume: number; length: number;
  attack?: number; delay?: number; pan?: number; sweep?: number; noise?: number;
};

// All voices terminate at a group gate. Muting a group can therefore fade
// notes even during their attack, including the staggered, not-yet-started ones.
export function createFractureSound(context: BaseAudioContext, master: GainNode, ambient: GainNode) {
  const tracker = new CueTracker();
  const ceiling = context.createWaveShaper();
  // Keep the quiet layers linear. The six ambient voices sum to at most
  // 0.50, so even a worst-case coincident peak stays below .90 at master .67.
  ceiling.curve = Float32Array.from({length:2049}, (_, i) => {
    const x = i/1024 - 1, a = Math.abs(x);
    return Math.sign(x)*(a < .45 ? a : .45 + .37*Math.tanh((a-.45)/.37));
  });
  ceiling.connect(master);
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noise.getChannelData(0);
  let seed = 73;
  for (let i=0; i<samples.length; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    samples[i] = seed / 2147483648 - 1;
  }

  let group: Group | undefined, tones: Voice[] = [];
  // Closing or suspending a context can suppress onended, including for
  // sources already fading out in a previous group.
  const releases = new Set<() => void>();
  let previous = 0, moved = 0;
  const now = () => context.currentTime;
  const duck = (value: number) => ambient.gain.setTargetAtTime(value,now(),value === 1 ? .32 : .06);

  function start(source: AudioScheduledSourceNode, output: AudioNode, pan: number, time: number) {
    if (!group) {
      group = {gate:context.createGain(),sources:new Set()};
      group.gate.connect(ceiling);
    }
    const owner = group;
    const level = context.createGain(), stereo = context.createStereoPanner();
    stereo.pan.value = pan;
    level.gain.value = 0;
    output.connect(level).connect(stereo).connect(owner.gate);
    owner.sources.add(source);
    const release = () => {
      if (!releases.delete(release)) return;
      source.onended = null;
      source.disconnect();
      if (output !== source) output.disconnect();
      level.disconnect();
      stereo.disconnect();
      owner.sources.delete(source);
      if (!owner.sources.size) {
        owner.gate.disconnect();
        if (group === owner) group = undefined;
      }
    };
    releases.add(release);
    source.onended = release;
    source.start(time);
    return { level:level.gain, pan:stereo.pan };
  }

  function silence(immediate = false) {
    const current = group;
    group = undefined;
    tones = [];
    previous = 0;
    if (current) {
      const t = now(), end = t + (immediate ? 0 : .024);
      current.gate.gain.setValueAtTime(1,t);
      current.gate.gain.linearRampToValueAtTime(0,end);
      for (const source of current.sources) source.stop(end);
    }
    if (immediate) for (const release of releases) release();
  }

  function charge(fraction: number) {
    const t = now();
    if (!tones.length) {
      duck(.75);
      tones = [-.27,.27,0].map((pan,i) => {
        const osc = context.createOscillator();
        osc.frequency.value = i===2 ? 330 : 82;
        const {level} = start(osc,osc,pan,t);
        return {level,pitch:osc.frequency};
      });
    }
    if (fraction > previous) moved = t;
    const active = t-moved < .14;
    if (fraction === previous && active) return;
    previous = fraction;
    const root = 82.4 + 82.4*fraction*fraction;
    const pressure = (.018+.066*fraction) * (active ? 1 : .32);
    tones.forEach(({level,pitch},i) => {
      const hz = i===2 ? 4*root : root + i*(1.2+5*fraction);
      pitch.setTargetAtTime(hz,t,.048);
      level.setTargetAtTime(pressure*(i===2 ? fraction*.23 : 1),t,.046);
    });
  }

  function hit({from,to=from,volume,length,attack=.005,delay=0,pan=0,sweep=pan,noise:q}: Stroke) {
    const t = now()+delay;
    let source: AudioScheduledSourceNode, output: AudioNode, pitch: AudioParam;
    if (q !== undefined) {
      const src = context.createBufferSource(), filter = context.createBiquadFilter();
      src.buffer = noise;
      filter.type = "bandpass";
      filter.Q.value = q;
      src.connect(filter);
      source = src;
      output = filter;
      pitch = filter.frequency;
    } else {
      const osc = context.createOscillator();
      output = source = osc;
      pitch = osc.frequency;
    }
    const voice = start(source,output,pan,t);
    voice.pan.setValueAtTime(pan,t);
    voice.pan.linearRampToValueAtTime(sweep,t+length);
    pitch.setValueAtTime(from,t);
    pitch.exponentialRampToValueAtTime(to,t+length*.8);
    voice.level.setValueAtTime(0,t);
    voice.level.linearRampToValueAtTime(volume,t+attack);
    voice.level.exponentialRampToValueAtTime(.0001,t+length);
    source.stop(t+length+.01);
  }

  function play(act: Act, quiet: boolean) {
    switch (act) {
      case "earthquake":
        silence();
        duck(.28);
        hit({from:48,to:66,volume:.155,length:.91,attack:.51,pan:-.15,sweep:.2});
        hit({from:89,to:107,volume:.077,length:.81,attack:.47});
        hit({from:150,to:540,volume:.39,length:.84,attack:.53,noise:.8,pan:.47,sweep:-.42});
        hit({from:580,to:975,volume:.038,length:.71,attack:.54,pan:-.45,sweep:.25});
        break;
      case "fracture":
        // A single strike: body, shearing edge, air, then inharmonic steel.
        hit({from:155,to:42,volume:.55,length:.54,attack:.004});
        hit({from:77,to:47,volume:.31,length:.81,attack:.028});
        hit({from:3300,to:1200,volume:.5,length:.18,attack:.002,noise:.64});
        hit({from:880,to:155,volume:.48,length:.67,attack:.009,noise:.53});
        hit({from:433,to:419,volume:.12,length:.66,pan:-.24});
        hit({from:1016,to:995,volume:.065,length:.53,pan:.28});
        break;
      case "flight":
        [1321,783,2110,973,1656].forEach((from,i) => {
          const delay = [0,.058,.164,.251,.406][i], pan = [-.8,.59,-.38,.23,.87][i];
          hit({from,to:from*.969,volume:.079-i*.008,length:.25+i*.041,attack:.002,delay,pan});
          hit({from:from*2.41,volume:.026,length:.119,attack:.003,delay,pan});
        });
        break;
      case "collapse":
        hit({from:1220,to:143,volume:.34,length:.7,attack:.4,noise:1.2,pan:-.7,sweep:.22});
        hit({from:620,to:80,volume:.11,length:.63,attack:.22,pan:.58,sweep:0});
        hit({from:223,to:52,volume:.17,length:.66,attack:.33});
        break;
      case "unbound":
        if (quiet) silence();
        duck(1);
        [220,329.63,554.37,987.77,1320].forEach((hz,i) => {
          hit({from:hz*.997,to:hz,volume:(quiet ? .05 : .14)/(1+i*.52),length:1.72-i*.13,
            attack:.08+i*.014,delay:i*.023,pan:[0,.38,-.42,.62,-.65][i]});
        });
    }
  }

  function stop(immediate = false) {
    tracker.reset();
    silence(immediate);
    duck(1);
  }

  return {
    update(state: Charge, reduced: boolean, suspended = false) {
      const cue = tracker.next(state,reduced);
      if (suspended) return;
      if (cue === "stop") stop();
      else if (cue === "charge") charge(state.fraction);
      else if (cue) play(cue,reduced);
    },
    stop,
    // Keep the cue cursor in step with the picture. Resuming within an act
    // must not trigger its attack a second time.
    suspend() { silence(true); duck(1); },
    dispose() { stop(true); ceiling.disconnect(); },
  };
}
