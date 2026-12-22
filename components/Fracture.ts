import { fractureAct } from "@/lib/fracture-timeline";

// The vertices are shared. Both sides of a fault must follow exactly the
// same jagged path until the two plates separate.
type Point = [number, number];
const vertices: Record<string, Point> = {
  A:[-4,-5], B:[27,-5], C:[52,-5], D:[77,-5], E:[104,-5],
  F:[104,34], G:[104,68], H:[104,105], I:[72,105], J:[43,105],
  K:[18,105], L:[-4,105], M:[-4,69], N:[-4,31],
  O:[24,42], P:[41,65], Q:[75,61], R:[69,30], S:[55,48], T:[31,22],
};
const faces = ["ABTON","BCST","CDRS","DEFR","FGQR","GHIQ","IJPSQ","JKP","KLMP","MNOP","OTS","OSP","SRQ"];
const clamp = (x: number) => Math.max(0, Math.min(1,x));
function ease(x: number, a: number, b: number) {
  const p = clamp((x-a)/(b-a));
  return p*p*(3-2*p);
}
function div(name: string) {
  const el = document.createElement("div");
  el.className = name;
  return el;
}
function svg(name: string, w: number, h: number) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  el.setAttribute("class", name);
  el.setAttribute("viewBox", `0 0 ${w} ${h}`);
  return el;
}
function path(parent: SVGElement, d: string, color: string, weight: number) {
  const el = document.createElementNS(parent.namespaceURI!, "path");
  el.setAttribute("d", d);
  el.setAttribute("stroke", color);
  el.setAttribute("stroke-width", String(weight));
  parent.append(el);
}

// Only the two visible hero layers are copied. No listeners, React roots,
// live controls, route IDs, gallery, audio, or second WebGL context.
function freeze(canvas: HTMLCanvasElement, w: number, h: number) {
  const hero = canvas.closest<HTMLElement>(".hero")!;
  const view = div("fault-view");
  view.style.width = w+"px";
  view.style.height = h+"px";
  const copy = hero.cloneNode(true) as HTMLElement;
  copy.style.top = hero.getBoundingClientRect().top+"px";
  const header = document.querySelector("header")!.cloneNode(true) as HTMLElement;
  view.append(copy, header);
  view.querySelectorAll(".form-panel, .drag-label").forEach(el => el.remove());
  const rail = header.querySelector<HTMLElement>("#route-map");
  if (rail) {
    // Keep the desktop route marks in the right-hand shards without a
    // duplicate navigation target or a fixed descendant in a moving plate.
    const original = document.getElementById("route-map")!;
    if (!original.offsetWidth) rail.remove();
    else {
      const bounds = original.getBoundingClientRect();
      const marks = svg("fault-rail", bounds.width+24, bounds.height+24);
      marks.style.width = (bounds.width+24)+"px";
      marks.style.left = (bounds.left-12)+"px";
      marks.style.top = (bounds.top-12)+"px";
      const track = original.querySelector(".route-stroke")!.cloneNode(true) as SVGSVGElement;
      track.removeAttribute("class");
      track.setAttribute("x", "12");
      track.setAttribute("y", "12");
      track.setAttribute("width", String(bounds.width));
      track.setAttribute("height", String(bounds.height));
      track.setAttribute("fill", "none");
      track.setAttribute("stroke", "#425c82");
      track.setAttribute("stroke-dasharray", "2 4");
      marks.append(track);
      for (const figure of original.querySelectorAll<SVGSVGElement>(".route-figure")) {
        const rect = figure.getBoundingClientRect();
        const frozenFigure = figure.cloneNode(true) as SVGSVGElement;
        frozenFigure.setAttribute("x", String(rect.left-bounds.left+12));
        frozenFigure.setAttribute("y", String(rect.top-bounds.top+12));
        frozenFigure.setAttribute("width", String(rect.width));
        frozenFigure.setAttribute("height", String(rect.height));
        frozenFigure.setAttribute("color", getComputedStyle(figure).color);
        marks.append(frozenFigure);
      }
      view.append(marks);
      rail.remove();
    }
  }
  view.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
  // Read immediately after advance(), before the drawing buffer is cleared.
  const metal = new Image();
  metal.className = "fracture-metal";
  metal.src = canvas.toDataURL();
  copy.querySelector(".object")!.replaceWith(metal);
  const dial = copy.querySelector(".dial")!;
  const scale = new Image();
  scale.className = "dial";
  scale.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(dial));
  dial.replaceWith(scale);
  return view;
}

function fractureEdge(a: string, b: string, points: Record<string, Point>) {
  if (a > b) return jagged(points[b],points[a]).reverse();
  return jagged(points[a],points[b]);
}

function jagged([x,y]: Point, [ex,ey]: Point): Point[] {
  const dx = ex-x, dy = ey-y;
  const steps = Math.max(6, Math.floor(Math.hypot(dx,dy)/16));
  const edge: Point[] = [[x,y]];
  for (let i=1; i<steps; i++) {
    const t = i/steps;
    const r = (.047*Math.sin(10*t+x) + .019*Math.sin(i*2.41+y) + .008*Math.sin(i*33)) * Math.sin(t*Math.PI);
    edge.push([x+dx*t-dy*r, y+dy*t+dx*r]);
  }
  edge.push([ex,ey]);
  return edge;
}

function plates(view: HTMLElement, w: number, h: number) {
  const points: Record<string, Point> = {};
  for (const [id,[x,y]] of Object.entries(vertices)) points[id] = [x*w/100,y*h/100];
  return faces.map((face,i) => {
    const edges = [...face].flatMap((key,j) => fractureEdge(key,face[(j+1)%face.length],points).slice(0,-1));
    const xs = edges.map(p => p[0]), ys = edges.map(p => p[1]);
    const x = Math.floor(Math.min(...xs)), y = Math.floor(Math.min(...ys));
    const width = Math.ceil(Math.max(...xs))-x, height = Math.ceil(Math.max(...ys))-y;
    const piece = div("fault-piece");
    const polygon = edges.map(([u,v]) => [+(u-x).toFixed(1),+(v-y).toFixed(1)]);
    // Clip *bounded* layers, not thirteen viewport-sized compositor surfaces.
    Object.assign(piece.style, {
      left:x+"px", top:y+"px", width:width+"px", height:height+"px",
      clipPath:"polygon("+polygon.map(([a,b]) => a+"px "+b+"px").join(",")+")",
    });
    const content = view.cloneNode(true) as HTMLElement;
    content.style.left = -x+"px";
    content.style.top = -y+"px";
    if (y > 130) content.querySelector("header")?.remove();
    const contour = svg("fault-contour", width, height);
    const outline = "M"+polygon.join("L")+"Z";
    path(contour, outline, "#1167fc1a", w<650 ? 10 : 17);
    path(contour, outline, "#318aff88", 4);
    path(contour, outline, "#ccfaff", 1.6);
    // Hairline stress fractures run inwards from alternating edges.
    let hair = "";
    for (let j = 4+i%7; j<polygon.length; j+=13) {
      const [a,b] = polygon[j];
      const span = .09+.17*Math.abs(Math.sin(j+i));
      const end: Point = [a+(width/2-a)*span,b+(height/2-b)*span];
      const branch = jagged([a,b],end);
      const [u,v] = branch[3];
      hair += "M"+branch.join("L")+`M${u} ${v}l${(v-b)*.8} ${(a-u)*.8}`;
    }
    path(contour, hair, "#86cfffad", .85);
    piece.append(content,contour);
    const cx = x+width/2, cy = y+height/2;
    const dx = cx-points.S[0], dy = cy-points.S[1];
    const angle = Math.atan2(dy,dx) + Math.sin(i*31)*.32;
    const distance = Math.min(w,h)*(.1 + .072*Math.abs(Math.sin(19*i)));
    return { piece, contour, dx, dy, vx:Math.cos(angle)*distance, vy:Math.sin(angle)*distance,
      twist: (i%2 ? 1 : -1) * (5 + 9*Math.abs(Math.sin(i))), lag: (i*7%11)*.004 };
  });
}

// A single vector layer of short trajectories and chips. No particle loop.
function debris(w: number, h: number) {
  const sparks = svg("fault-sparks",w,h);
  const colors = ["#69cfff", "#357fff", "#cceaff", "#ff546c"];
  const lines = ["","","",""];
  const count = w<650 ? 66 : 128;
  for (let i=0;i<count;i++) {
    const a = i*2.39996, r = .08 + .55*Math.abs(Math.sin(i*3.62));
    const x = Math.round(w*(.55+Math.cos(a)*r)), y = Math.round(h*(.48+Math.sin(a)*r));
    const v = i%8 ? .003+.01*Math.abs(Math.cos(i)) : .095;
    const dx = Math.round(w*v*Math.cos(a)), dy = Math.round(h*v*Math.sin(a));
    const index = i%29 ? i%3 : 3;
    lines[index] += `M${x} ${y}l${dx} ${dy}`;
    if (i%7===0 && i%8) lines[index] += `l${-dy*.22} ${dx*.22}Z`;
  }
  sparks.setAttribute("fill","none");
  lines.forEach((line,i) => path(sparks,line,colors[i],i===1 ? 2.2 : 1.1));
  return sparks;
}

// Irregular impulse directions. The peak lasts only a few frames.
const shocks = [[0,0,0],[-.18,.2,.1],[.32,-.12,-.27],[-.41,-.18,.14],[.12,.44,.4],
  [.61,-.3,-.5],[-.54,.15,.34],[-.22,-.63,-.6],[.81,.4,.85],[-.93,.57,-.88],
  [.43,-.85,.46],[1,.72,1],[-1,-.66,-.78],[.32,-.24,.38],[0,0,0]];

export function createFracture(canvas: HTMLCanvasElement) {
  const w = document.documentElement.clientWidth, h = window.innerHeight;
  const layer = div("fracture"), art = div("fault-art"), glass = div("fault-glass");
  layer.setAttribute("aria-hidden","true");
  art.inert = true;
  const view = freeze(canvas,w,h);
  const shards = plates(view,w,h);
  const bed = div("fault-bed"), pulse = div("fault-pulse"), sparks = debris(w,h);
  glass.append(view,...shards.map(s => s.piece));
  art.append(bed,glass,pulse,sparks);
  layer.append(art);
  document.body.append(layer);
  return {
    dispose: () => layer.remove(),
    frame(p: number) {
      const act = fractureAct(p);
      if (layer.dataset.act !== act) layer.dataset.act = act;
      const k = clamp(p/.24)*(shocks.length-1);
      const start = Math.min(shocks.length-2,Math.floor(k));
      const [x,y,z] = shocks[start].map((v,j) => v+(shocks[start+1][j]-v)*(k-start));
      const amp = Math.min(37, w*.052, h*.049);
      const shake = ease(p,0,.12)*(1-ease(p,.18,.26));
      glass.style.transform = `translate3d(${x*amp}px,${y*amp*.78}px,0) rotate(${z*1.3}deg) scale(${1+.048*shake})`;
      if (p<.21) {
        view.style.setProperty("--drift-x",x*amp*.24+"px");
        view.style.setProperty("--drift-y",y*amp*.2+"px");
      }
      const crack = ease(p,.18,.265);
      view.hidden = p>=.21;
      for (const s of shards) {
        s.piece.hidden = p>.77;
        if (s.piece.hidden) continue;
        const split = ease(p,.22,.35)*.09 + ease(p,.321+s.lag,.52+s.lag)*.91;
        const fall = ease(p,.52+s.lag,.725+s.lag);
        const dx = s.vx*split*(1-fall) - fall*s.dx;
        const dy = s.vy*split*(1-fall) - fall*s.dy;
        const turn = s.twist*(split + fall*2);
        s.piece.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${turn}deg) scale(${1-split*.069-fall*.91})`;
        s.contour.style.opacity = String(crack*(1-.6*split));
        s.piece.style.opacity = String(1-ease(fall,.5,1));
      }
      const impact = ease(p,.29,.54), settle = ease(p,.61,.94);
      bed.style.opacity = String(1-ease(p,.64,.97));
      sparks.style.opacity = String(impact*(1-ease(p,.54,.78)));
      sparks.style.transform = `scale(${.28+impact*.82-settle*.95}) rotate(${settle*16}deg)`;
      pulse.style.opacity = String((.2*shake+.25*crack+.68*impact)*(1-settle));
      pulse.style.transform = `scale(${.45+impact*.7+settle*.95})`;
    },
  };
}
