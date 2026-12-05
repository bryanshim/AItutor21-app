/* 팔로워 성장: 계산부(follower-core.js), 저장 규칙(follower-api.mjs), 서버 경로를 시험한다.
 * 서버 시험은 임시 폴더와 임의 포트에서 돌므로 운영 데이터를 건드리지 않는다. */
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startIsolatedOffice} from './test-isolation.mjs';
import {addObservation,addReport,migrate} from './follower-api.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const FG=createRequire(import.meta.url)('./follower-core.js');
const checks=[];const ok=n=>checks.push(n);
const NOW='2026-11-16T03:00:00.000Z';

/* 가상 데이터(실제 계정 수치 아님) */
const state={account:{handle:'@test_account'},
 snapshots:[{id:'s1',observedAt:'2026-11-15T15:00:00.000Z',source:'Threads 인사이트',scope:'account_30d',periodStart:'2026-10-17',periodEnd:'2026-11-15',metrics:{views:400000,viewers:180000,netFollowers:300,reactions:1500,profileClicks:29},note:''},
  {id:'s0',observedAt:null,source:'사용자 캡처',scope:'account_30d',periodStart:'2026-10-15',periodEnd:'2026-11-13',metrics:{views:150000,viewers:60000,netFollowers:-4},note:''}],
 daily:[{date:'2026-11-15',views:182000,source:'인사이트 그래프'}],
 posts:[
  {id:'HumorPost01',title:'웃긴 과제 글 (by 메타)',publishedAt:'2026-11-14T12:00:00.000Z',metrics:[{observedAt:'2026-11-15T00:00:00.000Z',views:90000},{observedAt:'2026-11-15T23:00:00.000Z',views:120000,profileVisits:90,follows:3}]},
  {id:'ExplainPost1',title:'온톨로지 설명 글',publishedAt:'2026-11-04T12:00:00.000Z',metrics:[{observedAt:'2026-11-15T23:00:00.000Z',views:9000,profileVisits:900,follows:27}]},
  {id:'MidPost00001',title:'중간 글 1',publishedAt:'2026-11-10T00:00:00.000Z',metrics:[{observedAt:'2026-11-15T23:00:00.000Z',views:5000,profileVisits:50,follows:2}]},
  {id:'MidPost00002',title:'중간 글 2',publishedAt:'2026-11-11T00:00:00.000Z',metrics:[{observedAt:'2026-11-15T23:00:00.000Z',views:8000,profileVisits:120,follows:4}]},
  {id:'NoConvPost01',title:'방문 기록 없는 글',publishedAt:'2026-11-15T20:00:00.000Z',metrics:[{observedAt:'2026-11-15T23:00:00.000Z',views:700}]},
  {id:'ZeroViewPost',title:'조회 0 글',publishedAt:'2026-11-12T00:00:00.000Z',metrics:[{observedAt:'2026-11-15T23:00:00.000Z',views:0,profileVisits:0,follows:0}]}]};

/* 1. 단위와 미확인 */
assert.equal(FG.fgFmt('views',129125),'129,125회');assert.equal(FG.fgFmt('viewers',178254),'178,254명');assert.equal(FG.fgFmt('follows',3),'3명');assert.equal(FG.fgFmt('profileVisits',88),'88회');assert.equal(FG.fgFmt('linkClicks',29),'29회');
assert.equal(FG.fgFmt('follows',null),'미확인');assert.equal(FG.fgFmt('follows',0),'0명');assert.equal(FG.fgFmt('netFollowers',-4),'-4명');assert.equal(FG.fgFmt('netFollowers',304),'+304명');
ok('views are shown in 회, viewers and follows in 명, unknown stays 미확인 and a confirmed 0 stays 0');

/* 2. 분모가 0이거나 미확인이면 계산하지 않는다 */
assert.equal(FG.fgPer10k(3,0),null);assert.equal(FG.fgPer10k(null,1000),null);assert.equal(FG.fgPer10k(3,null),null);assert.ok(Math.abs(FG.fgPer10k(26,9477)-27.435)<0.01);assert.equal(FG.fgPer10kText(null),'계산 안 함');
ok('per-10k rates are not computed when the denominator is 0 or a value is unknown');

/* 3. 마이그레이션: 기존 데이터를 새 관측값 모델로 옮기고 원본은 그대로 둔다 */
const before=JSON.stringify(state),derived=FG.fgFromState(state);
assert.equal(JSON.stringify(state),before);
assert.equal(derived.filter(o=>o.scope==='account_period').length,2);assert.equal(derived.filter(o=>o.scope==='account_daily').length,1);assert.equal(derived.filter(o=>o.scope==='post_lifetime').length,7);
const per=derived.find(o=>o.evidenceRef==='state.snapshots/s1');assert.equal(per.metrics.linkClicks,29);assert.equal(per.metrics.viewers,180000);assert.equal(per.status,'확인됨');assert.equal(per.timezone,'Asia/Seoul');
const cap=derived.find(o=>o.evidenceRef==='state.snapshots/s0');assert.equal(cap.status,'수동 입력');assert.equal(cap.observedAt,null);assert.equal(cap.metrics.netFollowers,-4);
for(const o of derived)assert.deepEqual(FG.fgValidateObs(o,NOW),[],o.id);
ok('migration maps snapshots, daily values and post metrics to scoped observations without changing the source state');
const store=FG.fgEmptyStore();const m1=migrate(store,state,NOW),m2=migrate(store,state,NOW);
assert.equal(m1.added,10);assert.equal(m2.added,0);assert.equal(m2.skipped,10);assert.equal(store.observations.length,10);assert.equal(store.migrations.length,2);
ok('running the migration twice adds nothing the second time and keeps a migration log');

/* 4. 형식 검사 */
const base={accountId:'@test_account',postId:'HumorPost01',observedAt:'2026-11-16T00:00:00.000Z',scope:'post_lifetime',timezone:'Asia/Seoul',source:'Threads 인사이트',status:'수동 입력',metrics:{views:129125,profileVisits:88,follows:3}};
assert.deepEqual(FG.fgValidateObs(base,NOW),[]);
assert.ok(FG.fgValidateObs({...base,metrics:{views:-1}},NOW).length);assert.ok(FG.fgValidateObs({...base,metrics:{bookmarks:45}},NOW).length);assert.ok(FG.fgValidateObs({...base,metrics:{views:null,follows:null}},NOW).length);
assert.ok(FG.fgValidateObs({...base,observedAt:null,status:'확인됨'},NOW).length);assert.ok(FG.fgValidateObs({...base,observedAt:'2026-11-17T00:00:00.000Z'},NOW).length);
assert.deepEqual(FG.fgValidateObs({...base,postId:null,scope:'account_period',periodStart:'2026-10-17',periodEnd:'2026-11-15',metrics:{netFollowers:-12,totalFollowers:1286}},NOW),[]);
assert.ok(FG.fgValidateObs({...base,postId:null,scope:'account_daily',periodStart:'2026-11-14',periodEnd:'2026-11-15',metrics:{views:1}},NOW).length);
ok('observations need a scope, source and status; negative values are allowed only for netFollowers; bookmarks are not a stored metric');

/* 5. 게시물 지표: 서로 다른 시각의 관측을 섞지 않고 1만 회당 값으로 본다 */
const obs=FG.fgMerge(store.observations,derived);assert.equal(obs.length,10);
const rows=FG.fgPostRows(obs,state.posts);
assert.equal(rows[0].postId,'ExplainPost1');assert.equal(Math.round(rows[0].followsPer10k),30);assert.equal(Math.round(rows[0].visitsPer10k),1000);
const hum=rows.find(r=>r.postId==='HumorPost01');assert.equal(hum.views,120000);assert.equal(hum.visits,90);assert.equal(hum.followsPer10k,0.25);
const nc=rows.find(r=>r.postId==='NoConvPost01');assert.equal(nc.visits,null);assert.equal(nc.followsPer10k,null);
const zv=rows.find(r=>r.postId==='ZeroViewPost');assert.equal(zv.follows,0);assert.equal(zv.followsPer10k,null);
assert.ok(!('followPerVisit' in hum)&&!('conversionRate' in hum));
ok('post rows rank by follows per 10k views, keep unknown as null and never expose a follows-per-visit conversion rate');

/* 6. 혼동 경고 */
const withFollowers=obs.concat([{id:'f1',accountId:'@test_account',postId:null,scope:'account_period',periodStart:'2026-10-17',periodEnd:'2026-11-15',observedAt:'2026-11-15T23:45:00.000Z',timezone:'Asia/Seoul',source:'프로필 화면',status:'수동 입력',metrics:{totalFollowers:1286}},{id:'f2',accountId:'@test_account',postId:null,scope:'account_period',periodStart:'2026-10-17',periodEnd:'2026-11-15',observedAt:'2026-11-15T23:46:00.000Z',timezone:'Asia/Seoul',source:'인사이트 화면',status:'수동 입력',metrics:{totalFollowers:1239}}]);
const w=FG.fgWarnings(withFollowers);
assert.ok(w.some(x=>x.kind==='daily-vs-period'&&/182,000회/.test(x.text)&&/180,000명/.test(x.text)));assert.ok(w.some(x=>x.kind==='follower-mismatch'&&/1,286명/.test(x.text)&&/1,239명/.test(x.text)));assert.ok(w.some(x=>x.kind==='no-backcalc'));
assert.equal(FG.fgAccount(withFollowers).followers.length,2);
ok('warns when a one-day view count looks like the 30-day viewer count and when follower totals differ by screen, keeping both');

/* 7. 병목 분석 */
const b=FG.fgBottleneck(hum,rows);
assert.equal(b.stage,2);assert.ok(b.facts.length>=4&&b.hypotheses.length&&b.missing.length&&b.next.length);
assert.ok(b.hypotheses.some(x=>/가설/.test(x)));assert.ok(b.missing.some(x=>/재참여/.test(x))&&b.missing.some(x=>/문의/.test(x)));
assert.ok(!JSON.stringify(b).match(/업계 평균은|성공 점수는/));
const few=FG.fgBottleneck(hum,rows.filter(r=>['HumorPost01','ExplainPost1'].includes(r.postId)));assert.equal(few.stage,null);assert.ok(few.missing.some(x=>/3건 이상 필요/.test(x)));
ok('the bottleneck view separates facts, hypotheses, missing evidence and next experiments and compares only against my own posts');

/* 8. 후속 글 3개 추천 */
const rec=FG.fgRecommend(hum,rows);
assert.deepEqual(rec.map(c=>c.type),['유입형','전문성형','연재형']);
for(const c of rec){assert.ok(/\(by 메타\)$/.test(c.title));assert.ok(c.basis.postId==='HumorPost01'&&/120,000회/.test(c.basis.observed));for(const k of ['reader','problem','newContent','followReason','nextAction','practice'])assert.ok(c[k]&&c[k].length>5,k);assert.ok(/가설/.test(c.hypothesis));assert.ok(/완료 기준/.test(c.practice));assert.ok(!/팔로우하세요/.test(c.followReason));}
assert.equal(new Set(rec.map(c=>c.newContent)).size,3);
ok('recommends one inflow, one expertise and one series candidate, each with basis, reader problem, new content, follow reason, next action and a hypothesis label');

/* 9. 작성 규칙 점검과 제작 메모 유출 */
assert.ok(FG.fgMemoLeak('웃긴 글\n대중적인 공감과 바이럴을 노리는 글').length);assert.equal(FG.fgMemoLeak('나: 숙제 다 했어?\nAI: 아직 질문도 안 했는데요.').length,0);assert.equal(FG.fgMemoLeak('입문자를 위한 글입니다.').length,0);
const good=FG.fgDraftChecks('숙제는 AI가 했는데 혼은 내가 났다 (by 메타)','나: 숙제 다 했어?\nAI: 아직 질문도 안 하셨는데요.\n\n쉽게 말하면 질문이 먼저다.\n\n해보기\n질문 한 줄을 넣어 보기. 답이 표로 나오면 완료.\n\n다음 글에서는 질문을 고치는 법을 다룬다.','GitHub https://github.com/example/repo');
assert.ok(good.every(x=>x.ok),JSON.stringify(good.filter(x=>!x.ok)));
const bad=FG.fgDraftChecks('제목만 있음','이 글은 설명문으로 시작한다\n대중적인 공감과 바이럴을 노리는 글\n팔로우하세요 팔로우 부탁 https://github.com/a/b','');
const k=n=>bad.find(x=>x.key===n);assert.equal(k('meta').ok,false);assert.equal(k('memo').ok,false);assert.ok(!k('memo').warn);assert.equal(k('beg').ok,false);assert.equal(k('value').warn,true);assert.equal(k('split').ok,false);assert.equal(k('practice').ok,false);
assert.equal(FG.fgDraftChecks('t (by 메타)','가'.repeat(501),'').find(x=>x.key==='len').ok,false);
ok('draft checks block leaked production memos and flag repeated follow requests, missing next value, missing practice and GitHub links in the body');

/* 10. 24시간, 72시간 점검표 */
const wl=FG.fgWatch(state.posts,obs,'2026-11-16T03:00:00.000Z',7);
const wh=wl.find(x=>x.postId==='HumorPost01'),wn=wl.find(x=>x.postId==='NoConvPost01');
assert.equal(wh.has24,true);assert.equal(wh.has72,false);assert.equal(wh.due,false);assert.equal(wn.due,false);assert.match(wn.need,/24시간이 지나면/);
assert.ok(!wl.some(x=>x.postId==='ExplainPost1'));
const late=FG.fgWatch(state.posts,obs,'2026-11-18T03:00:00.000Z',7);assert.equal(late.find(x=>x.postId==='NoConvPost01').due,true);assert.match(late.find(x=>x.postId==='HumorPost01').need,/72시간 값/);
ok('the watch list asks for 24h and 72h visit and follow values only when they are due and missing');

/* 11. 저장 규칙: 보고서 자동 추가는 기본 OFF, 사용자 선택만 저장 */
const s2=FG.fgEmptyStore();assert.equal(s2.settings.autoAddReports,false);
assert.throws(()=>addReport(s2,{title:'자동',body:'본문',auto:true},NOW),e=>e.status===403);
assert.throws(()=>addReport(s2,{title:'확인 없음',body:'본문'},NOW),e=>e.status===400);
const r1=addReport(s2,{title:'스레드 분석',body:'본문\n둘째 줄',userConfirmed:true},NOW);assert.equal(r1.savedBy,'사용자 선택');assert.equal(r1.visibility,'private');
assert.throws(()=>addReport(s2,{title:'스레드 분석',body:'본문\n둘째 줄',userConfirmed:true},NOW),e=>e.status===409);
s2.settings.autoAddReports=true;assert.equal(addReport(s2,{title:'자동 2',body:'본문',auto:true},NOW).savedBy,'자동 추가');
addObservation(s2,base,NOW);assert.throws(()=>addObservation(s2,base,NOW),e=>e.status===409);assert.throws(()=>addObservation(s2,{...base,metrics:{views:-5}},NOW),e=>e.status===400);
ok('reports are saved only on user choice while auto-add is off, duplicates are refused and observations are append-only');

/* 11-2. 팔로워 목표: 같은 출처의 최근 관측만 쓰고, 예측은 만들지 않는다 */
{
 const g0=FG.fgGoal(null,obs);assert.equal(g0.ok,false);assert.match(g0.reason,/전체 팔로워 관측이 없어/);
 const g1=FG.fgGoal(null,withFollowers);assert.equal(g1.assumed,true);assert.equal(g1.baseline,1286);assert.equal(g1.target,2286);assert.equal(g1.current,1286);assert.equal(g1.remaining,1000);assert.equal(g1.reached,false);assert.equal(g1.pct,0);
 const later=withFollowers.concat([{id:'f3',accountId:'@test_account',postId:null,scope:'account_daily',periodStart:'2026-11-20',periodEnd:'2026-11-20',observedAt:'2026-11-20T00:00:00.000Z',timezone:'Asia/Seoul',source:'프로필 화면',status:'수동 입력',metrics:{totalFollowers:1486}},{id:'f4',accountId:'@test_account',postId:null,scope:'account_daily',periodStart:'2026-11-21',periodEnd:'2026-11-21',observedAt:'2026-11-21T00:00:00.000Z',timezone:'Asia/Seoul',source:'인사이트 화면',status:'수동 입력',metrics:{totalFollowers:1300}}]);
 const g2=FG.fgGoal({target:2286,baselineValue:1286,baselineAt:'2026-11-15T23:45:00.000Z',baselineSource:'프로필 화면',setAt:NOW},later);
 assert.equal(g2.assumed,false);assert.equal(g2.current,1486);assert.equal(g2.gained,200);assert.equal(g2.remaining,800);assert.equal(g2.pct,20);
 assert.equal(FG.fgGoal({target:1000,baselineValue:900,baselineSource:'프로필 화면'},later).reached,true);
 assert.ok(!/예상일|도달 예정/.test(JSON.stringify(g2)+FG.fgGoalText(g2)));
 assert.deepEqual(FG.fgValidateGoal({target:2286,baselineValue:1286},NOW),[]);assert.ok(FG.fgValidateGoal({target:0},NOW).length);assert.ok(FG.fgValidateGoal({target:10.5},NOW).length);
 ok('the follower goal uses only the latest observation from the same source as its baseline, marks an unsaved goal as assumed and never predicts a date');

 /* 11-3. 결론과 시사점, 프롬프트 */
 const c=FG.fgConclusion(withFollowers,rows,g1,wl);
 assert.match(c.conclusion,/노출은 확보됐지만/);assert.match(c.conclusion,/1,000명 남았습니다/);assert.ok(c.implications.length>=4&&c.implications.every(x=>x.text&&x.action));
 assert.ok(c.implications.some(x=>/조회 1만 회당 순 팔로워/.test(x.text)&&/전환율 아님/.test(x.text)));assert.ok(c.implications.some(x=>/충성 독자는 아닙니다/.test(x.text)));assert.match(c.basis,/인과가 아니/);
 const empty=FG.fgConclusion([],[],FG.fgGoal(null,[]),[]);assert.match(empty.conclusion,/아직 말할 수 없습니다/);assert.ok(empty.implications.length>=2);
 const ctxP={conclusion:c,goal:g1,pick:rec[1],accountId:'@test_account',topic:'AI 교육'};
 const wp=FG.fgWritingPrompt(ctxP);
 for(const s of ['팔로워 성장과 독자 재참여','[목표]','[시사점]','[이번 글의 방향: 전문성형]','(by 메타)','500자 이내','완료 기준','댓글 영역','게시, 댓글 등록, 팔로우, 프로필 수정은 하지 않는다','AI 교육'])assert.ok(wp.includes(s),s);
 assert.ok(FG.fgWritingPrompt({...ctxP,pick:null}).includes('유입형(누구나 아는 상황과 반전)'));
 const br=FG.fgPromptBrief(ctxP);assert.ok(Array.from(br).length<900&&br.includes('글에 그대로 쓰지 말고 반영')&&br.includes('전문성형'));
 const cp=FG.fgCodingPrompt(ctxP);
 for(const s of ['자동 게시 재개, 실제 게시·댓글·팔로우·프로필 수정 권한은 부여하지 않는다','CLAUDE.md','[이미 구현된 것(다시 만들지 말 것)]','[다음 개선 작업(우선순위 순)]','node sync-interactions.mjs','follower-growth.json','privacyAudit: passed','[완료 보고]'])assert.ok(cp.includes(s),s);
 assert.ok(!/—/.test(wp+cp));
 ok('the conclusion always comes with implications and actions, and the writing and coding prompts carry the goal, implications, chosen candidate and the no-posting limits');

 /* 11-4. 운영 방침과 1·2·3단계 지침 */
 const dirs=[{text:'조회보다 실효 수치(프로필 방문, 팔로우, 강의 링크 클릭, 문의)로의 전환을 본다.'},'최종 목표는 유료 강의 판매(제휴 수수료)다.'];
 const gd=FG.fgGuidance({...ctxP,directives:dirs});assert.equal(gd.directives.length,2);
 const t1=FG.fgGuidanceText(gd,1),t2=FG.fgGuidanceText(gd,2),t3=FG.fgGuidanceText(gd,3);
 for(const t of [t1,t2,t3]){assert.ok(t.includes('운영 방침:')&&t.includes('유료 강의 판매')&&t.includes('실효 수치')&&t.includes('글에 그대로 쓰지 말 것'));assert.ok(Array.from(t).length<=2200);}
 assert.ok(t1.includes('1. 해외 인기글 조사')&&t1.includes('해외 글에는 팔로우 데이터가 없으므로'));assert.ok(t2.includes('2. 내 글 반응 분석')&&t2.includes('조회 1만 회당 프로필 방문과 팔로우 순')&&t2.includes('한두 건을 골라'));assert.ok(t3.includes('4. 스레드 자동화')&&t3.includes('이번 글의 방향(전문성형)')&&t3.includes('게시는 하지 않고'));
 assert.ok(!t1.includes('이번 글의 방향'));assert.ok(Array.from(FG.fgGuidanceText(gd,2,300)).length<=300);
 assert.ok(FG.fgWritingPrompt({...ctxP,directives:dirs}).includes('[운영 방침]')&&FG.fgCodingPrompt({...ctxP,directives:dirs}).includes('유료 강의 판매'));
 assert.deepEqual(FG.fgValidateDirective({text:'조회보다 팔로우를 본다',userConfirmed:true}),[]);assert.ok(FG.fgValidateDirective({text:'짧',userConfirmed:true}).length);assert.ok(FG.fgValidateDirective({text:'조회보다 팔로우를 본다'}).length);
 assert.deepEqual(FG.fgValidateObs({...base,postId:null,scope:'account_period',periodStart:'2026-10-17',periodEnd:'2026-11-15',metrics:{inquiries:2,sales:0}},NOW),[]);assert.equal(FG.fgFmt('inquiries',2),'2건');
 ok('saved directives and per-step rules are attached to the guidance text for steps 1, 2 and 3 within the size limit, and inquiries and sales can be recorded');

 /* 11-5. 유료 강의 판매: 단계별 관측값, 강의 등록, 결론 */
 const fun0=FG.fgFunnel(withFollowers);
 const sv=k=>fun0.stages.find(s=>s.key===k);
 assert.equal(sv('views').text,'400,000회');assert.equal(sv('linkClicks').text,'29회');assert.equal(sv('inquiries').text,'미확인');assert.equal(sv('sales').value,null);assert.equal(sv('totalFollowers').value,1239);
 assert.ok(Math.abs(fun0.linkPer10k-0.725)<0.001);assert.ok(!('conversion' in fun0)&&fun0.stages.every(s=>!('rate' in s)));
 const sc0=FG.fgSalesConclusion(fun0,[],g1);assert.match(sc0.conclusion,/아직 등록되지 않았습니다/);assert.match(sc0.conclusion,/아직 확인되지 않았습니다/);assert.ok(sc0.implications.some(x=>/제휴 판매/.test(x.text)));assert.match(sc0.basis,/추정하지 않으며/);
 const biz=withFollowers.concat([{id:'b1',accountId:'@test_account',postId:null,scope:'account_period',periodStart:'2026-11-10',periodEnd:'2026-11-16',observedAt:'2026-11-16T02:00:00.000Z',timezone:'Asia/Seoul',source:'직접 집계',status:'수동 입력',metrics:{inquiries:2,sales:0}}]);
 const fun1=FG.fgFunnel(biz);assert.equal(fun1.stages.find(s=>s.key==='inquiries').text,'2건');assert.equal(fun1.stages.find(s=>s.key==='sales').text,'0건');assert.equal(fun1.stages.find(s=>s.key==='views').text,'400,000회');
 const course={name:'AI 실무 입문',provider:'가상 회사',url:'https://example.com/course',price:99000,commission:'판매가의 20%',status:'확정',userConfirmed:true};
 assert.deepEqual(FG.fgValidateCourse(course),[]);assert.ok(FG.fgValidateCourse({...course,price:null}).length);assert.ok(FG.fgValidateCourse({...course,userConfirmed:false}).length);assert.deepEqual(FG.fgValidateCourse({name:'미정 강의',status:'미확정',userConfirmed:true}),[]);assert.ok(FG.fgValidateCourse({...course,url:'http://example.com'}).length);
 assert.match(FG.fgSalesConclusion(fun1,[{...course}],g1).conclusion,/확정된 강의 1건/);assert.match(FG.fgSalesConclusion(fun1,[{name:'미정',status:'미확정'}],g1).conclusion,/모두 미확정/);
 const gNo=FG.fgGuidanceText(FG.fgGuidance({...ctxP,directives:[],courses:[]}),3),gYes=FG.fgGuidanceText(FG.fgGuidance({...ctxP,directives:[],courses:[course]}),3);
 assert.ok(gNo.includes('강의 판매, 가격, 할인을 언급하지 않는다'));assert.ok(gYes.includes('AI 실무 입문')&&gYes.includes('제휴 판매임을 표시'));assert.ok(!FG.fgGuidanceText(FG.fgGuidance({...ctxP,courses:[course]}),1).includes('판매 안내'));
 ok('the sales view shows staged observations without cross-stage conversion rates, registers only user-confirmed courses, and lets step 3 mention a course only when one is confirmed');
}

/* 12. 서버 경로(임시 폴더, 임의 포트) */
function req(baseUrl,p,{method='GET',headers={},body=null}={}){return new Promise((resolve,reject)=>{const u=new URL(baseUrl);const r=http.request({host:u.hostname,port:u.port,path:p,method,headers},res=>{let t='';res.on('data',c=>t+=c);res.on('end',()=>resolve({status:res.statusCode,json:(()=>{try{return JSON.parse(t);}catch{return null;}})()}));});r.on('error',reject);if(body)r.write(body);r.end();});}
{
 const box=await startIsolatedOffice(here,{});
 try{
  const host=new URL(box.base).host,H={Origin:'http://'+host,'Content-Type':'application/json'};
  let r=await req(box.base,'/api/follower');assert.equal(r.status,200);assert.equal(r.json.settings.autoAddReports,false);assert.equal(r.json.reports.length,0);
  r=await req(box.base,'/api/follower/report',{method:'POST',headers:H,body:JSON.stringify({title:'자동 보고',body:'본문',auto:true})});assert.equal(r.status,403);
  r=await req(box.base,'/api/follower/report',{method:'POST',headers:H,body:JSON.stringify({title:'사용자 보고',body:'본문',userConfirmed:true})});assert.equal(r.status,201);assert.equal(r.json.store.reports.length,1);
  r=await req(box.base,'/api/follower/observation',{method:'POST',headers:H,body:JSON.stringify({...base,observedAt:new Date(Date.now()-3600000).toISOString()})});assert.equal(r.status,201);
  r=await req(box.base,'/api/follower/observation',{method:'POST',headers:H,body:JSON.stringify({...base,metrics:{views:'많음'}})});assert.equal(r.status,400);
  r=await req(box.base,'/api/follower/report',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://evil.example'},body:JSON.stringify({title:'x',body:'y',userConfirmed:true})});assert.equal(r.status,403);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({autoAddReports:true})});assert.equal(r.status,200);assert.equal(r.json.settings.autoAddReports,true);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({goal:{target:2286,baselineValue:1286,baselineSource:'프로필 화면'}})});assert.equal(r.status,200);assert.equal(r.json.settings.goal.target,2286);assert.equal(r.json.settings.autoAddReports,true);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({goal:{target:3000,baselineValue:1286}})});assert.equal(r.json.settings.goal.target,3000);assert.equal(r.json.settings.goalHistory.length,1);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({goal:{target:-1}})});assert.equal(r.status,400);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({directive:{text:'최종 목표는 유료 강의 판매(제휴 수수료)다.',userConfirmed:true}})});assert.equal(r.status,200);assert.equal(r.json.settings.directives.length,1);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({directive:{text:'최종 목표는 유료 강의 판매(제휴 수수료)다.',userConfirmed:true}})});assert.equal(r.status,409);
  r=await req(box.base,'/api/follower/settings',{method:'POST',headers:H,body:JSON.stringify({directive:{text:'확인 없이 저장하려는 방침'}})});assert.equal(r.status,400);
  r=await req(box.base,'/api/follower/guidance?step=2');assert.equal(r.status,200);assert.equal(r.json.step,2);assert.ok(r.json.text.includes('유료 강의 판매')&&r.json.text.includes('2. 내 글 반응 분석'));
  r=await req(box.base,'/api/follower/guidance');assert.ok(r.json.text[1]&&r.json.text[3]&&r.json.directives.length===1);assert.ok(r.json.text[3].includes('강의 판매, 가격, 할인을 언급하지 않는다'));
  r=await req(box.base,'/api/follower/course',{method:'POST',headers:H,body:JSON.stringify({name:'가상 강의',status:'확정',userConfirmed:true})});assert.equal(r.status,400);
  r=await req(box.base,'/api/follower/course',{method:'POST',headers:H,body:JSON.stringify({name:'가상 강의',status:'미확정',userConfirmed:true})});assert.equal(r.status,201);
  r=await req(box.base,'/api/follower/course',{method:'POST',headers:H,body:JSON.stringify({name:'가상 강의',provider:'가상 회사',url:'https://example.com/c',price:50000,commission:'판매가의 10%',status:'확정',userConfirmed:true})});assert.equal(r.status,201);assert.equal(r.json.store.courses.length,2);assert.equal(r.json.store.courses.filter(c=>!c.replacedBy).length,1);
  r=await req(box.base,'/api/follower/guidance?step=3');assert.ok(r.json.text.includes('가상 강의'));
  r=await req(box.base,'/api/follower');assert.equal(r.json.observations.length,1);assert.equal(r.json.reports.length,1);assert.equal(r.json.settings.goal.target,3000);
  const stateAfter=await fs.readFile(path.join(box.root,'state.json'),'utf8'),stateSrc=await fs.readFile(path.join(here,'state.json'),'utf8');assert.equal(stateAfter,stateSrc);
  ok('the server saves reports and observations to follower-growth.json, refuses auto reports while off and foreign origins, and leaves state.json untouched');
 }finally{await box.close();}
}
{
 const box=await startIsolatedOffice(here,{OFFICE_PASSWORD:'pw-for-test',OFFICE_READONLY:'1'});
 try{
  const host=new URL(box.base).host,A='Basic '+Buffer.from('u:pw-for-test').toString('base64');
  let r=await req(box.base,'/api/follower',{headers:{Authorization:A}});assert.equal(r.status,200);
  r=await req(box.base,'/api/follower/report',{method:'POST',headers:{Authorization:A,Origin:'http://'+host,'Content-Type':'application/json'},body:JSON.stringify({title:'x',body:'y',userConfirmed:true})});assert.equal(r.status,403);
  ok('read-only mode allows reading follower data but refuses saving');
 }finally{await box.close();}
}
console.log(JSON.stringify({passed:checks.length,checks},null,1));
