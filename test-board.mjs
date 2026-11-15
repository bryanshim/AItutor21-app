import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {applyResearch,applyToRoot,ensureBoard,validateSeed,normUrl} from './apply-research.mjs';
import {pristineState} from './test-pristine.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const realRaw=JSON.parse(await fs.readFile(path.join(here,'fixtures','state-fixture.json'),'utf8'));const real=pristineState(realRaw);
const checks=[];const ok=n=>checks.push({name:n,status:'passed'});
const T0='2026-11-14T13:00:00.000Z';
const base=structuredClone(real);ensureBoard(base.globalTopic);
const n0=base.globalTopic.seeds.length;

// 1. 멱등 초기화
{const a=structuredClone(real);ensureBoard(a.globalTopic);const b=structuredClone(a);ensureBoard(b.globalTopic);assert.deepEqual(a.globalTopic,b.globalTopic);assert(a.globalTopic.seeds.every(s=>s.history.length>=1&&s.addedAt&&s.lastCheckedAt));assert.equal(a.globalTopic.updates.length,1);assert.equal(a.globalTopic.updates[0].added.length,n0);ok('board backfill is idempotent and keeps every seed');}

const tpl=structuredClone(base.globalTopic.seeds[0]);
const newSeed=(id,url)=>{const s=structuredClone(tpl);s.id=id;s.url=url;s.hookTitle='테스트 새 글';s.metrics={views:1000,likes:10,reposts:1,replies:2,observedAt:'2026-11-14T12:50:00.000Z'};delete s.history;delete s.addedAt;delete s.lastCheckedAt;return s;};

// 2. 추가·중복·형식 오류
{const good=newSeed('test-new-post','https://x.com/someone/status/111');
 const dupUrl=newSeed('test-dup-url',base.globalTopic.seeds[0].url);
 const dupId=newSeed(base.globalTopic.seeds[1].id,'https://x.com/someone/status/222');
 const broken=newSeed('test-broken','https://x.com/someone/status/333');delete broken.explain;broken.metrics.views=-5;
 const r=applyResearch(base,{query:'ai 교육',searched:[{platform:'X',query:'ai tutor',found:4}],added:[good,dupUrl,dupId,broken]},T0);
 const gt=r.state.globalTopic;assert.equal(gt.seeds.length,n0+1);assert.equal(r.summary.added,1);assert.equal(r.summary.rejected,3);
 assert(r.update.rejected.some(x=>/중복/.test(x.reason)));assert(r.update.rejected.some(x=>/형식 오류/.test(x.reason)&&/explain/.test(x.reason)));
 assert.equal(gt.updates.length,2);assert.equal(gt.updates[0].id,r.summary.updateId);assert.equal(gt.updates[1].id,'u-init');
 const added=gt.seeds.find(s=>s.id==='test-new-post');assert.equal(added.history.length,1);assert.equal(added.addedRun,r.summary.updateId);
 assert.deepEqual(gt.seeds.slice(0,n0).map(s=>s.id),base.globalTopic.seeds.map(s=>s.id));
 for(let i=0;i<n0;i++)assert.deepEqual(gt.seeds[i],base.globalTopic.seeds[i]);
 assert.equal(r.update.searched[0].found,4);ok('new seed added, duplicates and malformed seeds rejected, old seeds untouched');
 assert.deepEqual(base.globalTopic.seeds.length,n0);ok('input state object is not mutated');}

// 3. 수치 이력
{const id=base.globalTopic.seeds[0].id,last=base.globalTopic.seeds[0].history[0];
 const r=applyResearch(base,{metrics:[{id,observedAt:'2026-11-14T13:00:00.000Z',views:last.views+500,likes:last.likes+7,source:'재조사 테스트'},{id:base.globalTopic.seeds[1].id,observedAt:'2026-11-14T13:00:00.000Z',views:base.globalTopic.seeds[1].history[0].views,likes:base.globalTopic.seeds[1].history[0].likes},{id:'nope',observedAt:'2026-11-14T13:00:00.000Z',views:1},{id:base.globalTopic.seeds[2].id,observedAt:'2000-01-01T00:00:00.000Z',views:1},{id:base.globalTopic.seeds[3].id,observedAt:'2026-11-14T13:00:00.000Z',views:-3}]},T0);
 const s=r.state.globalTopic.seeds[0];assert.equal(s.history.length,2);assert.equal(s.history[0].views,last.views);assert.equal(s.history[1].views,last.views+500);assert.equal(s.metrics.views,last.views+500);assert.equal(s.lastCheckedAt,'2026-11-14T13:00:00.000Z');
 assert.equal(r.summary.changed,1);assert.equal(r.summary.unchanged,1);assert.equal(r.summary.failed,3);assert.equal(r.update.changed[0].views.from,last.views);
 assert.equal(r.state.globalTopic.seeds[1].history.length,1);ok('metrics are appended to history, unchanged ones only update lastChecked, bad ones fail without effect');}

// 4. 확인 상태 변경 기록
{const s0=base.globalTopic.seeds.find(s=>s.verification.status.startsWith('일화')||s.verification.status.startsWith('이야기'))||base.globalTopic.seeds[0];
 const r=applyResearch(base,{verification:[{id:s0.id,status:'확인됨(단서 있음)',note:'원문 보도를 직접 열어 확인했다는 테스트 메모입니다.'}]},T0);
 const s=r.state.globalTopic.seeds.find(x=>x.id===s0.id);assert.equal(s.verification.status,'확인됨(단서 있음)');assert.equal(s.verificationLog.length,1);assert.equal(s.verificationLog[0].from,s0.verification.status);assert.equal(r.summary.verification,1);ok('verification change is logged with from/to');}

// 5. 같은 결과 재적용·빈 결과 거부
{const res={searched:[{platform:'X',query:'q',found:0}],note:'새 글 없음'};const r=applyResearch(base,res,T0);assert.equal(r.summary.added,0);assert.throws(()=>applyResearch(r.state,res,T0),/이미 반영/);assert.throws(()=>applyResearch(base,{},T0),/반영할 내용이 없음/);assert.throws(()=>applyResearch(base,{checkedAt:'2099-01-01T00:00:00Z',note:'x'},T0),/미래/);ok('no-new-post runs are logged, replays and empty runs are refused');}

// 6. 실제 폴더 적용: 검증 통과, 지시함 처리, 원자 교체
const tmpBase=(process.env.OFFICE_TEST_TMP||path.join((await import('node:os')).tmpdir(),'aitutor21-test'));await fs.mkdir(tmpBase,{recursive:true});
const root=await fs.mkdtemp(path.join(tmpBase,'board-test-'));
try{
 await fs.writeFile(path.join(root,'state.json'),JSON.stringify(real));{const pa=JSON.parse(await fs.readFile(path.join(here,'public-approved.json'),'utf8'));pa.globalTopic=real.globalTopic;await fs.writeFile(path.join(root,'public-approved.json'),JSON.stringify(pa));}await fs.writeFile(path.join(root,'global-seeds.json'),JSON.stringify(real.globalTopic));await fs.mkdir(path.join(root,'inbox'));
 const itemId='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';await fs.writeFile(path.join(root,'inbox',itemId+'.json'),JSON.stringify({id:itemId,status:'pending',text:'[글감 조사 요청]\n테스트',createdAt:T0}));
 const prodHash=createHash('sha256').update(await fs.readFile(path.join(here,'state.json'))).digest('hex');
 const out=await applyToRoot(root,{requestId:itemId,query:'ai 교육',searched:[{platform:'Threads',query:'ai tutor',found:2}],added:[newSeed('test-root-new','https://www.threads.com/@a/post/ZZZ')]},{inbox:itemId.slice(0,8)});
 const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));assert.equal(st.globalTopic.seeds.length,n0+1);assert.equal(st.globalTopic.updates[0].from,'앱 버튼 요청');
 const pub=JSON.parse(await fs.readFile(path.join(root,'public-approved.json'),'utf8'));assert.equal(pub.globalTopic.seeds.length,n0+1);
 const gs=JSON.parse(await fs.readFile(path.join(root,'global-seeds.json'),'utf8'));assert.equal(gs.seeds.length,n0+1);
 const it=JSON.parse(await fs.readFile(path.join(root,'inbox',itemId+'.json'),'utf8'));assert.equal(it.status,'processed');assert.equal(it.result.counts.added,1);assert(/새 글 1건/.test(it.result.summary));
 assert.equal((await fs.readdir(root)).filter(n=>n.endsWith('.tmp')||n.endsWith('.check.json')).length,0);
 ok('applyToRoot validates, replaces state/public/seeds atomically and marks the inbox item processed');
 assert.equal(createHash('sha256').update(await fs.readFile(path.join(here,'state.json'))).digest('hex'),prodHash);ok('production state.json untouched by the test');
 // 7. 검증 실패 시 원본 유지
 const before=await fs.readFile(path.join(root,'state.json'),'utf8');
 const bad=JSON.parse(before);bad.knowledgeGraph={nodes:[],edges:[]};delete bad.contextGraph;await fs.writeFile(path.join(root,'state.json'),JSON.stringify(bad));const beforeBad=await fs.readFile(path.join(root,'state.json'),'utf8');
 await assert.rejects(()=>applyToRoot(root,{searched:[{platform:'X',query:'q',found:0}],note:'검증 실패 시험'}),/validate-state 실패/);
 assert.equal(await fs.readFile(path.join(root,'state.json'),'utf8'),beforeBad);assert.equal((await fs.readdir(root)).filter(n=>n.endsWith('.check.json')).length,0);ok('failed validation leaves state.json unchanged and removes temp files');
}finally{await fs.rm(root,{recursive:true,force:true});}
assert.equal(normUrl('https://www.X.com/a/b/?s=1'),'x.com/a/b');assert(validateSeed(newSeed('abc','https://x.com/a')).length===0);ok('url normalization and seed validator');
const report={at:new Date().toISOString(),passed:checks.length,checks,scope:'pure functions and a temporary data root. Production state.json hash verified unchanged.'};
await fs.writeFile(path.join(here,'board-test-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,names:checks.map(c=>c.name)},null,1));
