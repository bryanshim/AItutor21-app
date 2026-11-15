import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const checks=[];const ok=n=>checks.push({name:n,status:'passed'});
const data=JSON.parse(await fs.readFile(path.join(here,'jev-data.json'),'utf8'));
const core=await fs.readFile(path.join(here,'jev-core.js'),'utf8');
const ctx=vm.createContext({});vm.runInContext('var JEV_DATA='+JSON.stringify(data)+';\n'+core+'\n;this.api={jevHandout,jevSlides,jevTrackDoc,jevSplit,jevEcon,jevEconValid,jevBuildRequest,jevTriage,jevCodeStatus,jevModule,jevTrackModules};',ctx);
const A=ctx.api;
const eq=(a,b,m)=>assert.equal(JSON.stringify(a),JSON.stringify(b),m);
const noCode=(s)=>s.replace(/```[\s\S]*?```/g,'');

// 1. 데이터 구조
{assert.equal(data.modules.length,15);for(const tr of ['sec','biz','ai'])assert.equal(A.jevTrackModules(tr).length,5);for(const m of data.modules){assert.equal(m.quiz.length,3,m.id);assert(m.concepts.length>=3,m.id);assert(m.reads.every(r=>data.sources[r]),m.id);assert(m.gh.every(g=>data.github[g]),m.id);}
 assert.equal(data.workflows.map(w=>w.id).join(','),'security_incidents,agent_trace_observability,invoice_processing,customer_service');eq(data.workflows.map(w=>w.cases),[240,111,150,204]);ok('15 modules (5 per track), 4 official workflows with official case counts');}
// 2. 출처 URL과 상태 표기
{for(const [k,s] of Object.entries(data.sources)){assert(/^https?:\/\//.test(s.u),k);assert(['열람 확인','검색 발췌 확인','공식 문서가 링크함'].includes(s.st),k+' '+s.st);}for(const g of Object.values(data.github))assert(/^https:\/\/github\.com\//.test(g.url));ok('every source has an https url and an honest status label');}
// 3. 실습 코드를 실제로 다시 실행해 기대 결과가 맞는지 자동 확인
{let n=0;for(const m of data.modules){const c=m.practice.code;if(!c||c.lang!=='js')continue;const out=[];const sandbox={console:{log:(...a)=>out.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' '))}};vm.runInNewContext(c.code,sandbox,{timeout:2000});const text=out.join(' / ');const parts=c.expect.split(' / ').map(s=>s.trim());for(const p of parts){const words=p.split(/\s+/);assert(text.replace(/\s+/g,' ').includes(p.replace(/\s+/g,' '))||words.every(w=>text.includes(w)),m.id+': expected "'+p+'" in "'+text+'"');}n++;assert.match(c.verified,/^Node로 실행/);}assert.equal(n,7);ok('all 7 JavaScript practice snippets run again and match their documented expected output');}
// 4. 실행하지 않은 코드는 미검증 표기
{const ev=A.jevModule('ai-4').practice.code;assert.equal(ev.lang,'shell');assert.match(ev.verified,/^미검증/);assert.equal(A.jevCodeStatus(A.jevModule('ai-4')),'미검증');assert.equal(A.jevCodeStatus(A.jevModule('sec-1')),'실행 확인');assert.equal(A.jevCodeStatus(A.jevModule('biz-1')),'코드 없음');ok('unrun shell practice is labeled unverified; verified ones are labeled as run');}
// 5. 강의 자료 생성: 15개 x 3역할
{for(const m of data.modules)for(const role of ['dev','plan','both']){const h=A.jevHandout(m,role,m.min,null);assert(!/undefined|\[object/.test(noCode(h)),m.id+role);assert(h.includes('## 학습 목표')&&h.includes('## 정답과 해설')&&h.includes('## 이 자료의 한계'));assert(h.includes('공식 공고 미확인'));const s=A.jevSlides(m,role);assert(!/undefined|\[object/.test(noCode(s)));assert(s.includes('슬라이드 7'));}
 const hd=A.jevHandout(A.jevModule('sec-1'),'dev',45,null),hp=A.jevHandout(A.jevModule('sec-1'),'plan',45,null);assert(hd.includes('```js')&&!hp.includes('```js')&&hp.includes('코드는 개발자가 실행해'));assert(hd.includes('개발자: ')&&!hd.includes('기획자: ')&&hp.includes('기획자: ')&&!hp.includes('개발자: '));ok('45 handouts and 45 slide outlines build without gaps; role changes code and notes');}
// 6. 시간표 합계
{for(const t of [20,30,45,60,90]){const s=A.jevSplit(t);assert.equal(s.intro+s.concepts+s.practice+s.quiz+s.wrap,s.total);}assert.equal(A.jevSplit(45).total,45);ok('time table always sums to the total');}
// 7. 공모전 정보 반영
{const h=A.jevHandout(A.jevModule('biz-1'),'both',40,{name:'시험 공모전',url:'https://example.org/x'});assert(h.includes('대상 공모전: 시험 공모전 (https://example.org/x)')&&!h.includes('공식 공고 미확인 (마감'));ok('contest info entered by the user appears in the handout');}
// 8. 트랙 전체 문서
{const d=A.jevTrackDoc('sec','both',null);assert(d.includes('총 225분')&&d.split('---').length===6);ok('track document lists 5 modules and total minutes');}
// 9. 단위경제 계산
{const i={n:10000,tokens:1500,price:0.042,fx:1400,reviewPct:10,minutes:3,wage:15000,fee:3000000};const r=A.jevEcon(i);assert.equal(r.tokens,15000000);assert(Math.abs(r.modelUsd-0.63)<1e-9);assert(Math.abs(r.modelKrw-882)<1e-6);assert.equal(r.reviewHours,50);assert.equal(r.reviewKrw,750000);assert(Math.abs(r.varKrw-750882)<1e-6);assert(Math.abs(r.grossProfit-2249118)<1e-6);assert(r.reviewShare>99.8);eq(A.jevEconValid(i),[]);assert.equal(A.jevEconValid({...i,reviewPct:120}).length,1);assert.equal(A.jevEconValid({...i,n:-1}).length,1);const z=A.jevEcon({...i,fee:0});assert.equal(z.marginPct,null);ok('unit economics: model cost is tiny and human review dominates; invalid inputs are rejected');}
// 10. Jev 요청 JSON은 공식 퀵스타트와 같은 모양
{const st='Our API integration started returning 500 errors on every request about 20 minutes ago, and we can not process any customer orders until this is fixed.';const r=A.jevBuildRequest(st,[{id:'department',type:'choice',instructions:'Which team should handle this',criteria:'billing: Payment or subscription issues\ntechnical: Bugs or integration problems\nsales: Pricing or account questions'},{id:'frustration',type:'score',instructions:'How frustrated the customer appears',criteria:'Calm, just stating facts\nFrustrated but civil\nVery angry, strong language'},{id:'is_urgent',type:'noul',instructions:'The message conveys urgency or time-sensitivity'}]);eq(r.errors,[]);const q=r.obj.questions;eq(Object.keys(r.obj),['state','model','questions']);assert.equal(r.obj.model,'jev-latest');eq(q.department.criteria,{billing:'Payment or subscription issues',technical:'Bugs or integration problems',sales:'Pricing or account questions'});eq(q.frustration.criteria,['Calm, just stating facts','Frustrated but civil','Very angry, strong language']);eq(q.is_urgent,{type:'noul',instructions:'The message conveys urgency or time-sensitivity'});assert(!/Bearer [A-Za-z0-9]{8,}/.test(r.curl)&&r.curl.includes('$TYPESAFE_API_KEY'));ok('request JSON matches the official quickstart shape and never contains an API key');}
// 11. 요청 입력 검증
{const bad=(qs,st='x')=>A.jevBuildRequest(st,qs).errors;assert(bad([],'x').length>=1);assert(bad([{id:'Bad Id',type:'noul',instructions:'a'}]).length===1);assert(bad([{id:'a',type:'noul',instructions:'a'},{id:'a',type:'noul',instructions:'b'}]).length===1);assert(bad([{id:'a',type:'choice',instructions:'a',criteria:'only one'}]).length===1);assert(bad([{id:'a',type:'score',instructions:'a',criteria:'one'}]).length===1);assert(bad([{id:'a',type:'x',instructions:'a'}]).length===1);assert(bad([{id:'a',type:'noul',instructions:' '}]).length===1);assert(A.jevBuildRequest('  ',[{id:'a',type:'noul',instructions:'a'}]).errors.length===1);ok('request builder rejects bad ids, duplicates, short criteria, unknown types, empty text');}
// 12. 알림 분류
{const T={closeExplained:0.8,closeUnauthorized:0.3,actUnauthorized:0.7,actEvidence:0.7};assert.equal(A.jevTriage({unauthorized:0.92,explained:0.05,evidence:0.85,asset:'critical'},T).route,'act');assert.equal(A.jevTriage({unauthorized:0.92,explained:0.05,evidence:0.85,asset:'critical'},T).action,'격리는 사람 승인 전에는 실행하지 않는다');assert.equal(A.jevTriage({unauthorized:0.92,explained:0.05,evidence:0.85,asset:'critical',approved:true},T).action,'승인자가 확인했으므로 격리 실행');assert.equal(A.jevTriage({unauthorized:0.1,explained:0.9,evidence:0.1,asset:'normal'},T).route,'close');assert.equal(A.jevTriage({unauthorized:0.92,explained:0.05,evidence:0.85,asset:'normal'},T).route,'queue');ok('triage: act needs strong evidence on a critical asset and never contains without approval');}
// 13. 공모전 정보를 지어내지 않는다
{assert.equal(data.contest.unknown,true);assert(data.contest.seen.every(s=>/끝남|마감/.test(s.status)));assert(!/공고 확인됨|마감일은/.test(JSON.stringify(data.contest.note)));assert.equal(data.contest.fields.length,9);ok('contest is marked unverified; the three found events are all labeled ended or closed');}
const report={at:new Date().toISOString(),passed:checks.length,checks,scope:'pure functions and data only. No network, no state writes.'};
await fs.writeFile(path.join(here,'jev-test-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,names:checks.map(c=>c.name)},null,1));
