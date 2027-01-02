// JI BUS V1.5 Build 04 — clean production API alias and build-key contract.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const load=f=>fs.readFileSync(path.join(root,f),'utf8');
const app=load('app.js'), html=load('index.html');
const version=JSON.parse(load('version.json'));
const manifest=JSON.parse(load('manifest.json'));
assert.equal(version.version,'V1.5');
assert.equal(version.label,'Build 04');
assert.equal(version.build,'20270102.1520');
// The app talks to the verified Vercel Production alias only.
const base=app.match(/const BUS_API_BASE='([^']+)';/);
assert.ok(base,'BUS_API_BASE must be declared');
assert.equal(base[1],'https://ji-bus-api.vercel.app');
assert.doesNotMatch(app,/siga0411/);
assert.doesNotMatch(html,/siga0411/);
assert.match(app,/new URL\(BUS_API_BASE\+'\/api\/bus'\)/);
assert.match(app,/new URL\(BUS_API_BASE\+'\/api\/temperature'\)/);
// No active test keeps pointing at the old per-deployment host.
for(const name of fs.readdirSync(path.join(root,'tests')).filter(n=>n.endsWith('.test.cjs')&&n!=='v15-build04-api-alias.test.cjs')){
 const src=load(path.join('tests',name));
 assert.doesNotMatch(src,/ji-bus-api-siga0411-6093/,name+' still references the old API host');
}
// Build key stays consistent across version.json, boot loader, assets and manifest.
assert.equal(version.build,html.match(/const current='([^']+)'/)[1]);
assert.match(html,/· Build 04<\/small>/);
for(const ref of ['styles.css','ui-stabilization.css','diagnostics.js','manifest.json','favicon-32.png','favicon-16.png','icon-192.png','icon-180.png'])
 assert.ok(html.includes(ref+'?v='+version.build),ref+' must carry the build cache key');
for(const icon of manifest.icons)
 assert.ok(icon.src.includes('?v='+version.build),icon.src+' must carry the build cache key');
console.log('V1.5 Build 04 clean API alias and build-key contract PASS');
