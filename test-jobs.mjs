import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {startIsolatedOffice} from './test-isolation.mjs';
import {pristineState} from './test-pristine.mjs';
import {xId,tgRef,threadsRef,repoName,parseViews} from './jobs.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const checks=[];const ok=n=>checks.push({name:n,status:'passed'});
const real=JSON.parse(await fs.readFile(path.join(here,'fixtures','state-fixture.json'),'utf8'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// ---------- 가짜 상대 서버 ----------
const seen=[];let delay=0,mode={};
const fake=http.createServer(async(req,res)=>{
 seen.push({url:req.url,ua:req.headers['user-agent']});if(delay)await sleep(delay);
 const send=(s,b,t='application/json')=>{res.writeHead(s,{'content-type':t});res.end(typeof b==='string'?b:JSON.stringify(b));};
 let m;
 if((m=/^\/github\/repos\/([\w.-]+)\/([\w.-]+)$/.exec(req.url))){const n=m[1]+'/'+m[2];if(mode.githubLimit)return send(403,{message:'rate limit'});if(mode.github404&&mode.github404===n)return send(404,{});if(mode.github500&&mode.github500===n)return send(500,'boom','text/plain');return send(200,{full_name:n,stargazers_count:50000+n.length,license:{spdx_id:'MIT'},pushed_at:'2026-11-14T10:00:00Z',archived:false});}
 if(req.url.startsWith('/hn/api/v1/items/')){return send(200,{id:1,title:'x',points:420});}
 if(req.url.startsWith('/hn/api/v1/search')&&mode.hnEmpty){return send(200,{hits:[]});}
 if((m=/^\/tg\/s\/([\w]+)$/.exec(req.url))){if(mode.tgEmpty)return send(200,'<html></html>','text/html');const ch=m[1];const blk=(id,txt,v)=>'<div data-post="'+ch+'/'+id+'" class="x"><div class="tgme_widget_message_text js-message_text">'+txt+'</div><span class="tgme_widget_message_views">'+v+'</span><time datetime="2026-11-13T10:00:00+00:00"></time></div>';return send(200,blk((mode.tgBase||9000)+1,'AI tutor for students: 새 수업 사례','3.2K')+blk((mode.tgBase||9000)+2,'점심 메뉴 이야기','900')+blk((mode.tgBase||9000)+3,'ChatGPT 교육 활용법 정리','1.1K'),'text/html');}
 if(req.url.startsWith('/devto/api/articles')){return send(200,[{id:5551+(mode.devBump||0),title:'Teaching students with AI tutors',url:'https://dev.to/x/teaching-students-'+(5551+(mode.devBump||0)),description:'AI classroom',positive_reactions_count:88,comments_count:7,published_at:'2026-11-12T00:00:00Z',user:{username:'devx'}},{id:5552,title:'Rust tips',url:'https://dev.to/x/rust-5552',description:'no',positive_reactions_count:500,comments_count:1,published_at:'2026-11-12T00:00:00Z',user:{username:'devy'}}]);}
 if(req.url.startsWith('/github/search/repositories')){return send(200,{items:[{full_name:'edu/ai-tutor-kit',description:'AI tutor for students',stargazers_count:321,owner:{login:'edu'},pushed_at:'2026-11-10T00:00:00Z'}]});}
 if(req.url.startsWith('/hn/api/v1/search')){return send(200,{hits:[{objectID:'111',title:'One AI Tutor Per Child test',url:'https://example.org/a',points:420,num_comments:90,author:'a',created_at:'2026-11-10T00:00:00Z'},{objectID:'222',title:'Unrelated cooking story',points:900,num_comments:5,author:'b',created_at:'2026-11-10T00:00:00Z'},{objectID:'333',title:'ChatGPT helps students study',url:'https://example.org/b',points:310,num_comments:40,author:'c',created_at:'2026-11-11T00:00:00Z'},{objectID:'bad/id',title:'AI tutor evil id',points:999}]});}
 if((m=/^\/tg\/([\w]+)\/(\d+)\?embed=1&mode=tme$/.exec(req.url))){return send(200,'<div class="tgme_widget_message_views">'+(mode.tgViews||'9.99K')+'</div>','text/html');}
 if(req.url.startsWith('/x/tweet-result')){return send(200,{favorite_count:mode.xLikes??20000,conversation_count:777});}
 if((m=/^\/threads\/@([\w.]+)\/post\/([\w-]+)$/.exec(req.url))){if(mode.threads404===m[2])return send(404,'nope','text/html');return send(200,'<meta property="og:title" content="x">','text/html');}
 send(404,{error:'unknown'});
});
await new Promise(r=>fake.listen(0,'127.0.0.1',r));const fakeBase='http://127.0.0.1:'+fake.address().port;

const box=await startIsolatedOffice(here,{OFFICE_UPSTREAM_BASE:fakeBase});await fs.writeFile(path.join(box.root,'state.json'),JSON.stringify(pristineState(real)));
const api=async(p,o={})=>{const r=await fetch(box.base+p,{...o,headers:{...(o.method==='POST'?{'Content-Type':'application/json',Origin:box.base}:{}),...(o.headers||{})}});let j=null;try{j=await r.json();}catch{}return {status:r.status,body:j};};
const post=(p,b)=>api(p,{method:'POST',body:JSON.stringify(b||{})});
const wait=async(id,ms=30000)=>{const t=Date.now();for(;;){const r=await api('/api/jobs/'+id);if(r.body.status!=='running')return r.body;if(Date.now()-t>ms)throw new Error('job timeout');await sleep(150);}};
const stateOf=async()=>JSON.parse(await fs.readFile(path.join(box.root,'state.json'),'utf8'));
const hashState=async()=>createHash('sha256').update(await fs.readFile(path.join(box.root,'state.json'))).digest('hex');
try{
 // 주소 해석 단위
 assert.equal(xId('https://x.com/a/status/1879633485004165375'),'1879633485004165375');assert.equal(xId('https://evil.example/a/status/1879633485004165375'),null);assert.equal(xId('https://x.com.evil.example/a/status/18796334850'),null);
 assert.deepEqual(tgRef('https://t.me/ai_for_english_teachers/144'),{ch:'ai_for_english_teachers',id:'144'});assert.equal(tgRef('https://t.me/../etc/1'),null);
 assert.deepEqual(threadsRef('https://www.threads.com/@bryanaiphd_/post/DfuCMGCIOGV'),{user:'bryanaiphd_',id:'DfuCMGCIOGV'});assert.equal(threadsRef('https://www.threads.com.evil/@a/post/DfuCMGCIOGV'),null);
 assert.equal(repoName('janestreet/agent_skills'),'janestreet/agent_skills');assert.equal(repoName('../x'),null);assert.equal(repoName('a/b/c'),null);
 assert.equal(parseViews('1.63K'),1630);assert.equal(parseViews('3.1M'),3100000);assert.equal(parseViews('8,080'),8080);assert.equal(parseViews('abc'),null);ok('url parsers accept only exact formats and reject look-alike hosts');

 assert.deepEqual((await api('/api/jobs?kind=research')).body.items,[]);assert.equal((await api('/api/jobs?kind=bogus')).status,400);assert.equal((await post('/api/jobs',{kind:'bogus'})).status,400);ok('empty list and unknown kind');
 const cross=await fetch(box.base+'/api/jobs',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:'{"kind":"research"}'});assert.equal(cross.status,403);ok('cross-origin start is rejected');

 // 1) 느린 상대 + 중복 시작 + 중단: 상태 불변
 delay=250;const before=await hashState();
 const a=await post('/api/jobs',{kind:'research'});assert.equal(a.status,201);const id1=a.body.id;
 const dup=await post('/api/jobs',{kind:'research'});assert.equal(dup.status,200);assert.equal(dup.body.existing,true);assert.equal(dup.body.id,id1);ok('second start while running returns the same job');
 await sleep(900);const mid=(await api('/api/jobs/'+id1)).body;assert.equal(mid.status,'running');assert(mid.steps.length>=2&&mid.progress.total>0&&mid.progress.done<mid.progress.total);ok('running job exposes steps and progress while it works');
 const c=await post('/api/jobs/'+id1+'/cancel');assert.equal(c.status,202);const fin=await wait(id1);assert.equal(fin.status,'cancelled');assert(fin.steps.some(s=>/중단/.test(s.text)));assert.equal(await hashState(),before);ok('cancel stops the job and leaves state.json untouched');
 assert.equal((await post('/api/jobs/'+id1+'/cancel')).status,409);

 // 2) 정상 실행
 delay=0;seen.length=0;mode={};
 const r2=await post('/api/jobs',{kind:'research'});const done2=await wait(r2.body.id);assert.equal(done2.status,'done',JSON.stringify(done2.steps.slice(-3)));
 assert(done2.steps.some(s=>/GitHub|★/.test(s.text)&&s.level==='ok'));assert(done2.steps.some(s=>/Telegram/.test(s.text)&&/9,990|9\.99K/.test(s.text)));assert(done2.steps.some(s=>/X ·|X \·/.test(s.text)||/좋아요 20,000/.test(s.text)));assert(done2.steps.some(s=>/Threads/.test(s.text)));assert(done2.steps.some(s=>/반영 완료/.test(s.text)));assert.equal(done2.progress.done,done2.progress.total);
 const s2=await stateOf(),gt=s2.globalTopic;assert.equal(gt.updates[0].from,'앱 조사 실행');assert(gt.seeds.filter(x=>!x.auto).every(x=>x.github.observed.stars>=50000));assert(gt.seeds.filter(x=>!x.auto).every(x=>x.github.history&&x.github.history.length>=2));{const au=gt.seeds.filter(x=>x.auto);assert(au.length>=1,'조사 실행이 새 글감을 추가해야 한다');assert(au.every(x=>x.id.startsWith('auto-')&&x.verification.status==='자동 수집, 내용 미확인'&&x.hn.points>=1&&x.addedRun===gt.updates[0].id&&x.history.length===1));assert(au.some(x=>x.id==='auto-hn-111')&&au.some(x=>x.platform==='Telegram')&&au.some(x=>x.platform==='dev.to')&&au.some(x=>x.platform==='GitHub'),'모든 출처의 최고 글이 추가된다');assert.deepEqual(au.filter(x=>x.topPick).map(x=>x.id),['auto-hn-111'],'기준 대비 배율이 가장 큰 글 1건이 최고 인기로 표시된다');assert(gt.updates[0].autoAdded.length===au.length);assert(gt.candidates.filter(c=>c.promotedSeedId).every(c=>/^글감으로 자동 추가/.test(c.status)&&gt.seeds.some(s=>s.id===c.promotedSeedId)));assert(gt.candidates.every(c=>c.status!=='후보'),JSON.stringify(gt.candidates.filter(c=>c.status==='후보').map(c=>[c.id,c.url,c.status,c.foundRun])));console.log('auto-added seeds',au.length);}
 assert(gt.candidates.some(x=>x.id==='hn-111')&&gt.candidates.some(x=>x.id==='hn-333'));assert(!gt.candidates.some(x=>/cooking|evil/.test(x.title)));ok('research run reports every step, updates GitHub stars, adds only relevant HN candidates');
 const tgSeed=gt.seeds.find(x=>x.platform==='Telegram');assert.equal(tgSeed.metrics.views,9990);assert.equal(tgSeed.history.length,2);const xs=gt.seeds.find(x=>x.platform==='X'&&x.id==='x-nigeria-rct');assert.equal(xs.metrics.likes,20000);assert.equal(xs.metrics.replies,777);ok('telegram views and X likes/replies are appended to history');
 assert(seen.every(r=>r.ua&&/AItutor21/.test(r.ua)));assert(seen.every(r=>/^\/(github|hn|tg|x|threads|devto)\//.test(r.url)));assert(!seen.some(r=>/evil|\.\./.test(r.url)));ok('only the allowed upstream paths were requested');
 // 3) 후보 재실행: 점수 변동만 기록, 중복 후보 없음
 const r3=await post('/api/jobs',{kind:'research'});await wait(r3.body.id);const s3=await stateOf();{const ids=s3.globalTopic.candidates.map(x=>x.id);assert.equal(new Set(ids).size,ids.length);assert(ids.includes('hn-111')&&ids.includes('hn-333'));assert(s3.globalTopic.seeds.length>s2.globalTopic.seeds.length,'조사 실행은 새 글을 최소 1건 추가한다');assert.equal(s3.globalTopic.updates.length,s2.globalTopic.updates.length+1);ok('second run keeps history, never duplicates, and still adds at least one new item');}

 // 4) 오류 응답: 404 / 500 / 한도
 mode={github404:'janestreet/agent_skills',tgViews:'1K'};const r4=await post('/api/jobs',{kind:'research'});const d4=await wait(r4.body.id);assert.equal(d4.status,'done');assert(d4.steps.some(s=>s.level==='warn'&&/janestreet\/agent_skills/.test(s.text)&&/찾지 못함/.test(s.text)));assert(d4.result.warnings>=1);ok('a 404 repo is reported as a warning and the run continues');
 mode={githubLimit:true};const r5=await post('/api/jobs',{kind:'research'});const d5=await wait(r5.body.id);assert(d5.steps.some(s=>/요청 한도/.test(s.text)));assert(d5.steps.filter(s=>/건너뜀/.test(s.text)).length>=1);assert.equal(d5.status,'done');ok('GitHub rate limit stops further repo calls but not the rest');

 // 5) 허용되지 않은 주소는 요청하지 않는다
 {const st=await stateOf();st.globalTopic.seeds[0].url='https://evil.example/a/status/1879633485004165375';st.globalTopic.seeds[0].github.name='../../etc';await fs.writeFile(path.join(box.root,'state.json'),JSON.stringify(st));seen.length=0;mode={};
  const r=await post('/api/jobs',{kind:'research'});const d=await wait(r.body.id);assert(!seen.some(x=>/evil|etc/.test(x.url)));assert(d.steps.some(s=>/형식 오류|자동 확인 대상이 아님/.test(s.text)));ok('look-alike url and bad repo name are never requested');}

 // 6) 내 글 확인
 mode={threads404:'DfBad000000'};{const st=await stateOf();st.posts.push({id:'DfBad000000',title:'사라진 글',status:'published-observed',publishedAt:'2026-11-01T00:00:00+09:00',metrics:[],permalink:'https://www.threads.com/@bryanaiphd_/post/DfBad000000'});await fs.writeFile(path.join(box.root,'state.json'),JSON.stringify(st));}
 seen.length=0;const m1=await post('/api/jobs',{kind:'mine'});const dm=await wait(m1.body.id);assert.equal(dm.status,'done');assert(dm.steps.some(s=>/로그인된 Threads 인사이트/.test(s.text)));assert(dm.steps.some(s=>s.level==='warn'&&/사라진 글/.test(s.text)&&/404/.test(s.text)));assert(seen.every(x=>/^\/threads\/@bryanaiphd_\//.test(x.url)));
 const sm=await stateOf();assert.equal(sm.mineUpdates[0].from,'앱 확인 실행');assert(/문제 1건/.test(sm.mineUpdates[0].note));ok('mine job checks only my own post pages, warns on 404, says views need login, logs one line');

 // 7) 직접 입력
 {const st=await stateOf();const p=st.posts.find(x=>x.id==='DftXIt_IPi5');const lastV=p.metrics[p.metrics.length-1].views;
  const bad=await post('/api/jobs',{kind:'mine-manual',payload:{posts:[]}});const db=await wait(bad.body.id);assert.equal(db.result.ok,false);ok('empty manual input changes nothing');
  const h0=await hashState();const ok1=await post('/api/jobs',{kind:'mine-manual',payload:{posts:[{id:'DftXIt_IPi5',views:lastV+10,likes:''},{id:'nope-id',views:5},{id:'DftWRX0oAY8',views:-4},{id:'DfuCMGCIOGV',views:'abc'}],account:{views:170000,viewers:66000,periodStart:'2026-10-16',periodEnd:'2026-11-14'}}});const dm2=await wait(ok1.body.id);
  assert.equal(dm2.status,'done');assert(dm2.steps.some(s=>/모르는 글 ID/.test(s.text)));assert(dm2.steps.filter(s=>/건너뜀/.test(s.text)).length>=3);assert(dm2.result.ok);
  const s=await stateOf();const pp=s.posts.find(x=>x.id==='DftXIt_IPi5');assert.equal(pp.metrics[pp.metrics.length-1].views,lastV+10);assert.equal(s.snapshots[s.snapshots.length-1].metrics.views,170000);assert.equal(s.mineUpdates[0].from,'직접 입력(앱)');assert.notEqual(await hashState(),h0);ok('manual input validates each row, skips bad ones, applies good ones immediately');}

 // 8) verify 작업은 state를 바꾸지 않는다
 {const h=await hashState();const seeds=(await stateOf()).globalTopic.seeds.map(x=>x.id);const r=await post('/api/jobs',{kind:'verify',payload:{seedIds:seeds.slice(1,4)}});const d=await wait(r.body.id);assert.equal(d.status,'done');assert(d.result.data.repos&&Object.keys(d.result.data.repos).length>=1);assert.equal(await hashState(),h);ok('verify job reads GitHub and sources but never writes state');}
// 8b) Hacker News 글도 원글 확인 대상이다
{const au=(await stateOf()).globalTopic.seeds.filter(x=>x.auto).map(x=>x.id);assert(au.length>=1);const gh=(await stateOf()).globalTopic.seeds.find(x=>!x.auto).id;const r=await post('/api/jobs',{kind:'verify',payload:{seedIds:[au[0],gh]}});const d=await wait(r.body.id);assert.equal(d.status,'done');assert.equal(d.result.data.sources[au[0]].ok,true);assert.match(d.result.data.sources[au[0]].note,/Hacker News 글이 있음/);ok('Hacker News seeds are verified through the search host, not skipped');}

 // 9) 기록 보존
 const list=(await api('/api/jobs?kind=research&limit=20')).body.items;assert(list.length>=4);assert(list[0].startedAt>=list[list.length-1].startedAt);const full=(await api('/api/jobs/'+r2.body.id)).body;assert(full.steps.length>5);const files=await fs.readdir(path.join(box.root,'jobs'));assert(files.length>=8);ok('job logs are kept as files and listed newest first');
/* 9) 새 글이 0건이면 범위를 넓혀 최소 1건을 추가한다 */
{delay=0;seen.length=0;mode={hnEmpty:true,tgBase:9100};const before=(await stateOf()).globalTopic.seeds.length;const r=await post('/api/jobs',{kind:'research'});const d=await wait(r.body.id);assert.equal(d.status,'done',JSON.stringify(d.steps.slice(-4)));assert(d.steps.some(s=>/모든 출처에서 인기글을 더 찾습니다/.test(s.text)));const g=(await stateOf()).globalTopic;assert(g.seeds.length>=before+1,'새 글이 최소 1건 추가돼야 한다 '+JSON.stringify(d.steps.slice(-9).map(s=>s.text)));const added=g.seeds.filter(x=>x.auto&&/^auto-tg-.*-91\d\d$/.test(x.id));assert(added.length>=1&&added.length<=2);assert(added.every(x=>x.platform==='Telegram'&&x.hn.label==='Telegram 조회'&&x.hn.points>=1000&&/^https:\/\/t\.me\//.test(x.url)));assert(!g.seeds.some(x=>/점심/.test(x.sourceTitle||x.hookTitle)));ok('empty primary search falls back to Telegram and still adds at least one item, skipping off-topic posts');
 mode={hnEmpty:true,tgEmpty:true,devBump:100};const b2=(await stateOf()).globalTopic.seeds.length;const r2=await post('/api/jobs',{kind:'research'});const d2=await wait(r2.body.id);assert.equal(d2.status,'done');const g2=(await stateOf()).globalTopic;assert(g2.seeds.length>=b2+1);assert(g2.seeds.some(x=>x.auto&&x.platform==='dev.to'&&x.hn.label==='dev.to 반응'&&x.hn.points===88&&/5651$/.test(x.url)));assert(!g2.seeds.some(x=>/Rust/.test(x.sourceTitle||'')));ok('when Telegram is empty too, dev.to supplies the new item');}

}finally{await box.close();await new Promise(r=>fake.close(r));}
const report={at:new Date().toISOString(),passed:checks.length,checks,scope:'isolated data root, temporary port, local fake upstream. No real network.'};
await fs.writeFile(path.join(here,'jobs-test-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:report.passed,names:checks.map(c=>c.name)},null,1));
