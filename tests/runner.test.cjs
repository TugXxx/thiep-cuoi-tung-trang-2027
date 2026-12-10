const test = require('node:test');
const assert = require('node:assert/strict');
const Runner = require('../dist/runner-engine.js');
const DT=Runner.RULES.tick;
function advance(e,seconds,input) {
  for(let n=0;n<Math.round(seconds/DT);n++){if(input)input(e);e.step(DT);}
}
function isolated(type,arrival=3) {
  const e=new Runner();e.start();e.queue=[Runner.encounter(type,arrival,1)];e.planAhead=()=>{};return e;
}
function pilot() {
  const done=new Set();
  return e=>{for(const event of e.queue)if(!done.has(event.id)&&e.time+1e-9>=event.actionAt){done.add(event.id);event.air?e.duck():e.jump();}};
}
function snapshot(e) {
  return {time:e.time,distance:e.distance,passed:e.passed,speed:e.speed,lift:e.lift,state:e.state,
    hazards:e.hazards.map(h=>({id:h.id,type:h.type,x:h.x,passed:h.passed})),
    plans:e.queue.map(h=>({id:h.id,type:h.type,arrival:h.arrival,spawnAt:h.spawnAt,warningAt:h.warningAt}))};
}
test('world and groom centre stay fixed when the viewport changes',()=>{
  const e=new Runner(375);e.start();advance(e,2);const before=snapshot(e);
  for(const width of [320,667,844,1440,2560]){e.resize(width);assert.equal(e.width,960);assert.equal(e.heroX,480);assert.equal(e.brideX,210);assert.deepEqual(snapshot(e),before);}
});
test('bride only catches the groom after a real collision; no timeout capture',()=>{
  const e=isolated('rock');const x=e.brideX;advance(e,2.6);
  assert.equal(e.state,'running');assert.equal(e.brideX,x);assert.equal(e.caughtTime,0);
  advance(e,.5);assert.equal(e.state,'caught');assert.equal(e.cause,'rock');
  const distance=e.distance;advance(e,1);assert.equal(e.state,'over');assert.equal(e.distance,distance);
});
for(const type of ['rock','bush']) {
  test(type+' permits an intentionally generous jump timing range at slow and maximum speed',()=>{
    for(const arrival of [4,7.5,213.75,300])for(const offset of [-.08,0,.08]){
      const e=isolated(type,arrival),lead=e.queue[0].actionDuration/2+offset;advance(e,arrival-lead);assert.equal(e.jump(),true);
      advance(e,lead+.7);assert.equal(e.state,'running',type+' at '+arrival+' offset '+offset);assert.equal(e.passed,1);
    }
    const e=isolated(type);e.duck();advance(e,4);assert.equal(e.cause,type);
  });
}
for(const type of ['broom','slipper']) {
  test(type+' flies from behind, with windup, and is avoided by the same fixed crouch',()=>{
    for(const arrival of [4,7.5,213.75,300])for(const offset of [-.08,0,.08]){
      const e=isolated(type,arrival),plan=e.queue[0],lead=plan.actionDuration/2+offset;
      assert.ok(plan.warningAt<plan.spawnAt);
      assert.ok(Runner.positionAt(plan,plan.spawnAt)<e.heroX);
      assert.ok(Runner.positionAt(plan,arrival+.2)>e.heroX);
      advance(e,arrival-lead);e.duck();advance(e,lead+.6);
      assert.equal(e.state,'running',type+' at '+arrival+' offset '+offset);assert.equal(e.passed,1);
    }
    const e=isolated(type);
    e.queue.push(Runner.encounter(type,5));
    advance(e,4);
    assert.equal(e.state,'running');
    assert.ok(e.helmetLoss);
    advance(e,2);
    assert.equal(e.state,'over');
    assert.equal(e.cause,type);
  });
}
test('jump and crouch durations shorten with pace while held input cannot extend an action',()=>{
  let previousJump=Infinity,previousDuck=Infinity;
  for(const time of [0,30,213.75,500]){
    const e=isolated('rock',1000);advance(e,time);e.jump();
    assert.ok(e.jumpDuration<=previousJump);if(time<213.75)assert.ok(e.jumpDuration<previousJump);previousJump=e.jumpDuration;
    advance(e,e.jumpDuration*.2);assert.equal(e.jump(),false);assert.ok(e.lift>0);
    advance(e,e.jumpDuration*.8+DT*2);assert.equal(e.lift,0);
    e.duck();const duration=e.duckUntil-e.time;assert.ok(duration<=previousDuck+1e-8);if(time<213.75)assert.ok(duration<previousDuck);previousDuck=duration;
    advance(e,duration*.5);assert.equal(e.duck(),false);assert.equal(e.ducking,true);
    advance(e,duration*.5+DT*2);assert.equal(e.ducking,false);
  }
});
test('pause freezes positions, action timing, distance and difficulty; resume retains the run',()=>{
  const e=isolated('rock',20);advance(e,1);e.jump();advance(e,.2);e.pause();const before=snapshot(e);
  e.step(90);assert.deepEqual(snapshot(e),before);
  e.resume();advance(e,.3);assert.equal(e.time,1.5);assert.ok(e.distance>before.distance);
});
test('speed ramps every 3.75 active seconds to 1000; integration and Google bounds remain correct',()=>{
  assert.equal(Runner.speedAt(0),150);assert.equal(Runner.speedAt(3.74),150);
  assert.equal(Runner.speedAt(3.75),165);assert.equal(Runner.speedAt(213.74),990);assert.equal(Runner.speedAt(213.75),1000);
  assert.equal(Runner.speedAt(10000),1000);
  assert.equal(Runner.travelAt(7.5),1181.25);assert.equal(Runner.travelAt(15),2587.5);assert.ok(Math.abs(Runner.travelAt(214.75)-Runner.travelAt(213.75)-1000)<1e-7);
  for(let t=1;t<3600;t++)assert.ok(Runner.travelAt(t)/12<=t*1000/12+12);
});
test('scheduler rejects conflicting jump/crouch windows and preserves reaction time',()=>{
  const first=Runner.encounter('rock',5),bad=Runner.encounter('broom',5.2),good=Runner.encounter('broom',7.5);
  assert.equal(Runner.isPlayable(first),true);assert.equal(Runner.isPlayable(bad,first),false);assert.equal(Runner.isPlayable(good,first),true);
  for(let seed=1;seed<=24;seed++){
    const e=new Runner(960,seed),input=pilot();e.start();let previous=null,lastId=0;
    advance(e,600,engine=>{
      input(engine);
      for(const event of engine.queue)if(event.id>lastId){
        assert.ok(Runner.isPlayable(event,previous));
        assert.ok(event.contactStart-event.warningAt>=.72);
        if(previous){const gap=event.arrival-previous.arrival;assert.ok(gap>=1.15-1e-8&&gap<=2.9+1e-8,'rhythm must retain a safe action gap');}
        previous=event;lastId=event.id;
      }
    });
    assert.equal(e.state,'running');assert.ok(e.passed>120);assert.ok(e.queue.length<20);
  }
});
test('same inputs and frame times give identical world on phones and laptops for ten minutes',()=>{
  const engines=[375,667,844,1440,2560].map(w=>new Runner(w)),inputs=engines.map(()=>pilot());
  engines.forEach(e=>e.start());
  for(let tick=0;tick<600/DT;tick++){
    engines.forEach((e,i)=>{inputs[i](e);e.step(DT);});
    if(tick%1200===0)for(const e of engines.slice(1))assert.deepEqual(snapshot(e),snapshot(engines[0]));
  }
  assert.equal(engines[0].state,'running');assert.ok(engines[0].passed>200);
  for(const e of engines.slice(1))assert.deepEqual(snapshot(e),snapshot(engines[0]));
});
test('frame rates and short stalls do not change collision, distance, or obstacle schedule',()=>{
  const patterns=[[1/15],[1/30],[1/60],[1/120],[.004,.027,.13,.012,.061]];
  const results=[];
  // Split render intervals at prescribed input times, as a real event has its own timestamp.
  for(const pattern of patterns){
    const e=new Runner();e.start();let wall=0,index=0,handled=new Set();
    while(wall<210-1e-8){
      const frameEnd=Math.min(210,wall+pattern[index++%pattern.length]);
      while(wall<frameEnd-1e-9){
        const event=e.queue.find(h=>!handled.has(h.id));
        const at=event?Math.ceil((event.actionAt-1e-9)/DT)*DT:Infinity;
        if(at<=wall+1e-8){handled.add(event.id);event.air?e.duck():e.jump();continue;}
        const end=Math.min(frameEnd,at);e.step(end-wall);wall=end;
      }
    }
    assert.equal(e.state,'running');results.push(snapshot(e));
  }
  results.slice(1).forEach(r=>assert.deepEqual(r,results[0]));
});
test('reset repeats the same course and clears the previous outcome',()=>{
  const e=new Runner();const first=snapshot(e);e.start();advance(e,6);e.reset();
  assert.deepEqual(snapshot(e),first);assert.equal(e.cause,'');assert.equal(e.caughtTime,0);
});

test('all throws require crouching: jumping high over their drawn lane still loses',()=>{
  for(const type of ['broom','slipper'])for(const arrival of [4,500]){
    const e=isolated(type,arrival);e.helmetLoss={time:0,lift:0};advance(e,arrival-.5);e.jump();advance(e,.7);assert.equal(e.state,'caught');assert.equal(e.cause,type);
  }
});
test('obstacle rhythm, throw speed and action duration all scale with difficulty',()=>{
  const e=new Runner(),input=pilot(),gaps=[];e.start();let previous=null,lastId=0;const colors=new Set();
  advance(e,900,engine=>{input(engine);for(const event of engine.queue)if(event.id>lastId){if(previous)gaps.push({time:event.arrival,gap:event.arrival-previous.arrival});if(event.type==='slipper')colors.add(event.color);previous=event;lastId=event.id;}});
  const avg=rows=>rows.reduce((sum,row)=>sum+row.gap,0)/rows.length;
  assert.ok(avg(gaps.filter(g=>g.time<30))>avg(gaps.filter(g=>g.time>500))+.4);
  const slow=Runner.encounter('broom',3.7),fast=Runner.encounter('broom',214);
  assert.ok(fast.actionDuration<slow.actionDuration);assert.ok(fast.flightTime<slow.flightTime);
  assert.equal(e.speed,1000);assert.equal(e.state,'running');assert.deepEqual([...colors].sort(),[0,1,2,3,4]);
});


test('beer charges stack and each collision breaks exactly one rock',()=>{
  const e=isolated('rock',12);
  e.queue=[12,14,16].map(arrival=>Runner.encounter('rock',arrival));
  e.pickups=[4,6].map(arrival=>({arrival,spawnAt:0,x:0,taken:false}));
  advance(e,7);
  assert.equal(e.rockCharges,2);
  advance(e,6);
  assert.equal(e.rockCharges,1);
  assert.equal(e.passed,1);
  advance(e,2);
  assert.equal(e.rockCharges,0);
  assert.equal(e.passed,2);
  advance(e,1);
  assert.equal(e.cause,'rock');
});


test('a stacked beer charge smashes a bush and shows the crushed obstacle briefly',()=>{
  const e=isolated('bush',3);e.rockCharges=1;
  for(let i=0;i<Math.round(3.2/DT)&&e.rockCharges;i++)e.step(DT);
  assert.equal(e.state,'running');
  assert.equal(e.rockCharges,0);
  assert.equal(e.passed,1);
  assert.equal(e.queue[0].broken,true);
  assert.ok(e.hazards.some(h=>h.type==='bush'&&h.broken));
  advance(e,.5);
  assert.equal(e.queue.some(h=>h.broken),false);
});
