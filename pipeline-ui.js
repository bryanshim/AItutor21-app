/* 핵심 5단계 연결 실행: 각 화면 맨 위 버튼 하나로 그 단계를 실행하고, 결과를 JSON 파일로 저장한 뒤 다음 화면으로 이동한다.
 * 다음 단계는 브라우저 기억이 아니라 저장된 파일(pipeline/stepN.json)을 다시 읽어 쓴다. 외부 AI(OpenRouter)로 보내지 않는다.
 * 1 조사 실행(1번 프롬프트의 검색어) → 새로 찾은 글 중 1순위를 4번 글감으로 정함 → step1.json → 2번
 * 2 내 글 확인 → 내 글 분석과 팔로우로 이어진 글 → step2.json → 3번
 * 3 step1·step2를 읽고 기록 갱신, 후속 글 방향 선택 → step3.json → 4번
 * 4 step1·2·3을 읽고 글감의 원문을 읽어 규칙으로 글과 댓글을 만듦 → step4.json → 5번
 * 5 step4를 읽고 등록된 강의로 판매 연결 문구를 만듦 → step5.json (게시하지 않음, 확정 강의가 없으면 판매를 언급하지 않음)
 * 실패하거나 앞 단계 파일이 없으면 다음으로 넘어가지 않고, 자동으로 다시 실행하지 않는다. */
var PF_ORDER=['global','mine','follow','writing','sales'],PF_STEP={global:1,mine:2,follow:3,writing:4,sales:5};
var PF_NAME={global:'1 해외 인기글 조사',mine:'2 내 글 반응 분석',follow:'3 팔로워 늘리기 분석',writing:'4 스레드 자동화',sales:'5 유료 강의 판매'};
var PF_BTN={global:'1단계 실행: 프롬프트로 조사 → 결과 저장 → 2번으로',mine:'2단계 실행: 내 글 확인 → 결과 저장 → 3번으로',follow:'3단계 실행: 1·2번 결과로 분석 → 결과 저장 → 4번으로',writing:'4단계 실행: 1·2·3번 결과로 글 만들기 → 결과 저장 → 5번으로',sales:'5단계 실행: 4번 글로 판매 연결 문구 만들기 → 결과 저장'};
var PF={busy:null,msg:{},res:{},loaded:false,loading:false,err:'',use:null};
/* ---------- 저장된 단계 결과 읽기와 쓰기 ---------- */
function pfFetch(cb){
 if(pub()){if(cb)cb();return;}
 fetch('/api/pipeline',{cache:'no-store'}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});})
  .then(function(j){PF.res=(j&&j.steps)||{};PF.err='';}).catch(function(e){PF.err=String(e.message||e);}).then(function(){PF.loaded=true;if(cb)cb();});
}
function pfSave(step,data,cb){
 fetch('/api/pipeline/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({step:step,data:data})})
  .then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.ok)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});})
  .then(function(j){PF.res[step]=j.saved;cb(null,j.saved);}).catch(function(e){cb(String(e.message||e));});
}
function pfNext(tab){var i=PF_ORDER.indexOf(tab);return i>=0&&i<PF_ORDER.length-1?PF_ORDER[i+1]:null;}
function pfGo(tab){if(typeof stGo==='function')stGo(tab);else{var b=document.querySelector('[data-t="'+tab+'"]');if(b)b.click();}}
function pfRepaint(){try{forceView=true;viewSig=null;render();}catch(e){}}
function pfDone(tab,ok,text){PF.busy=null;PF.msg[tab]={ok:ok,text:text};var nx=pfNext(tab);
 if(ok&&nx){PF.msg[nx]={ok:true,text:'이전 단계('+PF_NAME[tab]+') 결과: '+text};pfGo(nx);}else pfRepaint();}
function pfFail(tab,text){pfDone(tab,false,text+' 다음 단계로 넘어가지 않았습니다. 확인 후 버튼을 다시 눌러 주세요.');}
/* 단계 결과를 파일로 저장한 뒤에만 다음 단계로 넘어간다 */
function pfFinish(tab,data,text){var n=PF_STEP[tab];data.ok=true;data.summary=text;
 pfSave(n,data,function(e){if(e)return pfFail(tab,'결과를 pipeline/step'+n+'.json에 저장하지 못했습니다: '+e+'.');pfDone(tab,true,text+' (pipeline/step'+n+'.json에 저장)');});}
/* 조건이 될 때까지 기다린다(최대 ms) */
function pfWait(test,ms,done){var t0=Date.now();(function tick(){var r=null;try{r=test();}catch(e){r=null;}if(r)return done(r);if(Date.now()-t0>ms)return done(null);setTimeout(tick,400);})();}
/* 서버 작업(jobs.mjs)을 시작하고, 이미 실행 중이거나 시작에 실패하면 멈춘다 */
function pfJob(kind,tab,label,after,payload){
 var s=jb(kind);if(s.busy||(s.job&&s.job.status==='running')){PF.busy=null;PF.msg[tab]={ok:false,text:label+'이(가) 이미 실행 중입니다. 끝난 뒤 다시 눌러 주세요.'};return pfRepaint();}
 jobStart(kind,payload||{},function(job){
  if(!job||job.status!=='done'||(job.result&&job.result.ok===false))return pfFail(tab,label+'이(가) 끝나지 않았습니다('+((job&&job.result&&job.result.text)||(job&&job.status)||'상태 미상')+').');
  load().then(function(){after(job);});
 });
 pfWait(function(){return s.busy?null:{e:s.err};},15000,function(r){if(r&&r.e)pfFail(tab,label+' 시작 실패: '+r.e+'.');});
}
/* ---------- 단계 결과 만들기 ---------- */
function pfSeedBrief(s){if(!s)return null;var m=s.metrics||{};return {id:s.id,title:String(s.sourceTitle||s.hookTitle||''),titleKo:(typeof wsSelTitle==='function')?wsSelTitle(s):String(s.hookTitle||''),platform:s.platform,author:s.author||null,url:s.url,interest:s.hn?glPopText(s):(m.views!=null?'조회 '+glNum(m.views):null),ready:!s.auto,addedAt:s.addedAt||null};}
/* 1번이 4번으로 넘길 글감: 이번 조사에서 새로 찾은 글 중 1순위. 새 글이 없으면 준비된 글감 중 추천 1순위. */
function pfHandOff(job){
 var id=job&&job.result&&job.result.updateId,fr={list:[],top:null};try{if(id)fr=plFresh(glSeeds(),(S&&S.globalTopic&&S.globalTopic.updates)||[],id);}catch(e){}
 var s=fr.top,fresh=!!s;
 if(!s){var pr=null;try{pr=plRun();}catch(e){}s=pr&&pr.recommended?glSeeds().filter(function(x){return x.id===pr.recommended;})[0]||null:null;}
 if(s){glSel=s.id;glAutoPick=false;PF.use=null;if(typeof wsUI!=='undefined'){wsUI.run=null;wsUI.ai=null;wsUI.aiState=null;wsUI.pickStarted=null;wsUI.msg='';try{wsSyncPrompt(true);}catch(e){}}}
 var name=s?pgCut(wsSelTitle(s),40):'',pop=s?(s.hn?glPopText(s):''):'';
 var text=fresh?'이번 조사에서 새로 찾은 글 '+fr.list.length+'건 중 1순위 "'+name+'"('+s.platform+(pop?', '+pop:'')+')을 4번 글감으로 정했습니다.':(s?'이번 조사에서 새로 찾은 글이 없어, 준비된 글감 중 추천 1순위 "'+name+'"을 4번 글감으로 정했습니다.':'4번으로 넘길 글감이 없습니다.');
 return {seed:s,fresh:fresh,list:fr.list,text:text};
}
function pfStep1Data(job,q,ho){
 var ga=null;try{ga=gaAnalyze(glSeeds());}catch(e){ga=null;}
 return {prompt:q.prompt,queries:q.queries,queryNote:q.note,runId:(job.result&&job.result.updateId)||null,job:(job.result&&job.result.text)||'',
  newSeeds:ho.list.map(pfSeedBrief),picked:ho.seed?Object.assign(pfSeedBrief(ho.seed),{fresh:ho.fresh}):null,pickedWhy:ho.text,
  analysis:ga&&ga.ok?{n:ga.n,k:ga.k,top:ga.top.slice(0,6).map(function(x){return {title:x.title,platform:x.platform};}),takeaways:ga.takeaways}:{reason:(ga&&ga.reason)||'분석할 글이 부족함'},analysisFull:ga};
}
function pfStep2Data(job){
 var an=null,rows=[],due=0;try{an=maAnalyze(stPosts());}catch(e){an=null;}try{rows=fgRows();due=(fgCtx().watch||[]).filter(function(x){return x.due;}).length;}catch(e){rows=[];}
 var byF=rows.filter(function(r){return r.followsPer10k!=null;}),big=byF.slice().sort(function(a,b){return (b.views||0)-(a.views||0);})[0]||null;
 var brief=function(r){return {postId:r.postId,title:r.title,views:r.views,visits:r.visits,follows:r.follows,followsPer10k:r.followsPer10k,observedAt:r.observedAt,status:r.status};};
 var line=((job.result&&job.result.text)||'')+(byF[0]?'. 팔로우로 가장 잘 이어진 글은 "'+pgCut(byF[0].title,24)+'"(조회 1만 회당 '+fgPer10kText(byF[0].followsPer10k)+'명)입니다.':'. 글별 팔로우 관측이 없습니다.');
 return {job:(job.result&&job.result.text)||'',analysis:an&&an.ok?{n:an.n,k:an.k,top:an.top.slice(0,6).map(function(x){return {title:x.title,views:x.views};}),takeaways:an.takeaways,angle:an.angle,angleWhy:an.angleWhy}:{reason:(an&&an.reason)||'분석할 글이 부족함'},analysisFull:an,
  follow:{best:byF.slice(0,5).map(brief),biggest:big?brief(big):null},due:due,line:line};
}
/* 4번 글을 단계 결과로 정리한다(화면의 초안에서 읽는다) */
function pfStep4Data(seed,from){
 var d=wsUI.run&&wsUI.run.drafts&&wsUI.run.drafts[0];if(!d)return null;
 var failed=d.checks.filter(function(c){return !c.ok;}).map(function(c){return c.t;}),pk=null;try{pk=pkCheck(d,d.body);}catch(e){pk=null;}
 return {seed:pfSeedBrief(seed),title:d.title,body:d.body,chars:[...String(d.body)].length,comment:d.comment||'',code:d.code||'',imagePrompt:d.prompt||'',
  checks:{passed:d.checks.filter(function(c){return c.ok;}).length,total:d.checks.length,failed:failed},publishCheck:pk?{blockers:pk.blockers,warns:pk.warns}:null,
  changes:(d.changes||[]).map(function(c){return {from:c.src,what:c.what};}),read:(typeof wsReadNote==='function')?wsReadNote():'',ai:!!(wsUI.ai&&wsUI.ai.key===wsAIKey()),from:from||{manual:true}};
}
/* 4번 화면의 "③ 프롬프트로 글 자동화"를 직접 눌렀을 때도 결과를 step4.json에 남긴다 */
function pfAfterManualMake(){
 if(pub()||PF.busy)return;var seed=glSelSeed(),data=seed?pfStep4Data(seed,{manual:true,note:'4번 화면에서 직접 만든 글(1·2·3번 파일을 읽지 않고 현재 화면의 분석을 씀)'}):null;if(!data)return;
 data.ok=true;data.summary='4번 화면에서 직접 만든 글: "'+pgCut(data.title,44)+'"';pfSave(4,data,function(e){PF.msg.writing=e?{ok:false,text:'글은 만들었지만 pipeline/step4.json에 저장하지 못했습니다: '+e}:{ok:true,text:data.summary+' (pipeline/step4.json에 저장)'};pfRepaint();});
}
/* ---------- 단계 실행 ---------- */
function pfRun(tab){
 if(PF.busy||pub())return;PF.busy=tab;PF.msg[tab]={ok:true,text:'실행 중입니다…'};pfRepaint();
 if(tab==='global'){
  var q=fgPromptQueries();
  pfJob('research',tab,'조사',function(job){var ho=pfHandOff(job);pfFinish(tab,pfStep1Data(job,q,ho),'조사 완료('+q.note+'). '+((job.result&&job.result.text)||'')+'. '+ho.text);},{queries:q.queries});
  return;
 }
 if(tab==='mine'){
  pfJob('mine',tab,'내 글 확인',function(job){var d=pfStep2Data(job),line=d.line;delete d.line;pfFinish(tab,d,'내 글 확인 완료. '+line);});
  return;
 }
 if(tab==='follow'){
  pfFetch(function(){
   var r1=PF.res[1],r2=PF.res[2];
   if(PF.err)return pfFail(tab,'저장된 단계 결과를 읽지 못했습니다: '+PF.err+'.');
   if(!r1||!r2)return pfFail(tab,(!r1?'1':'2')+'번 결과 파일(pipeline/step'+(!r1?'1':'2')+'.json)이 없습니다. 그 단계를 먼저 실행하세요.');
   fgUI.sync=null;fgSync();
   pfWait(function(){return fgUI.sync&&fgUI.sync.s!=='running'?fgUI.sync:null;},60000,function(sy){
    if(!sy)return pfFail(tab,'기록 갱신이 60초 안에 끝나지 않았습니다.');
    if(sy.s!=='done')return pfFail(tab,'기록 갱신 실패: '+(sy.err||'원인 미상')+'.');
    /* 2번 파일이 고른 "팔로우가 가장 잘 붙은 글"을 기준으로 방향을 정한다. 글감은 1번 파일이 정한 것을 그대로 둔다. */
    var rows=fgRows(),bid=r2.follow&&r2.follow.best&&r2.follow.best[0]?r2.follow.best[0].postId:null;
    var best=rows.filter(function(r){return r.postId===bid;})[0]||rows.filter(function(r){return r.followsPer10k!=null;})[0]||null,c=null;
    if(best){var cs=fgRecommend(best,rows);c=cs.filter(function(x){return x.type==='전문성형';})[0]||cs[0]||null;}
    if(best&&c){fgUI.sel=best.postId;fgUI.pick=c;}
    PF.use=null;if(typeof wsUI!=='undefined'){wsUI.run=null;wsUI.ai=null;wsUI.aiState=null;}
    var ctx=fgCtx(),g=ctx.goal||{},seed=r1.picked||null;
    var data={sync:{added:sy.added||0,skipped:sy.skipped||0,total:sy.total||0,last:sy.last||null},
     goal:g.ok?{target:g.target,current:g.current,remaining:g.remaining,assumed:!!g.assumed}:null,conclusion:ctx.conclusion.conclusion,implications:ctx.conclusion.implications,
     direction:c?{type:c.type,goal:c.goal,followReason:c.followReason,nextAction:c.nextAction,opening:c.opening,practice:c.practice,basisPostId:best.postId,basisTitle:best.title,basisFollowsPer10k:best.followsPer10k}:null,
     directives:(ctx.directives||[]).map(function(d){return typeof d==='string'?d:d.text;}),
     from:{step1:{savedAt:r1.savedAt,picked:seed},step2:{savedAt:r2.savedAt,best:(r2.follow&&r2.follow.best&&r2.follow.best[0])||null}}};
    var txt='1번 결과('+dt(r1.savedAt)+')와 2번 결과('+dt(r2.savedAt)+')를 읽었습니다. 기록 갱신 완료(새 관측 '+(sy.added||0)+'건).'
     +(c?' 팔로우가 가장 잘 붙은 글 "'+pgCut(best.title,24)+'"(조회 1만 회당 '+fgPer10kText(best.followsPer10k)+'명)을 기준으로 '+c.type+' 방향을 정했습니다(규칙 선택, 효과는 가설).':' 글별 팔로우 관측이 없어 방향은 정하지 못했습니다.')
     +(seed?' 4번 글감은 1번이 정한 "'+pgCut(seed.titleKo||seed.title,30)+'" 그대로입니다.':' 1번 결과에 넘길 글감이 없습니다.');
    pfFinish(tab,data,txt);
   });
  });
  return;
 }
 if(tab==='writing'){
  pfFetch(function(){
   var r1=PF.res[1],r2=PF.res[2],r3=PF.res[3],miss=!r1?1:!r2?2:!r3?3:0;
   if(PF.err)return pfFail(tab,'저장된 단계 결과를 읽지 못했습니다: '+PF.err+'.');
   if(miss)return pfFail(tab,miss+'번 결과 파일(pipeline/step'+miss+'.json)이 없습니다. 그 단계를 먼저 실행하세요.');
   var pid=r1.picked&&r1.picked.id,seed=pid?glSeeds().filter(function(x){return x.id===pid;})[0]:null;
   if(!seed)return pfFail(tab,'1번 결과가 정한 글감'+(pid?'('+pid+')':'')+'을 글감 목록에서 찾지 못했습니다. 1단계를 다시 실행하세요.');
   glSel=seed.id;glAutoPick=false;
   /* 3번 파일의 방향을 다시 세운다. 기준 글이 남아 있으면 규칙으로 만든 전체 후보를, 없으면 파일에 적힌 값만 쓴다. */
   if(r3.direction){var dir=r3.direction,full=null;try{var rows=fgRows(),b=rows.filter(function(r){return r.postId===dir.basisPostId;})[0];if(b)full=fgRecommend(b,rows).filter(function(x){return x.type===dir.type;})[0]||null;}catch(e){full=null;}
    fgUI.pick=full||Object.assign({title:'',reader:'',problem:'',newContent:'',why:'',hypothesis:'',basis:{},rules:[]},dir);}
   /* 글 문장을 바꾸는 근거(1번 해외 글 분석, 2번 내 글 분석)는 화면의 현재 계산이 아니라 저장된 파일의 것을 쓴다. */
   PF.use={an:r2.analysisFull||null,ga:r1.analysisFull||null,at:{1:r1.savedAt,2:r2.savedAt,3:r3.savedAt}};
   try{wsSyncPrompt(true);}catch(e){}
   wsMake(function(){
    var data=pfStep4Data(seed,{step1:{savedAt:r1.savedAt,pickedId:pid,fresh:!!(r1.picked&&r1.picked.fresh)},step2:{savedAt:r2.savedAt},step3:{savedAt:r3.savedAt,direction:r3.direction?r3.direction.type:null}});
    if(!data)return pfFail(tab,'글을 만들지 못했습니다'+(wsUI.msg?': '+wsUI.msg:'')+'.');
    pfFinish(tab,data,'1·2·3번 결과 파일을 읽어 글을 만들었습니다: "'+pgCut(data.title,44)+'" ('+data.chars+'자, 자동 점검 '+data.checks.passed+'/'+data.checks.total+' 통과'+(data.publishCheck&&data.publishCheck.blockers.length?', 발행 전 막힘 '+data.publishCheck.blockers.length+'건':'')+'). 외부 AI로 보내지 않고 규칙으로 만들었습니다.');
   },true);
  });
  return;
 }
 if(tab==='sales'){
  pfFetch(function(){
   var r4=PF.res[4];
   if(PF.err)return pfFail(tab,'저장된 단계 결과를 읽지 못했습니다: '+PF.err+'.');
   if(!r4||!r4.title)return pfFail(tab,'4번 결과 파일(pipeline/step4.json)이 없습니다. 4단계를 먼저 실행하세요.');
   var b=pfSalesBuild(r4);
   pfFinish(tab,{text:b.text,postTitle:b.title,todo:b.todo,course:b.course||null,from:{step4:{savedAt:r4.savedAt,title:r4.title,seedId:r4.seed&&r4.seed.id}}},b.summary);
  });
  return;
 }
 PF.busy=null;
}
/* 5단계: 4번 결과 파일의 글 + 등록된 강의 → 판매 연결 문구. 등록된 값만 쓰고 추정하지 않는다. */
function pfSalesBuild(d){
 var fixed=(typeof slCourses==='function'?slCourses():[]).filter(function(c){return c.status==='확정';}),c=fixed[0]||null,lines=[];
 if(c){
  lines.push('더 깊게 배우고 싶은 분께: '+c.name+(c.provider?' ('+c.provider+')':''));
  if(c.price!=null)lines.push('가격: '+Number(c.price).toLocaleString('ko-KR')+'원');
  if(c.url)lines.push(c.url);
  if(c.commission)lines.push('제휴 판매 링크입니다. 이 링크로 구매하면 제가 수수료를 받습니다.');
  return {ok:true,title:d.title,course:{name:c.name,provider:c.provider||null,price:c.price??null,url:c.url||null},summary:'4번 결과('+dt(d.savedAt)+')의 글 "'+pgCut(d.title,36)+'"에 붙일, 확정 강의 "'+c.name+'" 안내 문구를 만들었습니다. 본문에는 넣지 말고 댓글이나 프로필 링크에 두세요. 게시는 중단 상태라 앱이 올리지 않습니다.',text:lines.join('\n'),
   todo:['글을 올린 뒤 링크 클릭, 유효 문의, 판매 건수를 주 단위로 3번 화면에 입력하기','제휴 표시 기준은 직접 확인하기']};
 }
 lines.push('이 주제를 실습 위주로 더 깊게 다뤄 볼까 합니다. 관심 있으면 답글로 "관심"이라고 남겨 주세요.');
 return {ok:true,title:d.title,summary:'4번 결과('+dt(d.savedAt)+')의 글 "'+pgCut(d.title,36)+'"에 붙일 문구를 만들었습니다. 확정된 강의가 없어 판매는 언급하지 않고 수요를 확인하는 마무리 한 줄입니다. 게시는 중단 상태라 앱이 올리지 않습니다.',text:lines.join('\n'),
  todo:['글을 올리고 24시간·72시간 뒤 "관심" 답글 수를 유효 문의로 3번 화면에 입력하기','문의가 쌓이면 강의(상품, 가격, 수수료)를 정해 아래 "강의 등록"에 저장하기']};
}
/* ---------- 화면 ---------- */
function pfStrip(cur){
 return h('div',{class:'gl-row',style:'gap:6px;margin:6px 0','aria-label':'5단계 진행 상태'},PF_ORDER.map(function(t,i){var r=PF.res[PF_STEP[t]],m=PF.msg[t],bad=m&&m.ok===false,on=t===cur;
  var st=bad?'#fee2e2;border-color:#b91c1c':r?'#dcfce7;border-color:#15803d':'#f8fafc;border-color:#cbd5e1';
  return h('button',{type:'button',class:'gl-chip',title:bad?m.text:(r?(dt(r.savedAt)+' 저장 · '+String(r.summary||'').slice(0,200)):'아직 저장된 결과 없음'),style:'background:'+st+(on?';font-weight:700;outline:2px solid #2563eb':''),on:{click:function(){if(!on)pfGo(t);}}},(bad?'✕ ':r?'✓ ':'')+PF_NAME[t]+(i<PF_ORDER.length-1?' →':''));}));
}
/* 저장된 결과 한 줄과 파일 내용(큰 분석 원본은 빼고) */
function pfResultBox(tab){
 var n=PF_STEP[tab],r=PF.res[n];
 if(!r)return h('p',{class:'small'},PF.loaded?'저장된 결과 없음: 이 단계를 실행하면 pipeline/step'+n+'.json에 저장합니다.':'저장된 결과를 읽는 중입니다.');
 var view={};Object.keys(r).forEach(function(k){if(k!=='analysisFull')view[k]=r[k];});
 return h('details',null,[h('summary',{class:'small',style:'cursor:pointer'},'저장된 결과: pipeline/step'+n+'.json · '+dt(r.savedAt)+' (눌러서 내용 보기)'),h('pre',{class:'gl-pre',style:'max-height:320px;overflow:auto;font-size:12px'},JSON.stringify(view,null,1))]);
}
function pfCard(tab){
 if(!PF.loaded&&!PF.loading){PF.loading=true;pfFetch(function(){PF.loading=false;pfRepaint();});}
 var busy=PF.busy===tab,other=PF.busy&&PF.busy!==tab,m=PF.msg[tab],kids=[];
 var btn=h('button',{class:'btn',type:'button',style:'font-size:15px;padding:10px 18px',on:{click:function(){pfRun(tab);}}},busy?'실행 중…':PF_BTN[tab]);if(busy||other)btn.disabled=true;
 kids.push(h('div',{class:'gl-row'},[btn]));
 if(tab==='global'){var q=fgPromptQueries();kids.push(h('p',{class:'small'},(q.mode==='prompt'?'1번 프롬프트에서 뽑은 검색어로 조사합니다: '+q.queries.join(' / '):q.mode==='fallback'?'1번 프롬프트에서 검색어를 뽑지 못했습니다. 기본 검색어 5개로 조사합니다(프롬프트에 "검색어: AI jobs, AI hiring"처럼 한 줄을 넣으면 그대로 씁니다).':'기본 프롬프트라 기본 검색어 5개로 조사합니다. 아래 프롬프트를 고쳐 저장하면 그 주제로 찾습니다.')));}
 if(tab==='writing')kids.push(h('p',{class:'small'},'누르면 pipeline/step1·2·3.json을 읽고, 1번이 정한 글감의 원문을 읽어 규칙으로 글과 댓글을 만듭니다. 외부 AI(OpenRouter)로는 보내지 않습니다.'));
 if(other)kids.push(h('p',{class:'small'},PF_NAME[PF.busy]+' 단계가 실행 중입니다. 끝나면 자동으로 다음 화면으로 넘어갑니다.'));
 if(m)kids.push(h('p',{class:m.ok?'small ok':'err',role:'status'},m.text));
 if(PF.err)kids.push(h('p',{class:'err'},'저장된 단계 결과를 읽지 못했습니다: '+PF.err));
 var r5=PF.res[5];
 if(tab==='sales'&&r5&&r5.text){var ta=h('textarea',{readonly:'readonly',rows:String(Math.max(3,String(r5.text).split('\n').length+1)),'aria-label':'판매 연결 문구',style:'width:100%'});ta.value=r5.text;var note=h('span',{class:'small'});
  kids.push(h('div',{class:'st-basis'},[h('b',null,'4번 글 "'+pgCut(r5.postTitle||'',40)+'"에 붙일 문구'),ta,h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(r5.text,note);}}},'문구 복사'),note]),h('ul',{class:'pl-sig'},(r5.todo||[]).map(function(t){return h('li',null,t);}))]));}
 kids.push(pfStrip(tab));
 kids.push(pfResultBox(tab));
 return h('div',{id:'pf-run',style:'margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid #e2e8f0'},kids);
}
/* 핵심 5개 화면의 결론 카드 맨 위에 실행 버튼을 붙인다 */
(function(){if(typeof pgVerdictCard!=='function')return;var _p=pgVerdictCard;pgVerdictCard=function(tab){var c=_p(tab);if(!c||PF_ORDER.indexOf(tab)<0||pub())return c;try{c.insertBefore(pfCard(tab),c.firstChild);}catch(e){}return c;};})();
