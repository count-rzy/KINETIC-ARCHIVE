import * as THREE from "three";
import { subscribe } from "./timing";

export const studio: { renderer: THREE.WebGLRenderer | null; inHero: boolean } = { renderer: null, inHero: true };

// An unedited impression borrows the offscreen stage only while hovered.
export function ripple(source: HTMLImageElement, target: HTMLCanvasElement, point: {x:number;y:number}, id: number) {
  const image = new THREE.Texture(source);
  image.needsUpdate = true;
  image.generateMipmaps = false;
  image.minFilter = THREE.LinearFilter;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const plane = new THREE.PlaneGeometry(2,2);
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: image }, cursor: { value: new THREE.Vector2() }, time: { value: 0 }, plate: { value: id } },
    vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
      uniform sampler2D art;
      uniform vec2 cursor;
      uniform float time;
      uniform int plate;
      varying vec2 v;
      void main(){
        vec2 d = v-cursor;
        float r = length(d);
        float w = (1.-smoothstep(.0,.5,r)) * sin(r*39.-time*5.);
        float fall = 1.-smoothstep(.0,.36,r);
        vec2 uv = v+d*w*.19;
        if (plate==2) uv = v + vec2(.05,.025)*fall*sin(d.y*16.-time*3.);
        if (plate==3) uv = v + vec2(-d.y,d.x)*fall*.72;
        if (plate==4) uv = v - d*fall*.56;
        if (plate==5) uv = v + vec2(0.,.09)*fall*cos(floor(v.x*800./22.)*.6+time*2.);
        if (plate==6) uv = v - vec2(0.,.085)*fall;
        vec2 offset = vec2(.009,.004)*w;
        gl_FragColor = vec4(texture2D(art,uv+offset).r,texture2D(art,uv).g,texture2D(art,uv-offset).b,1.);
      }`,
  });
  scene.add(new THREE.Mesh(plane,material));
  const copy = target.getContext("2d")!;
  let last = -1;
  const stop = subscribe(time => {
    const gl = studio.renderer;
    if (studio.inHero || !gl || gl.getContext().isContextLost()) {
      if (last >= 0) copy.clearRect(0,0,target.width,target.height);
      last = -1;
      return;
    }
    const cap = gl.domElement.dataset.quality === "0" ? 30 : 60;
    if (time - last < .95 / cap) return;
    last = time;
    material.uniforms.cursor.value.set(point.x,1-point.y);
    material.uniforms.time.value = time;
    try {
      gl.render(scene,camera);
      copy.drawImage(gl.domElement,0,0,target.width,target.height);
    } catch {
      // The optional effect must not take down the shared animation ticker.
      stop();
      copy.clearRect(0,0,target.width,target.height);
    }
  });
  return () => {
    stop(); material.dispose(); plane.dispose(); image.dispose();
    copy.clearRect(0,0,target.width,target.height);
  };
}
