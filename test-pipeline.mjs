/* 단계 결과 저장소 시험. 임시 폴더만 쓰고 네트워크는 쓰지 않는다. */
import assert from 'node:assert';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {readPipeline,savePipeline,PIPE_NAMES} from './pipeline-api.mjs';
const checks=[],ok=n=>checks.push(n);
const root=await fs.mkdtemp(path.join(os.tmpdir(),'pipe-'));
{const r=await readPipeline(root);assert.deepEqual(Object.keys(r.steps),['1','2','3','4','5']);assert.ok(Object.values(r.steps).every(x=>x===null));ok('empty folder reads as five empty steps');}
{const s=await savePipeline(root,1,{picked:{id:'a',title:'글'},step:9,savedAt:'x'},'2026-12-09T10:00:00.000Z');
 assert.equal(s.step,1);assert.equal(s.name,PIPE_NAMES[1]);assert.equal(s.savedAt,'2026-12-09T10:00:00.000Z');assert.equal(s.file,'pipeline/step1.json');
 const disk=JSON.parse(await fs.readFile(path.join(root,'pipeline','step1.json'),'utf8'));assert.equal(disk.picked.id,'a');assert.equal(disk.step,1);
 const r=await readPipeline(root);assert.equal(r.steps[1].picked.title,'글');assert.equal(r.steps[2],null);ok('a step is saved as its own JSON file and read back; step, name and time cannot be overridden by the data');}
{await savePipeline(root,2,{follow:{best:[]}},'2026-12-09T10:01:00.000Z');await savePipeline(root,1,{picked:{id:'b'}},'2026-12-09T10:02:00.000Z');
 const r=await readPipeline(root);assert.equal(r.steps[1].picked.id,'b');assert.ok(r.steps[2].follow);
 const h=(await fs.readdir(path.join(root,'pipeline','history'))).sort();assert.equal(h.filter(f=>f.startsWith('step1-')).length,2);assert.equal(h.filter(f=>f.startsWith('step2-')).length,1);ok('each step keeps its own file; earlier results stay in history');}
{for(let i=0;i<24;i++)await savePipeline(root,3,{i},'2026-12-09T11:'+String(i).padStart(2,'0')+':00.000Z');
 const h=(await fs.readdir(path.join(root,'pipeline','history'))).filter(f=>f.startsWith('step3-')).sort();assert.equal(h.length,20);assert.ok(h[0].includes('1104'));assert.equal((await readPipeline(root)).steps[3].i,23);ok('history is trimmed to the latest 20 per step');}
{await assert.rejects(()=>savePipeline(root,6,{}),/step은 1~5/);await assert.rejects(()=>savePipeline(root,1,[]),/객체/);await assert.rejects(()=>savePipeline(root,1,{big:'가'.repeat(200000)}),/너무 큼/);
 await fs.writeFile(path.join(root,'pipeline','step4.json'),'{broken');assert.equal((await readPipeline(root)).steps[4],null);ok('bad step, non-object data and oversized results are refused; a broken file reads as empty');}
await fs.rm(root,{recursive:true,force:true});
console.log(JSON.stringify({passed:checks.length,checks},null,2));
