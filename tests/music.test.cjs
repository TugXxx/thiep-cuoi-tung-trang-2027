const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const nodes=new Map(),listeners={};
 class Node{
  constructor(){this.hidden=false;this.paused=true;this.dataset={};this.attrs={};this.events={};this.textContent='';}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){(this.events[k]||=[]).push(fn);}
  click(){for(const fn of this.events.click||[])fn();}
  pause(){this.paused=true;for(const fn of this.events.pause||[])fn();}
  play(){this.paused=false;for(const fn of this.events.playing||[])fn();return Promise.resolve();}
  load(){}
 }
 const document={hidden:false,getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);},addEventListener:(k,fn)=>listeners[k]=fn};
 const window={WEDDING_DATA:{music:{src:'./audio/capybara.mp3',title:'Capybara',artist:'Kituchat',volume:35}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../dist/music.js'),'utf8'),{window,document});
 return {api:window.WeddingMusic,node:id=>document.getElementById(id),document,visibility:()=>listeners.visibilitychange()};
}
const settle=()=>Promise.resolve().then(()=>Promise.resolve());
test('opening plays invitation; game switches to Subway and return restores invitation without overlap',async()=>{
 const h=setup(),invite=h.node('wedding-audio'),game=h.node('runner-audio');
 h.api.start();await settle();assert.equal(invite.paused,false);assert.equal(game.paused,true);
 h.api.enterGame();await settle();assert.equal(invite.paused,true);assert.equal(game.paused,false);
 assert.equal(h.node('wedding-music').hidden,true);
 h.api.leaveGame();await settle();assert.equal(game.paused,true);assert.equal(invite.paused,false);
});
test('each mute preference survives switching and visibility pause resumes only the chosen track',async()=>{
 const h=setup();h.api.start();await settle();h.node('music-toggle').click();
 h.api.enterGame();await settle();h.node('runner-music').click();assert.equal(h.node('runner-audio').paused,true);
 h.api.leaveGame();await settle();assert.equal(h.node('wedding-audio').paused,true);
 h.api.enterGame();await settle();assert.equal(h.node('runner-audio').paused,true);
 h.node('runner-music').click();await settle();h.document.hidden=true;h.visibility();
 assert.equal(h.node('runner-audio').paused,true);h.document.hidden=false;h.visibility();await settle();
 assert.equal(h.node('runner-audio').paused,false);assert.equal(h.node('wedding-audio').paused,true);
});
test('rapid switches do not let stale play promises stop the current song',async()=>{
 const h=setup();h.api.start();h.api.enterGame();h.api.leaveGame();await settle();
 assert.equal(h.node('wedding-audio').paused,false);assert.equal(h.node('runner-audio').paused,true);
});
