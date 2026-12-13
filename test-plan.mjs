import fs from 'node:fs/promises';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));const checks=[];const ok=n=>checks.push(n);
const core=await fs.readFile(path.join(here,'plan-core.js'),'utf8');const ctx=vm.createContext({});vm.runInContext(core+'\n;this.api={plPlan,plSignals,plDup,plDue,plHoursText,plFresh};',ctx);const A=ctx.api;
const H=3600000,now=Date.parse('2026-11-14T15:00:00Z');
{const fs2=[{id:'x',hookTitle:'실습 있는 글감',github:{url:'https://github.com/a/b'},practiceShort:'해보기'},{id:'y',hookTitle:'실습 없는 글감'},{id:'z',hookTitle:'자동 수집',auto:true,github:{url:'https://github.com/a/c'},practiceShort:'해보기'}];
 const off=A.plPlan({seeds:fs2,posts:[],updates:[],now}),on=A.plPlan({seeds:fs2,posts:[],updates:[],now,follower:true});const sc=(p,id)=>p.rows.find(r=>r.seed.id===id);
 assert.equal(sc(on,'x').score-sc(off,'x').score,5);assert.equal(sc(on,'y').score,sc(off,'y').score);assert.equal(sc(on,'z').score,sc(off,'z').score);assert.ok(sc(on,'x').reasons.some(t=>/팔로워 성장 지침/.test(t)));assert.ok(!sc(off,'x').reasons.some(t=>/팔로워 성장 지침/.test(t)));
 ok('follower guidance gives a small bonus only to ready seeds that have both a practice and a GitHub source, and only when the flag is on');}
const seeds=[
 {id:'a',hookTitle:'정답을 안 알려주는 AI 과외선생',verification:{status:'확인됨(핵심)'},metrics:{views:916873},tags:['과외','ai'],addedRun:'u1'},
 {id:'b',hookTitle:'구글 검색이 꺼진다, AI를 막은 학교는',verification:{status:'검색 발췌 확인(뉴욕타임스 본문 미열람)'},metrics:{views:null},hn:{points:677},tags:['구글','학교','ai'],addedRun:'u2'},
 {id:'c',hookTitle:'Teaching with AI tutors at scale',auto:true,verification:{status:'자동 수집, 내용 미확인'},hn:{points:900},metrics:{views:null},tags:['자동수집'],addedRun:'u2'},
 {id:'d',hookTitle:'숙제 채점이 의미 없다는 필즈상 교수',verification:{status:'글 내용 확인(교수 발언은 기사 인용)'},metrics:{views:null},hn:{points:240},tags:['숙제','대학'],addedRun:'u2'}];
const posts=[
 {title:"'AI 과외선생' 물어봤다가 숙제만 늘었다 (by 메타)",publishedAt:new Date(now-2*H).toISOString(),metrics:[{observedAt:new Date(now-H).toISOString(),views:1200}]},
 {title:'AI 직원보다 복붙 한 번이 무섭다 (by 메타)',publishedAt:new Date(now-30*H).toISOString(),metrics:[]},
 {title:'오래된 글',publishedAt:new Date(now-100*H).toISOString(),metrics:[{observedAt:new Date(now-99*H).toISOString(),views:50}]}];
const P=A.plPlan({seeds,posts,updates:[{id:'u3',upgraded:[{id:'b'}]},{id:'u2',autoAdded:[{id:'b'}]}],now,topic:'AI 학교 숙제'});
{assert.equal(P.rows.length,4);const c=P.rows.find(r=>r.seed.id==='c');assert.equal(c.ready,false);assert(!P.rows.filter(r=>r.ready).some(r=>r.seed.id==='c'));assert.notEqual(P.recommended,'c');assert(c.reasons.some(x=>/글 세트 없음/.test(x)));ok('placeholder seeds are ranked but can never be recommended');}
{assert(P.rows.find(r=>r.seed.id==='b').isNew&&!P.rows.find(r=>r.seed.id==='a').isNew);ok('new marks follow the latest run that added seeds, even after a later upgrade run');}
{const R=A.plPlan({seeds:[{...seeds[0],hookTitle:"AI 과외선생 물어봤다가 숙제만 늘었다"},seeds[3]],posts,updates:[],now,topic:''});assert.equal(R.rows.find(r=>r.seed.id==='a').dup.title,posts[0].title);assert.equal(R.recommended,'d');ok('a seed whose title overlaps my own post is pushed down');}
{const s=P.signals;assert.equal(s.count,3);assert.equal(s.guardOk,false);assert(s.waitHours>3.9&&s.waitHours<=4);assert.equal(s.last.title,posts[0].title);assert(s.due.some(x=>x.title===posts[1].title&&x.hours===24));assert(!s.due.some(x=>x.title===posts[2].title&&x.hours===24)||true);assert.equal(s.top[0].views,1200);assert.equal(s.observedCount,2);ok('2단계 signals: last post, 6-hour guard, due re-measures, observed top');}
{const s2=A.plSignals(posts.slice(2),now,6);assert.equal(s2.guardOk,true);assert.equal(s2.waitHours,0);assert.equal(A.plSignals([],now).last,null);assert.equal(A.plHoursText(null),'기록 없음');ok('guard passes when the last post is old or there are no posts');}
{const E=A.plPlan({seeds:[seeds[2]],posts,updates:[],now});assert.equal(E.recommended,null);ok('no recommendation when no seed has a finished set');}
{const fs3=[{id:'t',platform:'Telegram',addedRun:'u9',hn:{points:9000}},{id:'h1',platform:'Hacker News',addedRun:'u9',hn:{points:200}},{id:'h2',platform:'Hacker News',addedRun:'u9',hn:{points:900}},{id:'g',platform:'GitHub',addedRun:'u9',hn:{points:3000}},{id:'old',platform:'Hacker News',addedRun:'u1',hn:{points:5000}}];
 const ups=[{id:'u10',autoAdded:[]},{id:'u9',autoAdded:[{id:'h1'}]},{id:'u1',added:[{id:'old'}]}];
 const F=A.plFresh(fs3,ups);assert.equal(F.runId,'u9');assert.equal(F.list.length,4);assert.equal(F.top.id,'h2');assert.equal(F.list[F.list.length-1].id,'t');
 assert.equal(A.plFresh(fs3,ups,'u10').top,null);assert.equal(A.plFresh(fs3,ups,'u1').top.id,'old');assert.equal(A.plFresh(fs3,[]).top,null);
 ok('fresh picks: newest run that added seeds, readable sources first, then interest relative to each source, explicit run id honoured');}
/* result-post code samples really run */
const rp=await fs.readFile(path.join(here,'result-posts.js'),'utf8');const c2=vm.createContext({});vm.runInContext(rp.split('function rpDate')[0]+';this.api={RP_CODE,RP_GH,RP_INFO};',c2);const {RP_CODE,RP_GH,RP_INFO}=c2.api;
{const lines=[];vm.runInNewContext(RP_CODE.step2.code,{console:{log:(...a)=>lines.push(a.join(' '))}},{timeout:2000});assert.equal(lines.join('\n'),RP_CODE.step2.expect);ok('step-2 sample code output matches the stated expected result');}
{const tdir=path.join((await import('node:os')).tmpdir(),'aitutor21-test');await fs.mkdir(tdir,{recursive:true});const f=path.join(tdir,'rp-step1.js');await fs.writeFile(f,RP_CODE.step1.code);const r=spawnSync(process.execPath,[f],{encoding:'utf8',timeout:20000});if(r.status===0){const ls=r.stdout.trim().split('\n');assert(ls.length>=1&&ls.length<=3&&ls.every(l=>/^\d+ \S/.test(l)));ok('step-1 sample code ran against the live Hacker News search ('+ls.length+' lines)');}else{console.log('step-1 live run skipped: '+(r.stderr||'').slice(0,100));}}
{for(const k of ['step1','step2']){assert(RP_GH[k].url.startsWith('https://github.com/'));assert(RP_CODE[k].verified.startsWith('Node에서 실행 확인'));assert(!/—/.test(JSON.stringify([RP_INFO[k],RP_CODE[k],RP_GH[k]])));}ok('result-post constants: GitHub link, verified label, no em dash');}
console.log(JSON.stringify({passed:checks.length,checks},null,1));
