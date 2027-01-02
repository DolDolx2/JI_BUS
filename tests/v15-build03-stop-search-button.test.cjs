// JI BUS V1.5 Build 03 — explicit [찾기] button / Enter stop search with the central progress modal.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));

// Static contracts.
assert.equal(version.version,'V1.5');
assert.equal(version.label,'Build 03');
assert.equal(version.build,'20270102.1515');
assert.match(html,/· Build 03<\/small>/);
assert.match(html,/const current='20270102\.1515'/);
const controlStart=source.indexOf('function stopSearchControl(container,onChoose){');
const controlEnd=source.indexOf('// Build 11: keep the physical travel order',controlStart);
assert.ok(controlStart>0&&controlEnd>controlStart);
const controlSource=source.slice(controlStart,controlEnd);
assert.doesNotMatch(controlSource,/timer=setTimeout|setTimeout\(/,'stop search must not debounce or auto-search on typing');
assert.match(controlSource,/input\.type='search'/);
assert.match(controlSource,/input\.enterKeyHint='search'/);
assert.match(controlSource,/input\.placeholder='정류장 이름 입력 후 찾기'/);
assert.match(controlSource,/el\('button','찾기','stopSearchButton'\)/);
assert.match(controlSource,/el\('div',undefined,'stopSearchRow'\)/);
assert.match(controlSource,/row\.append\(input,findButton\)/);
assert.match(controlSource,/beginSearchProgress\('‘'\+q\+'’ 정류장을 찾고 있습니다'/);
assert.match(controlSource,/정류장 이름을 입력해 주세요\./);
assert.match(controlSource,/일치하는 정류장을 찾지 못했습니다\./);
assert.match(controlSource,/정류장 검색을 취소했습니다\./);
assert.match(controlSource,/endSearchProgress\(work\)/);
assert.match(controlSource,/e\.isComposing/);
assert.match(controlSource,/findButton\.addEventListener\('click'/);
assert.match(css,/\.stopSearchRow\{display:flex/);
assert.match(css,/\.stopSearchRow input\[type="search"\]\{[^}]*min-width:0/);
assert.match(css,/\.stopSearchRow \.stopSearchButton\{[^}]*min-height:44px/);
assert.ok(!html.includes('정류장 이름 또는 일부 입력'));

const stops={
 sky1151:{nodeid:'CJB270000619',nodenm:'코오롱하늘채아파트',nodeno:'1151',gpslati:36.67065519,gpslong:127.38187001},
 sky1894:{nodeid:'CJB270000924',nodenm:'코오롱하늘채아파트',nodeno:'1894',gpslati:36.67056335,gpslong:127.38170736},
 sdi4061:{nodeid:'CJB274000290',nodenm:'삼성SDI.에코앤드림',nodeno:'4061',gpslati:36.70525347,gpslong:127.40911021}
};
function element(tag){
 return {tag,id:'',hidden:true,disabled:false,focused:false,dataset:{},style:{},className:'',textContent:'',value:'',children:[],listeners:{},
  classList:{toggle(){},add(){},remove(){}},
  append(...xs){this.children.push(...xs)},replaceChildren(...xs){this.children=xs},
  remove(){},after(){},before(){},
  setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  focus(){this.focused=true},
  addEventListener(name,fn){(this.listeners[name]=this.listeners[name]||[]).push(fn)},
  async fire(name,event={}){for(const fn of this.listeners[name]||[])await fn(event)}
 }
}
const nodes=new Map();
const get=id=>{if(!nodes.has(id)){const n=element(id);n.id=id;nodes.set(id,n)}return nodes.get(id)};
const document={hidden:true,getElementById:get,createElement:element,addEventListener(){},
 querySelectorAll(selector){
  if(selector==='[data-tab]')return ['home','search','favorites','settings'].map(tab=>({dataset:{tab},classList:{toggle(){}}}));
  if(selector==='[data-search-mode]')return ['smart','manual'].map(searchMode=>({dataset:{searchMode},classList:{toggle(){}},setAttribute(){}}));
  return []
 }};
const state={stops:{},favorites:[],routes:[],last:'',tripFavorites:[],tripMigrationV11:true};
const localStorage={getItem:()=>JSON.stringify(state),setItem(){}};
let calls=[],hold=false,pendingFetch=null,throwForError=false;
function payload(rows){return {ok:true,json:async()=>({response:{header:{resultCode:'00'},body:{items:{item:rows},totalCount:rows.length}}})}}
async function fetch(url){
 const method=url.searchParams.get('method'),q=url.searchParams.get('nodeNm');
 calls.push({method,q});
 let rows=[];
 if(method==='getSttnNoList'){
  if(throwForError)throw new Error('네트워크 오류');
  rows=q?.includes('코오롱')?[stops.sky1151,stops.sky1894]:q?.includes('삼성SDI')?[stops.sdi4061]:[];
  if(hold){hold=false;return new Promise(resolve=>{pendingFetch=()=>resolve(payload(rows))})}
 }
 return payload(rows)
}
let timerId=0;const timers=[];
const fakeSetTimeout=(fn,ms)=>{timers.push({id:++timerId,fn,ms,cleared:false});return timerId};
const fakeClearTimeout=id=>{const t=timers.find(x=>x.id===id);if(t)t.cleared=true};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const stopCalls=()=>calls.filter(c=>c.method==='getSttnNoList');
const progressTitle=()=>get('searchProgressTitle').textContent;

(async()=>{
 const app=new Function('document','localStorage','setInterval','fetch','navigator','prompt','alert','confirm',
  'URL','URLSearchParams','AbortController','setTimeout','clearTimeout',
  source+';return {smartToControl,fromControl,toControl,smartState,otherTrip,getActive:()=>activeSearchProgress,getSeq:()=>searchProgressSequence,getErrors:()=>logErrors}'
 )(document,localStorage,()=>1,fetch,{},()=>null,()=>{},()=>true,URL,URLSearchParams,AbortController,fakeSetTimeout,fakeClearTimeout);
 await tick();calls=[];timers.length=0;

 // 1. All three controls share the same structure and attributes.
 for(const [name,control,containerId] of [['smart',app.smartToControl,'smartToResults'],['from',app.fromControl,'otherFromResults'],['to',app.toControl,'otherToResults']]){
  const container=get(containerId);
  assert.equal(container.children[0].className,'stopSearchRow',name+' row');
  assert.equal(container.children[0].children[0],control.input,name+' input in row');
  assert.equal(container.children[0].children[1],control.button,name+' button in row');
  assert.equal(container.children[1],control.results,name+' results below row');
  assert.equal(control.input.type,'search',name+' search keyboard');
  assert.equal(control.input.enterKeyHint,'search',name+' enter key hint');
  assert.equal(control.input.placeholder,'정류장 이름 입력 후 찾기',name+' placeholder');
  assert.equal(control.button.textContent,'찾기',name+' button label');
  assert.equal(control.button.type,'button',name+' button type');
 }

 // 2. Typing alone NEVER calls getSttnNoList (including Korean composition-like edits), and clears the dropdown when emptied.
 app.smartToControl.input.value='코오롱';
 await app.smartToControl.input.fire('input');
 await tick();
 assert.equal(stopCalls().length,0,'typing must not call getSttnNoList');
 assert.equal(app.smartToControl.results.children.length,0);
 app.smartToControl.input.value='';
 await app.smartToControl.input.fire('input');
 assert.equal(app.smartToControl.results.children.length,0,'empty input clears results');
 assert.equal(stopCalls().length,0);

 // 3. Empty query click shows inline validation without API or progress modal.
 const seqBeforeEmpty=app.getSeq(),titleBeforeEmpty=progressTitle();
 app.smartToControl.input.value='   ';
 await app.smartToControl.button.fire('click');
 await tick();
 assert.equal(stopCalls().length,0,'empty query must not call API');
 assert.equal(app.getSeq(),seqBeforeEmpty,'empty query must not open the progress modal');
 assert.equal(progressTitle(),titleBeforeEmpty);
 assert.equal(app.smartToControl.results.children[0].textContent,'정류장 이름을 입력해 주세요.');
 assert.equal(app.smartToControl.input.focused,true,'empty query focuses the input');
 assert.equal(app.smartToControl.button.disabled,false);

 // 4. Clicking [찾기] calls getSttnNoList once and runs begin/endSearchProgress.
 app.smartToControl.input.value='코오롱';
 const seqBefore=app.getSeq();
 const pending=app.smartToControl.button.listeners.click[0]();
 assert.notEqual(app.getActive(),null,'progress modal active while searching');
 assert.equal(app.getSeq(),seqBefore+1,'beginSearchProgress invoked once');
 assert.equal(progressTitle(),'‘코오롱’ 정류장을 찾고 있습니다');
 assert.equal(app.smartToControl.button.disabled,true,'button disabled while searching');
 await pending;
 assert.equal(app.getActive(),null,'endSearchProgress called in finally');
 assert.equal(app.smartToControl.button.disabled,false);
 assert.equal(stopCalls().length,1,'getSttnNoList called exactly once');
 assert.equal(stopCalls()[0].q,'코오롱');
 const resultButtons=app.smartToControl.results.children.filter(x=>x.tag==='button');
 assert.equal(resultButtons.length,1,'same-name stops grouped');
 assert.equal(resultButtons[0].textContent,'코오롱하늘채아파트 · 2개 위치');
 assert.equal(resultButtons[0].type,'button');
 // Selecting the result keeps the existing onChoose contract.
 resultButtons[0].onclick();
 assert.equal(app.smartState.to.id,stops.sky1151.nodeid);
 assert.equal(app.smartToControl.input.value,'코오롱하늘채아파트');
 assert.equal(app.smartToControl.results.children.length,0);
 // Typing after selection still clears the previous choice.
 app.smartToControl.input.value='코오';
 await app.smartToControl.input.fire('input');
 assert.equal(app.smartState.to,null,'editing after selection clears previous choice');
 assert.equal(stopCalls().length,1,'typing after selection must not call API');

 // 5. Enter key triggers search once; IME composing Enter is ignored.
 calls=[];
 app.fromControl.input.value='삼성SDI';
 let prevented=0;
 await app.fromControl.input.fire('keydown',{key:'Enter',isComposing:true,keyCode:13,preventDefault(){prevented++}});
 await tick();
 assert.equal(stopCalls().length,0,'composing Enter must not search');
 assert.equal(prevented,0);
 await app.fromControl.input.fire('keydown',{key:'Enter',isComposing:false,keyCode:229,preventDefault(){prevented++}});
 await tick();
 assert.equal(stopCalls().length,0,'IME keyCode 229 Enter must not search');
 const p2=app.fromControl.input.listeners.keydown[0]({key:'Enter',isComposing:false,keyCode:13,preventDefault(){prevented++}});
 assert.equal(prevented,1,'Enter is handled');
 assert.equal(progressTitle(),'‘삼성SDI’ 정류장을 찾고 있습니다');
 await tick();await tick();await tick();
 assert.equal(app.getActive(),null,'Enter search ends progress modal');
 assert.equal(stopCalls().length,1,'Enter calls getSttnNoList once');
 assert.equal(stopCalls()[0].q,'삼성SDI');
 const fromResults=app.fromControl.results.children.filter(x=>x.tag==='button');
 assert.equal(fromResults[0].textContent,'삼성SDI.에코앤드림');
 fromResults[0].onclick();
 assert.equal(app.otherTrip.from.id,stops.sdi4061.nodeid);
 app.fromControl.input.value='삼성';
 await app.fromControl.input.fire('input');
 assert.equal(app.otherTrip.from,null,'from selection invalidated by typing');

 // 6. Third control (direct-search destination) behaves identically via [찾기].
 calls=[];
 app.toControl.input.value='코오롱';
 const p3=app.toControl.button.listeners.click[0]();
 assert.equal(progressTitle(),'‘코오롱’ 정류장을 찾고 있습니다');
 await p3;
 assert.equal(app.getActive(),null);
 assert.equal(stopCalls().length,1);
 const toResults=app.toControl.results.children.filter(x=>x.tag==='button');
 assert.equal(toResults.length,1);
 toResults[0].onclick();
 assert.equal(app.otherTrip.to.id,stops.sky1151.nodeid);

 // 7. Zero results message.
 calls=[];
 app.toControl.input.value='없는정류장';
 await app.toControl.button.fire('click');
 await tick();await tick();
 assert.equal(app.getActive(),null);
 assert.equal(app.toControl.results.children[0].textContent,'일치하는 정류장을 찾지 못했습니다.');

 // 8. Cancel aborts the request and ignores the late response.
 calls=[];hold=true;
 app.smartToControl.input.value='코오롱';
 const cancelRun=app.smartToControl.button.listeners.click[0]();
 assert.notEqual(app.getActive(),null);
 get('searchProgressCancel').onclick();
 assert.equal(app.getActive(),null,'cancel closes progress modal');
 assert.equal(app.smartToControl.results.children[0].textContent,'정류장 검색을 취소했습니다.');
 pendingFetch();
 await cancelRun;await tick();
 assert.equal(app.smartToControl.results.children.filter(x=>x.tag==='button').length,0,'late response must be ignored after cancel');
 assert.equal(app.smartToControl.button.disabled,false);

 // 9. API error shows message, records error and always ends progress.
 calls=[];throwForError=true;
 const errorsBefore=app.getErrors().length;
 app.toControl.input.value='코오롱';
 const errorRun=app.toControl.button.listeners.click[0]();
 assert.notEqual(app.getActive(),null);
 await errorRun;await tick();
 throwForError=false;
 assert.equal(app.getActive(),null,'progress ends on error');
 assert.match(app.toControl.results.children[0].textContent,/^정류장 검색 실패 · /);
 assert.equal(app.getErrors().length,errorsBefore+1,'error recorded');
 assert.equal(app.toControl.button.disabled,false);

 console.log('JI BUS V1.5 Build 03 stop-search button, Enter, progress modal and cancel PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
