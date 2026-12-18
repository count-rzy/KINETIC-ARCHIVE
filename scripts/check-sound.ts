import assert from "node:assert/strict";
import { Charge, REVEAL_MS } from "../lib/charge";
import { CueTracker, fractureAct } from "../lib/fracture-timeline";

export function checkSound() {
  const track = new CueTracker(), state = new Charge();
  const next = (reduced = false) => track.next(state,reduced);
  assert.equal(next(),null);
  state.begin(0);
  for (let i=1;i<=20;i++) state.move(.08,0,i*10);
  assert.equal(next(),"charge");
  assert.equal(next(),"charge");
  state.end();
  state.advance(2000);
  assert.equal(next(),"stop");
  assert.equal(next(),null);
  const sequence = ["earthquake","fracture","flight","collapse","unbound"];
  assert.deepEqual([0,.21,.36,.54,.76].map(fractureAct),sequence);
  for (let loop=0;loop<3;loop++) {
    const start = 3000+loop*5000;
    state.unlock(start,loop>0);
    const played = [];
    for (let t=0;t<=REVEAL_MS+920;t+=20) {
      if (t>600 && t<1360) continue;
      state.advance(start+t,false,120);
      const cue = next();
      if (cue) played.push(cue);
      assert.equal(next(),null);
    }
    assert.deepEqual(played,sequence);
    assert.equal(state.phase,"revealed");
  }
  state.unlock(19000,true);
  assert.equal(next(),"earthquake");
  state.skip();
  assert.equal(next(),"stop");
  assert.equal(next(),null);
  state.unlock(20000,true);
  assert.equal(next(),"earthquake");
  track.reset(); // muted before the impact
  state.advance(20800);
  assert.equal(next(),null);
  state.advance(23000);
  assert.equal(next(),null);
  state.reset();
  state.unlock(24000);
  assert.equal(next(true),"unbound");
  state.advance(24500,true);
  assert.equal(next(true),null);
  state.unlock(24510,true);
  assert.equal(next(true),"unbound");
  state.reset(true);
  assert.equal(next(true),"stop");
  assert.equal(next(true),null);
  console.log("PASS visual sound cues, stalls, replay, skipped impact, suspension, reduced motion and cancellation");

  // Entry at an exact boundary and repeated frames on either side of it.
  for (const [i,edge] of [.21,.36,.54,.76].entries()) {
    const cursor=new CueTracker();
    const at=(reveal:number)=>cursor.next({phase:"disintegrating",reveal,skipped:false},false);
    assert.equal(at(0),"earthquake");
    for (const t of [.21,.36,.54,.76].slice(0,i)) at(t);
    assert.equal(at(edge-.000001),null);
    assert.equal(at(edge),sequence[i+1]);
    assert.equal(at(edge),null);
    assert.equal(at(edge+.000001),null);
    assert.equal(cursor.next({phase:"revealed",reveal:1,skipped:true},false),"stop");
    assert.equal(cursor.next({phase:"revealed",reveal:1,skipped:true},false),null);
  }
  assert.equal(track.next({phase:"charging",reveal:0,skipped:false},true),null);
  // While the context is suspended the cursor advances silently. An
  // in-progress act must not be reissued on resumption.
  state.reset(false);
  state.unlock(30000);
  assert.equal(next(),"earthquake");
  state.advance(30200);
  assert.equal(next(),null);
  state.advance(30700);
  assert.equal(next(),"fracture");
  state.advance(30800);
  assert.equal(next(),null);
  state.advance(31200);
  assert.equal(next(),"flight");
  console.log("PASS cue boundaries, repeated frames, cancellation during every act and quiet charge");
}
