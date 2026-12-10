'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const STORAGE='wedding-guest-v2';
  const ANONYMOUS='wedding-anonymous-session-v2';
  const endpoint=(window.WEDDING_DATA||{}).guestBackendUrl||'';
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
  let profile=null, bridge=null, bridgeOrigin='', loading, bridgeFrame, sequence=0;
  const pending=new Map();
  try {
    localStorage.removeItem('wedding-guest-v1');
    localStorage.removeItem('wedding-score-pending-v1');
    const saved=JSON.parse(localStorage.getItem(STORAGE)||'null');
    if(saved && typeof saved.id==='string' && typeof saved.token==='string' && typeof saved.name==='string') profile=saved;
  }catch(_){}
  try {
    sessionStorage.removeItem('wedding-anonymous-session-v1');
    const anon=JSON.parse(sessionStorage.getItem(ANONYMOUS)||'null');
    if(anon&&anon.mode==='anonymous')profile=anon;
  }catch(_){} 
  const isAnonymous=()=>profile?.mode==='anonymous';
  const mayEdit=()=>profile&&!isAnonymous()&&profile.canEdit!==false;
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function rpc(action,data={},attempt=0) {
    return connect().then(()=>new Promise((resolve,reject)=>{
      const id=String(++sequence);
      const timeout=setTimeout(()=>{pending.delete(id);reject(new Error('Kết nối hơi lâu. Bạn thử lại sau vài giây nhé.'));},25000);
      pending.set(id,{resolve,reject,timeout});
      bridge.postMessage({channel:'wedding-guest-v1',nonce,id,action,data},bridgeOrigin);
    })).catch(async error=>{
      if(/WEDDING_BUSY|too many scripts running simultaneously|Script invoked too many times per second|Service invoked too many times in a short time|server error occurred/i.test(error.message)) {
        if(attempt<12){await delay(Math.min(4000,350*(attempt+1))+Math.random()*700);return rpc(action,data,attempt+1);}
        throw new Error('Đang có nhiều khách cùng gửi. Thông tin của bạn vẫn được giữ để thử lại.');
      }
      throw error;
    });
  }
  function connect() {
    if(bridge) return Promise.resolve();
    if(loading) return loading;
    loading=new Promise((resolve,reject)=>{
      if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
        loading=null;reject(new Error('Biểu mẫu đang được kết nối. Bạn quay lại sau ít phút nhé.'));return;
      }
      const url=new URL(endpoint,location.href);url.searchParams.set('nonce',nonce);url.searchParams.set('origin',location.origin);
      bridgeFrame=document.createElement('iframe');bridgeFrame.title='Kết nối biểu mẫu';bridgeFrame.hidden=true;
      const timer=setTimeout(()=>{
        window.removeEventListener('message',onReady);bridgeFrame.remove();loading=null;
        reject(new Error('Chưa kết nối được biểu mẫu. Bạn kiểm tra mạng rồi thử lại nhé.'));
      },25000);
      function onReady(event) {
        const message=event.data;
        const allowed=event.origin==='https://script.google.com' || /^https:\/\/(?:[a-z0-9-]+[.-])?script\.googleusercontent\.com$/.test(event.origin);
        if(!allowed || !message || message.channel!=='wedding-guest-v1' || message.nonce!==nonce || message.ready!==true) return;
        clearTimeout(timer);bridge=event.source;bridgeOrigin=event.origin;
        window.removeEventListener('message',onReady);resolve();
      }
      window.addEventListener('message',onReady);bridgeFrame.src=url.href;document.body.appendChild(bridgeFrame);
    });
    return loading;
  }
  window.addEventListener('message',event=>{
    const msg=event.data;
    if(event.source!==bridge || event.origin!==bridgeOrigin || !msg || msg.channel!=='wedding-guest-v1' || msg.nonce!==nonce) return;
    const request=pending.get(msg.id);if(!request)return;
    clearTimeout(request.timeout);pending.delete(msg.id);
    if(msg.error)request.reject(new Error(msg.error));else request.resolve(msg.result);
  });
  function applyProfile() {
    if(!profile)return;
    $('guest-name').textContent=isAnonymous()?'Bạn':profile.salutation?`${profile.salutation} ${profile.name}`:profile.name;
    $('runner-player').textContent=isAnonymous()?'Khách ẩn danh · Không xếp hạng':profile.name;
    $('runner-best-wrap').hidden=isAnonymous();
    $('runner-close').textContent='Về thiệp';
    $('guest-edit').hidden=!mayEdit();
    $('rsvp-saved-name').textContent=isAnonymous()?'Chơi thử ẩn danh':profile.name;
    $('rsvp-saved-answer').textContent=isAnonymous()?'Bạn đang xem thiệp và chơi thử. Chưa có lời hẹn nào được gửi.':profile.attendance==='yes'?`Sẽ đến chung vui · ${profile.count} người (tính cả bạn).`:profile.attendance==='no'?'Hẹn gặp bạn vào một dịp gần nhất. Cảm ơn lời chúc của bạn!':'Chúng mình đã nhận lời hẹn của bạn.';
    $('guest-switch').textContent=isAnonymous()?'Gửi lời hẹn / chọn tên đã đăng ký':'Đổi người chơi / chọn lại tên';
    $('rsvp-saved-wish').textContent=profile.wish?`“${profile.wish}”`:'';
    document.dispatchEvent(new CustomEvent('wedding:guest',{detail:{name:profile.name,best:profile.best||0}}));
  }
  function requireGuest() {
    if(profile) {applyProfile();return true;}
    if(!$('guest-dialog').open)$('guest-dialog').showModal();
    return false;
  }
  function showForm() {$('guest-form').hidden=false;$('guest-returning-panel').hidden=true;$('guest-error').hidden=true;}
  function showEntry() {
    showForm();$('guest-edit-cancel').hidden=!profile||isAnonymous();
    if(!$('guest-dialog').open)$('guest-dialog').showModal();
  }
  function rememberProfile(next) {
    const previous=isAnonymous()?profile:null;
    if(previous?.id&&previous?.token)rpc('anonymousFinish',{id:previous.id,token:previous.token}).catch(()=>{});
    try{sessionStorage.removeItem(ANONYMOUS);}catch(_){}
    profile=next;try{localStorage.setItem(STORAGE,JSON.stringify(profile));}catch(_){}
    $('guest-dialog').close();applyProfile();loadLeaderboard();
  }
  function showInvitation() {
    if(!$('opening').hidden){window.scrollTo({top:0,behavior:'auto'});$('open-invitation-text').focus({preventScroll:true});}
    else{$('invitation').scrollIntoView({behavior:'auto',block:'start'});$('hero-title').setAttribute('tabindex','-1');$('hero-title').focus({preventScroll:true});}
  }
  $('guest-dialog').addEventListener('cancel',event=>{event.preventDefault();if(profile&&!isAnonymous())$('guest-dialog').close();});
  $('guest-switch').addEventListener('click',showEntry);
  $('guest-edit').addEventListener('click',()=>{
    if(!mayEdit())return;
    showForm();
    for(const [key,value] of Object.entries(profile||{})) {
      const input=$('guest-form').elements.namedItem(key);if(input){if(input.type==='checkbox')input.checked=value==='yes';else input.value=String(value);}
    }
    $('guest-edit-cancel').hidden=false;$('guest-submit').textContent='Cập nhật lời hẹn';
    $('guest-dialog').showModal();
  });
  $('guest-edit-cancel').addEventListener('click',()=>$('guest-dialog').close());
  $('guest-attendance').addEventListener('change',()=>{
    const companion=$('guest-companion');
    if($('guest-attendance').value==='no'){companion.checked=false;companion.disabled=true;}
    else companion.disabled=false;
  });
  $('guest-form').addEventListener('submit',async event=>{
    event.preventDefault();
    const form=event.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    data.name=data.name.trim();data.relation=data.relation.trim();data.wish=data.wish.trim();data.companion=$('guest-companion').checked?'yes':'no';data.count=data.attendance==='no'?0:data.companion==='yes'?2:1;
    if(!data.name || !data.relation){$('guest-error').textContent='Bạn điền tên và thông tin quen biết giúp chúng mình nhé.';$('guest-error').hidden=false;return;}
    $('guest-submit').disabled=true;$('guest-submit').textContent='Đang gửi lời hẹn…';$('guest-error').hidden=true;
    try {
      const result=await rpc('register',{...data,...(mayEdit()?{id:profile.id,token:profile.token}:{})});
      if(!result || !result.id || !result.token)throw new Error('Chưa nhận được xác nhận. Bạn thử lại giúp chúng mình nhé.');
      rememberProfile({...data,...result,canEdit:true,mode:'registered'});
      showInvitation();
    }catch(error){$('guest-error').textContent=error.message;$('guest-error').hidden=false;}
    finally{$('guest-submit').disabled=false;$('guest-submit').textContent='Gửi lời hẹn và mở thiệp';}
  });
  let directory=[],directoryLimit=100,choosing=false;
  const searchText=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
  const nameSort=new Intl.Collator('vi',{sensitivity:'base',numeric:true});
  function renderDirectory() {
    const term=searchText($('guest-directory-search').value.trim());
    const filtered=directory.filter(person=>searchText(`${person.name} ${person.relation} ${person.side==='bride'?'cô dâu':'chú rể'}`).includes(term));
    $('guest-directory-list').replaceChildren();
    for(const person of filtered.slice(0,directoryLimit)) {
      const button=document.createElement('button');button.type='button';button.className='guest-person';button.disabled=choosing;
      const avatar=document.createElement('span');avatar.className='guest-person-avatar';avatar.textContent=Array.from(person.name.trim())[0]?.toUpperCase()||'♡';avatar.setAttribute('aria-hidden','true');
      const copy=document.createElement('span');copy.className='guest-person-copy';
      const name=document.createElement('strong'),note=document.createElement('small');name.textContent=person.name;
      note.textContent=`${person.side==='bride'?'Khách cô dâu':'Khách chú rể'} · ${person.relation}`;
      copy.append(name,note);button.append(avatar,copy);
      button.addEventListener('click',()=>choosePerson(person));$('guest-directory-list').append(button);
    }
    $('guest-directory-more').hidden=filtered.length<=directoryLimit;
    $('guest-directory-status').textContent=choosing?'Đang chọn tên của bạn…':filtered.length?`${Math.min(directoryLimit,filtered.length)} / ${filtered.length} tên · A–Z`:directory.length?'Không tìm thấy tên phù hợp. Bạn thử tên hoặc ghi chú khác nhé.':'Chưa có tên nào được đăng ký. Bạn quay lại biểu mẫu để ghi tên lần đầu nhé.';
  }
  async function loadDirectory() {
    $('guest-directory-status').textContent='Đang tải danh sách…';$('guest-return-error').hidden=true;
    try{const result=await rpc('directory');directory=(result.rows||[]).sort((a,b)=>nameSort.compare(a.name,b.name)||nameSort.compare(a.relation,b.relation));directoryLimit=100;renderDirectory();}
    catch(error){$('guest-directory-status').textContent='Chưa tải được danh sách.';$('guest-return-error').textContent=error.message;$('guest-return-error').hidden=false;}
  }
  async function choosePerson(person) {
    if(choosing)return;
    const salutationSelect=$('guest-return-salutation');
    choosing=true;renderDirectory();$('guest-return-error').hidden=true;
    try{
      let next=await rpc('claim',{id:person.id});
      let saved=null;
      try{saved=JSON.parse(localStorage.getItem(STORAGE)||'null');}catch(_){}
      const sameGuest=saved?.id===next.id;
      const salutation=next.salutation||(sameGuest?saved.salutation:'')||salutationSelect.value;
      if(!salutation){
        salutationSelect.reportValidity();
        salutationSelect.focus();
        return;
      }
      if(sameGuest&&saved.canEdit!==false) {
        next={...saved,name:next.name,side:next.side,relation:next.relation,best:next.best};
      }
      next.salutation=salutation;
      rememberProfile(next);showInvitation();
    }catch(error){$('guest-return-error').textContent=error.message;$('guest-return-error').hidden=false;}
    finally{choosing=false;renderDirectory();}
  }
  $('guest-choose-returning').addEventListener('click',()=>{
    $('guest-form').hidden=true;$('guest-returning-panel').hidden=false;$('guest-directory-search').value='';$('guest-return-salutation').value='';
    loadDirectory();$('guest-directory-search').focus({preventScroll:true});
  });
  $('guest-directory-search').addEventListener('input',()=>{directoryLimit=100;renderDirectory();});
  $('guest-directory-more').addEventListener('click',()=>{directoryLimit+=100;renderDirectory();});
  $('guest-directory-refresh').addEventListener('click',loadDirectory);
  $('guest-return-back').addEventListener('click',showForm);
  $('guest-choose-anonymous').addEventListener('click',()=>{
    profile=isAnonymous()?profile:{mode:'anonymous',name:'Khách ẩn danh',best:0,canEdit:false};
    try{sessionStorage.setItem(ANONYMOUS,JSON.stringify(profile));}catch(_){}
    $('guest-dialog').close();applyProfile();loadLeaderboard();showInvitation();
  });
  async function loadLeaderboard() {
    $('leaderboard-status').textContent='Đang tải bảng điểm…';
    try {
      const result=await rpc('leaderboard');
      $('leaderboard').replaceChildren();
      (result.rows||[]).forEach(row=>{
        const li=document.createElement('li'),name=document.createElement('span'),side=document.createElement('small'),score=document.createElement('b');
        name.append(document.createTextNode(row.name));side.textContent=row.side==='bride'?'Khách cô dâu':'Khách chú rể';name.append(side);
        score.textContent=`${row.best} m`;li.append(name,score);$('leaderboard').append(li);
      });
      $('prize-winners').replaceChildren();
      (result.prizeRows||[]).forEach((row,index)=>{
        const li=document.createElement('li');li.textContent=`Hạng ${index+1}: ${row.name} · ${row.best} m`;$('prize-winners').append(li);
      });
      $('prize-winners-note').hidden=!!result.prizeRows?.length;
      $('prize-absent-winners').replaceChildren();
      (result.absentPrizeRows||[]).forEach(row=>{const li=document.createElement('li');li.textContent=`${row.name} · ${row.best} m`;$('prize-absent-winners').append(li);});
      $('prize-absent-note').hidden=!!result.absentPrizeRows?.length;
      $('leaderboard-status').textContent=result.rows&&result.rows.length?'':'Chưa có kỷ lục nào. Bạn mở hàng nhé!';
      return result.rows || [];
    }catch(_){$('leaderboard-status').textContent='Chưa tải được bảng điểm. Bạn bấm Cập nhật để thử lại nhé.';}
  }
  $('leaderboard-refresh').addEventListener('click',loadLeaderboard);
  const OUTBOX='wedding-score-pending-v2';
  let pendingScore=null,flushingScore=null;
  try{pendingScore=JSON.parse(localStorage.getItem(OUTBOX)||'null');}catch(_){}
  async function flushScore() {
    if(flushingScore)return flushingScore;
    if(!pendingScore || !profile || isAnonymous() || pendingScore.id!==profile.id)return null;
    const payload=pendingScore;
    flushingScore=(async()=>{
    let result;
    try{result=await rpc('finish',payload);}
    catch(error){
      if(/Lượt chơi đã thay đổi/.test(error.message)){pendingScore=null;try{localStorage.removeItem(OUTBOX);}catch(_){}return null;}
      throw error;
    }
    profile.best=result.best;pendingScore=null;
    try{localStorage.setItem(STORAGE,JSON.stringify(profile));localStorage.removeItem(OUTBOX);}catch(_){}
    return result;
    })().finally(()=>{flushingScore=null;});
    return flushingScore;
  }
  window.WeddingGuest=Object.freeze({
    getLeaderboard:()=>rpc('leaderboard'),
    async hasUniqueBoardName(name, side) {
      const list = await rpc('directory');
      return list.rows.filter(person => person.name === name && person.side === side).length === 1;
    },
    requireGuest,
    chooseIdentity:showEntry,
    afterGameClose:()=>{},
    getProfile:()=>profile?{name:profile.name,side:profile.side,best:profile.best||0,anonymous:isAnonymous()}:null,
    begin:async()=>{
      if(!profile)throw new Error('Bạn cần điền lời hẹn trước khi chơi.');
      await delay(Math.random()*500);
      if(isAnonymous()) {
        const result=await rpc('anonymousBegin',profile.id&&profile.token?{id:profile.id,token:profile.token}:{});
        if(!result.full){profile={mode:'anonymous',name:'Khách ẩn danh',id:result.id,token:result.token,best:0,canEdit:false};try{sessionStorage.setItem(ANONYMOUS,JSON.stringify(profile));}catch(_){}}
        return result;
      }
      await flushScore();
      return rpc('begin',{id:profile.id,token:profile.token});
    },
    heartbeat:runId=>rpc(isAnonymous()?'anonymousHeartbeat':'heartbeat',{id:profile.id,token:profile.token,runId}),
    finish:async(runId,score,passed)=>{
      if(!profile)throw new Error('Chưa có thông tin người chơi.');
      if(isAnonymous()) {
        const result=await rpc('anonymousFinish',{id:profile.id,token:profile.token});
        profile={mode:'anonymous',name:'Khách ẩn danh',best:0,canEdit:false};try{sessionStorage.setItem(ANONYMOUS,JSON.stringify(profile));}catch(_){}
        return result;
      }
      pendingScore={id:profile.id,token:profile.token,runId,score,passed};
      try{localStorage.setItem(OUTBOX,JSON.stringify(pendingScore));}catch(_){}
      const result=await flushScore();
      return {...(result || {best:profile.best || 0,improved:false}), boardRows:loadLeaderboard()};
    }
  });
  if(!profile||isAnonymous())showEntry();else applyProfile();
  delay(Math.random()*1200).then(()=>rpc('health')).then(()=>{ $('guest-dialog').dataset.connection='ready'; }).catch(()=>{ $('guest-error').textContent='Chưa kết nối được lời hẹn. Bạn kiểm tra mạng rồi bấm gửi lại nhé.';$('guest-error').hidden=false; });
  if(profile&&!isAnonymous()){delay(Math.random()*1500).then(loadLeaderboard);flushScore().catch(()=>{});}
})();
