// JI BUS V1.5 Build 01 — stabilization, modular CSS and hashed PIN-gated diagnostics.
'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const load=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=load('index.html'),app=load('app.js'),diag=load('diagnostics.js'),readme=load('README.md');
const css=load('styles.css'),ui=load('ui-stabilization.css'),v=JSON.parse(load('version.json'));
assert.equal(v.build,'20261123.1500');
assert.equal(v.label,'Build 01');
assert.match(html,/href="styles\.css\?v=20261123\.1500"/);
assert.match(html,/href="ui-stabilization\.css\?v=20261123\.1500"/);
assert.match(html,/src="diagnostics\.js\?v=20261123\.1500"/);
assert.doesNotMatch(html,/<style>/);
assert.match(css,/:root\{color-scheme:light/);
assert.match(ui,/.smartCompactHead/);
assert.match(html,/id="weatherRegion"/);
assert.match(html,/bigdatacloud\.com/);
assert.match(html,/id="developerOpen"/);
assert.match(html,/id="developerPin" type="password"/);
assert.match(html,/id="developerHistory"/);
assert.doesNotMatch(html,/버스 이용 안내/);
assert.doesNotMatch(html,/목적지를 선택하고 현재 위치를 기준으로 이용할 버스를 추천받습니다/);
assert.doesNotMatch(html,/<h2>버스 검색<\/h2>/);
assert.match(app,/function switchTab\(next\)\{\s*if\(activeSearchProgress\)cancelSearchProgress\(\)/);
assert.match(app,/if\(activeSearchProgress&&previous!==mode\)cancelSearchProgress\(\)/);
assert.doesNotMatch(app,/if\(validStop\(cfg\.lastTrip\?\.from\)&&validStop\(cfg\.lastTrip\?\.to\)\)/);
assert.match(app,/const candidates=\[\];let chosen=null,attempted=0/);
assert.match(app,/shortlist\.sort\(\(a,b\)=>\{/);
assert.match(app,/chosen=shortlist\[0\]\.route/);
assert.match(app,/compactSmartCard/);
assert.match(app,/smartDetails/);
assert.match(app,/markFirstResult\(\)/);
// The developer PIN must never be stored as plaintext and is verified by SHA-256 digest.
assert.match(diag,/PIN_SHA256='[0-9a-f]{64}'/);
assert.match(diag,/crypto\.subtle\.digest\('SHA-256',new TextEncoder\(\)\.encode\(/);
assert.match(diag,/sha256Fallback/);
assert.match(readme,/SHA-256/);
assert.doesNotMatch(diag,/input\.value==='\d+'/);
assert.doesNotMatch(diag,/localStorage|sessionStorage|fetch\(/);
const sha256=value=>crypto.createHash('sha256').update(value,'utf8').digest('hex');
const stored=diag.match(/PIN_SHA256='([0-9a-f]{64})'/);
let validPin=null;
for(let i=0;i<=9999;i++){const pin=String(i).padStart(4,'0');if(sha256(pin)===stored[1]){validPin=pin;break}}
assert.ok(validPin,'stored digest must match a 4-digit PIN');
// The PIN text itself must not appear in any shipped page, readme or doc.
assert.ok(!diag.includes(validPin),'diagnostics.js must not contain the PIN');
assert.ok(!readme.includes(validPin),'README.md must not contain the PIN');
assert.ok(!app.includes(validPin)&&!html.includes(validPin),'app files must not contain the PIN');
for(const name of fs.readdirSync(path.join(__dirname,'..','docs')))
 assert.ok(!load(path.join('docs',name)).includes(validPin),name+' must not reveal the PIN');
assert.ok(!load('DEVELOPMENT.md').includes(validPin),'DEVELOPMENT.md must not contain the PIN');
new Function(app);new Function(diag);
const elements=new Map();
function node(id){
 if(!elements.has(id)){
  elements.set(id,{id,hidden:true,value:'',textContent:'',handlers:{},children:[],
   addEventListener(event,cb){this.handlers[event]=cb},focus(){this.focused=true},
   replaceChildren(...children){this.children=children},append(child){this.children.push(child)}});
 }
 return elements.get(id)
}
const document={getElementById:node,createElement:()=>({
 textContent:'',append(){},replaceChildren(){}
})};
const window={};
new Function('document','window',diag)(document,window);
assert.equal(typeof window.JIBusDiagnostics.start,'function');
const wait=()=>new Promise(resolve=>setTimeout(resolve,20));
(async()=>{
 node('developerOpen').handlers.click();
 assert.equal(node('developerGate').hidden,false);
 assert.equal(node('developerPanel').hidden,true);
 node('developerPin').value='1111';
 node('developerUnlock').handlers.click();
 await wait();
 assert.equal(node('developerGate').hidden,false);
 assert.equal(node('developerPanel').hidden,true);
 assert.equal(node('developerPin').value,'');
 assert.match(node('developerGateStatus').textContent,/올바르지/);
 node('developerPin').value=validPin;
 node('developerUnlock').handlers.click();
 await wait();
 assert.equal(node('developerGate').hidden,true);
 assert.equal(node('developerPanel').hidden,false);
 assert.equal(node('developerPin').value,'');
 assert.equal(node('developerGateStatus').textContent,'');
 const d=window.JIBusDiagnostics;
 d.start('직행 검색');d.recordApi('route','test');d.recordApi('arrival','test');
 d.setCandidates(6,3);d.markFirstResult();d.finish();
 assert.equal(node('developerApiTotal').textContent,'2');
 assert.equal(node('developerApiCount').textContent,'2회');
 assert.equal(node('developerCandidateCount').textContent,'6개 중 3개');
 assert.equal(node('developerHistory').children.length,1);
 node('developerClose').handlers.click();
 assert.equal(node('developerPanel').hidden,true);
 // Pure-JS SHA-256 fallback when crypto.subtle is unavailable (e.g. http:// LAN test).
 Object.defineProperty(globalThis,'crypto',{value:undefined,configurable:true});
 node('developerOpen').handlers.click();
 assert.equal(node('developerGate').hidden,false);
 node('developerPin').value='1111';
 node('developerUnlock').handlers.click();
 await wait();
 assert.equal(node('developerGate').hidden,false);
 assert.equal(node('developerPanel').hidden,true);
 assert.match(node('developerGateStatus').textContent,/올바르지/);
 node('developerPin').value=validPin;
 node('developerUnlock').handlers.click();
 await wait();
 assert.equal(node('developerGate').hidden,true);
 assert.equal(node('developerPanel').hidden,false);
 assert.equal(node('developerPin').value,'');
 console.log('JI BUS V1.5 Build 01 stabilization and developer diagnostics PASS');
})().catch(error=>{console.error(error);process.exit(1)});
