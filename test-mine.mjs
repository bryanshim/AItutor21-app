import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {applyMine,applyMineToRoot,validatePost,mirrorPublic} from './apply-mine.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const real=JSON.parse(await fs.readFile(path.join(here,'fixtures','state-fixture.json'),'utf8'));
const checks=[];const ok=n=>checks.push({name:n,status:'passed'});
const T0='2026-11-15T10:00:00.000Z',n0=real.posts.length,snap0=real.snapshots.length;
const withViews=real.posts.find(p=>(p.metrics||[]).length&&p.metrics[0].views!=null);
const lastV=withViews.metrics[withViews.metrics.length-1];

// 1. 새 글 추가·수치 추가·중복 id 무시·형식 오류 거절
{const r=applyMine(real,{posts:[
  {id:'DfNEWpost123',title:'새로 확인한 글 테스트',publishedAt:'2026-11-15T08:00:00+09:00',permalink:'https://www.threads.com/@bryanaiphd_/post/DfNEWpost123',metrics:{observedAt:'2026-11-15T09:50:00.000Z',views:42,likes:3}},
  {id:withViews.id,title:withViews.title,metrics:{observedAt:'2026-11-15T09:50:00.000Z',views:lastV.views+25}},
  {id:real.posts[0].id,title:real.posts[0].title,metrics:{observedAt:'2026-11-15T09:50:00.000Z',views:77}},
  {id:'bad id!',title:'x'},{id:'DfBadUrl1234',title:'t',permalink:'http://evil.example/x'}]},T0);
 assert.equal(r.state.posts.length,n0+1);assert.equal(r.summary.added,1);assert.equal(r.summary.rejected,2);
 const w=r.state.posts.find(p=>p.id===withViews.id);assert.equal(w.metrics.length,withViews.metrics.length+1);assert.equal(w.metrics[0].views,withViews.metrics[0].views);assert.equal(r.update.changed.find(c=>c.id===withViews.id).views.from,lastV.views);
 const first=r.state.posts.find(p=>p.id===real.posts[0].id);assert.equal(first.metrics.length,1);assert.equal(first.metrics[0].views,77);
 assert.equal(r.state.mineUpdates[0].id,r.summary.updateId);ok('new post added, metrics appended, bad posts rejected');
 for(const p of real.posts)assert.deepEqual(r.state.posts.find(x=>x.id===p.id).title,p.title);assert.equal(real.posts.length,n0);ok('no post deleted or renamed and input not mutated');}

// 2. 과거 시각·음수·변화 없음
{const id=withViews.id;const r=applyMine(real,{posts:[{id,title:'t',metrics:{observedAt:lastV.observedAt,views:lastV.views}},{id:real.posts[1].id,title:'t',metrics:{observedAt:'2001-01-01T00:00:00Z',views:5}},{id:real.posts[2].id,title:'t',metrics:{observedAt:T0,views:-1}}]},T0);
 assert.equal(r.summary.unchanged,1);assert.equal(r.summary.failed,2);assert.equal(r.state.posts.find(p=>p.id===id).metrics.length,withViews.metrics.length);ok('unchanged / backdated / negative metrics do not change history');}

// 3. 계정 스냅샷 추가만, 형식 오류 거절
{const acc={observedAt:'2026-11-15T09:55:00.000Z',scope:'account_30d',periodStart:'2026-10-16',periodEnd:'2026-11-14',source:'https://www.threads.com/insights',metrics:{views:170000,viewers:66000,netFollowers:210,reactions:1200,profileClicks:25},note:'테스트'};
 const r=applyMine(real,{account:acc},T0);assert.equal(r.state.snapshots.length,snap0+1);assert.deepEqual(r.state.snapshots.slice(0,snap0),real.snapshots);assert.equal(r.summary.account,1);
 const bad=applyMine(real,{account:{...acc,metrics:{views:1,hacked:5}},note:'n'},T0);assert.equal(bad.state.snapshots.length,snap0);assert(bad.update.failed.some(f=>f.what==='account'));
 const old=applyMine(real,{account:{...acc,observedAt:'2020-01-01T00:00:00Z'},note:'n'},T0);assert.equal(old.state.snapshots.length,snap0);ok('account snapshot is append only and validated');}

// 4. 재적용·빈 결과·미래 시각
{const res={note:'변화 확인 없음'};const r=applyMine(real,res,T0);assert.throws(()=>applyMine(r.state,res,T0),/이미 반영/);assert.throws(()=>applyMine(real,{},T0),/반영할 내용이 없음/);assert.throws(()=>applyMine(real,{checkedAt:'2099-01-01T00:00:00Z',note:'x'},T0),/미래/);ok('replay, empty and future runs are refused');}

// 5. 공개용 미러: approval 같은 내부 필드는 옮기지 않는다
{const pub=structuredClone(real);const r=applyMine(real,{posts:[{id:'DfNEWpost123',title:'새 글',metrics:{observedAt:'2026-11-15T09:50:00.000Z',views:9}}]},T0);
 const m=mirrorPublic(structuredClone(pub),r.state);const added=m.posts.find(p=>p.id==='DfNEWpost123');assert(added&&!('approval' in added)&&!('attachments' in added));assert.equal(m.posts.length,pub.posts.length+1);
 const keep=m.posts.find(p=>p.id===pub.posts[0].id);assert.equal(keep.approval,pub.posts[0].approval);assert.deepEqual(m.mineUpdates,r.state.mineUpdates);ok('public mirror copies metrics/new posts only, keeps existing public fields');}

// 6. 임시 폴더 적용 + 지시함 처리 + 검증 실패 시 불변
const tmpBase=(process.env.OFFICE_TEST_TMP||path.join((await import('node:os')).tmpdir(),'aitutor21-test'));await fs.mkdir(tmpBase,{recursive:true});const root=await fs.mkdtemp(path.join(tmpBase,'mine-test-'));
try{
 await fs.writeFile(path.join(root,'state.json'),JSON.stringify(real));await fs.writeFile(path.join(root,'public-approved.json'),JSON.stringify(real));await fs.mkdir(path.join(root,'inbox'));
 const id='bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';await fs.writeFile(path.join(root,'inbox',id+'.json'),JSON.stringify({id,status:'pending',text:'[내 글 분석 요청]\n테스트',createdAt:T0}));
 const prod=createHash('sha256').update(await fs.readFile(path.join(here,'state.json'))).digest('hex');
 const out=await applyMineToRoot(root,{requestId:id,posts:[{id:'DfRootPost99',title:'폴더 적용 시험',metrics:{observedAt:'2026-11-15T09:00:00.000Z',views:1}}]},{inbox:id.slice(0,8)});
 const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));assert.equal(st.posts.length,n0+1);assert.equal(st.mineUpdates[0].from,'앱 버튼 요청');
 const pub=JSON.parse(await fs.readFile(path.join(root,'public-approved.json'),'utf8'));assert.equal(pub.posts.length,n0+1);
 const it=JSON.parse(await fs.readFile(path.join(root,'inbox',id+'.json'),'utf8'));assert.equal(it.status,'processed');assert(/새 글 1건/.test(it.result.summary));assert.equal((await fs.readdir(root)).filter(n=>n.endsWith('.tmp')||n.endsWith('.check.json')).length,0);ok('applyMineToRoot validates, replaces files atomically and marks the inbox item');
 assert.equal(createHash('sha256').update(await fs.readFile(path.join(here,'state.json'))).digest('hex'),prod);ok('production state.json untouched by the test');
 const bad=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));delete bad.contextGraph;await fs.writeFile(path.join(root,'state.json'),JSON.stringify(bad));const before=await fs.readFile(path.join(root,'state.json'),'utf8');
 await assert.rejects(()=>applyMineToRoot(root,{note:'검증 실패 시험'}),/validate-state 실패/);assert.equal(await fs.readFile(path.join(root,'state.json'),'utf8'),before);ok('failed validation leaves state.json unchanged');
}finally{await fs.rm(root,{recursive:true,force:true});}
assert(validatePost({id:'DfAbc12345',title:'x'}).length===0);ok('post validator accepts a normal post');
{const p=real.posts.find(x=>(x.metrics||[]).length)||real.posts[0];const T1=new Date(Date.now()-1000).toISOString();const r=applyMine(real,{posts:[{id:p.id,title:p.title,metrics:{observedAt:T1,views:777777,profileVisits:80,viewers:60000,follows:3}}]},T0);const np=r.state.posts.find(x=>x.id===p.id),last=np.metrics[np.metrics.length-1];assert.equal(last.profileVisits,80);assert.equal(last.viewers,60000);assert.equal(last.follows,3);assert.equal(np.metrics.length,p.metrics.length+1);ok('profile visits, viewers and follows are stored as observation fields');const bad=applyMine(real,{posts:[{id:p.id,title:p.title,metrics:{observedAt:T1,views:1,follows:-2}}]},T0);assert.equal(bad.summary.failed,1);assert.equal(bad.state.posts.find(x=>x.id===p.id).metrics.length,p.metrics.length);ok('a negative follow count is rejected and nothing is stored');}
const report={at:new Date().toISOString(),passed:checks.length,checks,scope:'pure functions and a temporary data root. Production state.json hash verified unchanged.'};
await fs.writeFile(path.join(here,'mine-test-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,names:checks.map(c=>c.name)},null,1));
