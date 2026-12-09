'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const config=(window.WEDDING_DATA||{}).music||{};
  const tracks={
    invitation:{audio:$('wedding-audio'),wanted:false,title:config.title||'Capybara',artist:config.artist||'Kituchat'},
    game:{audio:$('runner-audio'),wanted:true,title:'Subway Surfers',artist:'Main Theme'}
  };
  let mode='invitation',shown=false,sequence=0,notice='';
  if(config.src)tracks.invitation.audio.src=config.src;
  for(const [key,track] of Object.entries(tracks)){
    track.audio.loop=true;track.audio.volume=key==='game'?.32:Math.max(0,Math.min(1,(Number(config.volume)||35)/100));
  }
  function render(){
    const track=tracks[mode],playing=!track.audio.paused;
    $('wedding-music').hidden=!shown||mode!=='invitation';
    $('music-title').textContent=tracks.invitation.title;
    $('music-toggle').title=tracks.invitation.title+' — '+tracks.invitation.artist;
    $('music-toggle').setAttribute('aria-pressed',String(!tracks.invitation.audio.paused));
    $('music-toggle').setAttribute('aria-label',(tracks.invitation.audio.paused?'Phát nhạc ':'Tạm dừng nhạc ')+tracks.invitation.title);
    $('music-state').textContent=tracks.invitation.audio.paused?'Bật nhạc':'Đang phát · Tạm dừng';
    $('wedding-music').dataset.state=tracks.invitation.audio.paused?'paused':'playing';
    $('runner-music').setAttribute('aria-pressed',String(!tracks.game.audio.paused));
    $('runner-music').setAttribute('aria-label',(tracks.game.audio.paused?'Bật nhạc game':'Tắt nhạc game'));
    $('runner-music').title=(tracks.game.audio.paused?'Bật':'Tắt')+' nhạc Subway Surfers';
    $('runner-music').dataset.playing=String(!tracks.game.audio.paused);
    $('music-status').textContent=mode==='invitation'?notice:'';
    $('music-status').hidden=mode!=='invitation'||!notice;
    $('runner-media-note').textContent=mode==='game'?notice:'';
    $('runner-media-note').hidden=mode!=='game'||!notice;
    return playing;
  }
  function play(){
    const key=mode,track=tracks[key],request=++sequence;
    notice='';render();
    if(document.hidden||!track.wanted)return;
    if(track.audio.error)track.audio.load();
    try{
      const result=track.audio.play(); // Called synchronously inside the opening click.
      Promise.resolve(result).then(()=>{
        if(request!==sequence)return;
        if(mode!==key||!track.wanted){track.audio.pause();return;}
        render();
      }).catch(error=>{
        if(request!==sequence||mode!==key)return;
        notice=error?.name==='NotAllowedError'?'Chạm nút nhạc để bật giai điệu nhé.':'Chưa tải được nhạc. Chạm nút nhạc để thử lại nhé.';
        render();
      });
    }catch(_){notice='Chạm nút nhạc để thử phát lại nhé.';render();}
  }
  function select(next){
    sequence++;mode=next;notice='';
    for(const [key,track] of Object.entries(tracks))if(key!==next)track.audio.pause();
    render();if(tracks[next].wanted)play();
  }
  function toggle(key){
    if(key!==mode)return;
    const track=tracks[key];
    if(!track.audio.paused){track.wanted=false;sequence++;track.audio.pause();notice='';render();}
    else{track.wanted=true;play();}
  }
  for(const [key,track] of Object.entries(tracks)){
    track.audio.addEventListener('playing',()=>{
      if(mode!==key||!track.wanted||document.hidden)track.audio.pause();
      render();
    });
    track.audio.addEventListener('pause',render);
    track.audio.addEventListener('error',()=>{if(mode===key&&track.wanted){notice='Chưa tải được nhạc. Chạm nút nhạc để thử lại nhé.';render();}});
  }
  $('music-toggle').addEventListener('click',()=>toggle('invitation'));
  $('runner-music').addEventListener('click',()=>toggle('game'));
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){sequence++;tracks[mode].audio.pause();render();}
    else if(tracks[mode].wanted)play();
  });
  window.WeddingMusic=Object.freeze({
    start:()=>{shown=true;tracks.invitation.wanted=true;select('invitation');},
    showControl:()=>{shown=true;render();},
    enterGame:()=>select('game'),
    leaveGame:()=>select('invitation')
  });
  render();
})();
