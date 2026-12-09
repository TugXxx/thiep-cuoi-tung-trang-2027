const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const crypto=require('node:crypto');
function backend(){
  let time=Date.now();const data=[Array(19).fill('header')],submissions=[],cache=new Map();
  const properties=new Map([['WEDDING_READY','1'],['WEDDING_SECRET','unit-test-only-secret']]);
  const sheet={getLastRow:()=>data.length,getMaxRows:()=>1000,getRange:(r,c,h,w)=>({setDataValidation(){},getValues:()=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>data[r-1+y]?.[c-1+x]??'')),setValues:rows=>{rows.forEach((row,y)=>{data[r-1+y]??=Array(19).fill('');row.forEach((v,x)=>data[r-1+y][c-1+x]=v);});}})};
  const titles=['Họ và tên của bạn','Bạn có tham dự được không?','Tổng số người tham dự, tính cả bạn (không dự ghi 0)','Lời chúc phúc gửi cô dâu và chú rể','Bạn là khách của bên nào?','Bạn quen cô dâu/chú rể như thế nào?'];
  const types=['TEXT','MULTIPLE_CHOICE','TEXT','PARAGRAPH_TEXT','MULTIPLE_CHOICE','TEXT'];
  const items=titles.map((title,i)=>{const item={getTitle:()=>title,getType:()=>types[i],createResponse:value=>({title,value})};item.asTextItem=item.asParagraphTextItem=item.asMultipleChoiceItem=()=>item;return item;});
  const form={getItems:()=>items,createResponse:()=>{const answers=[];return {withItemResponse(answer){answers.push(answer);return this;},submit(){submissions.push(answers);}};}};
  class Clock extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
  const context=vm.createContext({Date:Clock,PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key),setProperty:(k,v)=>properties.set(k,v)})},SpreadsheetApp:{flush(){},newDataValidation:()=>({requireCheckbox(){return this;},requireValueInList(){return this;},setAllowInvalid(){return this;},build(){return {};}}),openById:()=>({getSheetByName:()=>sheet})},Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(_,text)=>[...crypto.createHash('sha256').update(text).digest()],computeHmacSha256Signature:(text,key)=>[...crypto.createHmac('sha256',key).update(text).digest()],base64EncodeWebSafe:bytes=>Buffer.from(bytes).toString('base64url')},FormApp:{openById:()=>form,ItemType:Object.fromEntries(types.map(x=>[x,x]))},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})}});
  vm.runInContext(fs.readFileSync(require.resolve('../google-apps-script/Code.gs'),'utf8'),context);
  const rpc=(action,payload)=>context.weddingRpc({action,data:payload});
  return {rpc,data,submissions,advance:s=>{time+=s*1000;}};
}
const sample={name:'Nguyễn Văn An',side:'groom',relation:'Bạn học B1, khóa 2015–2018',attendance:'yes',count:2,wish:'Chúc hai bạn hạnh phúc!'};
test('registration is required, validated and submitted into all six Google Form questions',()=>{
  const b=backend();assert.throws(()=>b.rpc('register',{...sample,relation:' '}));assert.throws(()=>b.rpc('register',{...sample,attendance:'no',count:1}));
  const guest=b.rpc('register',sample);assert.ok(guest.id&&guest.token);assert.equal(b.submissions.length,1);assert.equal(b.submissions[0].length,6);assert.equal(b.data.length,2);
  const again=b.rpc('register',sample);assert.equal(again.id,guest.id);assert.equal(b.data.length,2);assert.equal(b.submissions.length,1);
});
test('matching names remain separate for different relationships or sides',()=>{
  const b=backend();const a=b.rpc('register',sample),c=b.rpc('register',{...sample,relation:'Đồng nghiệp công ty'}),d=b.rpc('register',{...sample,side:'bride'});
  assert.equal(new Set([a.id,c.id,d.id]).size,3);assert.equal(b.data.length,4);
});
test('higher score replaces the same row, lower score preserves the record; retries are idempotent',()=>{
  const b=backend(),guest=b.rpc('register',sample),run=b.rpc('begin',guest);b.advance(12);
  const result=b.rpc('finish',{...guest,runId:run.runId,score:200,passed:3});assert.equal(result.best,200);assert.equal(result.improved,true);
  const repeated=b.rpc('finish',{...guest,runId:run.runId,score:250,passed:3});assert.equal(repeated.best,200);
  const run2=b.rpc('begin',guest);b.advance(10);const low=b.rpc('finish',{...guest,runId:run2.runId,score:100,passed:1});assert.equal(low.best,200);assert.equal(b.data.length,2);
  const run3=b.rpc('begin',guest);b.advance(18);assert.equal(b.rpc('finish',{...guest,runId:run3.runId,score:350,passed:5}).best,350);assert.equal(b.data.length,2);
});
test('rejects forged guest credentials, stale runs and scores impossible for elapsed time',()=>{
  const b=backend(),guest=b.rpc('register',sample);assert.throws(()=>b.rpc('begin',{...guest,token:'wrong'}));
  const run=b.rpc('begin',guest);assert.throws(()=>b.rpc('finish',{...guest,runId:'wrong',score:0,passed:0}));assert.throws(()=>b.rpc('finish',{...guest,runId:run.runId,score:99999,passed:0}));
});
test('a guest can correct identifying details without losing the high score or adding a row',()=>{
  const b=backend(),guest=b.rpc('register',sample),run=b.rpc('begin',guest);b.advance(12);b.rpc('finish',{...guest,runId:run.runId,score:200,passed:1});
  const updated=b.rpc('register',{...sample,id:guest.id,token:guest.token,name:'Nguyễn Văn An (An B1)',count:3});
  assert.equal(updated.id,guest.id);assert.equal(updated.best,200);assert.equal(b.data.length,2);assert.equal(b.data[1][6],3);
});
test('leaderboard exposes only name, side and best, and sorts highest first',()=>{
  const b=backend();
  for(const [name,score] of [['An',100],['Bình',200],['Chi',50]]){const guest=b.rpc('register',{...sample,name}),run=b.rpc('begin',guest);b.advance(12);b.rpc('finish',{...guest,runId:run.runId,score,passed:1});}
  const board=b.rpc('leaderboard');assert.deepEqual(Array.from(board.rows,row=>row.name),['Bình','An','Chi']);
  for(const row of board.rows)assert.deepEqual(Object.keys(row).sort(),['best','name','side']);
});
test('a burst of 30 guests admits exactly 20; finishing frees one seat',async()=>{
  const b=backend(),guests=Array.from({length:30},(_,i)=>b.rpc('register',{...sample,name:`Khách ${i+1}`}));
  const results=await Promise.all(guests.map(guest=>Promise.resolve().then(()=>b.rpc('begin',guest))));
  assert.equal(results.filter(result=>result.runId).length,20);assert.equal(results.filter(result=>result.full).length,10);
  assert.equal(results[29].active,20);assert.equal(results[29].limit,20);
  b.advance(2);b.rpc('finish',{...guests[0],runId:results[0].runId,score:20,passed:0});
  const next=b.rpc('begin',guests[20]);assert.ok(next.runId);assert.equal(next.active,20);
  assert.equal(b.data.length,31,'one row per guest, no added score rows');
});
test('abandoned slots expire and a resumed game must respect the current cap',()=>{
  const b=backend(),guests=Array.from({length:21},(_,i)=>b.rpc('register',{...sample,name:`Khách ${i+1}`}));
  const first=b.rpc('begin',guests[0]);b.advance(91);
  guests.slice(1).forEach(guest=>assert.ok(b.rpc('begin',guest).runId));
  const resume=b.rpc('heartbeat',{...guests[0],runId:first.runId});assert.equal(resume.full,true);
  b.advance(91);const allowed=b.rpc('heartbeat',{...guests[0],runId:first.runId});assert.equal(allowed.leaseMs,90000);
});
test('heartbeats keep an active slot while stopped heartbeats allow expiration',()=>{
  const b=backend(),guests=Array.from({length:21},(_,i)=>b.rpc('register',{...sample,name:`Khách ${i+1}`}));
  const runs=guests.slice(0,20).map(guest=>b.rpc('begin',guest));
  b.advance(60);guests.slice(0,20).forEach((guest,i)=>b.rpc('heartbeat',{...guest,runId:runs[i].runId}));
  b.advance(35);assert.equal(b.rpc('begin',guests[20]).full,true);
  b.advance(60);assert.ok(b.rpc('begin',guests[20]).runId);
});
test('prize shortlist includes only guests explicitly verified at the 19 March ceremony',()=>{
  const b=backend();
  for(const [i,name,score] of [[0,'An',100],[1,'Bình',200],[2,'Chi',50]]){const guest=b.rpc('register',{...sample,name}),run=b.rpc('begin',guest);b.advance(12);b.rpc('finish',{...guest,runId:run.runId,score,passed:1});b.data[i+1][18]=name!=='Bình';}
  const board=b.rpc('leaderboard');assert.deepEqual(Array.from(board.prizeRows,row=>row.name),['An','Chi']);
  assert.equal(board.rows[0].name,'Bình','general ranking remains independent of ceremony attendance');
});
test('returning directory sorts full names A–Z and exposes only the requested identification notes',()=>{
  const b=backend();for(const name of ['Nguyễn An','Đặng Bình','Lê Chi','An Minh'])b.rpc('register',{...sample,name});
  const directory=b.rpc('directory');assert.deepEqual(Array.from(directory.rows,row=>row.name),['An Minh','Đặng Bình','Lê Chi','Nguyễn An']);
  for(const row of directory.rows){assert.deepEqual(Object.keys(row).sort(),['id','name','relation','side']);assert.equal(row.relation,sample.relation);}
});
test('choosing an existing name resumes its high score without another Form response or RSVP edit access',()=>{
  const b=backend(),owner=b.rpc('register',sample),first=b.rpc('begin',owner);b.advance(10);b.rpc('finish',{...owner,runId:first.runId,score:100,passed:1});
  const chosen=b.rpc('claim',{id:owner.id});assert.equal(chosen.id,owner.id);assert.equal(chosen.best,100);assert.equal(chosen.canEdit,false);assert.notEqual(chosen.token,owner.token);
  assert.equal(chosen.wish,undefined);assert.equal(chosen.attendance,undefined);assert.equal(chosen.count,undefined);
  assert.throws(()=>b.rpc('register',{...sample,id:chosen.id,token:chosen.token,count:3}));
  const run=b.rpc('begin',chosen);b.advance(10);assert.equal(b.rpc('finish',{...chosen,runId:run.runId,score:150,passed:1}).best,150);
  assert.equal(b.submissions.length,1);assert.equal(b.data.length,2);
});
test('anonymous play creates no Form response, guest row, score or prize entry',()=>{
  const b=backend(),before=JSON.stringify(b.data),run=b.rpc('anonymousBegin',{});
  assert.ok(run.runId&&run.token);b.advance(15);b.rpc('anonymousHeartbeat',run);
  const result=b.rpc('anonymousFinish',{...run,score:999999,passed:99999});
  assert.equal(result.recorded,false);assert.equal(JSON.stringify(b.data),before);assert.equal(b.submissions.length,0);
  const board=b.rpc('leaderboard');assert.equal(board.rows.length,0);assert.equal(board.prizeRows.length,0);assert.equal(board.absentPrizeRows.length,0);
});
test('20-seat cap is shared by named and anonymous players and freed by anonymous exit',()=>{
  const b=backend(),guests=Array.from({length:13},(_,i)=>b.rpc('register',{...sample,name:`Khách ${i+1}`}));
  guests.slice(0,12).forEach(guest=>b.rpc('begin',guest));const anonymous=Array.from({length:8},()=>b.rpc('anonymousBegin',{}));
  assert.equal(b.rpc('anonymousBegin',{}).full,true);assert.equal(b.rpc('begin',guests[12]).full,true);
  b.rpc('anonymousFinish',anonymous[0]);assert.ok(b.rpc('begin',guests[12]).runId);
  assert.throws(()=>b.rpc('anonymousFinish',{...anonymous[1],token:'wrong'}));
  assert.equal(b.data.length,14);
});
test('expired anonymous leases stop counting and refresh does not take a second slot',()=>{
  const b=backend(),runs=Array.from({length:20},()=>b.rpc('anonymousBegin',{}));
  assert.ok(b.rpc('anonymousBegin',runs[0]).runId);assert.equal(b.rpc('anonymousBegin',{}).full,true);
  b.advance(91);assert.ok(b.rpc('anonymousBegin',{}).runId);assert.equal(b.data.length,1);
});
test('one absentee prize excludes unverified guests and remains separate from three in-person prizes',()=>{
  const b=backend();
  for(const [i,name,score,state] of [[0,'Chưa đối chiếu',300,'Chưa đối chiếu'],[1,'Có mặt A',180,'Có mặt'],[2,'Vắng A',200,'Vắng mặt'],[3,'Vắng B',100,'Vắng mặt'],[4,'Có mặt B',140,'Có mặt']]){const guest=b.rpc('register',{...sample,name}),run=b.rpc('begin',guest);b.advance(20);b.rpc('finish',{...guest,runId:run.runId,score,passed:1});b.data[i+1][18]=state;}
  const board=b.rpc('leaderboard');assert.deepEqual(Array.from(board.prizeRows,row=>row.name),['Có mặt A','Có mặt B']);assert.equal(board.absentPrizeRows.length,1);assert.equal(board.absentPrizeRows[0].name,'Vắng A');
});

test('Google accepts legitimate high-speed scores above the previous cap and still rejects impossible scores',()=>{
  const b=backend(),guest=b.rpc('register',sample),run=b.rpc('begin',guest);b.advance(600);
  assert.equal(b.rpc('finish',{...guest,runId:run.runId,score:34681,passed:300}).best,34681);
  const second=b.rpc('begin',guest);b.advance(1);
  assert.throws(()=>b.rpc('finish',{...guest,runId:second.runId,score:10000,passed:0}));
});
