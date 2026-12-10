/* One 16:9 world and a fixed 120 Hz clock for every screen and input method. */
(function (root, factory) {
  const Engine = factory();
  if (typeof module === 'object' && module.exports) module.exports = Engine;
  else root.WeddingRunnerEngine = Engine;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const RULES = Object.freeze({
    width:960, height:540, ground:460, heroX:480, gap:390,
    tick:1/120, baseSpeed:150, speedEvery:3.75, speedStep:.1, maxLevel:57, maxSpeed:1000,
    jumpVelocity:660, gravity:1320, jumpDuration:1, duckDuration:.9,
    recovery:.32, windup:.55, seed:0x20270319,
    beerIntervalMin:500,beerIntervalMax:1000,
    fireworkIntervalMin:1500,fireworkIntervalMax:2000,
    fireworkDuration:5, fireworkAscent:.45, fireworkDescent:.75, landingGrace:.55
  });
  const TYPES = ['rock','broom','bush','slipper'];
  const overlap = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
  function levelAt(t) { return Math.min(RULES.maxLevel,Math.floor((Math.max(0,t)+1e-9)/RULES.speedEvery)); }
  function speedAt(t) { return Math.min(RULES.maxSpeed,RULES.baseSpeed+RULES.baseSpeed*RULES.speedStep*levelAt(t)); }
  function paceAt(t) { return Math.sqrt(speedAt(t)/RULES.baseSpeed); }
  function jumpDurationAt(t) { return RULES.jumpDuration/paceAt(t); }
  function duckDurationAt(t) { return RULES.duckDuration/paceAt(t); }
  // Exact integration across speed bands keeps arrival times and scores identical.
  function travelAt(t) {
    t=Math.max(0,t);const n=levelAt(t);
    return RULES.baseSpeed*RULES.speedEvery*(n+RULES.speedStep*n*(n-1)/2)+(t-n*RULES.speedEvery)*speedAt(t);
  }
  function timeAtTravel(distance) {
    if(distance<=0)return 0;
    let low=0,high=distance/RULES.baseSpeed+1;
    for(let i=0;i<44;i++){const middle=(low+high)/2;if(travelAt(middle)<distance)low=middle;else high=middle;}
    return (low+high)/2;
  }
  function liftAt(age,pace=1) { if(age<0||age>=RULES.jumpDuration/pace)return 0;const scaled=age*pace;return Math.max(0,RULES.jumpVelocity*scaled-RULES.gravity*scaled*scaled/2); }
  function playerBox(lift=0,duck=false) {return {x:RULES.heroX-(duck?22:16),y:-lift-(duck?43:100),w:duck?44:32,h:duck?40:96};}
  function hazardBox(h,x=h.x) {return {x:x-h.w/2+3,y:-h.altitude-h.h/2+3,w:h.w-6,h:h.h-6};}
  function hits(h,p,ducking,padding=0) {
    const box=hazardBox(h);box.x-=padding;box.w+=padding*2;box.y-=padding;box.h+=padding*2;
    // Throws target the upper body at any jump height: crouching is mandatory.
    return h.air?(p.x<box.x+box.w&&p.x+p.w>box.x&&!ducking):overlap(p,box);
  }
  function positionAt(event,t) {return event.air?RULES.heroX+(t-event.arrival)*event.flightSpeed:RULES.heroX+travelAt(event.arrival)-travelAt(t);}
  function encounter(type,arrival,id=0) {
    const air=type==='broom'||type==='slipper';
    const w=type==='broom'?80:type==='slipper'?44:type==='bush'?56:48,h=air?22:type==='bush'?45:46;
    const difficulty=(speedAt(arrival)-RULES.baseSpeed)/(RULES.maxSpeed-RULES.baseSpeed);
    const flightTime=(1.2-.42*difficulty)/Math.sqrt(speedAt(arrival)/RULES.baseSpeed);
    const spawnAt=air?arrival-flightTime:timeAtTravel(travelAt(arrival)-(RULES.width+32-RULES.heroX));
    const actionDuration=air?RULES.duckDuration/Math.sqrt(speedAt(arrival)/RULES.baseSpeed):RULES.jumpDuration/Math.sqrt(speedAt(arrival)/RULES.baseSpeed);
    const actionAt=arrival-actionDuration/2;
    const half=w/2+26;
    return {id,type,air,w,h,drawW:type==='broom'?112:type==='slipper'?66:type==='bush'?88:80,drawH:type==='broom'?42:type==='slipper'?36:type==='bush'?64:76,
      color:Math.abs(Math.imul(id,0x45d9f3b))%5,altitude:air?90:h/2,arrival,spawnAt,
      warningAt:air?spawnAt-RULES.windup:Math.min(spawnAt,arrival-1.05),
      flightTime,flightSpeed:(RULES.gap-23)/flightTime,
      actionAt,action:air?'duck':'jump',actionDuration,
      recoveryAt:actionAt+actionDuration+RULES.recovery/Math.sqrt(speedAt(arrival)/RULES.baseSpeed),
      contactStart:air?arrival-half/((RULES.gap-23)/flightTime):timeAtTravel(travelAt(arrival)-half),
      contactEnd:air?arrival+half/((RULES.gap-23)/flightTime):timeAtTravel(travelAt(arrival)+half),
      x:positionAt({air,arrival,flightSpeed:(RULES.gap-23)/flightTime},spawnAt),age:0,passed:false};
  }
  // Reject candidates without a visible approach, recovery time or a safe path.
  // The witness includes extra collision padding beyond the actual game.
  function isPlayable(event,previous=null) {
    if(previous && event.actionAt<previous.recoveryAt-1e-8)return false;
    if(event.contactStart-event.warningAt<.72)return false;
    if(event.air && event.spawnAt-event.warningAt<RULES.windup-1e-8)return false;
    for(let t=event.contactStart;t<=event.contactEnd+RULES.tick;t+=RULES.tick) {
      const age=t-event.actionAt;
      const duration=event.actionDuration||(event.air?RULES.duckDuration:jumpDurationAt(event.arrival));
      const pace=Math.sqrt(speedAt(event.arrival)/RULES.baseSpeed);
      const p=playerBox(event.air?0:liftAt(age,pace),event.air&&age>=0&&age<duration);
      const ducking=event.air&&age>=0&&age<duration;
      if(hits({...event,x:positionAt(event,t)},p,ducking,2))return false;
    }
    return true;
  }
  class Runner {
    constructor(_viewportWidth=RULES.width,seed=RULES.seed) {
      this.seed=(Number.isFinite(seed)?seed:RULES.seed)>>>0||RULES.seed;
      this.resize();this.reset();
    }
    // Viewport changes only scale the renderer, never the world or colliders.
    resize() {this.width=RULES.width;this.height=RULES.height;this.heroX=RULES.heroX;this.gap=RULES.gap;}
    reset() {
      this.state='ready';this.ticks=0;this.accumulator=0;
      this.time=this.distance=this.passed=this.scroll=this.serial=0;
      this.lift=this.velocity=this.duckTime=this.caughtTime=this.brideLift=0;
      this.jumpAt=-Infinity;this.duckUntil=0;this.cause='';
      this.jumpDuration=RULES.jumpDuration;this.jumpPace=1;
      this.hazards=[];this.queue=[];this.warning=null;this.previousPlan=null;
      this.pickups=[];this.rockCharges=0;this.fireworkUntil=0;this.fireworkStartLift=0;this.landingGraceUntil=0;this.nextFireworkDistance=this.fireworkInterval();this.fireworks=[];
      this.helmetLoss=null;
      this.rng=this.seed;this.lastArrival=4;
      this.nextBeerDistance=this.beerInterval();
      this.planAhead();
    }
    random() {let x=this.rng;x^=x<<13;x^=x>>>17;x^=x<<5;this.rng=x>>>0;return this.rng/4294967296;}
    planAhead() {
      while(!this.previousPlan||this.lastArrival<this.time+9) {
        const type=this.serial<TYPES.length?TYPES[this.serial]:TYPES[Math.floor(this.random()*TYPES.length)];
        // Rhythm accelerates with speed, with a recovery floor for fixed actions.
        const pace=Math.sqrt(speedAt(this.lastArrival)/RULES.baseSpeed);
        let arrival=this.previousPlan?this.lastArrival+Math.max(1.15,2.4/pace)+this.random()*.5/pace:4;
        let event=encounter(type,arrival,++this.serial),attempts=0;
        while(!isPlayable(event,this.previousPlan)) {
          if(++attempts>40)throw new Error('Không tạo được chướng ngại an toàn.');
          event=encounter(type,arrival+=.12,this.serial);
        }
        this.queue.push(event);this.previousPlan=event;this.lastArrival=arrival;
      }
    }
    start() {this.reset();this.state='running';}
    pause() {if(this.state==='running')this.state='paused';}
    resume() {if(this.state==='paused')this.state='running';}
    get speed() {return speedAt(this.time);}
    get speedPercent() {return Math.round(this.speed/RULES.baseSpeed*100);}
    get brideX() {return this.heroX-this.gap;}
    get ducking() {return this.lift===0&&this.duckTime>0;}
    beerInterval() {
      return RULES.beerIntervalMin + this.random() * (RULES.beerIntervalMax - RULES.beerIntervalMin);
    }
    fireworkInterval() {return RULES.fireworkIntervalMin+this.random()*(RULES.fireworkIntervalMax-RULES.fireworkIntervalMin);}
    scheduleFirework() {
      if(this.distance<this.nextFireworkDistance)return;
      const arrival=timeAtTravel(this.nextFireworkDistance*12+RULES.width+34-RULES.heroX);
      this.fireworks.push({arrival,spawnAt:this.time,x:RULES.width+34,taken:false});
      this.nextFireworkDistance+=this.fireworkInterval();
    }
    get ridingFirework() {return this.time + 1e-9 < this.fireworkUntil;}
    get fireworkProgress() {
      if (!this.ridingFirework) return 0;
      const remaining = this.fireworkUntil - this.time;
      const fraction = Math.max(0, Math.min(1,
        (RULES.fireworkDuration - remaining) / RULES.fireworkAscent,
        remaining / RULES.fireworkDescent));
      return fraction * fraction * (3 - 2 * fraction);
    }
    get fireworkLift() {
      if (!this.ridingFirework) return 0;
      const progress = this.fireworkProgress;
      const ascending = this.fireworkUntil - this.time > RULES.fireworkDescent;
      const startHeight = ascending ? this.fireworkStartLift : 0;
      const altitude = 215 + Math.sin(this.time * 5) * 5;
      return startHeight + (altitude - startHeight) * progress;
    }
    scheduleBeer() {
      if(this.distance < this.nextBeerDistance) return;
      const entryOffset = RULES.width + 26 - RULES.heroX;
      const arrival = timeAtTravel(this.nextBeerDistance * 12 + entryOffset);
      this.pickups.push({arrival, spawnAt:this.time, x:RULES.width + 26, taken:false});
      this.nextBeerDistance += this.beerInterval();
    }
    jump() {
      if(this.state!=='running'||this.ridingFirework||this.lift>0||this.time-this.jumpAt<this.jumpDuration-1e-8)return false;
      const pace=paceAt(this.time);this.jumpPace=pace;this.jumpDuration=RULES.jumpDuration/pace;
      this.duckUntil=this.time;this.duckTime=0;this.jumpAt=this.time;this.velocity=RULES.jumpVelocity*pace;return true;
    }
    duck() {
      if(this.state!=='running'||this.ridingFirework||this.lift>0||this.duckTime>0)return false;
      this.duckUntil=this.time+duckDurationAt(this.time);this.duckTime=this.duckUntil-this.time;return true;
    }
    playerBox() {return playerBox(this.lift + this.fireworkLift,this.ducking);}
    hazardBox(h) {return hazardBox(h);}
    cue() {
      const protectedUntil = this.ridingFirework ? this.fireworkUntil + RULES.landingGrace : this.landingGraceUntil;
      const next=this.queue.find(event=>!event.passed&&!event.broken&&event.contactEnd>=Math.max(this.time, protectedUntil));
      if(!next||this.time<next.warningAt)return null;
      const remaining=next.arrival-this.time;
      if(!next.air && remaining>1)return null;
      return {type:next.type,action:next.air?'duck':'jump',urgent:remaining<=next.actionDuration/2+.12,preparing:this.time<next.spawnAt};
    }
    step(seconds) {
      if(!Number.isFinite(seconds)||seconds<=0||!['running','caught'].includes(this.state))return;
      this.accumulator+=seconds;
      while(this.accumulator+1e-10>=RULES.tick) {
        this.accumulator-=RULES.tick;if(this.accumulator<0)this.accumulator=0;
        this.tick();
        if(!['running','caught'].includes(this.state)){this.accumulator=0;break;}
      }
    }
    tick() {
      if(this.state==='caught') {this.caughtTime+=RULES.tick;if(this.caughtTime>=.85)this.state='over';return;}
      if(this.state!=='running')return;
      this.time=++this.ticks*RULES.tick;this.scroll=travelAt(this.time);this.distance=this.scroll/12;
      const pace=this.jumpPace;
      this.lift=liftAt(this.time-this.jumpAt,pace);
      this.velocity=this.lift>0?(RULES.jumpVelocity-RULES.gravity*(this.time-this.jumpAt)*pace)*pace:0;
      this.duckTime=Math.max(0,this.duckUntil-this.time);
      this.planAhead();
      this.scheduleBeer();this.scheduleFirework();
      for(const item of this.pickups){
        if(item.taken||this.time<item.spawnAt)continue;
        item.x=positionAt({air:false,arrival:item.arrival,flightSpeed:0},this.time);
        const box={x:item.x-13,y:-45,w:26,h:42};
        if(overlap(this.playerBox(),box)){item.taken=true;this.rockCharges++;}
        else if(item.x<-60)item.taken=true;
      }
      this.pickups=this.pickups.filter(item=>!item.taken||this.time<item.arrival+.1);
      for(const item of this.fireworks){
        if(item.taken||this.time<item.spawnAt)continue;
        item.x=positionAt({air:false,arrival:item.arrival,flightSpeed:0},this.time);
        if(overlap(this.playerBox(),{x:item.x-19,y:-62,w:38,h:56})){
          item.taken = true;
          this.fireworkStartLift = this.lift;
          this.jumpAt = -Infinity;
          this.duckUntil = this.time;
          this.lift = this.velocity = this.duckTime = 0;
          this.fireworkUntil = this.time + RULES.fireworkDuration;
        }else if(item.x<-60)item.taken=true;
      }
      this.fireworks=this.fireworks.filter(item=>!item.taken||this.time<item.arrival+.1);
      if(this.fireworkUntil&&!this.ridingFirework){
        this.landingGraceUntil=Math.max(this.landingGraceUntil,this.fireworkUntil+RULES.landingGrace);
        this.fireworkUntil=0;
      }
      this.warning=this.queue.find(e=>e.air&&this.time>=e.warningAt&&this.time<e.spawnAt)||null;
      this.hazards=[];this.brideLift=0;
      for(const h of this.queue) {
        if(this.time<h.spawnAt)continue;
        h.x=positionAt(h,this.time);h.age=this.time-h.spawnAt;
        if(h.x<-100||h.x>this.width+120)continue;
        this.hazards.push(h);
        if(h.broken)continue;
        if(!h.air && h.passed) {
          const separation=h.x-this.brideX;
          if(Math.abs(separation)<67)this.brideLift=Math.max(this.brideLift,58*Math.cos(separation/67*Math.PI/2));
        }
        if(!h.passed&&!this.ridingFirework&&this.time>=this.landingGraceUntil&&hits(h,this.playerBox(),this.ducking)) {
          if(h.air && !this.helmetLoss){
            this.helmetLoss={time:this.time,lift:this.lift};
            h.broken=true;
            this.passed++;
            this.hazards.pop();
            continue;
          }
          if((h.type==='rock'||h.type==='bush') && this.rockCharges>0){
            this.rockCharges--;
            h.broken=true;
            h.brokenAt=this.time;
            this.passed++;
            continue;
          }
          this.state='caught';this.cause=h.type;this.duckUntil=this.time;return;
        }
        if(!h.passed&&(h.air?h.x-h.w/2>this.heroX+27:h.x+h.w/2<this.heroX-26)){h.passed=true;this.passed++;}
      }
      this.queue=this.queue.filter(h=>(!h.broken||this.time<h.brokenAt+.42)&&(!h.passed||this.time<h.arrival+4));
    }
  }
  Runner.RULES=RULES;Runner.speedAt=speedAt;Runner.travelAt=travelAt;Runner.paceAt=paceAt;Runner.jumpDurationAt=jumpDurationAt;Runner.duckDurationAt=duckDurationAt;
  Runner.encounter=encounter;Runner.isPlayable=isPlayable;Runner.positionAt=positionAt;
  return Runner;
});
