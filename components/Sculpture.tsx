"use client";

import { createRoot, extend, useFrame } from "@react-three/fiber";
import { subscribe, governor } from "./timing";
import { studio } from "./studio";
import { Float } from "@react-three/drei/core/Float";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { fluid, polish, sculpture } from "./metal";
import type { Charge } from "@/lib/charge";
import type { createEffect } from "./Unbound";
import { createFracture } from "./Fracture";

extend({
  Mesh: THREE.Mesh, Group: THREE.Group, DirectionalLight: THREE.DirectionalLight,
  PlaneGeometry: THREE.PlaneGeometry, ShaderMaterial: THREE.ShaderMaterial,
  MeshPhysicalMaterial: THREE.MeshPhysicalMaterial,
});

export type Controls = { x: number; y: number; turn: number; pitch: number; };
type Props = {
  shape: number; controls: Controls; reduced: boolean; active: boolean;
  status: (ok: boolean) => void; charge: Charge; syncSound: (state: Charge, reduced: boolean) => void;
};
type Effect = ReturnType<typeof createEffect>;

function Model({ shape, controls, reduced, tier, charge, effect }: Props & { tier: number; effect?: Effect }) {
  const group = useRef<THREE.Group>(null);
  const original = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => sculpture(shape), [shape]);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock, gl }, dt) => {
    const t = reduced ? 0 : clock.elapsedTime;
    const rev = [shape, tier, reduced].join(",");
    if(gl.domElement.dataset.render !== rev) gl.domElement.dataset.render = rev;
    uniforms.time.value = t;
    const node = group.current!;
    const speed = reduced ? 1 : 1 - Math.exp(-Math.min(.1, dt)*6);
    const scroll = reduced ? 0 : Math.min(1, window.scrollY / window.innerHeight);
    node.rotation.y += (controls.turn + controls.x*.23 + Math.sin(t*.35)*.13 + scroll*1.15 - node.rotation.y)*speed;
    node.rotation.x += (controls.pitch + controls.y*.18 + Math.sin(t*.43)*.08 - scroll*.5 - node.rotation.x)*speed;
    node.rotation.z = Math.sin(t*.25)*.065 - scroll*.33;
    if (charge && effect) effect.update(original.current!, charge, t, reduced);
  });
  return <>
    {tier > 0 && <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2,2]} />
      <shaderMaterial {...fluid} uniforms={uniforms} depthWrite={false} transparent />
    </mesh>}
    <directionalLight position={[3, 6, 3]} intensity={1.7} />
    <directionalLight position={[-4, -2, 1]} intensity={1.5} color="#227dff" />
    <Float speed={reduced ? 0 : 1.45} rotationIntensity={0} floatIntensity={.44}>
      <group ref={group}>
        <mesh ref={original} geometry={geometry}>
          <meshPhysicalMaterial key={tier} color="#cbd8e1" roughness={.24} metalness={.95} dispersion={tier === 2 ? .7 : 0}
            iridescence={tier === 2 ? .6 : 0} clearcoat={tier ? .8 : 0} ior={1.48}
            onBeforeCompile={s => { polish(s, tier); effect?.compile(s); }}
            customProgramCacheKey={() => (effect ? "archive-metal" : "metal") + tier} />
        </mesh>
      </group>
    </Float>
  </>;
}

export default function Sculpture(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const current = useRef(props);
  current.current = props;
  useEffect(() => {
    const canvas = ref.current!;
    let closed = false, lost = false, dirty = true;
    let dispose = () => {};
    let effect: Effect | undefined;
    let fracture: ReturnType<typeof createFracture> | undefined;
    function clearFracture() {
      fracture?.dispose();
      fracture = undefined;
    }
    const fail = () => {
      if (closed) return;
      clearFracture();
      lost = true;
      canvas.style.visibility = "hidden";
      current.current.status(false);
      effect?.dispose();
      dispose();
      dispose = () => {};
    };
    // Defer creation past React's development-only strict effect replay.
    const init = async () => {
      if (current.current.charge) {
        const { createEffect } = await import("./Unbound");
        if (closed) return;
        effect = createEffect();
      }
      const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "high-performance" });
      const fallback = () => {
        lost = true; canvas.style.visibility = "hidden";
        canvas.parentElement!.classList.remove("live");
        current.current.status(false);
      };
      if (!context) { fallback(); return; }
      const root = createRoot(canvas);
      const gl = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      if (effect) gl.debug.onShaderError = () => { throw new Error("Sculpture shader compilation failed"); };
      let tier = 2, elapsed = 0, last = "", lastProps: Props | undefined;
      let measure = governor();
      function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        const dpr = Math.min([1,1.35,2][tier], Math.max(1,window.devicePixelRatio));
        void root.configure({ gl, size: { width: w, height: h, top: 0, left: 0 }, dpr: [1,dpr],
          frameloop: "never", flat: true, camera: { position: [0,0,16], fov: 31.5 } });
        canvas.dataset.quality = String(tier);
        dirty = true;
      }
      const onLoss = (e: Event) => {
        e.preventDefault();
        clearFracture();
        fallback();
        studio.renderer = null;
        effect?.dispose();
        // Detach the old context's WebGLGeometries listeners before Three
        // rebuilds its attribute and VAO caches on webglcontextrestored.
        state.getState().scene.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          node.geometry.dispose();
          for (const material of [node.material].flat()) material.dispose();
        });
      };
      const onRestore = () => {
        lost = false; dirty = true;
        canvas.style.visibility = ""; resize();
      };
      const io = new ResizeObserver(resize);
      dispose = () => { io.disconnect(); root.unmount(); };
      await root.configure({ gl, size: { width: canvas.clientWidth, height: canvas.clientHeight, top: 0, left: 0 },
        dpr: [1,2], frameloop: "never", flat: true, camera: { position: [0,0,16], fov: 31.5 } });
      if (closed) return;
      const state = root.render(<Model {...current.current} tier={tier} effect={effect}/>);
      io.observe(canvas.parentElement!);
      canvas.addEventListener("webglcontextlost",onLoss);
      canvas.addEventListener("webglcontextrestored",onRestore);
      let previousEnergy = 0;
      const draw = (dt: number) => {
        const p = current.current;
        if (lost || !state.getState().internal.active) return;
        studio.renderer = gl;
        studio.inHero = p.active;
        if (!p.active) { clearFracture(); return; }
        const charge = p.charge;
        if (charge && charge.phase !== "revealed" && (charge.energy || previousEnergy)) {
          charge.advance(performance.now(), p.reduced, 120);
          if (previousEnergy !== charge.energy) {
            previousEnergy = charge.energy;
            canvas.closest<HTMLElement>(".hero-stage")?.style.setProperty("--energy", String(charge.fraction));
          }
        }
        if (fracture && (p.reduced || charge?.phase !== "disintegrating")) clearFracture();
        // Only the ticker and the cut plates need frames while they completely
        // cover the renderer. Resume just before the bed starts fading out.
        if (fracture && charge && charge.reveal < .57) {
          fracture.frame(charge.reveal);
          return;
        }
        let signature = [p.controls.turn,p.controls.pitch,p.shape,tier].join(",");
        if (charge && p.reduced) signature += "," + charge.phase + "," + charge.energy;
        if (p.reduced && !dirty && last === signature && canvas.dataset.render === [p.shape,tier,p.reduced].join(",")) return;
        if (dirty || p.shape !== lastProps?.shape || p.reduced !== lastProps?.reduced) {
          root.render(<Model {...p} tier={tier} effect={effect}/>);
          lastProps = p; dirty = false; last = "";
        } else {
          lastProps = p; last = signature;
        }
        elapsed += Math.min(50,dt)/1000;
        state.getState().advance(elapsed, false);
        if (!p.reduced && charge?.phase === "disintegrating") {
          try {
            if (!fracture) {
              fracture = createFracture(canvas);
              // Don't use the intentional pause as a low-FPS quality sample.
              measure = governor(tier);
            }
            fracture.frame(charge.reveal);
          } catch {
            // A snapshot failure should leave the live sculpture usable.
            clearFracture();
            charge.skip();
          }
        }
        if (gl.info.render.triangles > 2 && !canvas.parentElement?.classList.contains("live")) {
          canvas.parentElement?.classList.add("live");
          p.status(true);
        }
        if (!p.reduced && !fracture) measure(performance.now(), next => { tier = next; resize(); });
      };
      const stop = subscribe((_,dt) => {
        try { draw(dt); } catch { fail(); return; }
        // Follow the frame that was just presented, including the opaque
        // interval where the compositor alone advances the fracture.
        const p = current.current;
        if (!lost && p.active) p.syncSound(p.charge,p.reduced);
      });
      dispose = () => {
        stop(); io.disconnect(); studio.renderer = null;
        canvas.removeEventListener("webglcontextlost",onLoss);
        canvas.removeEventListener("webglcontextrestored",onRestore);
        root.unmount();
      };
    };
    const start = setTimeout(() => { void init().catch(fail); },0);
    return () => { closed = true; clearTimeout(start); clearFracture(); effect?.dispose(); dispose(); };
  }, []);
  return <canvas ref={ref} aria-hidden style={{width:"100%",height:"100%"}}/>;
}
