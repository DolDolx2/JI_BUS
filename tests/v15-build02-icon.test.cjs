// V1.5 Build 04 — app icon v3, web manifest and build cache-key contract.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const load=name=>fs.readFileSync(path.join(root,name),'utf8');
const version=JSON.parse(load('version.json'));
const html=load('index.html');
const manifest=JSON.parse(load('manifest.json'));
assert.equal(version.version,'V1.5');
assert.equal(version.build,'20270102.1520');
assert.equal(version.label,'Build 04');
assert.match(html,/V1\.5 <span class="brandDescriptor">· 청주 실시간 버스 <\/span>· Build 04/);
assert.match(html,/const current='20270102\.1520'/);
// Every head asset and icon link uses the same build key to bust caches.
for(const ref of ['styles.css','ui-stabilization.css','diagnostics.js','manifest.json','favicon-32.png','favicon-16.png','icon-192.png','icon-180.png'])
 assert.ok(html.includes(ref+'?v='+version.build),ref+' must carry the build cache key');
assert.match(html,/<link rel="manifest" href="manifest\.json\?v=20270102\.1520">/);
assert.match(html,/<link rel="apple-touch-icon" sizes="180x180" href="icon-180\.png\?v=20270102\.1520">/);
assert.match(html,/<meta name="apple-mobile-web-app-title" content="JI BUS">/);
assert.equal(version.build,html.match(/const current='([^']+)'/)[1]);
// PNG header helper: signature + IHDR dimensions and colour type.
function pngInfo(rel){
 const buf=fs.readFileSync(path.join(root,rel));
 assert.deepEqual([...buf.subarray(0,8)],[137,80,78,71,13,10,26,10],rel+' is not a PNG');
 const width=buf.readUInt32BE(16),height=buf.readUInt32BE(20),colorType=buf[25];
 return {width,height,colorType,buf};
}
// Icon files referenced directly by index.html exist at the declared size.
for(const [rel,size] of [['favicon-32.png',32],['favicon-16.png',16],['icon-192.png',192],['icon-180.png',180]]){
 const info=pngInfo(rel);
 assert.equal(info.width,size,rel);assert.equal(info.height,size,rel);
}
// Manifest metadata and icons.
assert.match(manifest.name,/JI BUS/);
assert.equal(manifest.short_name,'JI BUS');
assert.equal(manifest.start_url,'./index.html');
assert.equal(manifest.scope,'./');
assert.equal(manifest.display,'standalone');
assert.equal(manifest.theme_color,'#EDF4F9');
assert.equal(manifest.background_color,'#0F172A');
assert.ok(manifest.icons.some(i=>i.sizes==='192x192'&&i.purpose==='any'));
assert.ok(manifest.icons.some(i=>i.sizes==='512x512'&&i.purpose==='any'));
const maskable=manifest.icons.find(i=>i.purpose==='maskable');
assert.ok(maskable&&maskable.sizes==='512x512'&&maskable.type==='image/png');
for(const icon of manifest.icons){
 const [rel,query]=icon.src.replace(/^\.\//,'').split('?');
 assert.equal(query,'v='+version.build,icon.src);
 const [w,h]=icon.sizes.split('x').map(Number);
 const info=pngInfo(rel);
 assert.equal(info.width,w,rel);assert.equal(info.height,h,rel);
 assert.equal(info.colorType,2,rel+' must be opaque RGB (no alpha) so maskable icons clip cleanly');
}
// The maskable icon keeps safe padding around the artwork and is not a plain copy of icon-512.
assert.ok(!pngInfo('icon-512.png').buf.equals(pngInfo('icon-maskable-512.png').buf));
console.log('V1.5 Build 04 app icon, manifest and cache-key contract PASS');
