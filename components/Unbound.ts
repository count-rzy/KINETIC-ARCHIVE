import * as THREE from "three";
import type { Charge } from "@/lib/charge";
import { studio } from "./metal";

const tau = Math.PI * 2;
const smooth = THREE.MathUtils.smoothstep;

// A continuous, asymmetric surface. Sample the same radial function on
// either side of each vertex so the polished highlights cross the UV seam.
function liquidCore() {
  const geometry = new THREE.SphereGeometry(1, 144, 96);
  const { position, normal } = geometry.attributes;
  const radius = ({ x, y, z }: THREE.Vector3) => 2.13
    + .35 * Math.sin(3.6*x + 1.7*z) * Math.cos(3.1*y - 1.8*x)
    + .22 * Math.sin(4.7*z - 2.9*y + x) + .12 * Math.cos(6*x + 4*y + z)
    + .18 * (y*y - x*x);
  const n = new THREE.Vector3(), axis = new THREE.Vector3(), u = axis.clone(), v = axis.clone();
  const p = n.clone(), q = n.clone();
  function surface(out: THREE.Vector3, along: THREE.Vector3, step: number) {
    out.copy(n).addScaledVector(along, step).normalize();
    return out.multiplyScalar(radius(out));
  }
  function tangent(direction: THREE.Vector3) {
    surface(p, direction, .001);
    surface(q, direction, -.001);
    direction.subVectors(p, q);
  }
  for (let i = 0; i < position.count; i++) {
    n.fromBufferAttribute(position, i).normalize();
    axis.set(0, 1, 0);
    if (Math.abs(n.y) > .95) axis.set(1, 0, 0);
    u.crossVectors(axis, n).normalize();
    v.crossVectors(n, u);
    tangent(u);
    tangent(v);
    p.crossVectors(u, v).normalize();
    normal.setXYZ(i, p.x, p.y, p.z);
    n.multiplyScalar(radius(n));
    position.setXYZ(i, n.x, n.y, n.z);
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 eye, field, N;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        eye = -view.xyz;
        field = position;
        N = normalMatrix * normal;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: studio + `
      varying vec3 eye, field, N;
      void main() {
        vec3 n = normalize(N), e = normalize(eye);
        float rim = 1. - clamp(dot(e,n),0.,1.);
        vec3 reflection = lightbox(reflect(-e,n), vec2(0.));
        vec3 tint = mix(vec3(.64,.83,1.), vec3(.44,1.,1.3), .5+.5*sin(rim*11.+field.y));
        vec3 col = pow(reflection,vec3(1.25)) * tint + vec3(.005,.016,.05);
        col += vec3(.06,.48,1.) * pow(rim,2.4);
        float arc = field.y + .29*field.x + .14*sin(3.*field.z);
        float aa = max(.001, fwidth(arc));
        col += vec3(.03,.62,1.5) * (strip(arc,.008,aa)+.28*strip(arc-.065,.003,aa));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}

// Three slotted instrument rings and their graduations share one draw call.
function orbits() {
  const points: number[] = [], colors: number[] = [];
  const point = new THREE.Vector3();
  function mark(angle: number, r: number, tilt: number, roll: number, light: number) {
    point.set(Math.cos(angle)*r, Math.sin(angle)*r*Math.cos(tilt), Math.sin(angle)*r*Math.sin(tilt));
    points.push(point.x*Math.cos(roll)-point.y*Math.sin(roll), point.y*Math.cos(roll)+point.x*Math.sin(roll), point.z);
    colors.push(.24*light, .68*light, 1.25*light);
  }
  for (const [r, tilt, roll] of [[3.18, 1.15, .34], [3.56, -.95, -.82], [3.73, .58, 1.08]]) {
    for (let i = 0; i < 360; i++) {
      if (i % 90 < 4) continue;
      const light = i % 90 < 25 ? 1.8 : .45;
      for (const j of [i,i+1]) mark(tau*j/360, r, tilt, roll, light);
      if (i % 5 === 0) {
        mark(tau*i/360, r+.04, tilt, roll, .8);
        mark(tau*i/360, r+(i%30 ? .082 : .19), tilt, roll, 1.2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true }));
}

function build() {
  const group = new THREE.Group();
  const core = liquidCore(), rings = orbits();
  group.add(core, rings);
  return { group, core, rings };
}

export function createEffect() {
  const energy = { value: 0 }, dissolve = { value: 0 };
  let form: ReturnType<typeof build> | undefined;
  function dispose() {
    if (!form) return;
    form.group.removeFromParent();
    for (const part of [form.core, form.rings]) {
      part.geometry.dispose();
      part.material.dispose();
    }
    form = undefined;
  }
  return {
    dispose,
    compile(shader: THREE.WebGLProgramParametersWithUniforms) {
      shader.uniforms.energy = energy;
      shader.uniforms.dissolve = dissolve;
      shader.fragmentShader = "uniform float energy, dissolve;\n" + shader.fragmentShader.replace(
        "outgoingLight = surface;", `
        surface += energy * vec3(.0,.17,.64) * (rim + strip(edge,.01,.1));
        if (dissolve > 0.) {
          float shard = fract(st.x*38.+floor(st.y*12.)*.37);
          if (shard < dissolve) discard;
          surface += vec3(.01,.46,1.) * strip(shard-dissolve,.012,.03);
        }
        outgoingLight = surface;`);
    },
    update(original: THREE.Mesh, charge: Charge, t: number, reduced: boolean) {
      if (!charge.energy && !energy.value && !form) return;
      const e = energy.value = charge.fraction;
      const opening = charge.phase === "disintegrating";
      const found = charge.phase === "revealed";
      const replay = opening && charge.replaying;
      // Hold the original while the page cracks. Emerge beneath the returning UI.
      const p = THREE.MathUtils.clamp((charge.reveal - .43) / .55, 0, 1);
      const implode = !reduced && opening ? smooth(p, .06, .55) : 0;
      dissolve.value = implode;
      original.visible = !replay && !found && implode < 1;
      const compression = reduced ? 0 : smooth(e,.95,1);
      original.scale.setScalar((1 - .17 * compression) * (1 - implode));
      const tremor = reduced || opening ? 0 : smooth(e,.6,.95) * .014;
      original.position.set(Math.sin(t*31)*tremor, Math.cos(t*37)*tremor, 0);
      if (!opening && !found) { dispose(); return; }
      if (!form) {
        form = build();
        original.parent!.add(form.group);
      }
      const { core, rings, group } = form;
      const rise = reduced ? Number(found || replay) : smooth(p, .43, .96);
      const fall = replay && !reduced ? 1 - implode : 0;
      group.visible = !reduced || found || replay;
      core.visible = rise + fall > 0;
      core.scale.setScalar(rise + fall);
      rings.material.opacity = reduced ? 1 : Math.max(fall, smooth(p,.06,.22) * (1 - smooth(p,.34,.55)), rise);
      rings.scale.setScalar(reduced ? 1 : Math.max(1 - implode, smooth(p, .38, .86)));
      rings.rotation.z = t*.076 + (reduced ? 0 : (1 - rise)*.85*implode);
      core.rotation.y = t*.105;
    },
  };
}
