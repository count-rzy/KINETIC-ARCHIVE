const particlePalette = Array.from({ length: 16 }, (_, i) => `hsla(${248 + i * 3.6},92%,73%,.55)`);

// All coordinates live in an 800 x 800 print space. The centre detent is the
// original edition (also used by scripts/render-art.mjs). During a drag, sample
// fewer strokes and compensate their width, then restore the grain on release.
export function paint(canvas: HTMLCanvasElement, id: number, wire: boolean, amount = 0, preview = false) {
  const g = canvas.getContext("2d")!;
  const u = Math.max(-1, Math.min(1, amount / 100));
  const draft = preview && !wire;
  g.setTransform(canvas.width/800,0,0,canvas.height/800,0,0);
  g.fillStyle = "#080a11"; g.fillRect(0,0,800,800);
  const { cos, sin, PI, exp } = Math;
  let seed = 182;
  const rand = () => ((seed = (seed*16807)%2147483647)/2147483647);
  const glow = (x:number,y:number,r:number,color:string) => {
    const grad = g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color); grad.addColorStop(1,"transparent");
    g.fillStyle=grad;g.fillRect(0,0,800,800);
  };
  if (wire) {
    g.strokeStyle="#1b2e39";g.lineWidth=1;
    for(let i=0;i<=800;i+=32) {
      g.beginPath(); g.moveTo(i,0);g.lineTo(i,800);g.moveTo(0,i);g.lineTo(800,i);g.stroke();
    }
  } else glow(420,400,630,["","#073963","#921625","#39444a","#361469","#c73616","#033e33"][id]);
  g.save();
  g.globalCompositeOperation=wire?"source-over":"lighter";
  const ink="#72e9ee";
  if(id === 1) {
    g.translate(400,400); g.rotate(-.56);
    // Pull the two handles on each side of the join in opposite directions.
    for(let i=0;i<240;i+=wire?10:draft?3:1){
      const t=i/240;
      g.beginPath();g.moveTo(-690,-260+420*t);
      g.bezierCurveTo(-90+110*u,560+250*t+245*u,-340-110*u,-710+580*t-235*u,170,80-280*t);
      g.bezierCurveTo(390+64*u,480-300*t+245*u,400,50-670*t-155*u,760,80-80*t);
      g.lineWidth=wire?1:draft?4.2:1.7;
      g.strokeStyle=wire?ink:"hsla("+(179+57*t)+",93%,62%,"+(.13+.36*Math.pow(cos(t*12),6))+")";g.stroke();
    }
  } else if (id===2 || id===6){
    g.translate(400,400);g.rotate(id===2?-.49:.12);
    const stride=wire ? 9 : id===2 ? (draft ? 4 : 1) : (draft ? 8 : 4);
    const width=wire ? 1 : id===2 ? (draft ? 5.5 : 1.85) : (draft ? 2 : 1.35);
    const elevation=390+205*u-80*u*u;
    for(let i=0;i<440;i+=stride){
      const y=i*2.6-510;
      const crest=90*sin(y*.016), ridge=cos(y*.021)*22;
      g.beginPath();
      for(let x=-660;x<=660;x+=preview?12:4) {
        const d=sin(x*.008+y*.005)*.56+sin(y*.013+x*.009)*.42;
        const k=id===2? y+sin(x*.009+d*3+u*2.45)*122+ridge:
          y-elevation*exp(-((x+crest)**2+y*y)/54000)+d*33;
        g.lineTo(x,k);
      }
      g.lineWidth=width;
      g.strokeStyle=wire?ink:id===2?"rgba(255,38,22,"+(.18+.23*sin(i*.046)**2)+")":"#68e4c6";
      if(id===6) {g.globalCompositeOperation="source-over";g.stroke();g.lineTo(660,800);g.lineTo(-660,800);g.fillStyle="#061718";g.fill();}
      else g.stroke();
    }
  } else if(id===3) {
    g.translate(400,400); g.rotate(.66);
    // Sample every third orbit in preview to retain all 21-step highlights.
    for(let i=0;i<230;i+=wire?9:draft?3:1){
      g.beginPath();g.ellipse(0,0,325,40+120*sin(i/180+1.4)+88*u,i*.007,0,2*PI);
      g.lineWidth=wire?1:draft?2.7:1.25;g.strokeStyle=wire?ink:"rgba(203,226,255,"+(.07+.34*(i%21===0?1:0))+")";g.stroke();
    }
    if(!wire){g.globalCompositeOperation="source-over";g.fillStyle="#090b0f";g.beginPath();g.arc(0,0,126+88*u,0,PI*2);g.fill();}
  } else if(id===4){
    // Change radial falloff, never the seed. Dragging back retraces each
    // particle's path. The draft uses a subset of the final particles.
    const size=wire?3:draft?4.5:1.6;
    const falloff=3-1.8*u, spread=180+106*u;
    for(let i=0;i<83000;i+=wire?45:draft?12:1) {
      const t=rand()*PI*2, d=rand()**falloff*spread+172+72*cos(3*t+.7);
      g.fillStyle=wire ? ink : draft ? particlePalette[Math.floor(rand()*particlePalette.length)]
        : "hsla("+(248+55*rand())+",92%,73%,.38)";
      g.fillRect(400+cos(t)*d+rand()*9,400+sin(t)*d+rand()*9,size,size);
    }
  } else {
    for(let x=0;x<800;x+=22) {
      const h=220-120*u+(145-54*u)*sin(x*.005-1.35+.65*u);
      if(wire){ g.strokeStyle=ink;g.strokeRect(x,h,22,550-h*.3); continue; }
      const grad=g.createLinearGradient(x,h-315,x+22,h+310);
      ["#000000","#560e0e","#ff4716","#ffbe62","#e73613","#170201","#000"].forEach((c,i)=>grad.addColorStop(i/6,c));
      g.globalCompositeOperation="source-over";g.fillStyle=grad; g.fillRect(x,0,22,800);
      const stripe=g.createLinearGradient(x,0,x+22,0);
      stripe.addColorStop(0,"#ffffff40");stripe.addColorStop(.35,"transparent");stripe.addColorStop(1,"#0008");g.fillStyle=stripe;g.fillRect(x,0,22,800);
    }
  }
  g.restore();
  if (!wire && !draft) for(let i=0;i<24500;i++) {
    g.fillStyle=rand()>.5?"#ffffff18":"#00000024";g.fillRect(rand()*800,rand()*800,1.25,1.25);
  }
}
