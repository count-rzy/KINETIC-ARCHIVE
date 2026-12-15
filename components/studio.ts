import * as THREE from "three";
import { subscribe } from "./timing";

export const studio: { renderer: THREE.WebGLRenderer | null; inHero: boolean } = { renderer: null, inHero: true };

// The card borrows the offscreen hero renderer. No additional WebGL contexts.
export function ripple(source: HTMLImageElement, target: HTMLCanvasElement, point: {x:number;y:number}) {
  const image = new THREE.Texture(source);
  image.needsUpdate = true;
  image.generateMipmaps = false;
  image.minFilter = THREE.LinearFilter;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const plane = new THREE.PlaneGeometry(2,2);
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: image }, cursor: { value: new THREE.Vector2() }, time: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
      uniform sampler2D art;
      uniform vec2 cursor;
      uniform float time;
      varying vec2 v;
      void main(){
        vec2 d = v-cursor;
        float r = length(d);
        float w = (1.-smoothstep(.0,.5,r)) * sin(r*39.-time*5.);
        vec2 uv = v+d*w*.19;
        vec2 offset = vec2(.015,.008)*w;
        gl_FragColor = vec4(texture2D(art,uv+offset).r,texture2D(art,uv).g,texture2D(art,uv-offset).b,1.);
      }`,
  });
  scene.add(new THREE.Mesh(plane,material));
  const copy = target.getContext("2d")!;
  const stop = subscribe(time => {
    const gl = studio.renderer;
    if (studio.inHero || !gl || gl.getContext().isContextLost()) { copy.clearRect(0,0,target.width,target.height); return; }
    material.uniforms.cursor.value.set(point.x,1-point.y);
    material.uniforms.time.value = time;
    gl.render(scene,camera);
    copy.drawImage(gl.domElement,0,0,target.width,target.height);
  });
  return () => {
    stop(); material.dispose(); plane.dispose(); image.dispose();
    copy.clearRect(0,0,target.width,target.height);
  };
}
