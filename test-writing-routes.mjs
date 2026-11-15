import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {startIsolatedOffice} from './test-isolation.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
// 1x1 PNG
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const box=await startIsolatedOffice(root),checks=[];
const ok=n=>checks.push({name:n,status:'passed'});
try{
 const post=async(p,body,origin=box.base)=>{const r=await fetch(box.base+p,{method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},body:JSON.stringify(body)});let j=null;try{j=await r.json();}catch{}return{status:r.status,body:j};};
 let r=await post('/api/generated-image',{mime:'image/png',dataBase64:png.toString('base64')});assert.equal(r.status,201);assert(/^[a-f0-9-]{36}\.png$/.test(r.body.id));ok('valid png is stored with a random name');
 const got=await fetch(box.base+'/generated/'+r.body.id);assert.equal(got.status,200);assert.equal(got.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await got.arrayBuffer()),png);ok('stored image is served back byte for byte');
 r=await post('/api/generated-image',{mime:'image/png',dataBase64:Buffer.from('not an image').toString('base64')});assert.equal(r.status,400);ok('wrong magic bytes rejected');
 r=await post('/api/generated-image',{mime:'text/html',dataBase64:png.toString('base64')});assert.equal(r.status,400);ok('non-image mime rejected');
 r=await post('/api/generated-image',{mime:'image/png',dataBase64:Buffer.concat([png,Buffer.alloc(5*1024*1024)]).toString('base64')});assert.equal(r.status,400);ok('over 5MB rejected');
 r=await post('/api/generated-image',{mime:'image/png',dataBase64:png.toString('base64')},'https://example.com');assert.equal(r.status,403);ok('cross-origin upload rejected');
 // fetch collapses '/generated/../x' into '/x' (a different, legitimate route), so test encoded forms that stay inside the /generated segment
for(const bad of ['/generated/..%2fstate.json','/generated/%2e%2e%2fstate.json','/generated/..%5cstate.json','/generated/aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.png']){const g=await fetch(box.base+bad);assert.notEqual(g.status,200);}ok('traversal and unknown names not served');
 r=await post('/api/inbox',{text:'[게시 승인]\n{"v":1}'});assert.equal(r.status,201);const list=await (await fetch(box.base+'/api/inbox')).json();assert(list.items.some(x=>x.text.startsWith('[게시 승인]')&&x.status==='pending'));ok('approval request stored as pending');
}finally{await box.close();}
const report={at:new Date().toISOString(),passed:checks.length,checks,scope:'isolated data root and temporary port. No real posting.',productionUnchanged:true};
await fs.writeFile(path.join(root,'writing-routes-test-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
