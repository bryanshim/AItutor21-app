/* 모든 화면 맨 위에 "결론 · 추천"을 붙이고, 폭이 좁아지면 표·그림·코드에 가로 스크롤을 만든다.
 * 결론은 화면의 실제 수치에서 계산하거나, 이미 확인된 사실만 적는다. 추천은 제안이며 채택된 결정이 아니다. */
function pgNum(x){return typeof glNum==='function'?glNum(x):String(x);}
/* 핵심 5개 화면의 맨 위 답: 화면의 목적(질문) → 결론 → 그래서(시사점) → 지금 할 일. 짧게 쓰고, 나머지는 첨부로 접는다.
 * 순서: 1 해외 인기글 조사, 2 내 글 반응 분석, 3 팔로워 늘리기 분석 → 모두 4 스레드 자동화로 모이고, 5 유료 강의 판매로 이어진다. */
function pgCut(t,n){var a=Array.from(String(t||'').replace(/\s+/g,' ').trim());return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');}
function pgCore(tab){
 if(['global','mine','follow','writing','sales'].indexOf(tab)<0)return null;
 var ctx=null,rows=[],best=null,big=null,due=0,g=null;
 try{ctx=fgCtx();rows=ctx.rows||[];g=ctx.goal;due=(ctx.watch||[]).filter(function(x){return x.due;}).length;}catch(e){ctx=null;}
 best=rows.filter(function(r){return r.followsPer10k!=null;})[0]||null;
 big=rows.filter(function(r){return r.views!=null&&r.followsPer10k!=null;}).sort(function(a,b){return b.views-a.views;})[0]||null;
 var lim='저장된 관측값 기준이며 수동 입력 값은 앱이 직접 확인하지 않았습니다. 글마다 게시일과 주제가 달라 상관일 뿐 인과가 아니고, 예측과 업계 평균은 쓰지 않습니다.';
 if(tab==='global'){
  var pr=null;try{pr=plRun();}catch(e){pr=null;}
  var seeds=glSeeds(),rs=pr&&pr.recommended?seeds.filter(function(x){return x.id===pr.recommended;})[0]:null,ready=seeds.filter(glReady).length;
  var fr={list:[],top:null};try{fr=plFresh(seeds,(S&&S.globalTopic&&S.globalTopic.updates)||[]);}catch(e){}
  var nm=function(x){return pgCut((typeof wsSelTitle==='function')?wsSelTitle(x):x.hookTitle,44);},pp=function(x){return x.hn?glPopText(x):((x.metrics||{}).views!=null?'조회 '+glNum(x.metrics.views):'');};
  var ft=fr.top,act=[];
  if(ft)act.push(['새로 찾은 글로 4번에서 글 만들기',function(){plGo(ft.id);}]);
  if(rs)act.push([ft?'준비된 글감으로 만들기':'이 글로 4번에서 글 만들기',function(){plGo(rs.id);}]);
  return {q:'어떤 해외 글을 글감으로 쓸까?',
   c:(ft?'가장 최근 조사에서 새로 찾은 글 '+fr.list.length+'건 중 1순위는 "'+nm(ft)+'"('+ft.platform+(pp(ft)?', '+pp(ft):'')+')입니다. ':'최근 조사에서 새로 찾은 글이 없습니다. ')+(rs?'설명·실습·GitHub가 준비된 글감 '+ready+'건 중 1순위는 "'+nm(rs)+'"입니다.':'준비된 글감은 없습니다.'),
   s:ft?'새로 찾은 글은 제목과 반응 수치만 모은 상태입니다. 4번에서 글을 만들 때 원문을 읽고, 확인된 GitHub 주소와 반응 확인용 실습 코드를 붙입니다. 내용은 앞부분만 읽으므로 올리기 전에 원글 확인이 필요합니다.':(rs?'준비된 글감은 4번에서 바로 글이 됩니다.':'글감이 있어야 4번에서 글을 만들 수 있습니다.'),
   r:'맨 위 "1단계 실행"을 누르면 프롬프트로 조사하고, 새로 찾은 글 1순위를 4번 글감으로 정해 결과 파일에 저장합니다.',
   act:act,jump:{id:'job-research',label:'조사 진행 상황 보기'},
   n:'순위는 앱의 규칙(출처별 기준값 대비 관심도)이며 실제 반응을 보장하지 않습니다. 플랫폼마다 관심도 단위가 달라 숫자끼리 직접 비교하지 않습니다. 외국어 글은 기계 번역입니다.'};
 }
 if(tab==='mine'){
  return {q:'내 글 중 어떤 글이 팔로우로 이어졌나?',
   c:best?'팔로우로 가장 잘 이어진 글은 "'+pgCut(best.title,24)+'"(조회 1만 회당 '+fgPer10kText(best.followsPer10k)+'명)입니다.'+(big&&big.postId!==best.postId?' 조회가 가장 큰 "'+pgCut(big.title,20)+'"은 '+fgPer10kText(big.followsPer10k)+'명입니다.':''):'글별 방문·팔로우 관측이 없어 아직 답할 수 없습니다.',
   s:best&&big&&big.postId!==best.postId?'조회가 큰 글이 팔로우를 만든 것은 아니었습니다. 다음 글은 팔로우가 높았던 글의 방식을 따릅니다.':'어떤 글이 팔로우를 만드는지 보려면 글마다 방문·팔로우 값이 있어야 합니다.',
   r:due?'새 글을 올리기 전에 최근 글 '+due+'건의 24시간·72시간 방문·팔로우 값을 먼저 입력하세요.':'이 결과를 3번에서 확인하고 4번에서 글을 만드세요.',
   go:[['follow','3. 팔로워 늘리기 분석으로'],['writing','4. 스레드 자동화로']],n:lim};
 }
 if(tab==='follow'){
  var acc=null;try{acc=fgAccount(ctx.obs).latest;}catch(e){acc=null;}var nf=acc&&acc.metrics?acc.metrics.netFollowers:null;
  return {q:'팔로워 목표까지 얼마나 남았고, 무엇을 바꿔야 하나?',
   c:g&&g.ok?(g.reached?'목표 '+fgFmt('totalFollowers',g.target)+'에 도달했습니다(현재 '+fgFmt('totalFollowers',g.current)+').':'현재 '+fgFmt('totalFollowers',g.current)+', 목표 '+fgFmt('totalFollowers',g.target)+'까지 '+fgFmt('totalFollowers',g.remaining)+' 남았습니다'+(g.assumed?'(목표는 아직 가정)':'')+'.')+(nf!=null?' 가장 최근 30일 순증은 '+fgFmt('netFollowers',nf)+'입니다.':''):'전체 팔로워 관측이 없어 목표를 계산할 수 없습니다.',
   s:best&&big&&big.postId!==best.postId?'노출은 확보됐습니다. 과제는 팔로우로 이어지는 글이 적다는 점입니다(조회 1만 회당 팔로우가 글에 따라 '+fgPer10kText(big.followsPer10k)+'명에서 '+fgPer10kText(best.followsPer10k)+'명까지 다릅니다).':'글별 방문·팔로우 관측이 더 쌓여야 무엇을 바꿀지 말할 수 있습니다.',
   r:due?'빠진 24시간·72시간 값 '+due+'건을 먼저 입력하세요. 그다음 후속 글 후보 하나를 골라 4번으로 보냅니다.':'후속 글 후보(유입형, 전문성형, 연재형) 중 하나를 골라 4번으로 보내세요.',
   act:(typeof pub==='function'&&pub())?[]:[[(typeof fgUI!=='undefined'&&fgUI.sync&&fgUI.sync.s==='running')?'갱신 중…':'갱신',function(){fgSync();}],['최신 값 입력',function(){pgReveal('fg-input');}],['인사이트 읽기 요청',function(){if(typeof mnSend==='function'){mnSend();fgUI.sync={s:'failed',err:''};fgUI.reqMsg='작업 세션에 인사이트 읽기 요청을 저장했습니다. 처리 상태는 2번 화면에서 볼 수 있습니다.';fgUI.sync=null;fgRefresh();}}]],
   info:(typeof pub==='function'&&pub())?'':((typeof fgUI!=='undefined'&&fgUI.reqMsg?fgUI.reqMsg+' ':'')+fgSyncText()),
   jump:{id:'fg-recommend',label:'후속 글 후보 고르기'},go:[['writing','4. 스레드 자동화로']],n:lim+' 달성 시점은 계산하지 않습니다.'};
 }
 if(tab==='writing'){
  var sel=glSelSeed(),run=(typeof wsUI!=='undefined')?wsUI.run:null,ids=run?wsSeedIds(run):[],made=!!(run&&sel&&ids.length===1&&ids[0]===sel.id&&(wsUI.pickStarted||(run.queue&&run.queue.state!=='default')));
  var ok=0,all=0;if(made)run.drafts.forEach(function(d){d.checks.forEach(function(c){all++;if(c.ok)ok++;});});
  return {q:'오늘 올릴 글은 무엇인가?',
   c:sel?'고른 글은 "'+pgCut(wsSelTitle(sel),48)+'"입니다. '+(made?'초안을 만들었고 자동 점검 '+ok+'/'+all+' 통과입니다.':'아직 이 글로 초안을 만들지 않았습니다.'):'고른 글이 없습니다.',
   s:wsReadNote()||'글감을 먼저 고르세요.',
   r:made?'아래 초안을 확인하고 글과 댓글을 복사하세요. 게시는 중단 상태라 앱이 올리지 않습니다.':'아래에서 글을 고르고 프롬프트를 확인한 뒤 "프롬프트로 글 자동화"를 누르세요.',
   n:'글은 앱이 읽은 원문과 1·2·3번 결과로 규칙에 따라 만들며, 외부 AI(OpenRouter)로는 보내지 않습니다(글 만들기 카드에서 직접 켠 경우만 예외). 원문은 앞부분만 읽고 기계 번역하므로 복사 전에 원글을 확인하세요. 댓글의 GitHub 주소와 실습 코드는 앱이 확인한 값입니다.'};
 }
 /* sales */
 var courses=(ctx&&ctx.courses)||[],fixed=courses.filter(function(x){return x.status==='확정';});
 var tops=rows.filter(function(r){return r.followsPer10k!=null;}).slice(0,2).map(function(r){return '"'+pgCut(r.title,26)+'"';});
 var fun=null;try{fun=fgFunnel(ctx.obs);}catch(e){fun=null;}
 var gv=function(k){var st=fun&&fun.stages.filter(function(x){return x.key===k;})[0];return st?st.value:null;},noBiz=gv('inquiries')==null&&gv('sales')==null;
 var d4=null;try{d4=(typeof PF!=='undefined'&&PF.res&&PF.res[4]&&PF.res[4].title)||null;}catch(e){d4=null;}
 return {q:'어떤 유료 강의를, 어떻게 팔 것인가?',
  c:(d4?'4번에서 만든 글은 "'+pgCut(d4,36)+'"입니다. ':'')+(fixed.length?'확정된 강의는 '+fixed.map(function(x){return x.name;}).join(', ')+'입니다. ':'판매할 강의가 아직 정해지지 않았습니다. ')+(tops.length?'내 글에서 팔로우가 가장 잘 붙은 글은 '+tops.join(', ')+'이므로, 유료 강의 주제 후보는 이 글들이 다룬 주제입니다.':'팔로우 관측이 없어 강의 주제 후보를 아직 고를 수 없습니다.'),
  s:(big&&best&&big.postId!==best.postId?'조회가 가장 큰 글("'+pgCut(big.title,18)+'")의 주제가 아니라 팔로우가 붙은 주제 쪽에서 강의 수요를 먼저 확인할 만합니다. ':'')+(noBiz?'다만 유효 문의와 판매 기록이 없어 수요는 아직 가설입니다.':'기록된 유효 문의 '+fgFmt('inquiries',gv('inquiries'))+', 판매 '+fgFmt('sales',gv('sales'))+'입니다.'),
  r:fixed.length?'이렇게 쓰세요: 문제 장면, 무료로 해볼 실습, 강의에서 더 얻는 것, 제휴 판매 표시 순서로 쓰고, 강의 안내는 댓글이나 프로필 링크에 둡니다. 링크 클릭·문의·판매를 주 단위로 기록하세요.':'이렇게 쓰세요: 지금은 판매 글이 아니라 이 주제의 무료 실습 글을 4번에서 만들고, 끝에 더 배우고 싶은 사람이 답글로 알리게 해서 문의 건수를 기록합니다. 그 수를 보고 강의(상품, 가격, 수수료)를 확정해 아래에 등록하세요.',
  go:[['writing','4. 스레드 자동화로'],['follow','3. 팔로워 늘리기 분석으로']],jump:{id:'sl-courses',label:'강의 등록하기'},
  n:'강의 주제 후보는 내 글의 팔로우 관측에서 나온 제안이며 수요 검증이 아닙니다. 가격, 수수료, 매출은 등록된 값만 쓰고 추정하지 않습니다. 제휴 표시 기준은 직접 확인해야 합니다.'};
}
var pgOpen={};
/* 첨부 안의 항목으로 이동: 접혀 있으면 먼저 편다 */
function pgReveal(id){var d=document.getElementById('pg-attach');if(d&&!d.open)d.open=true;setTimeout(function(){var e=document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'});},30);}
/* 핵심 화면: 제목, 결론 카드, 작업 카드(data-keep)만 남기고 나머지는 "첨부"로 접는다 */
function pgCollapse(root,tab){
 if(['global','mine','follow','writing','sales'].indexOf(tab)<0||!root)return;
 var v=root.querySelector('#pg-verdict');if(!v||v.parentNode!==root)return;
 try{if(typeof fgMenuCard==='function'&&!root.querySelector('#pg-menu-card')){var mc=fgMenuCard(tab);if(mc)root.insertBefore(mc,v.nextSibling);}}catch(e){}
 var keep=[],rest=[];Array.prototype.slice.call(root.children).forEach(function(k){if(k===v||k.tagName==='H1')return;if(k.getAttribute&&k.getAttribute('data-keep'))keep.push(k);else rest.push(k);});
 if(!rest.length)return;
 var d=h('details',{id:'pg-attach',style:'margin-top:14px;border-top:2px solid #e2e8f0;padding-top:10px'},[h('summary',{style:'cursor:pointer;font-weight:700;padding:8px 0'},'첨부: 근거 자료와 세부 도구')]);
 if(pgOpen[tab]!==false)d.open=true;d.addEventListener('toggle',function(){pgOpen[tab]=d.open;});
 rest.forEach(function(k){d.appendChild(k);});
 var after=v;keep.forEach(function(k){root.insertBefore(k,after.nextSibling);after=k;});
 root.insertBefore(d,after.nextSibling);
}
function pgVerdict(tab){
 var __core=null;try{__core=pgCore(tab);}catch(e){__core=null;}if(__core)return __core;
 var posts=(typeof S!=='undefined'&&S&&S.posts)||[],V=null;
 if(tab==='mine'){var d=null;try{d=mcConvData(posts);}catch(e){d=null;}
  if(d&&d.rows.length){var big=d.rows[0],best=d.rows.filter(function(r){return r.views>=1000&&r.followPer1k!=null;}).sort(function(a,b){return b.followPer1k-a.followPer1k;})[0];
   V={c:'조회가 가장 큰 글("'+big.title.slice(0,22)+'" '+pgNum(big.views)+')은 프로필 방문 '+(big.visits==null?'-':pgNum(big.visits))+'·팔로우 '+(big.follows==null?'-':pgNum(big.follows))+'에 그쳤고, 조회 대비 팔로우가 가장 높은 글은 "'+(best?best.title.slice(0,22):'-')+'"('+(best?best.followPer1k.toFixed(2):'-')+'/1,000회)입니다. 조회가 많다고 팔로우가 느는 것은 아니었습니다(관측 시점 누적, 상관일 뿐 인과 아님).',
    r:'3단계 글은 유머로 시작하되 설명 한 단락과 직접 해볼 거리로 마무리하세요. 같은 제목 글을 다시 올리기 전에 아래 "먼저 정리할 것"을 확인하고, 글마다 24시간·72시간 값(방문·팔로우)을 기록하세요.',
    n:'글별 값은 읽은 시점이 달라 비교용이 아닌 참고용입니다. 상위 6건과 중복 5건만 재관측했습니다. 링크드인 수치와는 섞지 않았습니다.',jump:{id:'mc-conv-card',label:'스레드 분석 결과 표로 이동'},go:[['follow','팔로워 성장 열기']]};}}
 else if(tab==='follow'){var fr=[];try{fr=fgRows();}catch(e){fr=[];}
  var fb=fr.filter(function(r){return r.followsPer10k!=null;})[0],fv=fr.filter(function(r){return r.views!=null;}).sort(function(a,b){return b.views-a.views;})[0];
  var fcc=null;try{fcc=fgCtx().conclusion.conclusion;}catch(e){fcc=null;}
  V={c:fcc||(fb&&fv?('조회가 가장 큰 글("'+fv.title.slice(0,20)+'" '+fgFmt('views',fv.views)+')은 조회 1만 회당 팔로우가 '+fgPer10kText(fv.followsPer10k)+'명이고, 조회 1만 회당 팔로우가 가장 높은 글은 "'+fb.title.slice(0,20)+'"('+fgPer10kText(fb.followsPer10k)+'명)입니다.'):'글별 프로필 방문·팔로우 관측이 부족해 결론을 낼 수 없습니다.'),
   r:'기준 글을 하나 골라 병목 분석을 보고, 후속 글 3개 후보(유입형, 전문성형, 연재형) 중 하나를 3단계로 넘기세요. 새 글을 더 올리기 전에 최근 글의 24시간·72시간 값을 먼저 입력하세요.',
   n:'비교 기준은 내 다른 글의 중앙값이며 업계 평균은 쓰지 않습니다. 재참여와 교육 수요는 이 앱에 기록이 없어 확인되지 않습니다. 이 화면은 게시·댓글·팔로우·프로필 변경을 하지 않습니다.',jump:{id:'fg-posts',label:'게시물 지표 표로 이동'}};}
 else if(tab==='sales'){var sv=null;try{var sx=fgCtx();sv=fgSalesConclusion(fgFunnel(sx.obs),sx.courses,sx.goal);}catch(e){sv=null;}
  V={c:sv?sv.conclusion:'판매 기록을 불러오지 못했습니다.',r:'판매할 강의의 상품, 가격, 수수료 조건을 확정해 등록하고, 강의 링크 클릭·유효 문의·판매 건수를 주 단위로 기록하세요. 확정 전에는 글에서 판매를 안내하지 마세요.',n:sv?sv.basis:'저장된 관측값이 없습니다.',go:[['follow','4. 팔로워 늘리기 분석 열기']]};}
 else if(tab==='posts'){var ds=(S&&S.drafts)||[],noGh=ds.filter(function(x){return !/https:\/\/github\.com\/[\w.-]+\/[\w.-]+/.test((x.body||'')+' '+(x.comment||''));}).length;
  V={c:'게시물 '+posts.length+'건이 기록돼 있고, 초안 '+ds.length+'건 중 GitHub 링크가 없는 초안은 '+noGh+'건입니다. 스레드 분석 결과(조회·프로필 방문·팔로우)는 "2. 내 스레드 글 분석"과 "분석·제안 기록"에 있습니다.',
   r:'게시 중단 상태이므로 초안은 복사까지만 하세요. 복사 전에 초안 아래의 "GitHub 소스 링크" 칸과 실습 표시를 확인하세요. 제목이 같은 글 묶음은 2단계의 "먼저 정리할 것"에서 확인하세요.',
   n:'이 화면의 조회수는 관측 시점의 누적값이고 신생 글은 24·72시간 전에는 성패를 판단하지 않습니다.',go:[['mine','스레드 분석 결과 보기(2단계)'],['analysis','분석·제안 기록 보기']]};}
 else if(tab==='lkd')V={c:'붙여 주신 2일치 표 기준 78건에서 노출 10,092회, 댓글 0, 신규 팔로워 0이고 노출은 일부 글에 쏠렸습니다(상위 1건 15.9%, 상위 10건 63%).',r:'글 수를 늘리기보다 잘 된 글 유형을 먼저 정리하고, 아래 14일 실험 점검표에 하루씩 기록해 보세요.',n:'365일 추세가 아닌 이틀치이며, 사실 확인 표는 붙여 주신 문서 기준이고 원문을 다시 열어 확인하지 않았습니다.'};
 else if(tab==='global')V={c:'플랫폼마다 관심도 단위(HN 점수, dev.to 반응, GitHub 별, Telegram 조회)가 달라 숫자끼리 직접 비교하지 않고 배율로만 비교합니다.',r:'위쪽 글 중 글 세트가 있는 글을 골라 3단계로 넘기세요. 글 세트가 없는 자동 수집 글은 "원문 읽기"를 먼저 돌려야 게시 가능한 초안이 됩니다.',n:'자동 수집 글은 제목·추천·댓글·주소만 읽은 상태이고, 외국어 글은 기계 번역(검수 안 됨)입니다.'};
 else if(tab==='writing')V={c:'3단계는 유머형 글 1개만 만듭니다. 근거 글을 고르고 버튼을 눌러야 생성되며, 발행 전 검수에서 막힌 항목은 복사 전에 이유를 보여 줍니다.',r:'"추천받기"로 근거 글을 고르고 글을 만든 뒤, 검수 결과·GitHub 소스 링크·실습 표시를 확인하고 복사하세요. 현재 게시는 중단 상태라 앱이 대신 올리지 않습니다.',n:'Jev 판정은 확률 참고값이며 글을 막지 않습니다. 2026-11-16에 실제 호출로 확인했고, 규칙 검수와 사실 확인을 대체하지 못합니다.'};
 else if(tab==='sns'){var sc=null;try{sc=fgCtx().conclusion.conclusion;}catch(e){sc=null;}
  V={c:(sc?'Threads: '+sc+' ':'')+'링크드인은 이틀치 78건에서 댓글 0, 신규 팔로워 0이며 노출이 일부 글에 쏠렸습니다.',r:'아래 표는 조회 순이 아니라 조회 1,000회당 팔로우 순입니다. 두 플랫폼 숫자를 섞지 말고, 같은 제목 글 반복 게시부터 정리한 뒤 팔로워 성장에서 후속 글 후보를 골라 3단계로 넘기고 24시간·72시간 값을 기록하세요.',go:[['follow','팔로워 성장 열기']],n:'링크드인은 붙여 주신 이틀치 표 합산이고, Threads는 상위 6건과 중복 5건만 재관측했습니다. 모두 전수·장기 추세가 아닙니다.'};}
 else if(tab==='jevhub')V={c:"Jev는 분류·점수·예/아니오 확률을 주는 판정 모델이고 앱에서는 보안 공부, AI 공부, 온톨로지, 3단계 검수 아래 네 곳에서 쓰입니다. 2026-11-16에 OpenRouter 키로 실제 호출을 확인했습니다. 가상 예시 알림 분류, 취약점, 의도 불일치, 3단계 글 판정 모두 응답을 받았습니다.",r:"보안 공부의 판정 실습이나 3단계 \"Jev 판정(선택)\"을 쓰되, Jev의 답은 참고용 확률로만 보세요. 악성·고위험은 사람 승인으로 보내고, 실제 이벤트를 넣기 전에는 민감정보를 지우세요. 호출 뒤에는 이 화면의 컨텍스트그래프에서 누가(Jev, 코드 규칙, 사람) 무슨 근거로 판단했는지 확인하세요.",n:"컨텍스트그래프 기록은 이 브라우저에만 남고 요청 본문은 저장하지 않습니다. 응답은 가상 예시 몇 건으로 확인한 것이라 정확도는 검증하지 않았습니다. 요금은 입력 토큰 기준이고 1건당 0.00002~0.00003달러 수준이었습니다. 수수료 유무는 확인하지 못했습니다."};
 else if(tab==='jevsec')V={c:"Jev는 분류·점수·우선순위 같은 판정 층에 맞고, 페이로드 작성이나 원인 설명 같은 생성·추론에는 맞지 않습니다. 이 화면의 판정 실습 3종(알림 분류, 취약점, 의도 불일치)은 2026-11-16에 실제 호출로 확인했습니다.",r:"알림 트리아지와 심각도 판정의 앞단 필터로만 쓰고, 악성·고위험 판정은 항상 사람 승인으로 보내세요. 실제 이벤트를 넣기 전에 민감정보를 지우세요.",n:"붙여 주신 분석의 수치(3,534콜, 0.874, 255지선)는 검증하지 않았습니다. 가상 예시 몇 건의 응답으로 정확도를 판단할 수는 없습니다."};
 else if(tab==='jevai')V={c:"Jev 요청 JSON을 만들고 검사하는 도구이며, 같은 화면에서 \"Jev로 실행\"으로 실제 호출할 수 있습니다. 2026-11-16에 OpenRouter 키로 실행을 확인했습니다.",r:"예제 버튼으로 요청 구조를 익히고, 소액으로 한 번 실행해 응답과 사용 토큰을 확인하세요.",n:"가격은 입력 100만 토큰당 0.042달러, 출력 무료(공식 문서 기준, 변동 가능)입니다. 글이나 이벤트 내용은 외부 서비스로 전송됩니다."};
 else if(tab==='jevcase')V={c:'공개된 보안 사례를 방어·탐지·교육 관점으로만 정리한 화면입니다. 공격 재현 코드나 페이로드는 넣지 않았습니다.',r:'사례마다 출처 수준(공식, 보도, 제3자)을 먼저 보고, 쓸 만한 사례는 Jev 질문으로 바꿔 보세요.',n:'출처 수준이 낮은 사례는 사실로 승격하지 않고 주장으로 표시합니다.'};
 else if(tab==='jevonto')V={c:'지식그래프에는 출처 있는 엔티티·관계만 넣고, 확인되지 않은 것은 주장(claim)으로 분리합니다. 엔티티는 자동 병합하지 않습니다.',r:'"예제 채우기"로 구조를 본 뒤 내 노드와 관계를 추가하고, 그래프 JSON이나 Jev 질문 JSON으로 내보내세요.',n:'내 그래프는 이 브라우저에만 저장됩니다.'};
 else if(tab==='jevpack')V={c:'팀원 모집, 사업계획서 뼈대, 벤치마킹, 논문 15편, 유튜브 38개, 교육 6회차를 정리했지만 "AI 보안 창업공모전"의 공식 공고는 확인하지 못했습니다.',r:'공식 공고 URL을 받아 일정·자격·제출 서식을 먼저 확정하세요. 그 전에는 자료팩의 공모전 정보를 확정 사실로 쓰지 마세요.',n:'논문은 제목·제출일만, 유튜브는 일부가 검색 제목만 본 "내용 미확인"입니다.'};
 else if(tab==='jevbiz')V={c:'사업계획서 공부 화면은 공모전 준비용 학습 자료이며 입력값은 이 브라우저에만 저장됩니다.',r:'공모전 정보 카드와 단위경제 계산기를 예제로 한 번 채워 보고, 실제 값은 공고 확인 뒤에 바꾸세요.',n:'예제 값은 입력 방법을 보여 주는 값이며 공식 공고나 실제 수치가 아닙니다.'};
 else if(tab==='jevtodo'){var jt=(typeof JX_SESSION!=='undefined')?JX_SESSION.items:[],ja=jt.length?Math.round(jt.reduce(function(x,i){return x+i[3];},0)/jt.length):0,jm=jt.slice().sort(function(x,y){return y[1]-x[1];})[0],jl=jt.slice().sort(function(x,y){return x[3]-y[3];})[0];
  V={c:'2026-11-16 지시 '+jt.length+'개의 자기평가 평균은 '+ja+'점입니다. 가장 많이 반복하신 지시는 "'+(jm?jm[0]:'-')+'"('+(jm?jm[1]:0)+'회), 점수가 가장 낮은 것은 "'+(jl?jl[0]:'-')+'"('+(jl?jl[3]:0)+'점)입니다.',r:'반복 횟수가 많고 점수가 낮은 지시부터 다시 확인하세요. "남은 것"에 적힌 항목이 아직 안 된 부분입니다.',n:'횟수는 대화 기록에서 확인되는 최소 횟수이고, 점수는 작업자의 자기평가이며 사용자의 평가가 아닙니다. 목록은 작업자가 고칠 때만 바뀝니다.'};}
 else if(tab==='arch')V={c:'로컬 서버가 키와 데이터를 갖고, 공유 HTML은 개인정보를 뺀 읽기 전용 스냅샷입니다. 브라우저는 API 키를 보지 못합니다.',r:'외부 공유는 계속 읽기 전용 스냅샷으로 하고, 서버 기능(조사 실행, 번역, Jev)은 로컬 앱에서만 쓰세요.',n:'공유본은 로컬 앱과 자동 동기화되지 않아 다시 만들어야 최신이 됩니다.'};
 else if(tab==='analysis')V={c:'분석·제안 '+(((S&&S.analysisProposals)||[]).length)+'건이 기록돼 있고 대부분 "채택 미확정" 상태입니다. 새 전략은 임원 승인 전에는 확정하지 않습니다.',r:'임원회의 세 가지 결정(첫 매출 경로, 첫 수업 결과물, 게시 승인 방식)부터 정하세요. 권고안은 기관·단체 출강, 가게 홍보글 1편, 게시 중단 유지 후 재개 시 매 게시물 승인입니다.',n:'권고는 제안일 뿐 결정이 아닙니다. 계약·단가·수요는 아직 미검증입니다.',go:[['mine','스레드 분석 결과 보기(2단계)']]};
 else if(tab==='decide')V={c:'이 화면은 제안을 선택해 결과물과 다음 작업을 만들어 보는 곳이며, 선택만으로 실제 승인이나 게시가 되지 않습니다.',r:'미결 세 질문(첫 매출 경로, 첫 수업 결과물, 게시 승인 방식)의 권고안부터 확인하고 임원 결정으로 남기세요.',n:'공개 공유본에서는 선택이 내 브라우저에만 저장됩니다.'};
 else if(tab==='quality')V={c:'점검·자기평가 화면은 앱 규칙(검수, 게시 중단, 근거 표기)이 지켜지는지 확인하는 곳입니다.',r:'시험 결과와 반복 지시를 보고, 반복된 지시는 앱 규칙으로 옮기세요.',n:'점검은 앱이 가진 기록 기준이며 외부 서비스 상태는 확인하지 않습니다.'};
 else if(tab==='perf'){var sn=((S&&S.snapshots)||[]).filter(function(s){return s.scope==='account_30d'&&!isNaN(Date.parse(s.observedAt));}).sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);})[0];
  V={c:sn?('가장 최근 계정 30일 관측은 '+sn.periodStart+'~'+sn.periodEnd+' 조회 '+pgNum(sn.metrics.views)+'입니다. 조회·고유·팔로우·클릭은 서로 다른 지표입니다.'):'계정 30일 관측이 없어 성과 결론을 낼 수 없습니다.',r:'조회가 아니라 프로필 방문·팔로우·링크 클릭까지 함께 기록하세요. 글별 값은 2단계 화면의 전환 표에서 보세요.',n:'기간 지표와 글별 누적 지표를 섞지 않았습니다.',go:[['mine','스레드 분석 결과 보기(2단계)']]};}
 else if(tab==='att')V={c:'첨부 자료의 조회수는 과거 캡처이고 단위·관측 시각이 확인되지 않은 값이 있어 현재 성과와 섞지 않습니다.',r:'현재 판단은 "기존 성과 분석"과 2단계 표를 쓰고, 첨부 값은 참고로만 보세요.',n:'원본 캡처의 정확한 관측 시각은 미확인입니다.'};
 else if(tab==='meet')V={c:'임원회의 기록은 사업 핵심, 상충 의견, 미결 질문으로 나눠 보여 줍니다. 결정이 저장되지 않은 항목은 미결입니다.',r:'미결 질문부터 결정하고, 결정 전에는 새 전략을 확정하거나 자동 게시하지 마세요.',n:'비공개 회의 원문은 공유본에서 제외됩니다.'};
 else if(tab==='management')V={c:'운영 원칙 화면은 앱이 지키는 규칙(게시 승인 범위, 재전송 전 확인, 근거 표기)을 모아 둔 곳입니다.',r:'새 지시가 생기면 여기에 규칙으로 추가해 반복 지시를 줄이세요.',n:'규칙은 앱 안의 약속이며 외부 서비스를 강제하지 않습니다.'};
 else if(tab==='ref')V={c:'레퍼런스는 글감과 구현 참고로 쓰는 외부 자료 목록입니다.',r:'글에 쓰기 전에 공식 구현인지 대체 도구인지 구분해 표시하고, 실습은 실행 확인 여부를 적으세요.',n:'목록에 있다고 검증된 것은 아닙니다.'};
 else if(tab==='flow')V={c:'업무플로우는 조사에서 초안, 검수, 승인, 게시 기록으로 넘어가는 길을 보여 줍니다. 게시 단계는 현재 중단 상태입니다.',r:'승인 단계를 건너뛰는 자동 게시는 켜지 말고, 재개 지시가 있을 때만 한 건씩 진행하세요.',n:'흐름도는 설계이며 실제 실행 결과가 아닙니다.'};
 else if(tab==='kg'||tab==='cg'){var g=(S&&S[tab==='kg'?'knowledgeGraph':'contextGraph'])||{nodes:[],edges:[]};V={c:(tab==='kg'?'지식그래프':'컨텍스트그래프')+'에 노드 '+(g.nodes||[]).length+'개, 관계 '+(g.edges||[]).length+'개가 있습니다.',r:'출처 없는 노드는 추가하지 말고, 확인되지 않은 내용은 주장으로 분리하세요.',n:'그래프는 앱이 가진 기록의 요약이며 외부 사실 확인이 아닙니다.'};}
 else if(tab==='strategy')V={c:'전략지시 화면은 지시를 남기는 곳이며, 남긴다고 바로 실행되거나 게시되지 않습니다.',r:'지시는 한 가지 목표와 완료 기준을 같이 적고, 게시와 관련된 지시는 대상 글 1건을 명시하세요.',n:'공개 공유본에서는 서버 저장이 되지 않습니다.'};
 else if(tab==='office')V={c:'AI 역할 20개가 조사·제작·견제·실습·교육·운영 팀으로 설계돼 있고, 상단 표시처럼 역할 설계와 호출 대기 단계입니다. 앱이 AI를 직접 부르지는 않고 실제 SNS 게시도 없습니다.',r:'지금 할 일은 3단계 작업 메뉴(1 해외 인기글 분석, 2 내 스레드 글 분석, 3 스레드 글 자동화)를 순서대로 쓰는 것입니다. AI가 필요한 작업은 지시로 저장해 두면 작업 세션이 처리합니다.',n:'역할 계약은 설계 문서이고, 실제 호출 결과가 아니면 성과로 쓰지 않습니다.'};
 else if(tab==='conn')V={c:'앱은 SNS에 직접 연결해 게시하지 않으며 게시는 중단 상태입니다.',r:'재개 지시 전에는 유지하세요. 재개하면 승인된 글 1건씩만 진행하세요.',n:'로그인이 필요한 지표(Threads 인사이트, X 조회수)는 앱이 읽지 않습니다.'};
 return V;
}
function pgVerdictCard(tab){
 var V=pgVerdict(tab);if(!V)return null;
 var line=function(label,text,big){return h('p',{style:'margin:8px 0;line-height:1.6'+(big?';font-size:16px':'')},[h('b',{style:'display:inline-block;min-width:92px;color:#1d4ed8'},label),text]);};
 var kids=V.q?[h('h2',{style:'margin-bottom:4px'},V.q),line('결론',V.c,true),line('그래서',V.s),line('지금 할 일',V.r)]:[h('h2',null,'결론 · 추천'),line('결론',V.c,true),line('지금 할 일',V.r)];
 var row=[];
 (V.act||[]).forEach(function(a){row.push(h('button',{class:'btn',type:'button',on:{click:a[1]}},a[0]));});
 (V.go||[]).forEach(function(g){row.push(h('button',{class:'btn alt',type:'button',on:{click:function(){var b=document.querySelector('[data-t="'+g[0]+'"]');if(b)b.click();}}},g[1]));});
 if(V.jump)row.push(h('button',{class:'btn alt',type:'button',on:{click:function(){pgReveal(V.jump.id);}}},V.jump.label));
 if(row.length)kids.push(h('div',{class:'gl-row'},row));
 if(V.info)kids.push(h('p',{class:'small',role:'status',id:'pg-info'},V.info));
 /* 근거와 한계, 적용 중인 지침은 접어 둔다 */
 var more=[h('summary',{class:'small',style:'cursor:pointer'},'근거와 한계'),h('p',{class:'small'},V.n)];
 var gStep={global:1,mine:2,writing:3}[tab];
 if(gStep&&typeof fgGuidanceCard==='function'){try{var gc=fgGuidanceCard(gStep);if(gc){gc.className='';gc.style.cssText='margin-top:6px';more.push(gc);}}catch(e){}}
 kids.push(h('details',{style:'margin-top:8px'},more));
 return h('div',{class:'card',id:'pg-verdict','data-verdict':tab,style:'border-left:4px solid #2563eb'},kids);
}
function pgDraftExtra(d){
 var all=(d.body||'')+'\n'+(d.comment||'');var gh=all.match(/https:\/\/github\.com\/[\w.-]+\/[\w.-]+/g)||[];var out=[];
 var uniq=gh.filter(function(x,i){return gh.indexOf(x)===i;});
 out.push(h('div',{class:'small',style:'margin-top:8px'},uniq.length?[h('b',null,'GitHub 소스 링크: '),uniq.map(function(u){return h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},u+' ');}),(d.comment?'(댓글에 있음)':'(본문에 있음)')]:[h('b',{style:'color:#b91c1c'},'GitHub 소스 링크 없음'),' 복사 전에 반드시 추가하세요.']));
 if(d.comment){var ta=h('textarea',{readonly:'readonly','aria-label':'초안 댓글(GitHub 소스)',style:'margin-top:6px'});ta.value=d.comment;ta.rows=Math.min(14,Math.max(4,String(d.comment).split('\n').length+1));var note=h('span',{class:'small',style:'margin-left:8px'});
  out.push(h('div',{class:'small',style:'margin-top:8px'},[h('b',null,'댓글(GitHub 소스 링크) '),'본문과 따로 올리는 댓글입니다.']));out.push(ta);
  out.push(h('div',{style:'margin-top:6px'},[h('button',{class:'btn',type:'button',on:{click:function(){if(navigator.clipboard)navigator.clipboard.writeText(d.comment).then(function(){note.textContent='복사했습니다.';});}}},'댓글 복사'),note]));}
 return out;
}
/* 폭이 줄어도 표·그림·코드가 잘리지 않도록 가로 스크롤을 만든다 */
(function(){
 var css=document.createElement('style');css.textContent='.tablewrap{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}.tablewrap>table{min-width:520px}.pg-scroll{overflow-x:auto;max-width:100%}pre,.mono-block{overflow-x:auto;max-width:100%}.graphbox,.card svg{max-width:100%}.graphbox{overflow-x:auto}textarea{max-width:100%;box-sizing:border-box}@media (max-width:1180px){#dl-html-link{font-size:0!important;padding:6px 2px!important;text-align:center;display:block}#dl-html-link::after{content:"HTML";font-size:11px;font-weight:700}}';
 document.head.appendChild(css);
})();
function pgFixScroll(root){
 if(!root||!root.querySelectorAll)return;
 Array.prototype.forEach.call(root.querySelectorAll('table'),function(t){if(t.closest('.tablewrap')||t.closest('.pg-scroll'))return;var w=document.createElement('div');w.className='tablewrap';t.parentNode.insertBefore(w,t);w.appendChild(t);});
}
(function(){
 function boot(){var v=document.getElementById('view')||document.querySelector('main > div');if(!v||v._pgObs)return;v._pgObs=new MutationObserver(function(){pgFixScroll(v);});v._pgObs.observe(v,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);
})();
