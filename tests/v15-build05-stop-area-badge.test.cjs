// JI BUS V1.5 Build 05 — [동/읍/면] neighborhood badge on stop search results.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'app.js'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));

// ---------- Static contracts ----------
assert.equal(version.version,'V1.5');
assert.equal(version.label,'Build 05');
assert.equal(version.build,'20270102.1524');
assert.match(html,/· Build 05<\/small>/);
assert.match(html,/const current='20270102\.1524'/);
for(const icon of manifest.icons)assert.ok(icon.src.includes('?v=20270102.1524'),icon.src+' build cache key');
// Reuses the existing free BigDataCloud endpoint; no new key and no production alias regression.
assert.match(source,/api\.bigdatacloud\.net\/data\/reverse-geocode-client/);
assert.match(source,/localityLanguage:'ko'/);
assert.doesNotMatch(source,/siga0411/);
assert.match(source,/STOP_AREA_CACHE_KEY='ji-bus-stop-area-v1'/);
assert.match(source,/STOP_AREA_MAX_ENTRIES=300/);
assert.match(source,/STOP_AREA_MAX_GROUPS=12/);
assert.match(source,/STOP_AREA_CONCURRENCY=3/);
assert.match(source,/STOP_AREA_TIMEOUT_MS=4000/);
assert.match(source,/lat\.toFixed\(3\)\+','\+lon\.toFixed\(3\)/);
// Badge CSS: compact pill with the requested typography/spacing so 320px wraps cleanly.
const badgeRule=css.match(/\.stopAreaBadge\{([^}]*)\}/);
assert.ok(badgeRule,'stopAreaBadge rule must exist');
assert.match(badgeRule[1],/font-size:12px/);
assert.match(badgeRule[1],/font-weight:700/);
assert.match(badgeRule[1],/margin-right:6px/);
assert.match(badgeRule[1],/flex-shrink:0/);
assert.match(badgeRule[1],/white-space:nowrap/);
// Stop-search control renders immediately, then enriches with the stale-token guard.
const controlStart=source.indexOf('function stopSearchControl(container,onChoose){');
const controlEnd=source.indexOf('// Build 11: keep the physical travel order',controlStart);
assert.ok(controlStart>0&&controlEnd>controlStart);
const controlSource=source.slice(controlStart,controlEnd);
assert.match(controlSource,/const cached=readStopAreaCache\(key\)/);
assert.match(controlSource,/if\(cached\)prependStopAreaBadge\(b,cached\)/);
assert.match(controlSource,/entries\.push\(\{group:g,button:b,key\}\)/);
assert.match(controlSource,/enrichStopAreas\(entries,\(\)=>!cancelled&&token===serial\)\.catch\(\(\)=>\{\}\)/);
// The result button text/contract stays intact; badge is only prepended after render.
assert.match(controlSource,/el\('button',g\.name\+\(g\.stops\.length>1\?' · '\+g\.stops\.length\+'개 위치':''\)\)/);

// ---------- Runtime harness ----------
const stops={
 p1:{nodeid:'CJB271000352',nodenm:'푸르지오.우미린아파트',nodeno:'1975',gpslati:36.66932985,gpslong:127.46100541},
 p2:{nodeid:'CJB271000353',nodenm:'푸르지오.우미린아파트',nodeno:'1981',gpslati:36.66942000,gpslong:127.46110000},
 castle:{nodeid:'CJB283000029',nodenm:'푸르지오캐슬1.2단지',nodeno:'1664',gpslati:36.63280689,gpslong:127.46864006},
 sannam:{nodeid:'CJB283000109',nodenm:'산남푸르지오아파트',nodeno:'1715',gpslati:36.60907915,gpslong:127.46527383},
 kolon1:{nodeid:'CJB270000619',nodenm:'코오롱하늘채아파트',nodeno:'1151',gpslati:36.67065519,gpslong:127.38187001},
 kolon2:{nodeid:'CJB270000924',nodenm:'코오롱하늘채아파트',nodeno:'1894',gpslati:36.67056335,gpslong:127.38170736},
 fail500:{nodeid:'CJB900000001',nodenm:'실패정류장아파트',nodeno:'9001',gpslati:36.70000000,gpslong:127.40000000},
 failNet:{nodeid:'CJB900000002',nodenm:'실패오류정류장아파트',nodeno:'9002',gpslati:36.70100000,gpslong:127.40100000}
};
const multiStops=Array.from({length:15},(_,i)=>({
 nodeid:'MULTI'+String(i+1).padStart(2,'0'),
 nodenm:'여러곳아파트'+String(i+1).padStart(2,'0'),
 nodeno:String(7000+i),
 gpslati:Number((36.600+i*0.002).toFixed(6)),
 gpslong:127.50000000
}));
const multiKeys=multiStops.map(s=>s.gpslati.toFixed(3)+','+s.gpslong.toFixed(3));
const areaResponses={
 '36.669,127.461':{locality:'강서2동'},
 '36.633,127.469':{locality:'사창동'},
 '36.609,127.465':{locality:'산남동'},
 '36.671,127.382':{locality:'옥산면'},
 '36.700,127.400':{status:500},
 '36.701,127.401':{networkError:true}
};
function defaultStopResults(q){
 if(q.includes('푸르지오'))return [stops.p1,stops.p2,stops.castle,stops.sannam];
 if(q.includes('코오롱'))return [stops.kolon1,stops.kolon2];
 if(q.includes('실패'))return [stops.fail500,stops.failNet];
 if(q.includes('여러곳'))return multiStops;
 return []
}
function element(tag){
 const node={
  tag,id:'',hidden:true,disabled:false,focused:false,dataset:{},style:{},className:'',value:'',children:[],listeners:{},rawText:'',
  classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},toggle(){},contains(c){return this._s.has(c)}},
  append(...xs){this.children.push(...xs)},
  prepend(...xs){this.children.unshift(...xs)},
  replaceChildren(...xs){this.rawText='';this.children=xs},
  remove(){},after(){},before(){},
  setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  focus(){this.focused=true},
  addEventListener(name,fn){(this.listeners[name]=this.listeners[name]||[]).push(fn)},
  async fire(name,event={}){for(const fn of this.listeners[name]||[])await fn(event)},
  querySelector(selector){
   if(selector==='.stopAreaBadge')return this.children.find(c=>String(c.className).includes('stopAreaBadge'))||null;
   return null
  }
 };
 Object.defineProperty(node,'textContent',{
  get(){return this.children.map(c=>c.textContent).join('')+this.rawText},
  set(v){this.rawText=String(v);this.children=[]}
 });
 return node
}
let harnessCount=0;
function createHarness(options={}){
 const storage=options.storage||new Map();
 if(!storage.has('ji-bus-v1'))storage.set('ji-bus-v1',JSON.stringify({stops:{},favorites:[],routes:[],last:'',tripFavorites:[],tripMigrationV11:true}));
 const nodes=new Map();
 const get=id=>{if(!nodes.has(id)){const n=element(id);n.id=id;nodes.set(id,n)}return nodes.get(id)};
 const document={hidden:true,getElementById:get,createElement:element,addEventListener(){},
  querySelectorAll(selector){
   if(selector==='[data-tab]')return ['home','search','favorites','settings'].map(tab=>({dataset:{tab},classList:{toggle(){}}}));
   if(selector==='[data-search-mode]')return ['smart','manual'].map(searchMode=>({dataset:{searchMode},classList:{toggle(){}},setAttribute(){}}));
   return []
  }};
 const localStorage={getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,String(v))};
 const areaMap=options.areaMap||areaResponses;
 const deferKeys=options.deferKeys||new Set();
 const areaCalls=[],apiCalls=[],pendingAreas=[];
 let outstanding=0,maxOutstanding=0;
 async function fetch(url,opts){
  const target=url instanceof URL?url:new URL(String(url));
  if(target.hostname==='api.bigdatacloud.net'){
   const key=target.searchParams.get('latitude')+','+target.searchParams.get('longitude');
   areaCalls.push(key);
   if(deferKeys.has(key)){
    outstanding++;
    if(outstanding>maxOutstanding)maxOutstanding=outstanding;
    return new Promise((resolve,reject)=>{
     pendingAreas.push({key,resolve(response){outstanding--;resolve(response)},reject(error){outstanding--;reject(error)}})
    })
   }
   const spec=areaMap[key];
   if(!spec)return {ok:true,json:async()=>({city:'청주시',locality:''})};
   if(spec.networkError)throw new Error('네트워크 오류');
   if(spec.status)return {ok:false,status:spec.status,json:async()=>({})};
   return {ok:true,json:async()=>({city:spec.city||'청주시',locality:spec.locality||'',localityInfo:spec.localityInfo})}
  }
  const method=target.searchParams.get('method'),q=target.searchParams.get('nodeNm');
  apiCalls.push({method,q});
  let rows=[];
  if(method==='getSttnNoList')rows=(options.stopResults||defaultStopResults)(q);
  return {ok:true,json:async()=>({response:{header:{resultCode:'00'},body:{items:{item:rows},totalCount:rows.length}}})}
 }
 let timerId=0;const timers=[];
 const fakeSetTimeout=(fn,ms)=>{timers.push({id:++timerId,fn,ms,cleared:false});return timerId};
 const fakeClearTimeout=id=>{const t=timers.find(x=>x.id===id);if(t)t.cleared=true};
 const factory=new Function('document','localStorage','setInterval','fetch','navigator','prompt','alert','confirm',
  'URL','URLSearchParams','AbortController','setTimeout','clearTimeout',
  source+`;return {smartToControl,fromControl,toControl,smartState,otherTrip,
   getActive:()=>activeSearchProgress,getSeq:()=>searchProgressSequence,getErrors:()=>logErrors,
   stopAreaFromGeocode,stopAreaGridKey,stopGroupAreaKey,groupStops,samePhysicalStopPlace,regionNameFromGeocode,
   getAreaCache:()=>stopAreaCacheStore(),
   constants:{cacheKey:STOP_AREA_CACHE_KEY,maxEntries:STOP_AREA_MAX_ENTRIES,maxGroups:STOP_AREA_MAX_GROUPS,concurrency:STOP_AREA_CONCURRENCY,timeoutMs:STOP_AREA_TIMEOUT_MS}}`
 );
 const app=factory(document,localStorage,()=>1,fetch,{},()=>null,()=>{},()=>true,
  URL,URLSearchParams,AbortController,fakeSetTimeout,fakeClearTimeout);
 harnessCount++;
 return {id:harnessCount,app,get,storage,areaCalls,apiCalls,pendingAreas,timers,
  getMaxOutstanding:()=>maxOutstanding,
  resolveArea(p,locality){
   const index=pendingAreas.indexOf(p);
   if(index>=0)pendingAreas.splice(index,1);
   p.resolve({ok:true,json:async()=>({city:'청주시',locality:locality||''})})
  },
  stopCalls:()=>apiCalls.filter(c=>c.method==='getSttnNoList')}
}
const flush=async(n=8)=>{for(let i=0;i<n;i++)await new Promise(resolve=>setImmediate(resolve))};
const resultButtons=control=>control.results.children.filter(x=>x.tag==='button');

(async()=>{
 // ---------- 1. Korean 동/읍/면 extraction helper ----------
 const helperHarness=createHarness();
 await flush();
 const app=helperHarness.app;
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'강서2동'}),'강서2동');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'사창동'}),'사창동');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'산남동'}),'산남동');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'오창대읍'}),'오창읍');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'옥산면'}),'옥산면');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'봉명2·송정동'}),'봉명2·송정동');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'',localityInfo:{administrative:[
  {name:'충청북도',adminLevel:4},{name:'청주시',adminLevel:6},{name:'흥덕구',adminLevel:7},{name:'옥산면',adminLevel:8}]}}),'옥산면');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'',localityInfo:{administrative:[
  {name:'청주시',adminLevel:6},{name:'서원구',adminLevel:7}],informative:[{name:'산남동'}]}}),'산남동');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'흥덕구',localityInfo:{administrative:[
  {name:'청주시',adminLevel:6},{name:'흥덕구',adminLevel:7}]}}),'','only a 구 must not become a badge');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:''}),'');
 assert.equal(app.stopAreaFromGeocode({city:'청주시',locality:'오창대읍 외'}),'','unknown suffix is rejected');
 assert.equal(app.stopAreaFromGeocode(null),'');
 assert.equal(app.stopAreaFromGeocode('송절동'),'');
 // Existing weather region formatting stays intact.
 assert.equal(app.regionNameFromGeocode({city:'청주시',locality:'복대동'}),'청주시 복대동');
 assert.equal(app.regionNameFromGeocode({city:'청주시',locality:'오창대읍'}),'청주시 오창읍');
 assert.equal(app.constants.cacheKey,'ji-bus-stop-area-v1');
 assert.equal(app.constants.maxEntries,300);
 assert.equal(app.constants.maxGroups,12);
 assert.equal(app.constants.concurrency,3);
 assert.equal(app.constants.timeoutMs,4000);

 // ---------- 2. Grid key (lat.toFixed(3),lon.toFixed(3)) and invalid coords ----------
 assert.equal(app.stopAreaGridKey({lat:36.66932985,lon:127.46100541}),'36.669,127.461');
 assert.equal(app.stopAreaGridKey({lat:36.66942000,lon:127.46110000}),'36.669,127.461','same ~100m cell shares one lookup');
 assert.equal(app.stopAreaGridKey({lat:36.67008259,lon:127.46000316}),'36.670,127.460');
 assert.equal(app.stopAreaGridKey({lat:0,lon:0}),'');
 assert.equal(app.stopAreaGridKey({lat:36.669,lon:0}),'');
 assert.equal(app.stopAreaGridKey({lat:NaN,lon:127.461}),'');
 assert.equal(app.stopAreaGridKey({lat:36.669,lon:undefined}),'');
 assert.equal(app.stopAreaGridKey({lat:91,lon:127.461}),'');
 assert.equal(app.stopAreaGridKey(null),'');
 assert.equal(app.stopGroupAreaKey({stops:[{lat:0,lon:0},{lat:36.669,lon:127.461}]}),'36.669,127.461','skips invalid first stop');
 assert.equal(app.stopGroupAreaKey({stops:[]}),'');

 // ---------- 3. groupStops / samePhysicalStopPlace safety (consistent with existing logic) ----------
 const grouped=app.groupStops([
  {id:'1',name:'푸르지오.우미린아파트',lat:36.6693,lon:127.4610},
  {id:'2',name:'푸르지오.우미린아파트',lat:36.6694,lon:127.4611},
  {id:'3',name:'다른아파트',lat:36.6693,lon:127.4610},
  {id:'4',name:'먼곳아파트',lat:36.6328,lon:127.4686},
  {id:'5',name:'먼곳아파트',lat:36.6090,lon:127.4652}
 ]);
 assert.equal(grouped.length,3,'groups are keyed by name; different neighborhoods stay as separate groups');
 assert.equal(grouped.find(g=>g.name==='푸르지오.우미린아파트').stops.length,2);
 assert.equal(grouped.find(g=>g.name==='먼곳아파트').stops.length,2,'same name far apart is not hidden or merged away');
 assert.equal(app.samePhysicalStopPlace({id:'1',name:'푸르지오.우미린아파트',lat:36.6693,lon:127.4610},{id:'2',name:'푸르지오.우미린아파트',lat:36.6694,lon:127.4611}),true);
 assert.equal(app.samePhysicalStopPlace({id:'4',name:'먼곳아파트',lat:36.6328,lon:127.4686},{id:'5',name:'먼곳아파트',lat:36.6090,lon:127.4652}),false,'120m distance rule still separates same-name places');
 assert.equal(app.samePhysicalStopPlace({id:'1',name:'푸르지오.우미린아파트',lat:36.6693,lon:127.4610},{id:'3',name:'다른아파트',lat:36.6693,lon:127.4610}),false);

 // ---------- 4. Immediate render + async badge enrichment + localStorage grid cache ----------
 const deferKeys=new Set(['36.669,127.461','36.633,127.469','36.609,127.465']);
 const h1=createHarness({deferKeys});
 await flush();h1.apiCalls.length=0;h1.areaCalls.length=0;h1.timers.length=0;
 const control=h1.app.smartToControl;
 control.input.value='푸르지오';
 await control.button.fire('click');
 // Results are already on screen and the progress popup has closed while area lookups are still pending.
 assert.equal(h1.app.getActive(),null,'search progress ends before neighborhood lookups finish');
 let buttons=resultButtons(control);
 assert.equal(buttons.length,3,'three name groups rendered immediately');
 assert.equal(buttons[0].textContent,'푸르지오.우미린아파트 · 2개 위치');
 assert.equal(buttons[1].textContent,'푸르지오캐슬1.2단지');
 assert.equal(buttons[2].textContent,'산남푸르지오아파트');
 assert.equal(buttons[0].children.length,0,'no badge before the lookup resolves');
 assert.deepEqual([...h1.areaCalls].sort(),['36.609,127.465','36.633,127.469','36.669,127.461'],'grid keys in request');
 assert.equal(h1.pendingAreas.length,3,'three lookups started with concurrency 3');
 assert.equal(h1.storage.has('ji-bus-stop-area-v1'),false,'nothing cached before resolution');
 // Resolve the three pending reverse-geocode responses.
 for(const p of [...h1.pendingAreas])h1.resolveArea(p,areaResponses[p.key].locality);
 await flush();
 buttons=resultButtons(control);
 assert.equal(buttons[0].children[0].className,'stopAreaBadge');
 assert.equal(buttons[0].children[0].textContent,'[강서2동]');
 assert.equal(buttons[0].textContent,'[강서2동]푸르지오.우미린아파트 · 2개 위치');
 assert.equal(buttons[0].classList.contains('hasStopAreaBadge'),true);
 assert.equal(buttons[1].textContent,'[사창동]푸르지오캐슬1.2단지');
 assert.equal(buttons[2].textContent,'[산남동]산남푸르지오아파트');
 assert.equal(buttons[0].children.filter(x=>String(x.className).includes('stopAreaBadge')).length,1,'single badge only');
 const cached1=JSON.parse(h1.storage.get('ji-bus-stop-area-v1'));
 assert.deepEqual(cached1,{'36.669,127.461':'강서2동','36.633,127.469':'사창동','36.609,127.465':'산남동'});
 assert.equal(h1.timers.filter(t=>t.ms===4000&&!t.cleared).length,0,'lookup timeouts cleared');
 // Existing click handler still works after the badge is prepended.
 buttons[0].onclick();
 assert.equal(h1.app.smartState.to.id,stops.p1.nodeid);
 assert.equal(control.input.value,'푸르지오.우미린아파트');
 assert.equal(control.results.children.length,0);

 // ---------- 5. Cache hit: synchronous first paint with zero area network calls ----------
 const h2=createHarness({storage:h1.storage});
 await flush();h2.areaCalls.length=0;h2.apiCalls.length=0;
 const control2=h2.app.smartToControl;
 control2.input.value='푸르지오';
 await control2.button.fire('click');
 const cachedButtons=resultButtons(control2);
 assert.equal(cachedButtons.length,3);
 assert.equal(cachedButtons[0].textContent,'[강서2동]푸르지오.우미린아파트 · 2개 위치','badge shown synchronously from localStorage on first paint');
 assert.equal(cachedButtons[1].textContent,'[사창동]푸르지오캐슬1.2단지');
 assert.equal(cachedButtons[2].textContent,'[산남동]산남푸르지오아파트');
 await flush();
 assert.equal(h2.areaCalls.length,0,'0 network calls when all grid keys are cached');
 assert.equal(h2.stopCalls().length,1,'stop search API still called once');

 // ---------- 6. Stale token guard: invalidating the search must not badge an old button ----------
 const h3=createHarness({deferKeys:new Set(['36.671,127.382'])});
 await flush();h3.areaCalls.length=0;
 const control3=h3.app.smartToControl;
 control3.input.value='코오롱';
 await control3.button.fire('click');
 const staleButtons=resultButtons(control3);
 assert.equal(staleButtons.length,1);
 assert.equal(staleButtons[0].textContent,'코오롱하늘채아파트 · 2개 위치');
 assert.equal(h3.pendingAreas.length,1);
 // Typing invalidates the current token and clears the dropdown while the lookup is still pending.
 control3.input.value='코오';
 await control3.input.fire('input');
 assert.equal(control3.results.children.length,0);
 h3.resolveArea(h3.pendingAreas[0],'옥산면');
 await flush();
 assert.equal(control3.results.children.length,0,'stale search must not repopulate results');
 assert.equal(staleButtons[0].children.length,0,'stale button must not receive a badge');
 assert.equal(staleButtons[0].classList.contains('hasStopAreaBadge'),false);
 // The lookup itself was valid and may be cached, but no stale DOM was touched.
 assert.equal(JSON.parse(h3.storage.get('ji-bus-stop-area-v1'))['36.671,127.382'],'옥산면');

 // ---------- 7. Graceful fallback on HTTP error / network failure ----------
 const h4=createHarness();
 await flush();h4.areaCalls.length=0;
 const errorsBefore=h4.app.getErrors().length;
 const control4=h4.app.fromControl;
 control4.input.value='실패';
 await control4.button.fire('click');
 await flush();
 const fallbackButtons=resultButtons(control4);
 assert.equal(fallbackButtons.length,2);
 assert.deepEqual(fallbackButtons.map(b=>b.textContent).sort(),['실패오류정류장아파트','실패정류장아파트'],'HTTP 500 and network rejection keep the clean stop names');
 for(const b of fallbackButtons){
  assert.equal(b.children.length,0,'no badge on failure');
  assert.equal(b.classList.contains('hasStopAreaBadge'),false)
 }
 assert.equal(control4.results.children[0],fallbackButtons[0],'no error line added to the result list');
 assert.equal(h4.app.getErrors().length,errorsBefore,'area failures are silent and do not record error spam');
 assert.equal(h4.storage.has('ji-bus-stop-area-v1'),false,'failures are not cached');
 await flush();
 assert.equal(h4.pendingAreas.length,0,'failed area lookup completes cleanly');

 // ---------- 8. Top 12 groups cap + concurrency 3 ----------
 const multiDefers=new Set(multiKeys);
 const h5=createHarness({deferKeys:multiDefers});
 await flush();h5.areaCalls.length=0;
 const control5=h5.app.toControl;
 control5.input.value='여러곳';
 await control5.button.fire('click');
 const multiButtons=resultButtons(control5);
 assert.equal(multiButtons.length,15);
 assert.equal(h5.areaCalls.length,3,'only 3 area lookups in flight');
 assert.equal(h5.getMaxOutstanding(),3);
 let rounds=0;
 while(h5.pendingAreas.length&&rounds<30){
  const p=h5.pendingAreas[0];
  h5.resolveArea(p,'테스트동');
  await flush();
  rounds++
 }
 assert.ok(h5.getMaxOutstanding()<=3,'concurrency never exceeds 3');
 assert.equal(h5.areaCalls.length,12,'only the top 12 groups are looked up');
 assert.equal(multiButtons.slice(0,12).every(b=>b.children[0]?.textContent==='[테스트동]'),true);
 assert.equal(multiButtons.slice(12).every(b=>b.children.length===0),true,'groups after the top 12 keep the clean name');
 const multiCache=JSON.parse(h5.storage.get('ji-bus-stop-area-v1'));
 assert.equal(Object.keys(multiCache).length,12,'cache stores only resolved entries');

 // ---------- 9. Cache bound (max ~300 entries, oldest evicted) ----------
 const manyCache={};
 for(let i=0;i<300;i++)manyCache['36.'+String(i).padStart(3,'0')+',127.500']='테스트동';
 // A new grid key pushes the cache over the bound; the oldest entry is evicted.
 const newStop={nodeid:'NEW1',nodenm:'새아파트',nodeno:'9500',gpslati:37.12300000,gpslong:128.45600000};
 const h7=createHarness({
  storage:new Map([['ji-bus-stop-area-v1',JSON.stringify(manyCache)]]),
  areaMap:{'37.123,128.456':{locality:'새동'}},
  stopResults:q=>q.includes('새아파트')?[newStop]:[]
 });
 await flush();h7.areaCalls.length=0;
 const control7=h7.app.smartToControl;
 control7.input.value='새아파트';
 await control7.button.fire('click');
 await flush();
 const b7=resultButtons(control7);
 assert.equal(b7[0].textContent,'[새동]새아파트');
 const bounded=JSON.parse(h7.storage.get('ji-bus-stop-area-v1'));
 assert.equal(Object.keys(bounded).length,300,'cache trimmed to 300 entries');
 assert.equal(bounded['37.123,128.456'],'새동');
 assert.equal(Object.keys(bounded).includes('36.000,127.500'),false,'oldest entry evicted');

 console.log('JI BUS V1.5 Build 05 stop-area badge, grid cache, stale guard, fallback and grouping PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
