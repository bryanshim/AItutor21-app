import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startIsolatedOffice} from './test-isolation.mjs';
const sourceRoot=path.dirname(fileURLToPath(import.meta.url));
const testRun=await startIsolatedOffice(sourceRoot);
const {root,base}=testRun;
const checks=[];const test=async(name,fn)=>{await fn();checks.push({name,status:'passed'});};
try{
await test('health',async()=>assert.equal((await fetch(base+'/api/health').then(r=>r.json())).ok,true));
let state;await test('20-role state',async()=>{state=await fetch(base+'/api/state').then(r=>r.json());assert.equal(state.agents.length,20);assert(Number.isInteger(state.snapshots.at(-1).metrics.views));assert(state.snapshots.at(-1).metrics.views>=0);assert.equal(state.strategy.checkoutUrl,null);});
await test('graph integrity',async()=>{for(const graph of [state.knowledgeGraph,state.contextGraph]){const ids=new Set(graph.nodes.map(n=>n.id));assert.equal(ids.size,graph.nodes.length);for(const e of graph.edges){assert(ids.has(e.from));assert(ids.has(e.to));}}});
await test('cross-origin writes blocked',async()=>assert.equal((await fetch(base+'/api/inbox',{method:'POST',headers:{Origin:'https://example.com','Content-Type':'application/json'},body:JSON.stringify({text:'should not store'})})).status,403));
await test('missing origin blocked',async()=>assert.equal((await fetch(base+'/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,403));
await test('invalid JSON blocked',async()=>assert.equal((await fetch(base+'/api/inbox',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:'{bad'})).status,400));
await test('empty instruction blocked',async()=>assert.equal((await fetch(base+'/api/inbox',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({text:' '})})).status,400));
await test('5000-char boundary',async()=>assert.equal((await fetch(base+'/api/inbox',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({text:'a'.repeat(5001)})})).status,400));
await test('private files not served',async()=>{assert.equal((await fetch(base+'/settings.json')).status,404);assert.equal((await fetch(base+'/server.mjs')).status,404);});
let testId;await test('instruction persists safely',async()=>{const r=await fetch(base+'/api/inbox',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({text:'[TEST] <img src=x onerror=alert(1)> 기능 점검용'})});assert.equal(r.status,201);const j=await r.json();testId=j.id;const stored=JSON.parse(await fs.readFile(path.join(root,'inbox',testId+'.json'),'utf8'));assert.equal(stored.status,'pending');assert(stored.text.includes('<img'));});
await test('JSON export',async()=>{const r=await fetch(base+'/api/export');assert.equal(r.status,200);assert.match(r.headers.get('content-disposition'),/attachment/);});
if(testId)await fs.unlink(path.join(root,'inbox',testId+'.json'));
const facts={name:'봄날카페(가상)',menu:'아메리카노',price:'3,500원',location:'가상동 1길 2',hours:'10:00~18:00'};
const sample='봄날카페(가상)의 아메리카노는 3,500원입니다. 가상동 1길 2에서 10:00~18:00에 영업합니다.';
await test('sample fact inclusion and no forbidden claims',async()=>{for(const v of Object.values(facts))assert(sample.includes(v));assert(!/30년|1위|유기농|치료|후기/.test(sample));assert([...sample].length<=150);});
const result={at:new Date().toISOString(),scope:'로컬 서버·그래프 구조·가상 출력 정적 검사. Aside UI end-to-end 또는 유료교육 완주 검증 아님.',passed:checks.length,checks,sample:{facts,output:sample}};
result.isolated=true;await fs.writeFile(path.join(sourceRoot,'test-results.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await testRun.close();}
