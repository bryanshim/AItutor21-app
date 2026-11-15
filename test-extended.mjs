import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {startIsolatedOffice} from './test-isolation.mjs';
const sourceRoot=path.dirname(fileURLToPath(import.meta.url));
const testRun=await startIsolatedOffice(sourceRoot);
const {root,base}=testRun;
const checks=[],created=[];
async function check(name,f){await f();checks.push({name,status:'passed'});}
async function post(url,body,origin=base){return fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});}
const stateBefore=await fs.readFile(path.join(root,'state.json'),'utf8');
try{
await check('existing meeting source is private locally',async()=>{const j=await fetch(base+'/api/meetings').then(r=>r.json());assert(j.items.some(x=>x.id==='d87b4c20-8985-4b09-a03a-bcf2c8e12114'&&x.rawText));});
let seed;await check('attached screenshot analysis real API',async()=>{const j=await fetch(base+'/api/attachments').then(r=>r.json());seed=j.items.find(x=>x.id==='b4b8b151-3d2a-4e90-a3e5-8c6fa3cf1114');assert.equal(seed.analysis.metrics[0].value,43681);const r=await fetch(base+seed.assetUrl);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image/);});
let m;await check('new meeting is preliminary, not fake AI review',async()=>{const r=await post('/api/meetings',{title:'__INTEGRATION_TEST__',text:'[테스트위원] [오후 2:00] 쉬운 주제 하나로 50세 이상 교육을 검토해요.\n[테스트위원] [오후 2:01] 37000 이네요'});assert.equal(r.status,201);m=await r.json();created.push({type:'meeting',id:m.id,inboxId:m.inboxId});assert(m.inboxId&&m.inboxId!==m.id);assert.equal(m.summary.summarizer,'rule-based-not-llm');assert.equal(m.summary.questions.length,3);});
await check('decision stored, never publishing approval',async()=>{const r=await post('/api/meetings/'+m.id+'/decisions',{decisions:[{questionId:'revenue',choice:'기관·단체 출강 우선',note:'TEST ONLY, not real board decision'}]});assert.equal(r.status,200);const rec=JSON.parse(await fs.readFile(path.join(root,'meetings',m.id+'.json'),'utf8'));assert.equal(rec.decisions.publishingApproved,false);assert.equal(rec.decisions.strategyMutated,false);});
await check('unknown board choice rejected',async()=>assert.equal((await post('/api/meetings/'+m.id+'/decisions',{decisions:[{questionId:'revenue',choice:'invented'}]})).status,400));
await check('real image upload persists pending, not fake OCR',async()=>{const imagePath=path.join(root,'uploads',seed.assetUrl.split('/').at(-1));const b=await fs.readFile(imagePath);const r=await post('/api/attachments',{name:'__INTEGRATION_TEST__.png',mime:seed.mime,dataBase64:b.toString('base64'),kind:'performance-screenshot'});assert.equal(r.status,201);const j=await r.json();created.push({type:'attachment',id:j.id,inboxId:j.inboxId});assert(j.inboxId&&j.inboxId!==j.id);const rec=JSON.parse(await fs.readFile(path.join(root,'attachments',j.id+'.json'),'utf8'));assert.equal(rec.status,'pending');assert.equal(rec.analysis,null);});
await check('cross-origin meeting writes blocked',async()=>assert.equal((await post('/api/meetings',{text:'test',title:'test'},'https://example.com')).status,403));
await check('original private text path not served',async()=>assert.equal((await fetch(base+'/private/board-source-20261114.txt')).status,404));
await check('7 reference records available',async()=>{const j=await fetch(base+'/api/references').then(r=>r.json());assert.equal(j.items.length,7);});
await check('state unchanged by test decisions',async()=>assert.equal(await fs.readFile(path.join(root,'state.json'),'utf8'),stateBefore));
const result={at:new Date().toISOString(),passed:checks.length,scope:'로컬 HTTP 회의·첨부·선택저장 시험. OCR·무인게시·결제 시험 아님.',checks};result.isolated=true;await fs.writeFile(path.join(sourceRoot,'extended-test-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{try{for(const c of created){const files=[path.join(root,c.type==='meeting'?'meetings':'attachments',c.id+'.json'),path.join(root,'inbox',(c.inboxId||c.id)+'.json')];if(c.type==='attachment')for(const e of ['png','jpg','webp'])files.push(path.join(root,'uploads',c.id+'.'+e));for(const f of files)await fs.unlink(f).catch(()=>{});}}finally{await testRun.close();}}
