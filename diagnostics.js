/* JI BUS — local-only developer search diagnostics.
   The developer menu PIN is checked by comparing its SHA-256 digest locally.
   This is a convenience gate, not an authentication/security boundary.
   Never log the API key, device coordinates, stop names or request URLs. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const PIN_SHA256='7c92e86bf407091f6b8d18aa695c662574a08ff84284104283b7a1ac48b4c478';
 const metrics={apiTotal:0,errors:0,history:[],active:null};
 let unlocked=false,verifying=false;
 const clock=()=>Date.now();
 const text=(id,value)=>{const node=$(id);if(node)node.textContent=String(value)};
 const render=()=>{
  if(!unlocked)return;
  const active=metrics.active;
  const latest=metrics.history[0]||null;
  const selected=active||latest;
  text('developerApiTotal',metrics.apiTotal);
  const elapsed=selected?(selected.firstResultMs!=null?selected.firstResultMs:
   (selected.finishedAt||clock())-selected.startedAt):null;
  text('developerSearchDuration',elapsed==null?'—':(elapsed/1000).toFixed(1)+'초');
  text('developerApiCount',selected?selected.apiCalls+'회':'—');
  text('developerCandidateCount',selected?
   selected.checked+'개 중 '+selected.candidates+'개':'—');
  text('developerErrorCount',metrics.errors+'건');
  text('developerCurrentStatus',active?'검색 진행 중 · '+active.step:latest?
   (latest.cancelled?'마지막 검색 취소됨':'마지막 검색 완료'):'검색 내역 없음');
  const list=$('developerHistory');
  if(!list)return;
  list.replaceChildren();
  for(const event of metrics.history.slice(0,8)){
   const row=document.createElement('li');
   row.textContent=new Date(event.startedAt).toLocaleTimeString('ko-KR')+
    ' · '+event.label+' · '+((event.finishedAt-event.startedAt)/1000).toFixed(1)+
    '초 · API '+event.apiCalls+'회'+(event.cancelled?' · 취소':'');
   list.append(row)
  }
 };
 const api={
  start(label){
   if(metrics.active)this.finish(true);
   metrics.active={label:String(label||'검색'),startedAt:clock(),apiCalls:0,
    firstResultMs:null,checked:0,candidates:0,step:'준비',cancelled:false};
   render()
  },
  step(message){if(metrics.active){metrics.active.step=String(message||'');render()}},
  recordApi(){metrics.apiTotal++;if(metrics.active)metrics.active.apiCalls++;render()},
  recordError(){metrics.errors++;render()},
  setCandidates(checked,candidates){
   if(metrics.active){metrics.active.checked=Number(checked)||0;metrics.active.candidates=Number(candidates)||0;render()}
  },
  markFirstResult(){
   if(metrics.active&&metrics.active.firstResultMs==null)
    metrics.active.firstResultMs=clock()-metrics.active.startedAt;
   render()
  },
  finish(cancelled=false){
   if(!metrics.active)return;
   const last=metrics.active;last.finishedAt=clock();last.cancelled=!!cancelled;
   metrics.history.unshift(last);metrics.history.length=Math.min(10,metrics.history.length);
   metrics.active=null;render()
  },
  lock(){unlocked=false;if($('developerGate'))$('developerGate').hidden=true;
   if($('developerPanel'))$('developerPanel').hidden=true;
   if($('developerPin'))$('developerPin').value='';
   text('developerGateStatus','')},
  clear(){metrics.history=[];metrics.apiTotal=0;metrics.errors=0;render()}
 };
 window.JIBusDiagnostics=api;
 const open=$('developerOpen'),gate=$('developerGate'),panel=$('developerPanel'),
  input=$('developerPin'),unlock=$('developerUnlock'),close=$('developerClose'),
  clear=$('developerClear');
 if(!open||!gate||!panel||!input||!unlock)return;
 const hex=bytes=>Array.from(new Uint8Array(bytes))
  .map(b=>b.toString(16).padStart(2,'0')).join('');
 const utf8=value=>{
  if(typeof TextEncoder!=='undefined')return new TextEncoder().encode(value);
  const out=[];
  for(let i=0;i<value.length;i++){
   const c=value.charCodeAt(i);
   if(c<0x80)out.push(c);
   else if(c<0x800)out.push(0xc0|(c>>6),0x80|(c&63));
   else if(c>=0xd800&&c<=0xdbff&&i+1<value.length){
    const d=0x10000+((c-0xd800)<<10)+(value.charCodeAt(++i)-0xdc00);
    out.push(0xf0|(d>>18),0x80|((d>>12)&63),0x80|((d>>6)&63),0x80|(d&63))
   }else out.push(0xe0|(c>>12),0x80|((c>>6)&63),0x80|(c&63))
  }
  return Uint8Array.from(out)
 };
 // Pure-JS SHA-256 fallback used only when crypto.subtle is unavailable
 // (for example plain http:// LAN testing on a phone).
 const SHA256_K=[
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
 const sha256Fallback=value=>{
  const msg=utf8(value),len=msg.length,bits=len*8;
  const padded=new Uint8Array(((len+9+63)>>6)<<6);
  padded.set(msg);padded[len]=0x80;
  const view=new DataView(padded.buffer);
  view.setUint32(padded.length-8,Math.floor(bits/0x100000000),false);
  view.setUint32(padded.length-4,bits>>>0,false);
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
  0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w=new Uint32Array(64),rotr=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let off=0;off<padded.length;off+=64){
   for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4,false);
   for(let i=16;i<64;i++){
    const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3);
    const s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);
    w[i]=(w[i-16]+s0+w[i-7]+s1)|0
   }
   let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],k=h[7];
   for(let i=0;i<64;i++){
    const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g);
    const t1=(k+S1+ch+SHA256_K[i]+w[i])|0;
    const S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c);
    const t2=(S0+maj)|0;
    k=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0
   }
   h[0]=(h[0]+a)|0;h[1]=(h[1]+b)|0;h[2]=(h[2]+c)|0;h[3]=(h[3]+d)|0;
   h[4]=(h[4]+e)|0;h[5]=(h[5]+f)|0;h[6]=(h[6]+g)|0;h[7]=(h[7]+k)|0
  }
  return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')
 };
 const sha256=value=>{
  const input_=String(value);
  try{
   if(typeof crypto!=='undefined'&&crypto&&crypto.subtle&&
    typeof crypto.subtle.digest==='function'&&typeof TextEncoder!=='undefined')
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(input_))
     .then(hex,()=>sha256Fallback(input_));
  }catch(e){}
  return Promise.resolve(sha256Fallback(input_));
 };
 open.addEventListener('click',()=>{
  if(unlocked){panel.hidden=false;gate.hidden=true;render();return}
  gate.hidden=false;panel.hidden=true;input.value='';text('developerGateStatus','');
  input.focus()
 });
 const attempt=async()=>{
  if(verifying)return;
  verifying=true;
  const candidate=input.value;
  let matched=false;
  try{matched=await sha256(candidate)===PIN_SHA256}catch(e){matched=false}
  verifying=false;
  if(matched){
   unlocked=true;input.value='';gate.hidden=true;panel.hidden=false;
   text('developerGateStatus','');render()
  }else{
   input.value='';text('developerGateStatus','비밀번호가 올바르지 않습니다.');
   input.focus()
  }
 };
 unlock.addEventListener('click',attempt);
 input.addEventListener('keydown',e=>{if(e.key==='Enter')attempt()});
 if(close)close.addEventListener('click',()=>api.lock());
 if(clear)clear.addEventListener('click',()=>api.clear());
})();
