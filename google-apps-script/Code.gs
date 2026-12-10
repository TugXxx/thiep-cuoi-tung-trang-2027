/* Wedding guest registration + one high-score row per guest.
 * Deploy as a web app: Execute as Me; access Anyone. Never publish the spreadsheet.
 * The web client receives only its own guest token and the top ten names/scores.
 */
const WEDDING = Object.freeze({
  spreadsheet: '1OqP0XaID0QgIBrVllKHrpTFyL3ZFxzPNuUbaCX_d9Zc',
  form: '1iUYCvld-BKlwJaHnSzfV5CVjKMng41X2uNg0ay4ZNsQ',
  sheet: 'Điểm game và khách',
  origins: [
    'https://thiep-cuoi-19032027-91eccf.purelamp4.chatgpt.site',
    'https://tugxxx.github.io'
  ],
  salutations: ["Ông","Bà","Bác","Cô","Dì","Chú","Cậu","Mợ","Dượng","Thím","Anh","Chị","Em","Cháu","Bạn"],
  maxPlayers: 20,
  leaseMs: 90000,
  columns: ['Mã khách', 'Khóa phân biệt', 'Họ và tên', 'Phía khách', 'Quen biết / nhận diện', 'Tham dự tiệc 18/03', 'Có người đi kèm', 'Lời chúc', 'Lần đầu xác nhận', 'Cập nhật', 'Điểm cao nhất (m)', 'Số lần né', 'Ngày lập kỷ lục', 'Mã nội dung biểu mẫu', 'Mã lượt chơi', 'Bắt đầu lượt', 'Đã lưu lượt', 'Giữ suất đến', 'Dự lễ 19/03', 'Cách xưng hô']
});

// Run this once in the editor before deploying. It preserves all existing responses.
function setupWedding() {
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty('WEDDING_SECRET')) properties.setProperty('WEDDING_SECRET', Utilities.getUuid() + Utilities.getUuid());
  const book = SpreadsheetApp.openById(WEDDING.spreadsheet);
  let sheet = book.getSheetByName(WEDDING.sheet);
  if (!sheet) {
    sheet = book.insertSheet(WEDDING.sheet);
    sheet.getRange(1, 1, 1, WEDDING.columns.length).setValues([WEDDING.columns]);
    sheet.setFrozenRows(1);
    sheet.getRange(1,1,1,WEDDING.columns.length).setFontWeight('bold').setBackground('#eeeeee').setWrap(true);
    sheet.setRowHeight(1, 45);
    sheet.setColumnWidths(1,2,160); sheet.setColumnWidth(3,190); sheet.setColumnWidth(4,120);
    sheet.setColumnWidth(5,250); sheet.setColumnWidths(6,2,100); sheet.setColumnWidth(8,280);
    sheet.setColumnWidths(9,2,155); sheet.setColumnWidths(11,2,130); sheet.setColumnWidth(13,155);
    sheet.setColumnWidths(14,4,170);
    sheet.getRange('I:J').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange('M:M').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange('P:P').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange('K:L').setNumberFormat('0');
  }
  // Add only the new empty columns; preserve all existing guest rows.
  sheet.getRange(1,18,1,2).setValues([WEDDING.columns.slice(17,19)]).setFontWeight('bold').setBackground('#eeeeee').setWrap(true);
  sheet.getRange('R:R').setNumberFormat('dd/MM/yyyy HH:mm:ss');
  sheet.setColumnWidth(19,200);
  // Checkboxes on empty rows materialize FALSE values and would make getLastRow()
  // point to the bottom of the grid. Keep them only on actual guest rows.
  const ids=sheet.getRange(2,1,Math.max(1,sheet.getMaxRows()-1),1).getValues();
  let lastGuestRow=1;
  ids.forEach((row,index)=>{if(row[0])lastGuestRow=index+2;});
  if(lastGuestRow<sheet.getMaxRows())sheet.getRange(lastGuestRow+1,19,sheet.getMaxRows()-lastGuestRow,1).clearContent().clearDataValidations();
  if(lastGuestRow>1) {
    const range=sheet.getRange(2,19,lastGuestRow-1,1);
    const states=range.getValues().map(row=>[row[0]===true?'Có mặt':row[0]==='Có mặt'||row[0]==='Vắng mặt'?row[0]:'Chưa đối chiếu']);
    range.clearDataValidations().setValues(states).setDataValidation(attendanceRule_());
  }
  sheet.getRange(1,19).setNote('Chọn Chưa đối chiếu / Có mặt / Vắng mặt sau khi kiểm tra khách tại lễ thành hôn 19/03/2027. Xét 3 giải có mặt và 1 giải vắng mặt theo điểm. Không dùng câu trả lời dự tiệc 18/03 thay cho việc đối chiếu dự lễ.');
  sheet.hideColumns(1,2);sheet.hideColumns(14,5);
  const form = FormApp.openById(WEDDING.form);
  let side = form.getItems().find(item => item.getTitle() === 'Bạn là khách của bên nào?');
  if (!side) side = form.addMultipleChoiceItem().setTitle('Bạn là khách của bên nào?');
  side.asMultipleChoiceItem().setChoiceValues(['Chú rể Nguyễn Tùng','Cô dâu Lê Trang']).setRequired(true);
  let relation = form.getItems().find(item => item.getTitle() === 'Bạn quen cô dâu/chú rể như thế nào?');
  if (!relation) relation = form.addTextItem().setTitle('Bạn quen cô dâu/chú rể như thế nào?');
  relation.asTextItem().setHelpText('Ví dụ: cô ruột, dì, chú, bác; bạn học B1, khóa 2015–2018; bạn đại học; đồng nghiệp công ty… Ghi thêm lớp, khóa hoặc nơi quen để phân biệt người trùng tên.').setRequired(true);
  setupWeddingGuestFields();
  properties.setProperty('WEDDING_READY','1');
  CacheService.getScriptCache().remove('leaderboard-v2');
  return {ok:true, sheet:sheet.getName(), questions:form.getItems().length};
}

/** Run once after saving the updated script, before deploying the new version. */
function setupWeddingGuestFields() {
  const lock=LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book=SpreadsheetApp.openById(WEDDING.spreadsheet);
    const sheet=book.getSheetByName(WEDDING.sheet);
    sheet.getRange('G1').setValue('Có người đi kèm');
    sheet.getRange('T1').setValue('Cách xưng hô').setFontWeight('bold').setBackground('#eeeeee').setWrap(true);
    sheet.setColumnWidth(20,145);

    const form=FormApp.openById(WEDDING.form);
    const items=form.getItems();
    const existingSalutation=items.find(item=>item.getTitle()==='Cách xưng hô trên thiệp');
    const salutation=existingSalutation ? existingSalutation.asListItem() : form.addListItem().setTitle('Cách xưng hô trên thiệp');
    salutation.setChoiceValues(WEDDING.salutations).setRequired(false);

    const existingCompanion=items.find(item=>item.getTitle()==='Có người đi kèm');
    const companion=existingCompanion ? existingCompanion.asCheckboxItem() : form.addCheckboxItem().setTitle('Có người đi kèm');
    companion.setChoiceValues(['Có']).setRequired(false);
    const legacyCount=items.find(item=>/^Tổng số người tham dự/.test(item.getTitle()));
    if(legacyCount) form.deleteItem(legacyCount);
    const description=form.getDescription();
    const updated=description.replace('Số người tham dự tính cả bạn; nếu không dự, ghi 0.','Nếu có thêm một người đi cùng, hãy chọn ô Có người đi kèm.');
    if(updated!==description) form.setDescription(updated);

    const linked=book.getSheetByName('Khách xác nhận');
    if(linked) {
      const headers=linked.getRange(1,1,1,linked.getLastColumn()).getDisplayValues()[0];
      const index=headers.findIndex(title=>/^Tổng số người tham dự/.test(title));
      if(index>=0) linked.hideColumns(index+1);
    }
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

function doGet(e) {
  const nonce = String((e && e.parameter && e.parameter.nonce) || '');
  const origin = String((e && e.parameter && e.parameter.origin) || '');
  if (!/^[a-f0-9]{48}$/.test(nonce) || !WEDDING.origins.includes(origin)) return HtmlService.createHtmlOutput('Kết nối biểu mẫu thiệp cưới Tùng và Trang.');
  // The inner HtmlService frame can communicate directly with the wedding page via window.top.
  const html = '<!doctype html><meta charset="utf-8"><title>Kết nối lời hẹn</title><script>' +
    'const nonce=' + JSON.stringify(nonce) + ',origin=' + JSON.stringify(origin) + ';' +
    'const send=m=>window.top.postMessage(Object.assign({channel:"wedding-guest-v1",nonce:nonce},m),origin);' +
    'window.addEventListener("message",e=>{const m=e.data;if(e.origin!==origin||e.source!==window.top||!m||m.nonce!==nonce||m.channel!=="wedding-guest-v1")return;' +
    'google.script.run.withSuccessHandler(result=>send({id:m.id,result:result})).withFailureHandler(error=>send({id:m.id,error:error.message||"Chưa kết nối được. Bạn thử lại nhé."})).weddingRpc({action:m.action,data:m.data});});' +
    'send({ready:true});</script>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function weddingRpc(request) {
  if (PropertiesService.getScriptProperties().getProperty('WEDDING_READY') !== '1') throw new Error('Biểu mẫu chưa được kích hoạt. Bạn quay lại sau ít phút nhé.');
  if (!request || typeof request !== 'object') throw new Error('Yêu cầu không hợp lệ.');
  if (request.action === 'leaderboard') return leaderboard_();
  if (request.action === 'directory') return directory_();
  if (request.action === 'claim') return claim_(request.data);
  if (request.action === 'health') return {ok:true, version:5, maxPlayers:WEDDING.maxPlayers, maxGameSpeed:1000};
  const lock = LockService.getScriptLock();
  // Fail quickly rather than occupying Google's simultaneous-execution quota while waiting.
  if (!lock.tryLock(250)) throw new Error('WEDDING_BUSY');
  try {
    const sheet = SpreadsheetApp.openById(WEDDING.spreadsheet).getSheetByName(WEDDING.sheet);
    if (!sheet) throw new Error('Chưa có bảng quản lý khách.');
    if (request.action === 'anonymousBegin') return anonymousBegin_(sheet,request.data);
    if (request.action === 'anonymousHeartbeat') return anonymousHeartbeat_(sheet,request.data);
    if (request.action === 'anonymousFinish') return anonymousFinish_(request.data);
    if (request.action === 'register') return register_(sheet, request.data);
    if (request.action === 'begin') return begin_(sheet, request.data);
    if (request.action === 'heartbeat') return heartbeat_(sheet, request.data);
    if (request.action === 'finish') return finish_(sheet, request.data);
    throw new Error('Yêu cầu không hợp lệ.');
  } finally { try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
}
function text_(value,max,required) {
  const result = String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g,' ').trim();
  if ((required && !result) || result.length > max) throw new Error('Bạn kiểm tra lại thông tin đã điền nhé.');
  return result;
}
function normalize_(text) {return String(text).normalize('NFC').toLocaleLowerCase('vi').trim().replace(/\s+/g,' ');}
function hash_(text) {return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function safe_(text) {return /^[=+@-]/.test(text)?"'"+text:text;}
function display_(text) {return String(text).replace(/^'(?=[=+@-])/,'');}
function token_(id,scope) {
  const secret = PropertiesService.getScriptProperties().getProperty('WEDDING_SECRET');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(scope?scope+':'+id:id,secret)).replace(/=+$/,'');
}
function rows_(sheet) {return sheet.getLastRow()<2?[]:sheet.getRange(2,1,sheet.getLastRow()-1,WEDDING.columns.length).getValues();}
function guest_(sheet,data,allowPlay) {
  const id=text_(data && data.id,50,true), token=text_(data && data.token,100,true);
  if(token !== token_(id) && !(allowPlay && token===token_(id,'play')))throw new Error('Thông tin người chơi đã hết hạn. Bạn mở lại thiệp nhé.');
  const rows=rows_(sheet),index=rows.findIndex(row=>row[0]===id);
  if(index<0)throw new Error('Chưa tìm thấy thông tin của bạn.');
  return {row:rows[index],number:index+2};
}
function register_(sheet,input) {
  input=input||{};
  const salutation=text_(input.salutation,12,false);
  if(salutation && !WEDDING.salutations.includes(salutation)) throw new Error('Bạn chọn lại cách xưng hô trên thiệp nhé.');
  if(!['groom','bride'].includes(input.side) || !['yes','no'].includes(input.attendance)) {
    throw new Error('Bạn kiểm tra lại phía khách và lựa chọn tham dự nhé.');
  }
  if(input.companion!=null && !['yes','no'].includes(input.companion)) throw new Error('Bạn kiểm tra lại lựa chọn người đi kèm nhé.');
  const hasCompanion=input.companion==null ? Number(input.count)>1 : input.companion==='yes';
  const data={
    name:text_(input.name,70,true),
    side:input.side,
    relation:text_(input.relation,100,true),
    attendance:input.attendance,
    companion:input.attendance==='yes' && hasCompanion,
    wish:text_(input.wish,1000,false),
    salutation
  };
  const key=hash_([data.name,data.side,data.relation].map(normalize_).join('|'));
  const rows=rows_(sheet),now=new Date();
  let index=rows.findIndex(row=>row[1]===key);
  if(input.id || input.token) {
    const own=guest_(sheet,input),ownIndex=own.number-2;
    if(index>=0 && index!==ownIndex)throw new Error('Thông tin này đã trùng một khách khác. Bạn ghi rõ lớp, khóa hoặc nơi quen giúp chúng mình nhé.');
    index=ownIndex;
  }
  if(index<0 && rows.length>=5000)throw new Error('Danh sách khách đang đầy. Bạn liên hệ cô dâu hoặc chú rể giúp chúng mình nhé.');
  const existing=index<0 ? null : rows[index];
  data.salutation=data.salutation || existing?.[19] || '';
  const signature=hash_(JSON.stringify(data));
  const companionValue=data.attendance==='no' ? '' : (data.companion ? 'Có' : 'Không');
  const row=existing || [
    Utilities.getUuid(),key,safe_(data.name),data.side,safe_(data.relation),data.attendance,
    companionValue,safe_(data.wish),now,now,0,0,'','','','',false,'','Chưa đối chiếu',data.salutation
  ];
  // Same registration is idempotent; altered attendance/wishes create a normal new Form response.
  if(row[13]!==signature) {
    submitForm_(data);
    row[1]=key;row[2]=safe_(data.name);row[3]=data.side;row[4]=safe_(data.relation);row[5]=data.attendance;row[6]=companionValue;row[7]=safe_(data.wish);row[9]=now;row[13]=signature;row[19]=data.salutation;
    const targetRow=index<0?sheet.getLastRow()+1:index+2;
    if(targetRow>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),100);
    sheet.getRange(targetRow,1,1,WEDDING.columns.length).setValues([row]);
    sheet.getRange(targetRow,19,1,1).setDataValidation(attendanceRule_());
    CacheService.getScriptCache().remove('leaderboard-v2');
    CacheService.getScriptCache().remove('directory-v1');
  }
  return {id:row[0],token:token_(row[0]),name:data.name,salutation:data.salutation,best:Number(row[10])||0};
}
function submitForm_(data) {
  const form=FormApp.openById(WEDDING.form), response=form.createResponse();
  for(const item of form.getItems()) {
    const title=item.getTitle();let value;
    if(/^Họ và tên/.test(title))value=data.name;
    else if(/^Bạn có tham dự/.test(title))value=data.attendance==='yes'?'Có, mình sẽ tham dự':'Không, mình không tham dự';
    else if(/^Tổng số người tham dự/.test(title))value=String(data.attendance==='no' ? 0 : (data.companion ? 2 : 1)); // Supports the previous form during rollout.
    else if(title==='Cách xưng hô trên thiệp' && data.salutation)value=data.salutation;
    else if(title==='Có người đi kèm' && data.companion)value=['Có'];
    else if(/^Lời chúc phúc/.test(title))value=data.wish;
    else if(title==='Bạn là khách của bên nào?')value=data.side==='groom'?'Chú rể Nguyễn Tùng':'Cô dâu Lê Trang';
    else if(title==='Bạn quen cô dâu/chú rể như thế nào?')value=data.relation;
    else continue;
    if(item.getType()===FormApp.ItemType.TEXT)response.withItemResponse(item.asTextItem().createResponse(value));
    else if(item.getType()===FormApp.ItemType.PARAGRAPH_TEXT)response.withItemResponse(item.asParagraphTextItem().createResponse(value));
    else if(item.getType()===FormApp.ItemType.MULTIPLE_CHOICE)response.withItemResponse(item.asMultipleChoiceItem().createResponse(value));
    else if(item.getType()===FormApp.ItemType.LIST)response.withItemResponse(item.asListItem().createResponse(value));
    else if(item.getType()===FormApp.ItemType.CHECKBOX)response.withItemResponse(item.asCheckboxItem().createResponse(value));
  }
  response.submit();
}
function begin_(sheet,data) {
  const guest=guest_(sheet,data,true),now=Date.now();
  const active=namedActive_(sheet,guest.row[0])+anonymousSlots_().length;
  if(active>=WEDDING.maxPlayers)return {full:true,active:active,limit:WEDDING.maxPlayers};
  const id=Utilities.getUuid();
  sheet.getRange(guest.number,15,1,4).setValues([[id,new Date(),false,new Date(now+WEDDING.leaseMs)]]);
  return {runId:id,best:Number(guest.row[10])||0,leaseMs:WEDDING.leaseMs,active:active+1,limit:WEDDING.maxPlayers};
}
function heartbeat_(sheet,data) {
  const guest=guest_(sheet,data,true),row=guest.row,now=Date.now();
  if(!data.runId || row[14]!==data.runId || row[16]===true)throw new Error('Lượt chơi đã thay đổi. Bạn bắt đầu ván mới nhé.');
  const expires=new Date(row[17]).getTime();
  if(!Number.isFinite(expires) || expires<=now) {
    const active=namedActive_(sheet,row[0])+anonymousSlots_().length;
    if(active>=WEDDING.maxPlayers)return {full:true,active:active,limit:WEDDING.maxPlayers};
  }
  sheet.getRange(guest.number,18,1,1).setValues([[new Date(now+WEDDING.leaseMs)]]);
  return {leaseMs:WEDDING.leaseMs};
}
function finish_(sheet,data) {
  const guest=guest_(sheet,data,true),row=guest.row;
  if(!data.runId || row[14]!==data.runId)throw new Error('Lượt chơi đã thay đổi. Bạn bắt đầu ván mới nhé.');
  if(row[16]===true)return {best:Number(row[10])||0,improved:false};
  const score=Number(data.score),passed=Number(data.passed),elapsed=(Date.now()-new Date(row[15]).getTime())/1000;
  if(!Number.isInteger(score)||score<0||score>500000||!Number.isInteger(passed)||passed<0||passed>10000||elapsed<0||score>elapsed*1000/12+12||passed>elapsed*2+1)throw new Error('Điểm lượt chơi không hợp lệ. Bạn thử chạy lại nhé.');
  const improved=score>(Number(row[10])||0);
  if(improved){row[10]=score;row[11]=passed;row[12]=new Date();}
  row[16]=true;
  row[17]='';
  sheet.getRange(guest.number,11,1,8).setValues([row.slice(10,18)]);
  if(improved)CacheService.getScriptCache().remove('leaderboard-v2');
  return {best:Number(row[10])||0,improved:improved};
}
function leaderboard_() {
  const cache=CacheService.getScriptCache(),cached=cache.get('leaderboard-v2');
  if(cached)return JSON.parse(cached);
  const sheet=SpreadsheetApp.openById(WEDDING.spreadsheet).getSheetByName(WEDDING.sheet);
  const ordered=rows_(sheet).filter(row=>Number(row[10])>0).sort((a,b)=>Number(b[10])-Number(a[10])||(new Date(a[12]).getTime()-new Date(b[12]).getTime()));
  const publicRow=row=>({name:display_(row[2]),side:row[3],best:Number(row[10])});
  const result={rows:ordered.slice(0,10).map(publicRow),prizeRows:ordered.filter(row=>row[18]===true||row[18]==='Có mặt').slice(0,3).map(publicRow),absentPrizeRows:ordered.filter(row=>row[18]==='Vắng mặt').slice(0,1).map(publicRow)};
  cache.put('leaderboard-v2',JSON.stringify(result),15);return result;
}
function attendanceRule_() {return SpreadsheetApp.newDataValidation().requireValueInList(['Chưa đối chiếu','Có mặt','Vắng mặt'],true).setAllowInvalid(false).build();}
function directory_() {
  const cache=CacheService.getScriptCache(),cached=cache.get('directory-v1');
  if(cached)return JSON.parse(cached);
  const sheet=SpreadsheetApp.openById(WEDDING.spreadsheet).getSheetByName(WEDDING.sheet);
  const rows=rows_(sheet).filter(row=>row[0]&&row[2]).map(row=>({id:row[0],name:display_(row[2]),side:row[3],relation:display_(row[4])}));
  rows.sort((a,b)=>a.name.localeCompare(b.name,'vi',{sensitivity:'base'})||a.relation.localeCompare(b.relation,'vi'));
  const result={rows:rows},json=JSON.stringify(result);
  if(json.length<30000)cache.put('directory-v1',json,20);
  return result;
}
function claim_(input) {
  const id=text_(input&&input.id,50,true);
  const sheet=SpreadsheetApp.openById(WEDDING.spreadsheet).getSheetByName(WEDDING.sheet);
  const row=rows_(sheet).find(row=>row[0]===id);
  if(!row)throw new Error('Tên này không còn trong danh sách. Bạn tải lại danh sách giúp chúng mình nhé.');
  // Selecting a name grants play access, without private RSVP data or edit authority.
  return {id:row[0],token:token_(row[0],'play'),name:display_(row[2]),side:row[3],relation:display_(row[4]),salutation:row[19]||'',best:Number(row[10])||0,mode:'returning',canEdit:false};
}
function namedActive_(sheet,exceptId) {return rows_(sheet).filter(row=>row[0] && row[0]!==exceptId && row[16]!==true && new Date(row[17]).getTime()>Date.now()).length;}
function anonymousSlots_() {
  let slots=[];try{slots=JSON.parse(PropertiesService.getScriptProperties().getProperty('WEDDING_ANON_SLOTS_V1')||'[]');}catch(_){}
  return Array.isArray(slots)?slots.filter(slot=>slot&&slot.id&&slot.expires>Date.now()):[];
}
function putAnonymousSlots_(slots) {PropertiesService.getScriptProperties().setProperty('WEDDING_ANON_SLOTS_V1',JSON.stringify(slots));}
function anonymousIdentity_(data) {
  const id=text_(data&&data.id,50,true),token=text_(data&&data.token,100,true);
  if(token!==token_(id,'anonymous'))throw new Error('Suất chơi ẩn danh đã thay đổi. Bạn chọn Chơi ẩn danh để bắt đầu lại nhé.');
  return id;
}
function anonymousBegin_(sheet,data) {
  let slots=anonymousSlots_();
  if(data&&data.id&&data.token){const previous=anonymousIdentity_(data);slots=slots.filter(slot=>slot.id!==previous);}
  const active=namedActive_(sheet)+slots.length;
  if(active>=WEDDING.maxPlayers)return {full:true,active:active,limit:WEDDING.maxPlayers};
  const id=Utilities.getUuid();slots.push({id:id,expires:Date.now()+WEDDING.leaseMs});putAnonymousSlots_(slots);
  return {id:id,token:token_(id,'anonymous'),runId:id,best:0,anonymous:true,leaseMs:WEDDING.leaseMs,active:active+1,limit:WEDDING.maxPlayers};
}
function anonymousHeartbeat_(sheet,data) {
  const id=anonymousIdentity_(data),slots=anonymousSlots_(),slot=slots.find(slot=>slot.id===id);
  if(slot)slot.expires=Date.now()+WEDDING.leaseMs;
  else {
    const active=namedActive_(sheet)+slots.length;
    if(active>=WEDDING.maxPlayers)return {full:true,active:active,limit:WEDDING.maxPlayers};
    slots.push({id:id,expires:Date.now()+WEDDING.leaseMs});
  }
  putAnonymousSlots_(slots);return {leaseMs:WEDDING.leaseMs};
}
function anonymousFinish_(data) {
  const id=anonymousIdentity_(data);putAnonymousSlots_(anonymousSlots_().filter(slot=>slot.id!==id));
  return {anonymous:true,recorded:false,best:0,improved:false};
}
