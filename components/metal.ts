import * as THREE from "three";

class Orbit extends THREE.Curve<THREE.Vector3> {
  constructor(private shape: number) { super(); }
  getPoint(u: number, out = new THREE.Vector3()) {
    const t = u * Math.PI * 2, c = Math.cos, s = Math.sin;
    if (this.shape === 1) return out.set(2.72 * s(t), 1.67 * s(2*t), 1.19 * c(t) - 0.56 * c(3*t));
    if (this.shape === 2) return out.set((2.36 + 0.47*c(4*t))*c(t), (2.36 + 0.47*c(4*t))*s(t), 1.22*s(4*t));
    return out.set(s(t) + 2*s(2*t), c(t) - 2*c(2*t), -1.12*s(3*t));
  }
}

// Occlusion from the other lobes is baked once, in object space.
export function sculpture(shape: number) {
  const path = new Orbit(shape);
  const n = 320, m = 112;
  const radius = [0.82, 0.84, 0.72][shape];
  const geometry = new THREE.TubeGeometry(path, n, radius, m, true);
  const { position, normal, uv } = geometry.attributes;
  const centers = path.getSpacedPoints(60);
  const ao = new Float32Array(position.count);
  const tmp = new THREE.Vector3(), p = tmp.clone(), dir = p.clone();
  for (let i = 0; i < position.count; i++) {
    const along = uv.getX(i), around = uv.getY(i);
    const phase = Math.PI * 2 * (around * 3 + along * 4);
    const swell = 0.041 * Math.cos(phase) + 0.013 * Math.sin(phase * 2);
    dir.fromBufferAttribute(normal, i);
    p.fromBufferAttribute(position, i).addScaledVector(dir, swell);
    position.setXYZ(i, p.x, p.y, p.z);
    let shadow = 0;
    for (let j = 0; j < 60; j++) {
      tmp.subVectors(centers[j], p);
      const d = Math.max(tmp.lengthSq(), 0.4);
      shadow += Math.max(0, tmp.dot(dir) + 0.35) / (d * d);
    }
    ao[i] = 1 / (1 + shadow * 1.65);
  }
  geometry.computeVertexNormals();
  // Share normals across both duplicated UV seams.
  const smooth = (a: number, b: number) => {
    tmp.fromBufferAttribute(normal, a).add(dir.fromBufferAttribute(normal, b)).normalize();
    for (const i of [a,b]) normal.setXYZ(i,tmp.x,tmp.y,tmp.z);
  };
  for(let i=0; i<=n; i++) smooth(i*(m+1), i*(m+1)+m);
  for(let j=0; j<=m; j++) smooth(j,n*(m+1)+j);
  const angle = [[0.19, -0.29, -0.38], [0.38, 0.1, 0.78], [0.52, -0.3, 0.25]][shape];
  geometry.rotateZ(angle[2]).rotateX(angle[0]).rotateY(angle[1]).center();
  geometry.setAttribute("occlusion", new THREE.BufferAttribute(ao, 1));
  return geometry;
}

export const studio = `
varying vec2 coordinates;
varying float shade;
float strip(float x, float w, float feather) {
  return 1.0 - smoothstep(w, w+feather, abs(x));
}
vec3 lightbox(vec3 r, vec2 st) {
  float a = r.y + .24*r.x + .12*r.z;
  float b = r.x - .39*r.y + .24*r.z;
  float k = r.y - .34*r.z - .17*r.x;
  vec3 silver = vec3(.8,.89,1.);
  vec3 ice = vec3(.005,.28,1.42);
  vec3 col = vec3(.004,.012,.045);
  col += silver * (smoothstep(.02,.89,a)*.8 + strip(a-.41,.02,.36)*.51);
  col *= .15+.85*smoothstep(.04,.11,abs(a-.79));
  col += vec3(1.) * (strip(a-.61,.014,.04)*1.14 + strip(a-.29,.006,.01)*.32);
  col += silver * strip(b+.7,.024,.18)*(.3+.65*smoothstep(-.3,.5,r.z));
  col += vec3(.56,.67,.8)*strip(k+.58,.01,.18)*.85;
  col += vec3(.86,.89,.96)*strip(k+.66,.01,.018);
  col += silver * strip(b-.94,.022,.066)*1.32;
  col += ice * (strip(a+.86,.012,.18)*.86 + strip(a+.79,.013,.022)*1.7) * smoothstep(-.62,.48,r.x-r.z);
  col += ice * strip(b+.84,.014,.052) * (1.-smoothstep(-.68,.1,r.y));
  col += vec3(.005,.08,1.1)*strip(k+.32,.02,.19);
  return col;
}
`;
const finish = `
  vec2 st = coordinates;
  vec3 eye = normalize(vViewPosition);
  float phase = st.y*3. + st.x*4.;
  float edge = abs(fract(phase)-.5);
  float fw = max(.0002, fwidth(phase));
  float seam = 1.-smoothstep(.021-fw,.021+fw,edge);
  float bevel = strip(edge-.034,.004,.007+fw);
  float lines = sin((st.y*186. + st.x*248.)*6.2831853);
  vec3 tangent = normalize(cross(normal, normalize(dFdx(vViewPosition)*dFdy(st.y) - dFdy(vViewPosition)*dFdx(st.y))));
  vec3 N = normalize(normal + tangent * (lines*.002 + sign(fract(phase)-.5)*bevel*.085));
  vec3 R = reflect(-eye,N);
  float rim = pow(1.-max(dot(N,eye),0.),3.);
  vec3 studioLight = lightbox(R, st);
  float brushed = .5+.5*sin(6.2831853*(st.y*342. + st.x*456.));
  studioLight *= 1.-.12*brushed*(1.-smoothstep(.001,.005,fw));
  vec3 surface = (pow(studioLight,vec3(1.38)) + outgoingLight*.12) * pow(shade,1.7);
  surface *= 1.-strip(edge-.086,.002,.003+fw)*.74;
  surface += vec3(.5,.68,.8)*strip(edge-.094,.001,.002+fw)*shade*.23;
  surface += vec3(.25,.35,.44)*rim*.83*shade;
  surface += vec3(.97,1.,1.)*bevel*.22*shade;
  vec3 refracted = refract(-eye, N, .66);
  vec3 inset = vec3(.003,.009,.014) + lightbox(refracted,st)*.24;
  float pulse = smoothstep(-.8,.85,sin(st.x*18.8495 + st.y*6.283));
  inset += vec3(.0,.55,2.)*(strip(edge,.003,.007+fw)*1.6+.25)*pulse;
  surface = mix(surface, inset, seam);
  surface += vec3(.0,.24,1.) * pulse * strip(edge,.01,.084)*.28;
  outgoingLight = surface;
  #include <opaque_fragment>
`;

export function polish(shader: THREE.WebGLProgramParametersWithUniforms, tier: number) {
  shader.vertexShader = "attribute float occlusion; varying float shade; varying vec2 coordinates;\n" +
    shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n coordinates=uv; shade=occlusion;");
  const metal = tier === 2 ? finish : finish
    .replace("lightbox(refracted,st)*.24", "vec3(0.04,0.06,0.08)")
    .replace("lines*.002", "0.")
    .replace(".12*brushed", "0.");
  shader.fragmentShader = studio + shader.fragmentShader.replace("#include <opaque_fragment>", metal);
}

export const fluid = {
  vertexShader: `varying vec2 vUv;
  void main(){ vUv=uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 vUv; uniform float time;
  void main(){
    vec2 p = vUv - .5;
    p.y += .055*sin(p.x*6. + time*.23);
    float glow = 1.-smoothstep(.06,.53,length(p*vec2(1.06,.92)));
    float flow = sin(p.y*9.+sin(8.*p.x - time*.4)+time*.28);
    gl_FragColor = vec4(.006,.20+.08*flow,.78+.19*flow, glow*(.18+.06*flow));
  }`,
};
