/* "팔로워 성장" 화면. 계산은 follower-core.js가 한다.
 * 조회 중심이 아니라 팔로워 성장과 독자 재참여를 기준으로 본다.
 * 이 화면은 게시·댓글·팔로우·프로필 수정 기능이 없고, 저장은 사용자가 누른 경우에만 한다. */
var fgUI={store:null,loadedFor:null,loading:false,err:'',sel:null,repSel:null,msg:'',pick:null,
 obs:{scope:'post_lifetime',postId:'',observedAt:'',periodStart:'',periodEnd:'',source:'Threads 인사이트 화면에서 직접 읽음',status:'수동 입력',m:{}},
 rep:{title:'',body:''}};
function fgRefresh(){forceView=true;viewSig=null;render();}
function fgGo(id){var b=document.querySelector('#nav button[data-t="'+id+'"]');if(b)b.click();}
function fgLoad(force){
 if(pub()||fgUI.loading)return;
 var key=(S&&S.updatedAt)||'x';if(!force&&fgUI.loadedFor===key)return;
 fgUI.loading=true;
 fetch('/api/follower').then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});})
  .then(function(j){fgUI.store=j;fgUI.err='';}).catch(function(e){fgUI.err=String(e.message||e);})
  .then(function(){fgUI.loading=false;fgUI.loadedFor=key;if(['follow','sns','mine','writing','global','sales'].indexOf(tab)>=0){var ae=document.activeElement;if(!(ae&&/^(TEXTAREA|INPUT|SELECT)$/.test(ae.tagName)))fgRefresh();}});
}
function fgPost(pathName,body,done){
 fetch('/api/follower/'+pathName,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.ok)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});})
  .then(function(j){fgUI.store=j.store;done(null,j);}).catch(function(e){done(String(e.message||e));});
}
function fgObsAll(){return fgMerge((fgUI.store&&fgUI.store.observations)||[],fgFromState(S));}
function fgRows(){return fgPostRows(fgObsAll(),(S&&S.posts)||[]);}
function fgTable(heads,rows){
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,heads.map(function(x){return h('th',null,x);}))),h('tbody',null,rows)]);
 return h('div',{class:'tablewrap'},tb);
}
function fgList(items,cls){return h('ul',{class:'pl-sig'},items.map(function(t){return h('li',cls?{class:cls}:null,t);}));}
function fgBox(title,items,color){return h('div',{class:'st-basis',style:'border-left:4px solid '+color},[h('b',null,title),items.length?fgList(items):h('p',{class:'small'},'해당 없음')]);}
function fgStatusPill(s){var c=s==='확인됨'?'#166534':s==='수동 입력'?'#92400e':'#64748b';return h('span',{style:'font-size:12px;color:'+c+';white-space:nowrap'},s);}

/* 화면들이 함께 쓰는 계산 묶음: 관측값, 글별 행, 목표, 점검표, 결론과 시사점 */
function fgCtx(){
 fgLoad(false);
 var obs=fgObsAll(),posts=(S&&S.posts)||[],rows=fgPostRows(obs,posts),nowIso=new Date().toISOString();
 var goal=fgGoal(fgUI.store&&fgUI.store.settings&&fgUI.store.settings.goal,obs),watch=fgWatch(posts,obs,nowIso,7);
 var topic='';try{if(typeof wsTopic==='function'&&typeof wsUI!=='undefined'&&wsUI)topic=wsTopic(wsUI.prompt)||'';}catch(e){topic='';}
 return {obs:obs,rows:rows,goal:goal,watch:watch,nowIso:nowIso,conclusion:fgConclusion(obs,rows,goal,watch),pick:fgUI.pick,accountId:(S&&S.account&&S.account.handle)||'',topic:topic,menuPrompts:(fgUI.store&&fgUI.store.settings&&fgUI.store.settings.menuPrompts)||{},directives:(fgUI.store&&fgUI.store.settings&&fgUI.store.settings.directives)||[],courses:((fgUI.store&&fgUI.store.courses)||[]).filter(function(c){return !c.replacedBy;})};
}
/* 단계별 지침 글(1, 2, 3). 지시함 요청과 화면 표시에 같은 글을 쓴다. 계산할 수 없으면 빈 글을 돌려준다. */
function fgStepText(step){try{return fgGuidanceText(fgGuidance(fgCtx()),step);}catch(e){return '';}}
/* 1·2·3단계 화면의 결론 카드 아래에 붙는 "적용 중인 지침". 접었다 펼 수 있다. */
function fgGuidanceCard(step){
 var t=fgStepText(step);if(!t)return null;
 var d=h('details',{class:'card',id:'fg-guide-'+step,style:'border-left:4px solid #16a34a'},[h('summary',{style:'cursor:pointer;font-weight:700'},'적용 중인 팔로워 성장 지침 ('+Array.from(t).length+'자, 눌러서 펼치기)')]);
 d.appendChild(h('p',{class:'small'},'이 단계에서 작업 세션에 요청을 보낼 때 아래 지침이 자동으로 함께 들어갑니다. 내용은 팔로워 성장 화면의 운영 방침과 현재 관측값에서 매번 새로 만들어집니다.'));
 d.appendChild(h('pre',{style:'white-space:pre-wrap;font-family:inherit;font-size:13px;margin:0'},t));
 d.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){fgGo('follow');}}},'팔로워 성장에서 방침 고치기')]));
 return d;
}
function fgDirectiveCard(ctx){
 var kids=[h('h2',null,'운영 방침(1·2·3단계에 항상 반영)'),h('p',{class:'small'},'여기에 저장한 방침은 프롬프트와 1·2·3단계 지침에 항상 들어갑니다. 앱이 AI 모델을 학습시키는 것은 아니고, 저장해 둔 방침을 단계를 실행할 때마다 다시 읽어 붙이는 방식입니다. 저장한 방침은 지우지 않고 쌓습니다.')];
 var list=ctx.directives||[];
 if(list.length)kids.push(fgTable(['번호','방침','출처','저장 시각'],list.map(function(d,i){return h('tr',null,[h('td',null,String(i+1)),h('td',null,d.text),h('td',{class:'small'},d.source||''),h('td',{class:'small',style:'white-space:nowrap'},dt(d.savedAt))]);})));
 else kids.push(h('p',{class:'small'},'저장된 방침이 없습니다.'));
 if(!pub()){
  var inp=h('input',{type:'text','aria-label':'새 운영 방침',placeholder:'예: 조회보다 팔로우와 강의 링크 클릭을 본다',style:'width:100%;margin-bottom:6px'});inp.value=fgUI.dirInput||'';inp.addEventListener('input',function(){fgUI.dirInput=inp.value;});
  kids.push(inp);kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fgPost('settings',{directive:{text:inp.value,userConfirmed:true}},function(e){fgUI.msg=e?'방침을 저장하지 못했습니다: '+e:'방침을 저장했습니다.';if(!e)fgUI.dirInput='';fgRefresh();});}}},'방침 저장')]));
 }
 return h('div',{class:'card',id:'fg-directives'},kids);
}
/* 결론과 시사점 카드. 팔로워 성장, 분석 결과 한눈에, 3단계 화면에서 같은 내용을 항상 맨 위쪽에 보여 준다. */
function fgSummaryCard(ctx,opt){
 opt=opt||{};var c=ctx.conclusion;
 var kids=[h('h2',null,opt.title||'결론과 시사점(팔로워 성장 기준)'),h('p',null,[h('b',null,'결론 '),c.conclusion])];
 kids.push(h('b',null,'시사점(임플리케이션)'));
 kids.push(fgTable(['관측에서 읽은 것','그래서 할 일'],c.implications.map(function(x){return h('tr',null,[h('td',null,x.text),h('td',null,x.action)]);})));
 kids.push(h('p',{class:'small'},'근거와 한계: '+c.basis));
 if(opt.go)kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){fgGo('follow');}}},'팔로워 성장에서 자세히 보기')]));
 return h('div',{class:'card',id:opt.id||'fg-summary',style:'border-left:4px solid #16a34a'},kids);
}
function fgGoalCard(ctx){
 var g=ctx.goal,kids=[h('h2',null,'팔로워 목표')];
 if(!g.ok){kids.push(h('p',null,g.reason));return h('div',{class:'card',id:'fg-goal'},kids);}
 kids.push(fgTable(['목표 전체 팔로워','기준선','현재','기준선 이후 증감','남은 수','진행'],[h('tr',null,[h('td',null,h('b',null,fgFmt('totalFollowers',g.target))),h('td',null,[fgFmt('totalFollowers',g.baseline),h('div',{class:'small'},g.baselineAt?dt(g.baselineAt):'관측 시각 미확인')]),h('td',null,[fgFmt('totalFollowers',g.current),h('div',{class:'small'},(g.currentAt?dt(g.currentAt)+' · '+fgAgeText(g.currentAt,ctx.nowIso):'관측 시각 미확인')+' · '+(g.currentStatus||''))]),h('td',null,g.gained==null?'계산 안 함':fgFmt('netFollowers',g.gained)),h('td',null,h('b',null,g.reached?'도달':fgFmt('totalFollowers',g.remaining))),h('td',null,g.pct==null?'계산 안 함':g.pct+'%')])]));
 kids.push(h('p',{class:'small'},(g.assumed?'목표가 아직 저장되지 않아 "기준선에서 1,000명 순증"으로 가정했습니다. 아래에서 목표 숫자를 저장하면 확정됩니다. ':'')+'현재 값은 기준선과 같은 출처('+String(g.source||'미확인')+')의 가장 최근 관측만 씁니다. 달성 예상일은 계산하지 않습니다.'));
 if(!pub()){
  var inp=h('input',{type:'number',step:'1',min:'1',style:'width:150px','aria-label':'목표 전체 팔로워'});inp.value=fgUI.goalInput!=null?fgUI.goalInput:g.target;inp.addEventListener('input',function(){fgUI.goalInput=inp.value;});
  kids.push(h('div',{class:'gl-row'},[h('label',{class:'small'},['목표 전체 팔로워(명) ',inp]),h('button',{class:'btn',type:'button',on:{click:function(){fgPost('settings',{goal:{target:Number(inp.value),baselineValue:g.assumed?g.baseline:(g.baseline==null?g.current:g.baseline),baselineAt:g.assumed?g.baselineAt:(g.baselineAt||g.currentAt),baselineSource:g.source||g.currentSource}},function(e){fgUI.msg=e?'목표를 저장하지 못했습니다: '+e:'목표를 저장했습니다.';fgUI.goalInput=null;fgRefresh();});}}},'목표 저장')]));
 }
 return h('div',{class:'card',id:'fg-goal'},kids);
}
function fgCopyArea(title,desc,text,rows){
 var ta=h('textarea',{readonly:'readonly','aria-label':title,style:'width:100%;font-family:inherit'});ta.value=text;ta.rows=rows||12;
 var note=h('span',{class:'small',style:'margin-left:8px'});
 return h('div',{class:'st-basis'},[h('b',null,title),h('p',{class:'small'},desc+' ('+Array.from(text).length+'자)'),ta,h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){try{navigator.clipboard.writeText(text).then(function(){note.textContent='복사했습니다.';},function(){ta.select();note.textContent='자동 복사가 막혔습니다. 선택된 글을 Ctrl+C로 복사하세요.';});}catch(e){ta.select();note.textContent='선택된 글을 Ctrl+C로 복사하세요.';}}}},title+' 복사'),note])]);
}
function fgPromptCard(ctx){
 return h('div',{class:'card',id:'fg-prompt'},[h('h2',null,'프롬프트(복사해서 쓰기)'),h('p',{class:'small'},'지금 화면의 결론, 시사점, 목표, 고른 후속 글 후보로 만든 프롬프트입니다. 관측값이나 목표가 바뀌면 내용도 바뀝니다. 앱이 대신 실행하거나 게시하지 않습니다.'),
  fgCopyArea('글쓰기 프롬프트','ChatGPT, Claude 같은 글쓰기 AI에 붙여 넣습니다. 3단계의 "AI 다듬기" 요청에도 같은 기준이 짧게 들어갑니다.',fgWritingPrompt(ctx),14),
  fgCopyArea('코딩 프롬프트','Claude Code 같은 코딩 도구에 붙여 넣어 앱의 다음 개선 작업을 시킵니다.',fgCodingPrompt(ctx),14),
  fgCopyArea('1단계 지침','1단계에서 작업 세션에 조사를 맡길 때 자동으로 붙는 글입니다.',fgGuidanceText(fgGuidance(ctx),1),7),
  fgCopyArea('2단계 지침','2단계에서 인사이트 읽기를 맡길 때 자동으로 붙는 글입니다.',fgGuidanceText(fgGuidance(ctx),2),7),
  fgCopyArea('3단계 지침','3단계에서 AI 다듬기를 맡길 때 자동으로 붙는 글입니다.',fgGuidanceText(fgGuidance(ctx),3),7)]);
}
/* 3단계 화면에 넣는 카드: 결론과 시사점, 글쓰기 프롬프트 */
function fgWritingCard(){
 var ctx;try{ctx=fgCtx();}catch(e){return null;}
 var card=fgSummaryCard(ctx,{id:'fg-writing',title:'팔로워 성장 반영: 결론과 시사점',go:true});
 card.appendChild(h('p',{class:'small'},ctx.pick?'팔로워 성장에서 고른 '+ctx.pick.type+' 후보가 초안과 아래 프롬프트에 반영됩니다.':'팔로워 성장에서 후속 글 후보를 고르면 그 방향이 초안과 프롬프트에 반영됩니다. 고르지 않으면 "다음에 얻을 것" 한 줄만 들어갑니다.'));
 card.appendChild(fgCopyArea('글쓰기 프롬프트','이 기준을 글쓰기 AI에 그대로 붙여 넣을 수 있습니다.',fgWritingPrompt(ctx),8));
 return card;
}

/* 2단계 화면 맨 위에 붙는 눈에 띄는 진입 버튼 */
function fgMineBanner(){
 var rows=[];try{rows=fgRows();}catch(e){rows=[];}
 var best=rows.filter(function(r){return r.followsPer10k!=null;})[0];
 return h('div',{class:'card',id:'fg-banner',style:'border:2px solid #16a34a;background:#f0fdf4'},[
  h('h2',null,'팔로워 성장'),
  h('p',null,'조회가 아니라 팔로워 성장과 독자 재참여를 기준으로 봅니다. 글마다 조회 1만 회당 프로필 방문과 팔로우를 계산하고, 어디에서 막혔는지와 다음에 쓸 글 3개를 보여 줍니다.'),
  (function(){try{var c=fgCtx();return h('p',null,[h('b',null,'결론 '),c.conclusion.conclusion]);}catch(e){return null;}})(),
  best?h('p',{class:'small'},'지금 기록에서 조회 1만 회당 팔로우가 가장 높은 글: "'+best.title.slice(0,30)+'" '+fgPer10kText(best.followsPer10k)+'명 (글 누적 관측값, 인과 아님)'):null,
  h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',style:'background:#16a34a;border-color:#16a34a',on:{click:function(){fgGo('follow');}}},'팔로워 성장 열기')])]);
}

function fgWarnCard(obs){
 var w=fgWarnings(obs);
 var kids=[h('h2',null,'지표 혼동 방지'),h('p',{class:'small'},'숫자를 읽기 전에 확인할 것입니다. 아래 경고는 저장된 관측값에서 자동으로 만들어집니다.')];
 if(w.length)kids.push(h('div',{class:'st-basis',style:'border-left:4px solid #dc2626'},[h('b',null,'지금 기록에서 혼동하기 쉬운 값'),fgList(w.map(function(x){return x.text;}))]));
 kids.push(h('div',{class:'st-basis'},[h('b',null,'항상 지키는 규칙'),fgList(FG_RULES)]));
 return h('div',{class:'card',id:'fg-warn'},kids);
}
function fgAccountCard(obs,nowIso){
 var a=fgAccount(obs),kids=[h('h2',null,'계정 지표'),h('p',{class:'small'},'계정 지표는 게시물 지표와 따로 봅니다. 기간 합계와 날짜별 값도 표를 나눴습니다.')];
 kids.push(h('h3',null,'기간 합계(최근 관측부터)'));
 if(a.period.length)kids.push(fgTable(['기간','조회(회)','조회한 사람(명)','순 팔로워 증감(명)','링크 클릭(회)','관측','상태','출처'],a.period.slice(0,6).map(function(o){var m=o.metrics||{};return h('tr',null,[h('td',{style:'white-space:nowrap'},o.periodStart+' ~ '+o.periodEnd),h('td',null,fgFmt('views',m.views==null?null:m.views)),h('td',null,fgFmt('viewers',m.viewers==null?null:m.viewers)),h('td',null,fgFmt('netFollowers',m.netFollowers==null?null:m.netFollowers)),h('td',null,fgFmt('linkClicks',m.linkClicks==null?null:m.linkClicks)),h('td',{class:'small'},o.observedAt?dt(o.observedAt)+' · '+fgAgeText(o.observedAt,nowIso):'관측 시각 미확인'),h('td',null,fgStatusPill(o.status)),h('td',{class:'small'},String(o.source||'').slice(0,60))]);})));
 else kids.push(h('p',{class:'small'},'기간 합계 관측이 없습니다.'));
 kids.push(h('p',{class:'small'},'기간 조회한 사람은 고유 조회자이며 날짜별 값을 더한 숫자가 아닙니다. 링크 클릭은 구매나 상담이 아닙니다.'));
 kids.push(h('h3',null,'날짜별 값(하루 단위)'));
 if(a.daily.length)kids.push(fgTable(['날짜','하루 조회(회)','하루 조회한 사람(명)','관측','상태','출처'],a.daily.slice(0,10).map(function(o){var m=o.metrics||{};return h('tr',null,[h('td',{style:'white-space:nowrap'},o.periodStart),h('td',null,fgFmt('views',m.views==null?null:m.views)),h('td',null,fgFmt('viewers',m.viewers==null?null:m.viewers)),h('td',{class:'small'},o.observedAt?dt(o.observedAt):'관측 시각 미확인'),h('td',null,fgStatusPill(o.status)),h('td',{class:'small'},String(o.source||'').slice(0,60))]);})));
 else kids.push(h('p',{class:'small'},'날짜별 관측이 없습니다.'));
 kids.push(h('h3',null,'전체 팔로워(출처별로 보존)'));
 if(a.followers.length)kids.push(fgTable(['전체 팔로워(명)','관측','상태','출처'],a.followers.slice(0,8).map(function(f){return h('tr',null,[h('td',null,fgFmt('totalFollowers',f.value)),h('td',{class:'small'},f.observedAt?dt(f.observedAt)+' · '+fgAgeText(f.observedAt,nowIso):'관측 시각 미확인'),h('td',null,fgStatusPill(f.status)),h('td',{class:'small'},String(f.source||'').slice(0,80))]);})));
 else kids.push(h('p',{class:'small'},'전체 팔로워 관측이 없습니다. 아래 "관측값 직접 입력"에서 넣을 수 있습니다.'));
 return h('div',{class:'card',id:'fg-account'},kids);
}
function fgPostCard(rows,nowIso){
 var kids=[h('h2',null,'게시물 지표: 조회 1만 회당 프로필 방문과 팔로우'),h('p',{class:'small'},'조회 1만 회당 팔로우가 높은 순서입니다. 글 누적값이고 관측 시각이 글마다 달라 순위표가 아니라 참고용입니다. "팔로우 나누기 프로필 방문"은 계산하지 않습니다(팔로우는 피드에서도 가능).')];
 if(!rows.length){kids.push(h('p',{class:'small'},'글별 관측이 없습니다.'));return h('div',{class:'card',id:'fg-posts'},kids);}
 kids.push(fgTable(['글','조회','프로필 방문','팔로우','1만 회당 방문','1만 회당 팔로우','링크 클릭','관측','분석'],rows.slice(0,40).map(function(r){
  var u=r.permalink?safeUrl(r.permalink):null,sel=fgUI.sel===r.postId;
  return h('tr',sel?{style:'background:#eff6ff'}:null,[h('td',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},r.title.slice(0,34)):r.title.slice(0,34)]),h('td',{style:'white-space:nowrap'},fgFmt('views',r.views)),h('td',{style:'white-space:nowrap'},fgFmt('profileVisits',r.visits)),h('td',{style:'white-space:nowrap'},fgFmt('follows',r.follows)),h('td',null,fgPer10kText(r.visitsPer10k)),h('td',null,h('b',null,fgPer10kText(r.followsPer10k))),h('td',null,fgFmt('linkClicks',r.linkClicks)),h('td',{class:'small'},[fgStatusPill(r.status),' ',fgAgeText(r.observedAt,nowIso)]),h('td',null,h('button',{class:sel?'btn':'btn alt',type:'button',on:{click:function(){fgUI.sel=r.postId;fgRefresh();setTimeout(function(){var e=document.getElementById('fg-bottleneck');if(e)e.scrollIntoView({block:'start'});},50);}}},sel?'선택됨':'기준 글로'))]);})));
 return h('div',{class:'card',id:'fg-posts'},kids);
}
function fgBottleneckCard(row,rows){
 var kids=[h('h2',null,'병목 분석'),h('p',{class:'small'},'얼마나 넓게 노출됐는지, 계정에 관심을 갖게 했는지, 팔로우할 이유를 줬는지, 독자가 다시 참여했는지, 실제 문의나 교육 수요가 생겼는지를 나눠 봅니다.')];
 if(!row){kids.push(h('p',null,'위 표에서 "기준 글로"를 눌러 글을 고르세요.'));return h('div',{class:'card',id:'fg-bottleneck'},kids);}
 var b=fgBottleneck(row,rows);
 kids.push(h('p',null,[h('b',null,'기준 글: '),row.title.slice(0,60)]));
 kids.push(fgBox('관측 사실',b.facts,'#2563eb'));
 kids.push(fgBox('해석 가설',b.hypotheses,'#d97706'));
 kids.push(fgBox('부족한 근거',b.missing,'#64748b'));
 kids.push(fgBox('다음 실험',b.next,'#16a34a'));
 kids.push(h('p',{class:'small'},'비교 기준은 내 다른 글의 중앙값입니다. 업계 평균이나 성공 점수는 쓰지 않습니다.'));
 return h('div',{class:'card',id:'fg-bottleneck'},kids);
}
function fgCandText(c){
 return ['['+c.type+'] '+c.title,'목표: '+c.goal,'근거가 된 기존 글: '+c.basis.title+' / '+c.basis.observed,'독자와 문제: '+c.reader+' / '+c.problem,'기존 글과 다른 새 내용: '+c.newContent,'팔로우할 이유: '+c.followReason,'독자가 다음에 할 행동: '+c.nextAction,c.opening,c.practice,'기대 효과(가설): '+c.hypothesis,'작성 규칙: '+c.rules.join(' / ')].join('\n');
}
function fgRecommendCard(row,rows){
 var kids=[h('h2',null,'분석 기반 후속 글 3개 추천'),h('p',{class:'small'},'조회만 높은 글을 복제하지 않습니다. 기준 글의 관측값에서 유입형, 전문성형, 연재형 후보를 하나씩 만듭니다. 규칙으로 만든 틀이며 기대 효과는 모두 가설입니다.')];
 if(!row){kids.push(h('p',null,'기준 글을 고르면 후보 3개가 나옵니다.'));return h('div',{class:'card',id:'fg-recommend'},kids);}
 fgRecommend(row,rows).forEach(function(c){
  var note=h('span',{class:'small',style:'margin-left:8px'});
  kids.push(h('div',{class:'st-basis',style:'border-left:4px solid #7c3aed'},[
   h('b',null,c.type+' · '+c.goal),
   h('p',null,[h('b',null,'제목 예시: '),c.title]),
   fgTable(['항목','내용'],[
    ['근거가 된 기존 글과 관측값',c.basis.title.slice(0,50)+' · '+c.basis.observed],['이 글에서 본 것',c.why],['어떤 독자의 어떤 문제',c.reader+' · '+c.problem],['기존 글과 다른 새 내용',c.newContent],['이 계정을 팔로우할 이유',c.followReason],['독자가 다음에 할 행동 하나',c.nextAction],['첫 두 줄',c.opening],['짧은 실습과 완료 기준',c.practice+' (실습 미검증: 올리기 전에 직접 실행해 확인하세요)'],['기대 효과',c.hypothesis]
   ].map(function(x){return h('tr',null,[h('td',{style:'white-space:nowrap'},h('b',null,x[0])),h('td',null,x[1])]);})),
   h('p',{class:'small'},'작성 규칙: '+c.rules.join(' · ')),
   h('div',{class:'gl-row'},[
    h('button',{class:'btn',type:'button',on:{click:function(){fgUI.pick=c;if(typeof wsUI!=='undefined'&&wsUI){wsUI.prompt='해외 인기글 참조해서 AI 교육 관련 글 써줘\n주제: '+c.title.replace(/ \(by 메타\)$/,'');wsUI.run=null;}fgGo('writing');}}},'3단계에서 이 방향으로 쓰기'),
    h('button',{class:'btn alt',type:'button',on:{click:function(){try{navigator.clipboard.writeText(fgCandText(c)).then(function(){note.textContent='복사했습니다.';},function(){note.textContent='복사 실패';});}catch(e){note.textContent='복사 실패';}}}},'후보 내용 복사'),note])]));
 });
 kids.push(h('p',{class:'small'},'3단계로 넘겨도 앱이 게시하지 않습니다. 게시는 중단 상태이며, GitHub 링크는 3단계의 "근거 실시간 확인"에서 실제 존재를 확인합니다.'));
 return h('div',{class:'card',id:'fg-recommend'},kids);
}
function fgWatchCard(obs,nowIso){
 var list=fgWatch((S&&S.posts)||[],obs,nowIso,7),due=list.filter(function(x){return x.due;});
 var kids=[h('h2',null,'더 올리기 전에: 24시간, 72시간 관측 점검표'),h('p',{class:'small'},'최근 7일 안에 올린 글 '+list.length+'건 중 방문·팔로우 값을 넣어야 하는 글이 '+due.length+'건입니다. 같은 인사이트 화면에서 조회, 프로필 방문, 팔로우, 링크 클릭을 함께 읽어 입력하세요.')];
 if(list.length)kids.push(fgTable(['글','게시 후 경과','24시간 값','72시간 값','할 일'],list.slice(0,30).map(function(x){return h('tr',null,[h('td',null,x.title.slice(0,36)),h('td',{style:'white-space:nowrap'},x.ageHours+'시간'),h('td',null,x.has24?'있음':'없음'),h('td',null,x.has72?'있음':'없음'),h('td',{class:x.due?'warn':'small'},x.need||'완료')]);})));
 else kids.push(h('p',{class:'small'},'최근 7일 안에 게시 시각이 기록된 글이 없습니다.'));
 kids.push(h('p',{class:'small'},'재참여(반복 실습 참여, 재질문)와 유효 문의는 이 표로 확인되지 않습니다. 따로 세어 기록해야 합니다.'));
 return h('div',{class:'card',id:'fg-watch'},kids);
}
function fgInput(label,attrs,get,set){
 var el=h('input',attrs);el.value=get()==null?'':get();el.addEventListener('input',function(){set(el.value);});
 return h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},[label,el]);
}
function fgObsForm(){
 var f=fgUI.obs,kids=[h('h2',null,'관측값 직접 입력'),h('p',{class:'small'},'로그인이 필요한 인사이트는 앱이 읽지 못하므로 직접 넣습니다. 빈칸은 미확인(null)으로 저장하고, 실제로 0을 확인했을 때만 0을 넣으세요. 저장한 값은 지우지 않고 관측 시각별로 쌓습니다.')];
 if(pub()){kids.push(h('p',{class:'small'},'공유용 화면에서는 저장할 수 없습니다. 로컬 앱에서 사용하세요.'));return h('div',{class:'card',id:'fg-input'},kids);}
 var scope=h('select',{'aria-label':'범위'},[['post_lifetime','게시물 누적(post_lifetime)'],['account_period','계정 기간 합계(account_period)'],['account_daily','계정 하루(account_daily)']].map(function(o){var e=h('option',{value:o[0]},o[1]);if(f.scope===o[0])e.selected=true;return e;}));
 scope.addEventListener('change',function(){f.scope=scope.value;fgRefresh();});
 var row1=[h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},['범위',scope])];
 if(f.scope==='post_lifetime'){
  var ps=h('select',{'aria-label':'글'},[h('option',{value:''},'글 선택')].concat(((S&&S.posts)||[]).slice().sort(function(a,b){return Date.parse(b.publishedAt||0)-Date.parse(a.publishedAt||0);}).slice(0,80).map(function(p){var e=h('option',{value:p.id},String(p.title||p.id).replace(/\s+/g,' ').slice(0,40));if(f.postId===p.id)e.selected=true;return e;})));
  ps.addEventListener('change',function(){f.postId=ps.value;});
  row1.push(h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},['글',ps]));
 }else{
  row1.push(fgInput('기간 시작',{type:'date'},function(){return f.periodStart;},function(v){f.periodStart=v;}));
  row1.push(fgInput(f.scope==='account_daily'?'기간 끝(같은 날짜)':'기간 끝',{type:'date'},function(){return f.periodEnd;},function(v){f.periodEnd=v;}));
 }
 row1.push(fgInput('관측 시각(이 PC 시간)',{type:'datetime-local'},function(){return f.observedAt;},function(v){f.observedAt=v;}));
 var st=h('select',{'aria-label':'상태'},FG_STATUS.map(function(s){var e=h('option',{value:s},s);if(f.status===s)e.selected=true;return e;}));st.addEventListener('change',function(){f.status=st.value;});
 row1.push(h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},['상태',st]));
 kids.push(h('div',null,row1));
 kids.push(h('div',null,[fgInput('출처(어느 화면에서 읽었는지)',{type:'text',style:'min-width:320px'},function(){return f.source;},function(v){f.source=v;})]));
 var keys=f.scope==='post_lifetime'?['views','viewers','profileVisits','follows','linkClicks']:f.scope==='account_period'?['views','viewers','netFollowers','totalFollowers','linkClicks','inquiries','sales']:['views','viewers','netFollowers','totalFollowers'];
 kids.push(h('div',null,keys.map(function(k){return fgInput(FG_LABEL[k]+'('+FG_UNIT[k]+')',{type:'number',step:'1',style:'width:130px',placeholder:'미확인'},function(){return f.m[k];},function(v){f.m[k]=v;});})));
 kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){
  var m={};keys.forEach(function(k){var v=f.m[k];if(v===undefined||v===null||String(v).trim()==='')return;m[k]=Number(v);});
  var body={accountId:(S&&S.account&&S.account.handle)||'unknown-account',scope:f.scope,postId:f.scope==='post_lifetime'?f.postId:null,observedAt:f.observedAt?new Date(f.observedAt).toISOString():null,periodStart:f.scope==='post_lifetime'?null:f.periodStart,periodEnd:f.scope==='post_lifetime'?null:f.periodEnd,timezone:'Asia/Seoul',source:f.source,status:f.status,metrics:m};
  var p=((S&&S.posts)||[]).filter(function(x){return x.id===f.postId;})[0];if(p&&p.publishedAt)body.publishedAt=p.publishedAt;
  fgPost('observation',body,function(e){fgUI.msg=e?'저장하지 못했습니다: '+e:'관측값을 저장했습니다.';if(!e)f.m={};fgRefresh();});
 }}},'관측값 저장')]));
 if(fgUI.msg)kids.push(h('p',{class:/못했습니다/.test(fgUI.msg)?'err':'ok',role:'status'},fgUI.msg));
 return h('div',{class:'card',id:'fg-input'},kids);
}
function fgBody(text){
 var out=[];String(text||'').split('\n').forEach(function(line){
  var t=line.trim();if(!t)return;
  if(/^#{1,6}\s/.test(t))out.push(h('h3',null,t.replace(/^#{1,6}\s*/,'')));
  else if(/^[-*]\s/.test(t))out.push(h('p',{style:'margin:2px 0 2px 14px'},'· '+t.replace(/^[-*]\s*/,'').replace(/\*\*/g,'')));
  else out.push(h('p',null,t.replace(/\*\*/g,'')));
 });return out;
}
/* 핵심 5개 화면에 항상 보이는 카드: 이 메뉴의 프롬프트 입력칸과 분석 게시판(계속 쌓아 저장). */
var FG_TAB_MENU={global:1,mine:2,follow:3,writing:4,sales:5};
/* 1번 프롬프트(화면에서 고치는 중인 글, 없으면 저장한 글, 없으면 기본값)와 거기서 뽑은 조사 검색어. 단계 실행 버튼과 "이 프롬프트로 조사 실행"이 함께 쓴다. */
function fgMenu1Prompt(){var st=fgUI.menu&&fgUI.menu[1],saved=((fgUI.store&&fgUI.store.settings&&fgUI.store.settings.menuPrompts)||{})[1];return String(st&&st.prompt!=null?st.prompt:(saved?saved.text:FG_MENU_PROMPT[1]));}
function fgPromptQueries(p){
 p=String(p==null?fgMenu1Prompt():p).replace(/\s+/g,' ').trim();
 if(!p||p===FG_MENU_PROMPT[1])return {queries:[],note:'기본 프롬프트라 기본 검색어 5개로 조사',prompt:p,mode:'default'};
 var q=fgQueriesFromPrompt(p);
 if(q.length)return {queries:q,note:'프롬프트에서 뽑은 검색어: '+q.join(' / '),prompt:p,mode:'prompt'};
 return {queries:[],note:'프롬프트에서 검색어를 뽑지 못해 기본 검색어 5개로 조사',prompt:p,mode:'fallback'};
}
function fgMenuCard(tab){
 var menu=FG_TAB_MENU[tab];if(!menu||pub())return null;fgLoad(false);
 fgUI.menu=fgUI.menu||{};var st=fgUI.menu[menu]=fgUI.menu[menu]||{prompt:null,title:'',body:'',open:null,msg:''};
 var saved=((fgUI.store&&fgUI.store.settings&&fgUI.store.settings.menuPrompts)||{})[menu],kids=[h('h2',null,'프롬프트와 분석 게시판')];
 var note=h('span',{class:'small',style:'margin-left:8px'});
 if(menu!==4){
  var ta=h('textarea',{'aria-label':FG_MENU_NAME[menu]+' 프롬프트',style:'min-height:64px;width:100%'});ta.value=st.prompt!=null?st.prompt:(saved?saved.text:FG_MENU_PROMPT[menu]);ta.addEventListener('input',function(){st.prompt=ta.value;});
  var full=function(){var g='';try{var step={1:1,2:2}[menu];g=step?fgStepText(step):fgGuidanceText(fgGuidance(fgCtx()),0);}catch(e){g='';}return ta.value.trim()+(g?'\n\n'+g:'');};
  kids.push(h('label',{class:'small'},h('b',null,'프롬프트 ('+(saved?'저장한 값 '+dt(saved.savedAt):'기본값')+'. 고쳐 쓰고 저장하면 이 메뉴의 지침에 함께 들어갑니다)')));kids.push(ta);
  if(menu===1){
   /* 1번: 프롬프트로 바로 조사한다. 프롬프트에서 뽑은 검색어를 보여 주고, 버튼을 누르면 그 검색어로 조사한 뒤 새로 찾은 글 1순위를 4번 글감으로 정하고 결과를 pipeline/step1.json에 저장한다. */
   var qline=h('p',{class:'small',id:'fg-qline'},'');
   var paintQ=function(){var q=fgPromptQueries(ta.value);qline.textContent=q.mode==='prompt'?'이 프롬프트로 찾을 검색어: '+q.queries.join(' / ')+' (바꾸려면 프롬프트에 "검색어: AI jobs, AI hiring"처럼 한 줄을 넣으세요)':q.mode==='fallback'?'사전에 없는 주제라 검색어를 뽑지 못했습니다. 이대로 누르면 기본 검색어(AI 교육)로 조사합니다. 프롬프트에 "검색어: AI jobs, AI hiring"처럼 영어 검색어 한 줄을 넣어 주세요.':'기본 프롬프트라 기본 검색어 5개(AI tutor, AI education, ChatGPT students, AI teachers classroom, AI homework)로 조사합니다. 프롬프트를 고치면 그 주제로 찾습니다.';};
   paintQ();ta.addEventListener('input',paintQ);
   var busy=false;try{var jb0=jb('research');busy=!!(jb0.busy||(jb0.job&&jb0.job.status==='running'));}catch(e){}
   kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',style:'font-size:15px;padding:10px 18px',on:{click:function(){
     st.prompt=ta.value;st.ho=null;var q=fgPromptQueries(ta.value);if(typeof pgReveal==='function')pgReveal('job-research');
     jobStart('research',{queries:q.queries},function(job){
      if(!job||job.status!=='done'||(job.result&&job.result.ok===false)){st.msg='조사가 끝나지 않았습니다('+((job&&job.result&&job.result.text)||(job&&job.status)||'상태 미상')+'). 저장된 결과는 바뀌지 않았습니다.';return fgRefresh();}
      load().then(function(){var ho=pfHandOff(job);st.ho=ho.seed?ho.seed.id:null;
       pfSave(1,Object.assign(pfStep1Data(job,q,ho),{ok:true,summary:'조사 완료('+q.note+'). '+ho.text}),function(e){st.msg='조사가 끝났습니다('+q.note+'). '+ho.text+(e?' 다만 결과를 pipeline/step1.json에 저장하지 못했습니다: '+e:' 결과를 pipeline/step1.json에 저장했습니다.');fgRefresh();});});
     });
     st.msg='조사를 시작했습니다('+q.note+'). 진행 상황은 아래 "조사 실행" 칸에 나옵니다.';fgRefresh();}}},busy?'조사 중…':'이 프롬프트로 조사 실행'),
    st.ho?h('button',{class:'btn alt',type:'button',on:{click:function(){if(typeof stGo==='function')stGo('writing');}}},'4번에서 이 글감 보기'):null]));
   kids.push(qline);
  }
  kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fgPost('settings',{menuPrompt:{menu:menu,text:ta.value}},function(e){st.msg=e?'프롬프트를 저장하지 못했습니다: '+e:'프롬프트를 저장했습니다.';if(!e)st.prompt=null;fgRefresh();});}}},'프롬프트 저장'),
   h('button',{class:'btn alt',type:'button',on:{click:function(){var t=full();try{navigator.clipboard.writeText(t).then(function(){note.textContent='복사했습니다('+Array.from(t).length+'자). ChatGPT나 Claude에 붙여 넣으세요.';},function(){note.textContent='자동 복사가 막혔습니다.';});}catch(e){note.textContent='자동 복사가 막혔습니다.';}}}},'AI에 붙여 넣을 프롬프트 복사'),note]));
 }else kids.push(h('p',{class:'small'},'이 메뉴의 프롬프트는 아래 "글 만들기" 카드에 있습니다.'));
 if(menu===1&&st.msg&&/조사/.test(st.msg))kids.push(h('p',{class:/못했|않았/.test(st.msg)?'err':'small ok',role:'status'},st.msg));
 var reps=((fgUI.store&&fgUI.store.reports)||[]).filter(function(r){return r.menu===menu;}).sort(function(a,b){return Date.parse(b.savedAt)-Date.parse(a.savedAt);});
 kids.push(h('b',{style:'display:block;margin-top:10px'},'분석 게시판: '+FG_MENU_NAME[menu]+' ('+reps.length+'건)'));
 if(reps.length){kids.push(fgTable(['번호','제목','저장 시각','보기'],reps.map(function(r,i){var sel=st.open===r.id;return h('tr',sel?{style:'background:#eff6ff'}:null,[h('td',null,String(reps.length-i)),h('td',null,r.title.slice(0,70)),h('td',{class:'small',style:'white-space:nowrap'},dt(r.savedAt)),h('td',null,h('button',{class:sel?'btn':'btn alt',type:'button',on:{click:function(){st.open=sel?null:r.id;fgRefresh();}}},sel?'닫기':'읽기'))]);})));
  var cur=reps.filter(function(r){return r.id===st.open;})[0];if(cur)kids.push(h('div',{class:'st-basis'},[h('b',null,cur.title),h('p',{class:'small'},'출처 수준: '+cur.sourceLevel)].concat(fgBody(cur.body))));}
 else kids.push(h('p',{class:'small'},'이 메뉴에 저장된 분석이 없습니다.'));
 var ti=h('input',{type:'text','aria-label':'분석 제목',placeholder:'분석 제목',style:'width:100%;margin:6px 0'});ti.value=st.title;ti.addEventListener('input',function(){st.title=ti.value;});
 var tb=h('textarea',{'aria-label':'분석 본문',placeholder:'분석 결과를 붙여 넣으세요. 저장하면 지우지 않고 계속 쌓입니다.',style:'min-height:80px;width:100%'});tb.value=st.body;tb.addEventListener('input',function(){st.body=tb.value;});
 kids.push(ti);kids.push(tb);
 kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fgPost('report',{title:st.title,body:st.body,menu:menu,userConfirmed:true},function(e,j){st.msg=e?'저장하지 못했습니다: '+e:'분석을 게시판에 저장했습니다.';if(!e){st.open=j.report.id;st.title='';st.body='';}fgRefresh();});}}},'분석 결과 저장'),(st.msg&&!(menu===1&&/조사/.test(st.msg)))?h('span',{class:/못/.test(st.msg)?'err':'small ok'},st.msg):null]));
 return h('div',{class:'card',id:'pg-menu-card','data-keep':'1'},kids);
}
/* 3번 화면의 갱신 버튼: 저장된 기록을 다시 읽고, 내 글 기록에 새로 들어온 관측값을 가져와 결론을 다시 계산한다.
 * Threads 인사이트(로그인 필요)는 앱이 읽지 못하므로, 최신 값은 직접 입력하거나 작업 세션에 요청해야 한다. */
function fgSync(){
 if(pub()||(fgUI.sync&&fgUI.sync.s==='running'))return;fgUI.sync={s:'running'};fgRefresh();
 fgPost('migrate',{},function(e,j){
  if(e){fgUI.sync={s:'failed',err:e};fgRefresh();return;}
  var m=j.migration||{},obs=(j.store&&j.store.observations)||[],last=obs.map(function(o){return Date.parse(o.observedAt||'')||0;}).reduce(function(a,b){return Math.max(a,b);},0);
  fgUI.sync={s:'done',at:new Date().toISOString(),added:m.added||0,skipped:m.skipped||0,total:obs.length,last:last?new Date(last).toISOString():null};
  try{if(typeof load==='function')load();}catch(x){}
  fgRefresh();
 });
}
function fgSyncText(){
 var s=fgUI.sync;if(!s)return '갱신을 누르면 저장된 기록을 다시 읽고, 내 글 기록에 새로 들어온 값을 가져와 결론을 다시 계산합니다.';
 if(s.s==='running')return '갱신하는 중입니다.';
 if(s.s==='failed')return '갱신하지 못했습니다: '+s.err;
 return '갱신 완료 '+dt(s.at)+'. 새로 가져온 관측값 '+s.added+'건, 이미 있던 값 '+s.skipped+'건, 저장된 관측값 모두 '+s.total+'건'+(s.last?', 가장 최근 관측 '+dt(s.last)+' ('+fgAgeText(s.last,s.at)+')':'')+'. Threads 인사이트의 최신 값은 앱이 읽지 못하므로, 새 숫자는 "최신 값 입력"으로 넣거나 "인사이트 읽기 요청"으로 작업 세션에 맡기세요.';
}
function fgBoardCard(){
 var reps=((fgUI.store&&fgUI.store.reports)||[]).slice().sort(function(a,b){return Date.parse(b.savedAt)-Date.parse(a.savedAt);});
 var kids=[h('h2',null,'분석 게시판'),h('p',{class:'small'},'붙여 넣은 분석 보고서를 게시판처럼 쌓아 둡니다. 이 PC에만 저장하며 공유용 화면과 GitHub에는 들어가지 않습니다. 저장한 글은 지우지 않습니다.')];
 if(pub()){kids.push(h('p',{class:'small'},'공유용 화면에서는 게시판을 보여 주지 않습니다(비공개 자료).'));return h('div',{class:'card',id:'fg-board'},kids);}
 if(reps.length){
  kids.push(fgTable(['번호','제목','분류','저장 시각','저장 방식','보기'],reps.map(function(r,i){var sel=fgUI.repSel===r.id;return h('tr',sel?{style:'background:#eff6ff'}:null,[h('td',null,String(reps.length-i)),h('td',null,r.title.slice(0,60)),h('td',null,r.kind||'분석'),h('td',{class:'small',style:'white-space:nowrap'},dt(r.savedAt)),h('td',{class:'small'},r.savedBy),h('td',null,h('button',{class:sel?'btn':'btn alt',type:'button',on:{click:function(){fgUI.repSel=sel?null:r.id;fgRefresh();}}},sel?'닫기':'읽기'))]);})));
  var cur=reps.filter(function(r){return r.id===fgUI.repSel;})[0];
  if(cur)kids.push(h('div',{class:'st-basis'},[h('b',null,cur.title),h('p',{class:'small'},'출처 수준: '+cur.sourceLevel+(cur.reportedAt?' · 보고 시각 '+dt(cur.reportedAt):''))].concat(fgBody(cur.body))));
 }else kids.push(h('p',{class:'small'},'저장된 분석이 없습니다.'));
 var f=fgUI.rep,ti=h('input',{type:'text','aria-label':'분석 제목',placeholder:'제목',style:'width:100%;margin-bottom:6px'});ti.value=f.title;ti.addEventListener('input',function(){f.title=ti.value;});
 var ta=h('textarea',{'aria-label':'분석 본문',placeholder:'분석 보고서를 붙여 넣으세요',style:'min-height:120px;width:100%'});ta.value=f.body;ta.addEventListener('input',function(){f.body=ta.value;});
 kids.push(h('h3',null,'새 분석 저장(사용자 선택)'));kids.push(ti);kids.push(ta);
 kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fgPost('report',{title:f.title,body:f.body,userConfirmed:true},function(e,j){fgUI.msg=e?'저장하지 못했습니다: '+e:'분석을 게시판에 저장했습니다.';if(!e){fgUI.repSel=j.report.id;f.title='';f.body='';}fgRefresh();});}}},'게시판에 저장')]));
 var cb=h('input',{type:'checkbox',id:'fg-auto'});cb.checked=!!(fgUI.store&&fgUI.store.settings&&fgUI.store.settings.autoAddReports);
 cb.addEventListener('change',function(){fgPost('settings',{autoAddReports:cb.checked},function(e){fgUI.msg=e?'설정을 바꾸지 못했습니다: '+e:(cb.checked?'자동 추가를 켰습니다.':'자동 추가를 껐습니다.');fgRefresh();});});
 kids.push(h('label',{class:'small',for:'fg-auto'},[cb,' 작업 세션이 만든 분석 보고서를 자동으로 게시판에 추가(기본 꺼짐). 꺼져 있으면 위 버튼을 누른 글만 저장됩니다.']));
 return h('div',{class:'card',id:'fg-board'},kids);
}
function vFollower(){
 var root=h('div',{'data-v':'follow'}),nowIso=new Date().toISOString();
 root.appendChild(h('h1',null,'3. 팔로워 늘리기 분석'));
 root.appendChild(h('p',{class:'sub'},'조회 중심이 아니라 팔로워 성장과 독자 재참여를 기준으로 봅니다. 3단계 흐름(해외 인기글 분석, 내 글 분석, 후속 글 작성)은 그대로이고, 이 화면은 2단계의 결과를 팔로워 관점으로 다시 읽습니다.'));
 fgLoad(false);
 var ctx=fgCtx(),obs=ctx.obs,rows=ctx.rows;
 if(fgUI.sel&&!rows.some(function(r){return r.postId===fgUI.sel;}))fgUI.sel=null;
 var row=rows.filter(function(r){return r.postId===fgUI.sel;})[0]||null;
 var jump=[['fg-summary','결론과 시사점'],['fg-goal','팔로워 목표'],['fg-directives','운영 방침'],['fg-prompt','프롬프트'],['fg-warn','지표 혼동 방지'],['fg-account','계정 지표'],['fg-posts','게시물 지표'],['fg-bottleneck','병목 분석'],['fg-recommend','후속 글 3개'],['fg-watch','관측 점검표'],['fg-input','관측값 입력'],['fg-board','분석 게시판']];
 root.appendChild(h('div',{class:'gl-row'},jump.map(function(j){return h('button',{class:'btn alt',type:'button',on:{click:function(){var e=document.getElementById(j[0]);if(e)e.scrollIntoView({behavior:'smooth',block:'start'});}}},j[1]);})));
 if(fgUI.err)root.appendChild(h('p',{class:'err',role:'alert'},'저장된 관측값을 불러오지 못했습니다: '+fgUI.err+' (기존 기록에서 읽은 값만 보여 줍니다)'));
 [fgSummaryCard(ctx),fgGoalCard(ctx),fgDirectiveCard(ctx),fgPromptCard(ctx),fgWarnCard(obs),fgAccountCard(obs,nowIso),fgPostCard(rows,nowIso),fgBottleneckCard(row,rows),fgRecommendCard(row,rows),fgWatchCard(obs,nowIso),fgObsForm(),fgBoardCard()].forEach(function(c){root.appendChild(c);});
 return root;
}
