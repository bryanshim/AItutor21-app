import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import {startIsolatedOffice} from './test-isolation.mjs';
import {validateRequest} from './jev-client.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));const checks=[];const ok=n=>checks.push(n);
const seen=[];const fake=http.createServer((q,r)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{seen.push({url:q.url,auth:q.headers.authorization,body:b});if(q.headers.authorization==='Bearer badbadbadbadbadbadbad'){r.writeHead(401,{'content-type':'application/json'});r.end(JSON.stringify({message:'invalid key'}));return;}r.writeHead(200,{'content-type':'application/json'});r.end(JSON.stringify({model:'jev-1.13.0',answers:{leftover:{type:'noul',noul:0.02},humor:{type:'score',score:1.4,confidence:0.6,legend:{0:'a',1:'b',2:'c'},probabilities:{0:0.1,1:0.5,2:0.4}}},usage:{input_tokens:50,output_tokens:9}}));});});
await new Promise(r=>fake.listen(0,'127.0.0.1',r));const fport=fake.address().port;
const box=await startIsolatedOffice(root,{OFFICE_JEV_BASE:'http://127.0.0.1:'+fport+'/v1/systemone',TYPESAFE_API_KEY:''});
try{
 const post=async(p,body,origin=box.base)=>{const r=await fetch(box.base+p,{method:'POST',headers:{'Content-Type':'application/json',...(origin?{Origin:origin}:{})},body:JSON.stringify(body)});let j=null;try{j=await r.json();}catch{}return{status:r.status,body:j};};
 const good={state:'테스트 글',questions:{leftover:{type:'noul',instructions:'The text has leftover AI phrasing'},humor:{type:'score',instructions:'How funny',criteria:['not','mild','very']}}};
 let r=await fetch(box.base+'/api/jev/status');let s=await r.json();assert.equal(s.configured,false);ok('status says not configured before a key is saved');
 r=await post('/api/jev/ask',good);assert.equal(r.status,409);assert.equal(seen.length,0);ok('asking without a key is refused and nothing is sent upstream');
 r=await post('/api/jev/key',{key:'short'});assert.equal(r.status,400);ok('a malformed key is rejected');
 r=await post('/api/jev/key',{key:'goodgoodgoodgoodgood1234'},'http://evil.example');assert.equal(r.status,403);ok('key can only be saved from the same origin');
 r=await post('/api/jev/key',{key:'goodgoodgoodgoodgood1234'});assert.equal(r.status,200);assert.equal(r.body.configured,true);assert(!JSON.stringify(r.body).includes('goodgood'));ok('saving a key reports configured but never echoes the key');
 const kf=await fs.readFile(path.join(box.root,'jev-api-key.txt'),'utf8');assert(kf.includes('goodgoodgoodgoodgood1234'));ok('key is stored in the data root file only');
 r=await post('/api/jev/ask',good);assert.equal(r.status,200);assert.equal(r.body.answers.leftover.noul,0.02);assert(!JSON.stringify(r.body).includes('goodgood'));assert.equal(seen.length,1);assert.equal(seen[0].auth,'Bearer goodgoodgoodgoodgood1234');const sent=JSON.parse(seen[0].body);assert.equal(sent.model,'jev-latest');assert.equal(Object.keys(sent).sort().join(),'model,questions,state');ok('a valid request is relayed with the bearer key and a fixed model, and the key is not returned');
 for(const bad of [{state:'',questions:good.questions},{state:'x',questions:{}},{state:'x',questions:{Bad:{type:'noul',instructions:'q'}}},{state:'x',questions:{a:{type:'score',instructions:'q',criteria:['only one']}}},{state:'x',questions:{a:{type:'weird',instructions:'q'}}},{state:'x'.repeat(6001),questions:good.questions}]){assert(validateRequest(bad).length>0);}
 r=await post('/api/jev/ask',{state:'x',questions:{a:{type:'weird',instructions:'q'}}});assert.equal(r.status,400);assert.equal(seen.length,1);ok('invalid questions are rejected before anything is sent');
 await post('/api/jev/key',{key:'badbadbadbadbadbadbad'});r=await post('/api/jev/ask',good);assert.equal(r.status,401);assert(!JSON.stringify(r.body).includes('badbad'));ok('a rejected key gives a clear error without leaking the key');
 r=await post('/api/jev/key',{clear:true});assert.equal(r.body.configured,false);await assert.rejects(fs.stat(path.join(box.root,'jev-api-key.txt')));ok('clearing removes the key file');
}finally{await box.close();fake.close();}
console.log(JSON.stringify({passed:checks.length,checks},null,1));
