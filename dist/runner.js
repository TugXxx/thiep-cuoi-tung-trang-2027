'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const setText=(id,value)=>{const node=$(id),text=String(value);if(node.textContent!==text)node.textContent=text;};
  const dialog = $('runner-dialog');
  if (!dialog || !window.WeddingRunnerEngine) return;
  // The Fullscreen API rejects <dialog>; its document root can contain the modal.
  const fullscreenTarget = document.documentElement;
  const canvas = $('runner-canvas');
  const ctx = canvas.getContext('2d');
  const preview = $('game-preview');
  const previewCtx = preview.getContext('2d');
  const engine = new window.WeddingRunnerEngine();
  const rules = window.WeddingRunnerEngine.RULES;
  const overlay = $('runner-overlay');
  const status = $('runner-status');
  const pause = $('runner-pause');
  const primary = $('runner-primary');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const width = rules.width, height = rules.height, ground = rules.ground;
  let raf = 0, last = 0, previousState = '', originFocus, scrollY = 0;
  let best = window.WeddingGuest?.getProfile()?.best || 0, pointerStart = null, previousWarning = '';
  let runId = null, starting = false, closing = false, savePromise = null, saveFailed = false;
  let portrait = false, countdown = 0, boardOpen=false, resumeAfterBoard=false, boardRequest=0, ownsFullscreen=false;
  let leaseUntil = 0, heartbeatTimer = 0;
  let resultRunId = null;
  const groom = new Image(), bride = new Image(), helmet = new Image();
  const sprites=Object.fromEntries(Object.entries(window.WEDDING_GAME_ASSETS||{}).map(([key,value])=>[key,{...value,image:new Image()}]));
  const slipperColors=['yellow','red','green','blue','pink'];
  const loadImage = (image, src) => new Promise(resolve => {
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = src;
  });
  Promise.all([
    loadImage(groom, './game/groom-faces.png'),
    loadImage(bride, './game/bride-face-v2.png'),
    loadImage(helmet, './game/tun-helmet.png'),
    ...Object.values(sprites).map(item => loadImage(item.image, item.src))
  ]).then(() => {
    renderPreview();
    if (dialog.open) render();
  });
  $('runner-loading').hidden = true;
  function line(c, points, color, size) {
    c.beginPath(); c.moveTo(...points[0]);
    for (const p of points.slice(1)) c.lineTo(...p);
    c.strokeStyle = color; c.lineWidth = size; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function ellipse(c, x, y, rx, ry, color) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = color; c.fill();
  }
  function sprite(c,key,x,y,w,h,angle=0) {
    const item = sprites[key];
    if (!item?.image?.naturalWidth) {
      const icon = key.startsWith('slipper_') ? '🩴' : {rock:'🪨', bush:'🌿', broom:'🧹', beer_bottle:'🍺'}[key];
      if (icon) {
        c.save();
        c.font = Math.round(Math.min(w * 1.5, h)) + 'px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(icon, x, y, w);
        c.restore();
      }
      return;
    }
    c.save();c.translate(x,y);c.rotate(angle);
    c.drawImage(item.image,...item.crop,-w/2,-h/2,w,h);c.restore();
  }
  function broom(c,x,y,angle=0,size=1){sprite(c,'broom',x,y,100*size,34*size,angle);}
  function firework(c,x,y,scale=1){
    c.save();c.translate(x,y);c.rotate(-.62);c.scale(scale,scale);
    c.strokeStyle='#382c38';c.lineWidth=5;c.beginPath();c.moveTo(-4,17);c.lineTo(-4,58);c.stroke();
    c.beginPath();c.moveTo(0,-35);c.lineTo(20,-17);c.lineTo(13,24);c.lineTo(-13,24);c.lineTo(-20,-17);c.closePath();c.fillStyle='#f7c945';c.fill();c.stroke();
    c.save();c.clip();c.fillStyle='#e94443';c.fillRect(-14,-35,9,62);c.fillRect(5,-35,9,62);c.restore();
    c.beginPath();c.moveTo(-20,-17);c.lineTo(0,-48);c.lineTo(20,-17);c.closePath();c.fillStyle='#ff5454';c.fill();c.stroke();
    c.restore();
  }
  function fireworkRide(c,x,foot,progress,angle,time){
    c.save();
    c.translate(x, foot);
    c.rotate(angle);
    c.globalAlpha = progress;
    // Saddle at the top of the rocket, between Tùn's feet.
    c.translate(0, 1);
    const flicker = reducedMotion ? .75 : .75 + .25 * Math.sin(time * 25);
    c.beginPath();
    c.moveTo(-43, 2); c.quadraticCurveTo(-66, -1, -91 - flicker * 14, 9);
    c.quadraticCurveTo(-69, 23, -43, 17); c.fillStyle='#ed7626'; c.fill();
    c.beginPath();
    c.moveTo(-43, 5); c.quadraticCurveTo(-67, 4, -82, 10);
    c.quadraticCurveTo(-63, 16, -43, 13); c.fillStyle='#ffda75'; c.fill();
    c.lineWidth=3; c.strokeStyle='#382c38';
    c.beginPath(); c.roundRect(-51,-7,99,32,15); c.fillStyle='#f7c945'; c.fill();
    c.save(); c.clip(); c.fillStyle='#e94443';
    for (const stripe of [-41,-16,9,34]) {
      c.beginPath(); c.moveTo(stripe,-9); c.lineTo(stripe+10,-9);
      c.lineTo(stripe-3,27); c.lineTo(stripe-13,27); c.fill();
    }
    c.restore(); c.stroke();
    c.beginPath(); c.moveTo(39,-10); c.quadraticCurveTo(60,-9,71,9);
    c.quadraticCurveTo(58,25,39,27); c.closePath(); c.fillStyle='#ff5454'; c.fill(); c.stroke();
    c.restore();
  }
  function slipper(c,x,y,angle=0,color=0){sprite(c,'slipper_'+slipperColors[color%5],x,y,66,32,angle);}
  function head(c, who, x, y, h, rotation = 0) {
    const image = who === 'bride' ? bride : groom;
    if (!image.complete || !image.naturalWidth) {
      ellipse(c, x, y-h*.48, h*.35, h*.42, '#e0ad94');
      for (const dx of [-.12,.12]) ellipse(c, x+h*dx, y-h*.5, h*.035, h*.045, '#382c38');
      return;
    }
    // Crop rectangles isolate the actual extracted heads; the atlas's other half is unused.
    const rect = who === 'bride' ? [175,35,935,1155] : [190,75,570,805];
    const w = h * rect[2] / rect[3];
    c.save(); c.translate(x,y); c.rotate(rotation);
    c.drawImage(image,...rect,-w/2,-h,w,h); c.restore();
  }
  function dressedHead(c,who,x,y,h,rotation=0,wearingHelmet=true) {
    c.save();c.translate(x,y);c.rotate(rotation);
    if(who==='bride'){
      for(const [ex,tilt] of [[-h*.2,-.2],[h*.18,.18]]){
        c.save();c.translate(ex,-h*.98);c.rotate(tilt);
        ellipse(c,0,-h*.23,h*.11,h*.28,'#fff2ec');ellipse(c,0,-h*.24,h*.055,h*.22,'#ee91bb');c.restore();
      }
    }
    head(c,who,0,0,h);
    if(who==='groom' && wearingHelmet && helmet.complete && helmet.naturalWidth){
      // Fit the original cutout over the hair and forehead, above the eyes.
      const helmetH = h * .70;
      const helmetW = helmetH * helmet.naturalWidth / helmet.naturalHeight;
      c.drawImage(helmet, -helmetW / 2, -h * .56 - helmetH, helmetW, helmetH);
    }
    if(who==='bride'){
      c.strokeStyle='#f4a0c1';c.lineWidth=h*.11;c.beginPath();c.arc(0,-h*.65,h*.38,Math.PI*1.1,Math.PI*1.9);c.stroke();
      for(let i=0;i<7;i++){const a=Math.PI*(1.1+i*.8/6);ellipse(c,Math.cos(a)*h*.39,-h*.65+Math.sin(a)*h*.39,h*.055,h*.045,'#fff6f0');}
    }
    c.restore();
  }
  function character(c,who,x,foot,phase,duck=false,lift=0,throwing=false,caught=false,wearingHelmet=true,ride=0,tilt=0) {
    c.save();c.translate(x,foot-lift);c.rotate(tilt);
    const isBride=who==='bride',wave=Math.sin(phase)*(caught?0:8),skin='#e0ad94';
    if(!isBride){
      if(duck){
        ellipse(c,-4,-19,33,20,'#b77f4b');ellipse(c,0,-18,23,15,'#e0b77c');
        line(c,[[-22,-9],[-25,-3],[-12,-3]],'#825332',9);line(c,[[13,-8],[23,-3],[31,-3]],'#825332',9);
        dressedHead(c,'groom',24,-11,37,-.58,wearingHelmet);
      }else{
        const stride = wave * (1 - ride);
        line(c,[[-13,-15],[-15+stride+42*ride,-3-5*ride]],'#976139',12);
        line(c,[[12,-15],[14-stride+23*ride,-3+11*ride]],'#976139',12);
        ellipse(c,0,-38,30,33,'#b77f4b');ellipse(c,5,-36,20,26,'#e0b77c');
        for(let i=0;i<18;i++){const a=i*2.4,rx=Math.cos(a)*(13+i%4*3),ry=-37+Math.sin(a)*24;line(c,[[rx,ry],[rx+2,ry+2]],i%2?'#d7a874':'#aa7343',1);}
        const leftHand = [-31+42*ride,-33+stride*.4+11*ride];
        const rightHand = [31+11*ride,-33-stride*.4+9*ride];
        line(c,[[-24,-49],leftHand],'#b77f4b',13);line(c,[[24,-48],rightHand],'#b77f4b',13);
        ellipse(c,...leftHand,6,6,'#8a5837');ellipse(c,...rightHand,6,6,'#8a5837');
        dressedHead(c,'groom',0,-61,65,Math.sin(phase)*.025,wearingHelmet);
      }
    }else{
      line(c,[[-8,-22],[-14+wave*.6,-3]],'#292531',7);line(c,[[8,-22],[15-wave*.6,-3]],'#292531',7);
      line(c,[[-19+wave*.6,-2],[-9+wave*.6,-2]],'#f5bed2',5);line(c,[[11-wave*.6,-2],[23-wave*.6,-2]],'#f5bed2',5);
      c.fillStyle='#26212d';c.beginPath();c.moveTo(-12,-40);c.lineTo(12,-40);c.lineTo(27,-17);c.quadraticCurveTo(0,-8,-27,-17);c.fill();
      for(let i=0;i<8;i++)ellipse(c,-23+i*6.5,-16+Math.sin(i*.45)*2,5,3,'#ec92b5');
      c.fillStyle='#e98db0';c.beginPath();c.moveTo(-11,-61);c.lineTo(11,-61);c.lineTo(14,-36);c.lineTo(-14,-36);c.closePath();c.fill();
      ellipse(c,-13,-53,9,10,'#29232e');ellipse(c,13,-53,9,10,'#29232e');
      c.fillStyle='#fff3e9';c.beginPath();c.moveTo(-10,-40);c.lineTo(10,-40);c.lineTo(17,-19);c.quadraticCurveTo(0,-12,-17,-19);c.fill();
      line(c,[[-13,-39],[13,-39]],'#fff3e9',4);
      ellipse(c,-5,-40,6,4,'#f5b4cc');ellipse(c,5,-40,6,4,'#f5b4cc');
      line(c,[[-15,-50],[-24,-39+wave*.4],[-29,-48+wave*.3]],skin,6);
      if(throwing){
        line(c,[[15,-50],[26,-69],[15,-87]],skin,6);
        if(throwing==='slipper')slipper(c,17,-96,-.35,engine.warning?.color||0);else broom(c,17,-96,-.4,.8);
      }else{
        line(c,[[15,-50],[26,-37-wave*.3],[30,-47-wave*.3]],skin,6);
        broom(c,37,-61,-1.15,.82);
      }
      dressedHead(c,'bride',0,-59,69,Math.sin(phase)*.025);
    }
    c.restore();
  }
  function background(c, w, h, floor, offset, time) {
    const gradient = c.createLinearGradient(0,0,0,floor);
      gradient.addColorStop(0,'#eeb7a5'); gradient.addColorStop(.43,'#f4d5b5');gradient.addColorStop(1,'#9fae9d');
    c.fillStyle = gradient; c.fillRect(0,0,w,h);
    const sunX=w*.78,sunY=floor*.31;
    const sun=c.createRadialGradient(sunX,sunY,4,sunX,sunY,76);sun.addColorStop(0,'#fff5c9');sun.addColorStop(1,'#ffe6b100');c.fillStyle=sun;ellipse(c,sunX,sunY,76,76,'#ffe7b170');
    ellipse(c,sunX,sunY,28,28,'#fff1c5');
    for(let layer=0;layer<3;layer++){
      const hillY=floor*(.61+layer*.07),speed=.025+layer*.035,amplitude=18+layer*13;
      c.beginPath();c.moveTo(0,floor);
      for(let x=0;x<=w+20;x+=20)c.lineTo(x,hillY+Math.sin((x+offset*speed)*.008+layer)*amplitude+Math.sin((x+offset*speed)*.021)*7);
      c.lineTo(w,floor);c.closePath();c.fillStyle=['#82927e','#657e68','#4e7259'][layer];c.fill();
    }
    // Moving rice paddy bands make the scenery feel alive without affecting game timing.
    for(let i=0;i<5;i++){
      const y=floor-47+i*14,x=-(offset*(.12+i*.035))%175;
      c.fillStyle=i%2?'#71936b':'#8ba46b';c.fillRect(0,y,w,14);
      for(let x0=x;x0<w+175;x0+=175){
        c.fillStyle='#d3bd81';c.fillRect(x0,y+10,175,2);
        for(let k=0;k<6;k++)line(c,[[x0+k*30,y+4],[x0+k*30-2,y-2],[x0+k*30+3,y+1]],'#b9c583',1.5);
      }
    }
    const houseSpacing=260;
    for(let i=-1;i<Math.ceil(w/houseSpacing)+2;i++){
      const x=i*houseSpacing-(offset*.16)%houseSpacing,base=floor-58-(i%2)*12,hh=54+(i%3)*8;
      c.fillStyle='#776b62';c.fillRect(x,base-hh,78,hh);
      c.fillStyle='#744f4a';c.beginPath();c.moveTo(x-10,base-hh);c.lineTo(x+39,base-hh-28);c.lineTo(x+88,base-hh);c.fill();
      c.fillStyle='#f5d69b';c.fillRect(x+13,base-hh+17,11,14);c.fillRect(x+51,base-hh+17,11,14);
      // Coconut palms on the village lane.
      line(c,[[x+101,base],[x+106,base-86]],'#574d40',5);
      for(let f=0;f<5;f++){const a=-2.9+f*1.15;line(c,[[x+106,base-83],[x+106+Math.cos(a)*34,base-83+Math.sin(a)*19]],'#3f684c',4);}
    }
    c.fillStyle='#52624a';c.fillRect(0,floor-5,w,5);
    c.fillStyle='#9c8367';c.fillRect(0,floor,w,h-floor);
    c.fillStyle='#dfc59b';c.fillRect(0,floor,w,5);
    c.fillStyle='#65544a';c.fillRect(0,floor+8,w,5);
    for(let i=0;i<Math.ceil(w/80)+2;i++){
      const x=i*80-offset%80;
      line(c,[[x,floor+30],[x+26,floor+30]],'#c8aa83',2);
      line(c,[[x+37,floor+45],[x+53,floor+45]],'#c8aa83',2);
    }
  }
  function rock(c,x,y){sprite(c,'rock',x,y-38,80,76);}
  function bush(c,x,y){sprite(c,'bush',x,y-32,88,64);}
  function crushed(c,h,floor,time){
    const age=Math.max(0,time-h.brokenAt),fade=Math.max(0,1-age/.42);
    c.save();c.globalAlpha=fade;
    if(h.type==='rock'){
      const spread=Math.min(1,age/.18)*9;
      sprite(c,'rock',h.x-14-spread,floor-26,39,48,-.28-age*1.2);
      sprite(c,'rock',h.x+14+spread,floor-26,39,48,.28+age*1.2);
      line(c,[[h.x-2,floor-55],[h.x-10,floor-43],[h.x+1,floor-37],[h.x-5,floor-25]],'#fff2d7',2);
    }else{
      const squash=Math.min(1,age/.12);
      c.save();c.translate(h.x,floor-9+age*20);c.scale(1+.16*squash,.22);sprite(c,'bush',0,0,94,64);c.restore();
      for(let i=0;i<3;i++){const dx=(i-1)*20;line(c,[[h.x+dx-5,floor-7],[h.x+dx,floor-11],[h.x+dx+5,floor-7]],'#b5a78b',2);}
    }
    c.restore();
  }
  function speech(c,text,x,y) {
    c.font='600 14px "Be Vietnam Pro", sans-serif';
    const w=c.measureText(text).width+24;
    c.fillStyle='#fff7e9';c.beginPath();c.roundRect(x-w/2,y-30,w,30,10);c.fill();
    c.beginPath();c.moveTo(x-5,y-1);c.lineTo(x,y+6);c.lineTo(x+6,y-1);c.fill();
    c.fillStyle='#64324d';c.textAlign='center';c.fillText(text,x,y-10);
  }
  const obstacleNames = {rock: 'Đá', bush: 'Bụi cây', broom: 'Chổi', slipper: 'Dép'};
  const lossMessages = {
    rock: 'Tùn vấp đá! Lần sau nhảy qua hoặc để dành một lượt bia để phá đá nhé.',
    bush: 'Tùn vấp bụi cây! Nhảy qua hoặc dùng một lượt bia để dẫm bẹp cây nhé.',
    broom: 'Tùn trúng chổi khi đã mất mũ! Cúi xuống lúc Chan ném nhé.',
    slipper: 'Tùn trúng dép khi đã mất mũ! Cúi xuống lúc dép bay tới nhé.'
  };
  function obstacleHint(cue, charges) {
    if (!cue) return '';
    const name = obstacleNames[cue.type];
    if (cue.action === 'duck') {
      return cue.urgent ? name + ' phía sau! Cúi xuống!' : 'Chan sắp ném ' + name.toLowerCase() + '!';
    }
    if (charges > 0) return name + ' · ' + charges + ' lượt bia · Chạy thẳng hoặc nhảy để dành';
    return name + ' phía trước! ' + (cue.urgent ? 'Nhảy qua!' : 'Chuẩn bị nhảy!');
  }
  function render() {
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    background(ctx,width,height,ground,engine.scroll,engine.time);
    const phase = engine.time*14*window.WeddingRunnerEngine.paceAt(engine.time);
    const catchRatio = Math.min(1,engine.caughtTime/.85);
    const brideX = Math.max(48,engine.heroX-engine.gap+(engine.gap-42)*catchRatio);
    ellipse(ctx,engine.heroX,ground+5,27,5,'#43374730');
    ellipse(ctx,brideX,ground+5,27,5,'#43374730');
    character(ctx,'bride',brideX,ground,phase+.8,false,engine.brideLift,engine.warning?.type,engine.state==='over');
    const ride = engine.fireworkProgress;
    const groomLift = engine.lift + engine.fireworkLift;
    const descending = engine.ridingFirework && engine.fireworkUntil - engine.time <= rules.fireworkDescent;
    const pitch = ride * (-.16 + (descending ? .26 * (1 - ride) : 0));
    if (ride > 0) fireworkRide(ctx, engine.heroX, ground - groomLift, ride, pitch, engine.time);
    if(engine.state==='caught'||engine.state==='over') {
      ctx.save();ctx.translate(engine.heroX,ground-engine.lift*(1-catchRatio));ctx.rotate(catchRatio*.85);
      character(ctx,'groom',0,0,phase,false,0,false,true,!engine.helmetLoss);ctx.restore();
    } else character(ctx,'groom',engine.heroX,ground,phase,engine.ducking,groomLift,false,false,!engine.helmetLoss,ride,pitch);
    if(engine.helmetLoss && helmet.naturalWidth){
      const {time, lift} = engine.helmetLoss;
      const age = engine.time - time + engine.caughtTime;
      if(age < .95){
        const h = 45.5;
        const w = h * helmet.naturalWidth / helmet.naturalHeight;
        ctx.save();
        ctx.translate(engine.heroX + age * 290, ground - 124 - lift - age * 250 + age * age * 520);
        ctx.rotate(age * 11);
        ctx.globalAlpha = Math.min(1, (.95 - age) * 8);
        ctx.drawImage(helmet,-w/2,-h/2,w,h);
        ctx.restore();
      }
    }
    for(const [name,x,y,color] of [['Chan',brideX,ground+10,'#f6b6cf'],['Tùn',engine.heroX,ground+10-engine.fireworkLift+25*ride,'#f4d391']]){
      ctx.fillStyle='#172039dd';ctx.beginPath();ctx.roundRect(x-24,y,48,21,8);ctx.fill();
      ctx.font='600 14px "Be Vietnam Pro",sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(name,x,y+15);
    }
    for (const h of engine.hazards) {
      if(h.broken){crushed(ctx,h,ground,engine.time);continue;}
      const y = ground-h.altitude-(h.air?engine.lift:0);
      if(h.type==='rock') rock(ctx,h.x,ground);
      else if(h.type==='bush') bush(ctx,h.x,ground);
      else if(h.type==='broom') sprite(ctx,'broom',h.x,y,h.drawW,h.drawH,Math.sin(h.age*12)*.08);
      else slipper(ctx,h.x,y,Math.sin(h.age*10)*.14,h.color);
    }
    for(const item of engine.pickups){
      if(item.taken||item.x<-30||item.x>width+30)continue;
      const pulse=.65+.35*Math.sin(engine.time*7);
      ctx.save();ctx.globalAlpha=.48*pulse;ellipse(ctx,item.x,ground-36,24,32,'#ffe37a99');ellipse(ctx,item.x,ground-36,17,24,'#fff3adbb');ctx.restore();
      ctx.save();ctx.globalAlpha=.75*pulse;
      for(let i=0;i<4;i++){const a=engine.time*2+i*Math.PI/2,x=item.x+Math.cos(a)*28,y=ground-36+Math.sin(a)*35;line(ctx,[[x-3,y],[x+3,y]],'#fff2a3',2);}
      ctx.restore();
      sprite(ctx,'beer_bottle',item.x,ground-35,20,73);
    }
    for(const item of engine.fireworks){if(item.taken||item.x<-35||item.x>width+35)continue;ellipse(ctx,item.x,ground-36,28,31,'#ffe37a55');firework(ctx,item.x,ground-47,.48);}
    if(engine.state==='ready') {
      // Actors stay visible around the introduction on larger screens.
      speech(ctx,'Tùn! Về nhà thôi!',Math.max(65,brideX),ground-143);
    } else if(engine.state==='caught'||engine.state==='over') speech(ctx,'Bắt được Tùn rồi!',Math.max(83,brideX),ground-139);
    setText('runner-distance',Math.floor(engine.distance));
    setText('runner-best',best);
    setText('runner-passed',`${engine.passed} chướng ngại đã vượt`);
    setText('runner-speed',`Tốc độ ${Math.round(engine.speed)} / 1000`);
    setText('runner-beer-status',[engine.rockCharges ? `Bia ×${engine.rockCharges}` : '',engine.ridingFirework ? (descending ? 'Đang hạ cánh' : 'Pháo hoa · ' + Math.ceil(engine.fireworkUntil - engine.time) + ' giây') : ''].filter(Boolean).join(' · '));
    const warningText = obstacleHint(engine.cue(), engine.rockCharges);
    $('runner-warning').hidden = !warningText || engine.state!=='running';
    setText('runner-warning',warningText);
    if(warningText!==previousWarning && engine.state==='running') { status.textContent=warningText;previousWarning=warningText; }
    if(engine.state!==previousState) { syncState();previousState=engine.state; }
  }
  function syncState() {
    dialog.dataset.state=engine.state;
    pause.disabled=!['running','paused'].includes(engine.state);
    pause.textContent=engine.state==='paused'&&!countdown?'Tiếp tục':'Tạm dừng';
    overlay.hidden=countdown>0||['running','caught'].includes(engine.state);
    if(engine.state==='ready') {
      $('runner-panel-title').textContent='Về muộn là chạy!';
      $('runner-panel-copy').textContent='Tùn về muộn, Chan cầm chổi đợi sẵn! Nhảy qua đá và bụi cây, cúi né chổi và dép. Tốc độ, nhịp chơi và động tác cùng nhanh dần; tối đa 1.000.';
      $('runner-instructions').hidden=false;
      $('runner-result').hidden=true;
      primary.textContent='Bắt đầu chạy';
    } else if(engine.state==='paused'&&!countdown) {
      $('runner-panel-title').textContent='Nghỉ lấy hơi chút!';
      $('runner-panel-copy').textContent='Chan đang đợi. Tùn lấy hơi rồi chạy tiếp nhé.';
      $('runner-instructions').hidden=true;$('runner-result').hidden=true;
      primary.textContent='Chạy tiếp';status.textContent='Game đã tạm dừng.';
      primary.focus({preventScroll:true});
    } else if(engine.state==='over') {
      const meters=Math.floor(engine.distance);
      $('runner-panel-title').textContent='Chan bắt được Tùn rồi!';
      $('runner-panel-copy').textContent=lossMessages[engine.cause] || 'Về nhà rửa bát thôi!';
      $('runner-result').textContent=`${meters} m · Vượt ${engine.passed} chướng ngại`;
      $('runner-result').hidden=false;$('runner-instructions').hidden=true;
      primary.textContent='Chạy lại';status.textContent=`Chan bắt được Tùn. Bạn chạy được ${meters} mét.`;
      saveRun();
      primary.focus({preventScroll:true});
    }
    if(countdown>0)status.textContent='Chuẩn bị chạy…';
    else if(engine.state==='running')status.textContent='Đang chạy. Nhảy qua đá, cúi né chổi và dép.';
    $('runner-jump').disabled=engine.state!=='running';
    $('runner-duck').disabled=engine.state!=='running';
  }
  function resize() {
    const viewport = window.visualViewport;
    const viewportWidth = viewport?.width || window.innerWidth;
    const viewportHeight = viewport?.height || window.innerHeight;
    dialog.style.setProperty('--game-width', `${viewportWidth}px`);
    dialog.style.setProperty('--game-height', `${viewportHeight}px`);
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
    const nextPortrait=window.innerHeight>window.innerWidth;
    const orientationChanged=portrait!==nextPortrait;
    portrait=nextPortrait;dialog.dataset.portrait=String(portrait);
    $('runner-rotate').hidden=!portrait||boardOpen;
    dialog.querySelector('.runner-shell').inert=portrait||boardOpen;
    if(portrait && (engine.state==='running'||countdown>0))pauseGame();
    if(portrait) {
      const canResume=engine.state==='paused';
      $('runner-rotate-entry').hidden=canResume;
      $('runner-rotate-resume').hidden=!canResume;
    }
    primary.disabled=portrait||starting||closing;
    render();
    if(orientationChanged&&!boardOpen)(portrait?$('runner-rotate-back'):primary).focus({preventScroll:true});
  }
  function frame(now) {
    if(!dialog.open) return;
    const dt=last?Math.max(0,(now-last)/1000):0;last=now;
    if((engine.state==='running'||countdown>0)&&dt>2) {
      pauseGame();$('runner-save-status').hidden=false;$('runner-save-status').textContent='Đường chạy đã tạm dừng vì màn hình bị gián đoạn. Bấm Chạy tiếp khi sẵn sàng nhé.';
    }
    if(engine.state==='running' && runId && Date.now()>leaseUntil-6000) {
      pauseGame();
      $('runner-save-status').hidden=false;$('runner-save-status').textContent='Kết nối đang chậm. Bấm Chạy tiếp để kiểm tra suất chơi và tiếp tục nhé.';
    }
    if(countdown>0) {
      countdown=Math.max(0,countdown-dt);setText('runner-countdown',Math.max(1,Math.ceil(countdown)));
      if(countdown===0){$('runner-countdown').hidden=true;engine.resume();previousState='';scheduleHeartbeat();canvas.focus({preventScroll:true});}
    } else engine.step(dt);
    render();raf=requestAnimationFrame(frame);
  }
  function countIn() {
    engine.pause();countdown=3;last=0;
    $('runner-countdown').hidden=false;$('runner-countdown').textContent='3';
    previousState='';syncState();
  }
  function openGame() {
    if(window.WeddingGuest && !window.WeddingGuest.requireGuest())return;
    if(dialog.open) return;
    best=window.WeddingGuest?.getProfile()?.best||0;
    originFocus=document.activeElement;scrollY=window.scrollY;
    dialog.showModal();document.body.classList.add('game-open');document.documentElement.classList.add('game-open');
    window.WeddingMusic?.enterGame();
    boardOpen=false;$('runner-board').hidden=true;
    engine.reset();previousState='';previousWarning='';last=0;countdown=0;
    $('runner-countdown').hidden=true;
    $('runner-save-status').hidden=true;
    primary.disabled=portrait;
    fullscreenState();raf=requestAnimationFrame(frame);
    primary.focus({preventScroll:true});
  }
  async function closeGame() {
    if(starting||closing)return;
    closing=true;primary.disabled=true;$('runner-close').disabled=true;
    if(runId) {
      pauseGame();await saveRun();
    }
    clearTimeout(heartbeatTimer);leaseUntil=0;runId=null;saveFailed=false;countdown=0;
    dialog.close();cancelAnimationFrame(raf);raf=0;engine.reset();
    boardOpen=false;$('runner-board').hidden=true;
    delete dialog.dataset.expanded;
    resultRunId = null;
    $('runner-rank-target').hidden = true;
    if(ownsFullscreen && document.fullscreenElement===fullscreenTarget)document.exitFullscreen().catch(()=>{});
    else if(ownsFullscreen && document.webkitFullscreenElement===fullscreenTarget)document.webkitExitFullscreen?.();
    ownsFullscreen=false;
    window.WeddingMusic?.leaveGame();
    document.body.classList.remove('game-open');document.documentElement.classList.remove('game-open');
    window.scrollTo({top:scrollY,behavior:'instant'});
    if(originFocus) originFocus.focus({preventScroll:true});
    window.WeddingGuest?.afterGameClose();
    closing=false;$('runner-close').disabled=false;
  }
  function togglePause() {
    if(engine.state==='running'||countdown>0)pauseGame();
    else if(engine.state==='paused'&&!countdown)primary.click();
  }
  function pauseGame() {engine.pause();countdown=0;$('runner-countdown').hidden=true;previousState='';pointerStart=null;clearTimeout(heartbeatTimer);last=0;render();}
  async function loadBoard(){
    const request=++boardRequest;$('runner-board-refresh').disabled=true;
    $('runner-board-status').textContent='Đang tải bảng xếp hạng…';
    try{
      if(savePromise)await savePromise;
      const result=await window.WeddingGuest.getLeaderboard();
      if(request!==boardRequest||!boardOpen)return;
      $('runner-board-list').replaceChildren();
      (result.rows||[]).forEach((row,index)=>{
        const li=document.createElement('li'),rank=document.createElement('b'),person=document.createElement('span'),name=document.createElement('strong'),side=document.createElement('small'),score=document.createElement('b');
        rank.textContent=String(index+1);rank.className='runner-board-rank';
        name.textContent=row.name;side.textContent=row.side==='bride'?'Khách cô dâu':'Khách chú rể';
        person.append(name,side);score.textContent=`${row.best} m`;score.className='runner-board-score';li.append(rank,person,score);$('runner-board-list').append(li);
      });
      $('runner-board-status').textContent=result.rows?.length?'Chỉ giữ điểm cao nhất của mỗi khách.':'Chưa có kỷ lục nào. Bạn mở hàng nhé!';
    }catch(_){$('runner-board-status').textContent='Chưa tải được bảng điểm. Bạn bấm Cập nhật để thử lại nhé.';}
    finally{if(request===boardRequest)$('runner-board-refresh').disabled=false;}
  }
  function showBoard(){
    if(starting||closing||boardOpen)return;
    resumeAfterBoard=engine.state==='running'||countdown>0;
    if(resumeAfterBoard)pauseGame();
    boardOpen=true;$('runner-board').hidden=false;resize();
    $('runner-board-close').focus({preventScroll:true});loadBoard();
  }
  function hideBoard(){
    boardOpen=false;boardRequest++;$('runner-board').hidden=true;resize();
    if(resumeAfterBoard&&!portrait&&runId){resumeAfterBoard=false;primary.click();}
    else{resumeAfterBoard=false;(portrait?$('runner-rotate-back'):primary).focus({preventScroll:true});}
  }
  function fullscreenState(){
    const native = document.fullscreenElement===fullscreenTarget || document.webkitFullscreenElement===fullscreenTarget;
    const expanded = dialog.dataset.expanded === 'true';
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const note = $('runner-screen-note');
    note.hidden = !!(native || standalone);
    note.textContent = expanded
      ? 'Đã mở rộng vùng chơi. Trên iPhone, có thể mở thiệp từ Màn hình chính để ẩn thanh trình duyệt.'
      : 'Bạn có thể bật toàn màn hình trước khi bắt đầu chạy.';
    if(!native) ownsFullscreen=false;
    const label = native ? 'Thoát toàn màn hình' : expanded ? 'Thu gọn' : 'Bật toàn màn hình';
    for(const button of document.querySelectorAll('[data-runner-fullscreen]')){
      button.setAttribute('aria-pressed',String(native || expanded));
      button.setAttribute('aria-label',label);
      button.title=label;
      if(button.closest('#runner-rotate')) button.textContent=label;
    }
    if(dialog.open) resize();
  }
  async function toggleFullscreen(){
    if(engine.state==='running'||countdown>0) pauseGame();
    try{
      if(document.fullscreenElement===fullscreenTarget){
        await document.exitFullscreen();
      }else if(document.webkitFullscreenElement===fullscreenTarget){
        document.webkitExitFullscreen?.();
      }else if(dialog.dataset.expanded==='true'){
        delete dialog.dataset.expanded;
      }else if(fullscreenTarget.requestFullscreen && document.fullscreenEnabled){
        await fullscreenTarget.requestFullscreen();
        if(dialog.open) ownsFullscreen=true;
        else if(document.fullscreenElement===fullscreenTarget) await document.exitFullscreen();
      }else if(fullscreenTarget.webkitRequestFullscreen && document.webkitFullscreenEnabled){
        await fullscreenTarget.webkitRequestFullscreen();
        ownsFullscreen=dialog.open;
      }else{
        throw new Error('Fullscreen unavailable');
      }
    }catch(_){
      if(dialog.open){
        dialog.dataset.expanded='true';
      }
    }
    fullscreenState();
  }
  function showFull(result) {
    resultRunId = null;
    $('runner-rank-target').hidden = true;
    $('runner-panel-title').textContent='Đã đủ người chơi!';
    $('runner-panel-copy').textContent=`Mời bạn chơi vào lúc khác, hiện số người chơi cùng lúc đã đạt giới hạn (${result.active}/${result.limit}).`;
    $('runner-instructions').hidden=true;$('runner-result').hidden=true;
    $('runner-save-status').hidden=false;$('runner-save-status').textContent='Bạn có thể quay về xem thiệp và thử lại sau nhé.';
    primary.textContent='Thử lại';
  }
  function scheduleHeartbeat(delay=28000+Math.random()*4000) {
    clearTimeout(heartbeatTimer);
    heartbeatTimer=setTimeout(async()=>{
      if(!dialog.open || !runId || engine.state!=='running')return;
      try {
        const result=await window.WeddingGuest.heartbeat(runId);
        if(result.full){pauseGame();showFull(result);return;}
        leaseUntil=Date.now()+result.leaseMs;scheduleHeartbeat();
      }catch(_){if(Date.now()<leaseUntil-12000)scheduleHeartbeat(5000);else pauseGame();}
    },delay);
  }
  function targetDistance(record, opponent, goal) {
    const target = opponent + 1;
    return `Đạt ${target} m để ${goal} (thêm ${target - record} m so với kỷ lục).`;
  }
  async function rankTarget(rows, record, player) {
    if (!Array.isArray(rows)) return 'Đã lưu điểm. Chưa tải được thứ hạng.';
    const sameEntry = row => row.name === player.name && row.side === player.side && row.best === record;
    const index = rows.findIndex(sameEntry);
    const cutoff = rows.length === 10 ? rows[9].best : null;
    if (index < 0 && cutoff !== null && record <= cutoff) {
      return targetDistance(record, cutoff, 'vào top 10');
    }
    if (!record) return 'Chạy được 1 m để lập kỷ lục đầu tiên nhé!';
    if (index < 0) return 'Bảng điểm đang cập nhật. Bạn có thể xem lại trong BXH.';
    // The public board omits guest IDs. At the cutoff a namesake might be outside the list.
    const duplicate = rows.some((row, i) => i !== index && sameEntry(row));
    if (duplicate || (record === cutoff && !await window.WeddingGuest.hasUniqueBoardName(player.name, player.side))) {
      return `Có khách trùng tên, cùng bên và cùng điểm. Đạt ${record + 1} m để vượt mốc đồng điểm.`;
    }
    if (index === 0) return `Bạn đang dẫn đầu với ${record} m!`;
    return `Bạn hạng ${index + 1}. ` + targetDistance(record, rows[index - 1].best, 'vượt hạng ' + index);
  }
  async function showRankTarget(currentRun, result) {
    const player = window.WeddingGuest.getProfile();
    if (closing || engine.state !== 'over' || !player || player.anonymous) return;
    const node = $('runner-rank-target');
    resultRunId = currentRun;
    node.textContent = 'Đang xem thứ hạng của bạn…';
    node.hidden = false;
    let message;
    try {
      message = await rankTarget(await result.boardRows, result.best, player);
    } catch (_) {
      message = 'Đã lưu điểm. Chưa tải được thứ hạng.';
    }
    if (resultRunId === currentRun && dialog.open && engine.state === 'over') node.textContent = message;
  }
  async function saveRun() {
    if(!runId)return true;
    if(savePromise)return savePromise;
    $('runner-save-status').hidden=false;
    $('runner-save-status').textContent=window.WeddingGuest.getProfile()?.anonymous?'Đang kết thúc lượt chơi thử…':'Đang lưu điểm cao nhất…';
    const currentRun=runId;
    savePromise=window.WeddingGuest.finish(currentRun,Math.floor(engine.distance),engine.passed).then(result=>{
      best=result.best;runId=null;saveFailed=false;leaseUntil=0;clearTimeout(heartbeatTimer);
      $('runner-best').textContent=best;
      if (!result.anonymous) void showRankTarget(currentRun, result);
      $('runner-save-status').textContent=result.anonymous?'Chơi thử ẩn danh: không lưu kết quả, không xếp hạng và không nhận thưởng.':result.improved?'Kỷ lục mới đã lên bảng điểm!':`Đã lưu lượt chơi. Kỷ lục của bạn: ${best} m.`;
      return true;
    }).catch(error=>{
      saveFailed=true;
      $('runner-save-status').textContent=`Chưa lưu được điểm: ${error.message} Bấm nút bên dưới để thử lưu lại.`;
      return false;
    }).finally(()=>{savePromise=null;});
    return savePromise;
  }
  primary.addEventListener('click',async()=>{
    if(starting||closing||portrait||countdown) return;
    if(savePromise || saveFailed) {if(!await saveRun())return;}
    if(engine.state==='paused' && runId) {
      starting=true;primary.disabled=true;
      try {
        const seat=await window.WeddingGuest.heartbeat(runId);
        if(seat.full){showFull(seat);return;}
        leaseUntil=Date.now()+seat.leaseMs;$('runner-save-status').hidden=true;
        if(portrait||document.hidden)return;
        countIn();
      }catch(error){$('runner-save-status').hidden=false;$('runner-save-status').textContent=error.message;return;}
      finally{starting=false;primary.disabled=false;}
    }
    else {
      starting=true;primary.disabled=true;primary.textContent='Đang vào đường chạy…';$('runner-close').disabled=true;
      try {
        const run=await window.WeddingGuest.begin();
        if(run.full){showFull(run);return;}
        runId=run.runId;best=run.best;leaseUntil=Date.now()+run.leaseMs;
        resultRunId = null;
        $('runner-rank-target').hidden = true;
        $('runner-save-status').hidden=true;engine.start();
        if(portrait||document.hidden)engine.pause();else countIn();
      } catch(error) {
        $('runner-save-status').hidden=false;$('runner-save-status').textContent=error.message;
        primary.textContent=engine.state==='over'?'Chạy lại':'Bắt đầu chạy';return;
      } finally {starting=false;primary.disabled=false;$('runner-close').disabled=false;}
    }
    last=0;previousWarning='';render();canvas.focus({preventScroll:true});
  });
  document.querySelectorAll('[data-open-game]').forEach(button=>button.addEventListener('click',openGame));
  $('runner-close').addEventListener('click',closeGame);
  $('runner-rotate-back').addEventListener('click',closeGame);
  $('runner-leaderboard').addEventListener('click',showBoard);
  $('runner-board-close').addEventListener('click',hideBoard);
  $('runner-board-refresh').addEventListener('click',loadBoard);
  document.querySelectorAll('[data-runner-fullscreen]').forEach(button=>button.addEventListener('click',toggleFullscreen));
  window.visualViewport?.addEventListener('resize',()=>{if(dialog.open)resize();});
  document.addEventListener('fullscreenchange',fullscreenState);
  document.addEventListener('webkitfullscreenchange',fullscreenState);
  $('runner-change-player').addEventListener('click',async()=>{if(starting)return;await closeGame();window.WeddingGuest.chooseIdentity();});
  pause.addEventListener('click',togglePause);
  dialog.addEventListener('cancel',event=>{
    event.preventDefault();
    if(boardOpen){hideBoard();return;}
    if(engine.state==='running')pauseGame();
    else closeGame();
  });
  document.addEventListener('keydown',event=>{
    if(!dialog.open||portrait||countdown||closing||boardOpen) return;
    if(event.code==='KeyP' && !event.repeat) {event.preventDefault();togglePause();return;}
    if(engine.state!=='running') return;
    if(['Space','ArrowUp','KeyW'].includes(event.code)) {event.preventDefault();if(!event.repeat) engine.jump();}
    if(['ArrowDown','KeyS'].includes(event.code)) {event.preventDefault();if(!event.repeat)engine.duck();}
  });
  // Capture each gesture only inside the game surface. The invitation stays scrollable.
  canvas.addEventListener('pointerdown',event=>{
    if(engine.state!=='running') return;
    pointerStart={x:event.clientX,y:event.clientY,id:event.pointerId,used:false};
    canvas.setPointerCapture(event.pointerId);event.preventDefault();
  });
  canvas.addEventListener('pointermove',event=>{
    if(!pointerStart || pointerStart.id!==event.pointerId || pointerStart.used) return;
    const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;
    const threshold=Math.max(14,Math.min(24,canvas.clientHeight*.055));
    if(Math.abs(dy)>=threshold && Math.abs(dy)>Math.abs(dx)*.9) {
      pointerStart.used=true;if(dy<0) engine.jump();else engine.duck();
    }
  });
  canvas.addEventListener('pointerup',event=>{
    if(pointerStart && pointerStart.id===event.pointerId && !pointerStart.used && Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)<18) engine.jump();
    pointerStart=null;
  });
  canvas.addEventListener('pointercancel',()=>{pointerStart=null;});
  $('runner-jump').addEventListener('pointerdown',event=>{event.preventDefault();engine.jump();});
  $('runner-jump').addEventListener('click',event=>{if(event.detail===0)engine.jump();});
  const duckButton=$('runner-duck');
  duckButton.addEventListener('pointerdown',event=>{event.preventDefault();engine.duck();});
  duckButton.addEventListener('click',event=>{if(event.detail===0)engine.duck();});
  window.addEventListener('blur',()=>{if(dialog.open && (engine.state==='running'||countdown>0))pauseGame();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && dialog.open && (engine.state==='running'||countdown>0))pauseGame();});
  window.addEventListener('resize',()=>{if(dialog.open)resize();renderPreview();});
  function renderPreview() {
    const rect=preview.getBoundingClientRect();
    if(!rect.width) return;
    const dpr=Math.min(2,devicePixelRatio||1),w=rect.width,h=rect.height;
    preview.width=w*dpr;preview.height=h*dpr;previewCtx.setTransform(dpr,0,0,dpr,0,0);
    background(previewCtx,w,h,h-51,0,0);
    character(previewCtx,'bride',w*.2,h-51,1.2);
    character(previewCtx,'groom',w*.5,h-51,3.6);
    speech(previewCtx,'Anh về ngay đây!',Math.min(w-87,w*.67),h-190);
    rock(previewCtx,w*.9,h-51);
  }
  if('ResizeObserver' in window) new ResizeObserver(()=>{if(dialog.open)resize();}).observe($('runner-stage'));
  // Reduced-motion guests get the same playable game, with a still teaser and no decorative animation.
  if(reducedMotion) dialog.classList.add('runner-reduced-motion');
  renderPreview();
})();
