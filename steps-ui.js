/* 3단계 작업: 1 해외 인기글 분석 -> 2 내 스레드 글 분석 -> 3 스레드 글 자동화.
 * 이 파일은 단계 표시줄, 2단계 화면, 3단계 근거 상자를 만든다. 화면은 읽기·요청만 하고 게시하지 않는다. */
var STEPS=[
 {tab:'global',n:1,title:'해외 인기글 조사',desc:'조사한 해외 글을 쌓고 글감으로 고릅니다'},
 {tab:'mine',n:2,title:'내 글 반응 분석',desc:'내 글의 조회, 방문, 팔로우를 확인합니다'},
 {tab:'follow',n:3,title:'팔로워 늘리기 분석',desc:'목표까지 남은 수와 병목, 후속 글 방향을 정합니다'},
 {tab:'writing',n:4,title:'스레드 자동화',desc:'1·2·3의 결과로 글, 댓글, 그림 요청을 만듭니다'}];
(function(){if(document.getElementById('st-style'))return;var st=document.createElement('style');st.id='st-style';st.textContent='.app .st-bar{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:10px 0 16px;padding:0;list-style:none}.app .st-bar li{display:block}.app .st-btn{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;gap:10px;align-items:flex-start;border:1px solid #cbd5e1;border-radius:12px;padding:10px 12px;background:#fff}.app .st-btn:hover{border-color:#64748b}.app .st-btn:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}.app .st-btn.cur{border-color:#2563eb;box-shadow:0 0 0 2px #bfdbfe;background:#f8fbff}.app .st-n{flex:0 0 auto;width:26px;height:26px;border-radius:50%;background:#94a3b8;color:#fff;font-weight:700;text-align:center;line-height:26px;font-size:14px}.app .st-btn.cur .st-n{background:#2563eb}.app .st-btn.done .st-n{background:#16a34a}.app .st-btn b{display:block;font-size:14.5px}.app .st-btn .small{display:block;margin-top:2px}.app .st-next{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.app .st-basis{border:1px solid #bfdbfe;background:#eff6ff;border-radius:12px;padding:12px 14px;margin:10px 0}.app .st-basis p{margin:4px 0}';document.head.appendChild(st);})();
function stGo(t){tab=t;forceView=true;viewSig=null;render();window.scrollTo(0,0);}
function stPosts(){return (typeof S!=='undefined'&&S&&S.posts)||[];}
function stLastObs(p){var ms=(p.metrics||[]).filter(function(m){return m&&m.observedAt;}).slice().sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);});return ms[0]||null;}
function stStatus(){
 var seeds=glSeeds(),lu=glLatestUpdate(),posts=stPosts(),obs=posts.filter(function(p){var m=stLastObs(p);return m&&m.views!=null;}),mu=((S&&S.mineUpdates)||[])[0],sel=glSelSeed(),run=(typeof wsUI!=='undefined')?wsUI.run:null;
 return [
  {done:seeds.length>0,text:'글감 '+seeds.length+'건'+(lu?' · 최근 조사 '+dt(lu.at):'')},
  {done:posts.length>0,text:'내 글 '+posts.length+'건 · 수치 관측 '+obs.length+'건'+(mu?' · 최근 갱신 '+dt(mu.at):' · 갱신 기록 없음')},
  {done:!!(run&&run.queue&&run.queue.state!=='default'),text:run?(run.queue&&run.queue.state==='default'?'기본 예시 초안 '+run.drafts.length+'개 · 프롬프트를 보내면 시작':'초안 '+run.drafts.length+'개 작성'+(sel?' · 근거: 직접 고른 글':' · 근거: 자동 선택')):'아직 시작 전 · 1단계 글감과 2단계 기록을 씁니다'}];
}
function glStepper(cur){
 var st3=stStatus(),sts=[st3[0],st3[1],{done:false,text:'목표와 후속 글 방향'},st3[2]];
 return h('nav',{'aria-label':'작업 순서'},h('ol',{class:'st-bar'},STEPS.map(function(s,i){
  var props={type:'button',class:'st-btn'+(s.tab===cur?' cur':'')+(sts[i].done?' done':''),on:{click:function(){if(s.tab!==cur)stGo(s.tab);}}};if(s.tab===cur)props['aria-current']='step';
  return h('li',null,h('button',props,[h('span',{class:'st-n','aria-hidden':'true'},sts[i].done?'✓':String(s.n)),h('span',null,[h('b',null,s.n+'. '+s.title),h('span',{class:'small'},s.desc),h('span',{class:'small'},sts[i].text)])]));
 })));
}
function stNext(cur){
 var i=STEPS.findIndex(function(s){return s.tab===cur;}),kids=[];
 if(i>0)kids.push(h('button',{class:'btn alt',type:'button',on:{click:function(){stGo(STEPS[i-1].tab);}}},'← '+STEPS[i-1].n+'. '+STEPS[i-1].title));
 if(i<STEPS.length-1)kids.push(h('button',{class:'btn',type:'button',on:{click:function(){stGo(STEPS[i+1].tab);}}},'다음: '+STEPS[i+1].n+'. '+STEPS[i+1].title+' →'));
 return h('div',{class:'st-next'},kids);
}
/* ---------- 2단계 계산 ---------- */
function stAge(p){if(!p.publishedAt)return null;var t=Date.parse(p.publishedAt);return Number.isNaN(t)?null:(Date.now()-t)/3600000;}
function stDue(p){
 if(!p.publishedAt)return [];var t=Date.parse(p.publishedAt);if(Number.isNaN(t))return [];var out=[],ms=(p.metrics||[]).filter(function(m){return m&&m.observedAt;});
 [24,72].forEach(function(hh){var at=t+hh*3600000;if(Date.now()>=at&&!ms.some(function(m){return Date.parse(m.observedAt)>=at;}))out.push(hh);});return out;
}
function stNorm(t){return String(t||'').replace(/\(by 메타\)/g,'').replace(/[\s'"“”‘’`.,!?…~·:;()\-]/g,'').toLowerCase();}
function stTitleDup(title){
 var a=stNorm(title);if(a.length<4)return null;var hit=null;
 stPosts().forEach(function(p){if(hit)return;var b=stNorm(p.title);if(b.length<4)return;if(a===b||(Math.min(a.length,b.length)>=8&&(a.indexOf(b)>=0||b.indexOf(a)>=0)))hit=p;});return hit;
}
/* ---------- 2단계 갱신 요청 ---------- */
var mnRes={queue:[],err:'',msg:'',busy:false};
function mnLoad(){
 if(pub())return;
 fetch('/api/inbox',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(j){mnRes.queue=((j&&j.items)||[]).filter(function(x){return String(x.text||'').indexOf('[내 글 분석 요청]')===0;}).sort(function(a,b){return Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0);}).slice(0,3);mnRes.err='';mnPaint();}).catch(function(e){mnRes.err=String(e.message||e);mnPaint();});
}
function mnPaint(){
 var box=document.getElementById('mn-res-status');if(!box)return;box.textContent='';
 var btn=document.getElementById('mn-res-btn'),pend=mnRes.queue.some(function(x){return x.status==='pending';});
 if(btn){btn.disabled=pend||mnRes.busy;btn.textContent=pend?'분석 요청 대기 중':'내 글 분석 갱신 요청';}
 if(mnRes.err)box.appendChild(h('p',{class:'err'},'요청 상태를 불러오지 못했습니다: '+mnRes.err));
 if(mnRes.msg)box.appendChild(h('p',{class:'small',role:'status'},mnRes.msg));
 if(!mnRes.queue.length&&!mnRes.err)box.appendChild(h('p',{class:'small'},'보낸 분석 요청이 아직 없습니다.'));
 mnRes.queue.forEach(function(it){var st=it.status==='processed'?'처리 완료'+(it.processedAt?' '+dt(it.processedAt):'')+(it.result&&it.result.summary?' · '+it.result.summary:''):it.status==='needs-human'?'사람 확인 필요'+(it.reason||it.note?' · '+(it.reason||it.note):''):it.status==='pending'?'대기 (매시 정각에 작업 세션이 Threads 인사이트를 읽습니다)':it.status;box.appendChild(h('div',{class:'small'},dt(it.createdAt)+' · '+st));});
}
function mnSend(){
 if(mnRes.busy)return;mnRes.busy=true;mnRes.msg='저장하는 중…';mnPaint();
 var ids=stPosts().map(function(p){return p.id;}),text='[내 글 분석 요청]\n요청 시각: '+new Date().toISOString()+'\n대상 계정: @bryanaiphd_ (다른 계정은 읽지 않음)\n현재 내 글 '+ids.length+'건: '+ids.join(', ')+'\n처리 지침: routine-mine.md (추가·갱신만, 게시하지 않음)'+((typeof fgStepText==='function'&&fgStepText(2))?'\n\n'+fgStepText(2):'');
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){mnRes.busy=false;mnRes.msg='분석 요청을 저장했습니다 (ID '+j.id+'). 처리되면 아래 표와 갱신 기록에 자동으로 반영됩니다.';mnLoad();}).catch(function(e){mnRes.busy=false;mnRes.msg='저장하지 못했습니다: '+e.message;mnPaint();});
}
function mnLogEntry(u){
 var L=[];
 if(u.added&&u.added.length)L.push('새로 확인한 내 글 '+u.added.length+'건: '+u.added.map(function(x){return x.title;}).join(', '));
 (u.changed||[]).forEach(function(c){var parts=[];[['views','조회'],['likes','좋아요'],['replies','답글'],['reposts','재게시']].forEach(function(k){var x=c[k[0]];if(x&&x.to!=null&&x.from!==x.to){var dv=x.from!=null?x.to-x.from:null;parts.push(k[1]+' '+glNum(x.from)+' → '+glNum(x.to)+(dv!=null?' ('+(dv>0?'+':'')+glNum(dv)+')':''));}});L.push('수치 변동: '+c.title+' · '+(parts.join(' · ')||'수치 갱신'));});
 if(u.unchanged&&u.unchanged.length)L.push('다시 확인했지만 변화 없음 '+u.unchanged.length+'건');
 if(u.account)L.push('계정 30일 스냅샷 추가: '+u.account.periodStart+' ~ '+u.account.periodEnd);
 var warn=[];(u.rejected||[]).forEach(function(x){warn.push('반영 거절: '+x.id+' · '+x.reason);});(u.failed||[]).forEach(function(x){warn.push('실패: '+x.what+' · '+x.reason);});
 return h('div',{class:'gl-log'},[h('b',null,dt(u.at)+' · '+(u.from||'분석'))].concat(L.map(function(t){return h('div',{class:'small'},'· '+t);}),warn.map(function(t){return h('div',{class:'small err'},'! '+t);}),[u.note?h('div',{class:'small'},u.note):null]));
}

var mnForm={posts:{},acc:{views:'',viewers:'',netFollowers:'',reactions:'',profileClicks:'',periodStart:'',periodEnd:''}};
function mnYmd(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function mnManualCard(){
 var posts=stPosts().slice().sort(function(a,b){return (Date.parse(b.publishedAt||0)||0)-(Date.parse(a.publishedAt||0)||0);});
 if(!mnForm.acc.periodEnd){var e=new Date(Date.now()-86400000),s=new Date(Date.now()-30*86400000);mnForm.acc.periodEnd=mnYmd(e);mnForm.acc.periodStart=mnYmd(s);}
 var rows=posts.map(function(p){var f=mnForm.posts[p.id]||(mnForm.posts[p.id]={views:'',likes:'',replies:''}),m=stLastObs(p);
  function inp(k,label){var i=h('input',{type:'number',min:'0',step:'1','aria-label':p.title+' '+label,placeholder:label});i.value=f[k];i.addEventListener('input',function(){f[k]=i.value;});return i;}
  return h('tr',null,[h('td',null,[h('b',null,p.title),h('div',{class:'small mono'},p.id)]),h('td',null,m&&m.views!=null?glNum(m.views)+' ('+dt(m.observedAt).slice(0,13)+')':h('span',{class:'small'},'관측 없음')),h('td',null,inp('views','조회')),h('td',null,inp('likes','좋아요')),h('td',null,inp('replies','답글'))]);});
 var tb=h('table',null,[h('thead',null,h('tr',null,['글','최근 관측 조회','새 조회수','좋아요','답글'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 var A=mnForm.acc;function ai(k,label,type){var i=h('input',{type:type||'number',min:type?null:'0','aria-label':'계정 30일 '+label});i.value=A[k];i.addEventListener('input',function(){A[k]=i.value;});return h('label',{class:'small'},[label+' ',i,' ']);}
 var go=h('button',{class:'btn',type:'button',on:{click:function(){
  var payload={posts:posts.map(function(p){var f=mnForm.posts[p.id]||{};function n(v){return v===''||v==null?'':Number(v);}return {id:p.id,views:n(f.views),likes:n(f.likes),replies:n(f.replies)};}),account:{views:A.views===''?'':Number(A.views),viewers:A.viewers===''?'':Number(A.viewers),netFollowers:A.netFollowers===''?'':Number(A.netFollowers),reactions:A.reactions===''?'':Number(A.reactions),profileClicks:A.profileClicks===''?'':Number(A.profileClicks),periodStart:A.periodStart,periodEnd:A.periodEnd}};
  jobStart('mine-manual',payload,function(job){if(job&&job.result&&job.result.ok){mnForm.posts={};['views','viewers','netFollowers','reactions','profileClicks'].forEach(function(k){A[k]='';});}render();});}}},'입력한 수치 바로 반영');if(pub())go.disabled=true;
 return h('div',null,[h('div',{class:'card job-form'},[h('h2',null,'조회수 직접 입력 (바로 반영)'),h('p',{class:'small'},'Threads 인사이트 화면에서 본 값을 그대로 입력하세요. 칸을 비워 두면 그 글은 건드리지 않습니다. 계정 30일은 비워 둔 항목이 "미확인"으로 기록됩니다. 입력한 값은 지금 시각의 관측으로 기록되고, 기존 기록은 지워지지 않습니다. 조회, 좋아요, 답글은 서로 다른 지표입니다.'),h('div',{class:'gl-tw'},tb),h('h3',null,'계정 최근 30일 (선택)'),h('div',{class:'gl-row'},[ai('views','조회(노출)'),ai('viewers','고유 조회자'),ai('netFollowers','순 팔로워'),ai('reactions','반응'),ai('profileClicks','프로필 클릭')]),h('div',{class:'gl-row'},[ai('periodStart','기간 시작','date'),ai('periodEnd','기간 끝','date')]),h('div',{class:'gl-row'},[go]),pub()?h('p',{class:'small'},'공개 화면은 서버가 없어 입력을 저장하지 않습니다.'):null]),jobPanel('mine-manual',{title:'직접 입력 처리 기록',desc:'위 버튼을 누르면 입력값을 한 줄씩 검사하고 반영하는 과정이 여기에 표시됩니다.',startLabel:'(위 버튼으로 시작)',again:'(위 버튼으로 시작)'})]);
}
/* ---------- 2단계 화면 ---------- */
function maCard(){
 var an=maAnalyze(stPosts());
 if(!an.ok)return h('div',{class:'card',id:'ma-card'},[h('h2',null,'내 인기 글 분석'),h('p',null,an.reason),h('p',{class:'small'},'"내 글 확인 실행"이나 "조회수 직접 입력"으로 관측을 쌓으면 분석됩니다.')]);
 var ang={adapt:'해외 글 각색형',joke:'일상 공감 개그형',challenge:'10분 실습 챌린지형'}[an.angle]||an.angle,pl=plRun();
 var top=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['순위','내 인기 글','조회(관측 시점 누적, 일부 근사값)','관측'].map(function(t){return h('th',null,t);}))),h('tbody',null,an.top.map(function(x,i){var u=safeUrl(x.permalink);return h('tr',null,[h('td',null,String(i+1)),h('td',null,u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},x.title):x.title),h('td',null,glNum(x.views)),h('td',null,dt(x.at).slice(0,13))]);}))]);
 var ft=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['특징','상위 '+an.k+'건','나머지 '+an.restCount+'건','해석'].map(function(t){return h('th',null,t);}))),h('tbody',null,an.features.map(function(f){return h('tr',null,[h('td',null,f.label),h('td',null,f.topCount+'건 ('+Math.round(f.topRate*100)+'%)'),h('td',null,f.restCount+'건 ('+Math.round(f.restRate*100)+'%)'),h('td',null,f.flag==='top'?'상위에 더 많음':f.flag==='rest'?'나머지에 더 많음':'뚜렷한 차이 없음')]);}))]);
 var rec=pl.rows.filter(function(r){return r.seed.id===pl.recommended;})[0];
 return h('div',{class:'card',id:'ma-card'},[h('h2',null,'내 인기 글 분석 (조회 관측 '+an.n+'건 중 상위 '+an.k+'건)'),h('p',{class:'small'},'이 분석은 "내 글 확인 실행"을 누르거나 이 화면을 열 때마다 기록된 관측값으로 다시 계산되며, 3단계 글감 순위와 글 방향에 그대로 반영됩니다.'),h('div',{class:'gl-tw'},top),h('h3',null,'상위 글과 나머지 글의 차이'),h('div',{class:'gl-tw'},ft),h('ul',{class:'pl-sig'},an.takeaways.map(function(t){return h('li',null,t);})),an.metaNote?h('p',{class:'small'},an.metaNote):null,h('div',{class:'pl-rec'},[h('b',null,'3단계에 반영되는 것'),h('div',{class:'pl-why'},'권하는 글 방향: '+ang+'. '+an.angleWhy),rec?h('div',{class:'pl-why'},'지금 추천 글감: '+rec.seed.hookTitle+' ('+rec.reasons.slice(0,3).join(' · ')+')'):null,rec?h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){plGo(rec.seed.id);}}},'이 분석으로 3단계 글 만들기')]):null]),h('p',{class:'small'},an.caveat)]);
}
function vMine(){
 glPickStyle();
 var root=h('div',{'data-v':'mine'}),posts=stPosts().slice(),mu=((S&&S.mineUpdates)||[]),lu=mu[0];
 root.appendChild(h('h1',null,'2. 내 글 반응 분석'));
 root.appendChild(h('p',{class:'sub'},'내가 올린 글의 관측값만 보여줍니다. 조회, 반응, 팔로워, 프로필 클릭은 서로 다른 지표이고, 계정 30일 지표와 글 하나의 지표도 다릅니다.'));
 root.appendChild(glStepper('mine'));
 try{if(typeof fgMineBanner==='function')root.appendChild(fgMineBanner());}catch(e){}
 var btn=h('button',{class:'btn alt',type:'button',id:'mn-res-btn',on:{click:mnSend}},'작업 세션에 인사이트 읽기 맡기기');if(pub())btn.disabled=true;
 root.appendChild(jobPanel('mine',{title:'내 글 확인 실행 (지금 바로)',desc:'누르면 바로 시작합니다. 내 글의 공개 페이지가 살아 있는지 확인하고, 24시간·72시간 재측정이 필요한 글을 계산해 갱신 기록에 남깁니다. 조회수·도달·프로필 클릭은 로그인된 Threads 인사이트에서만 보여서 앱이 직접 읽을 수 없습니다. 아래 "조회수 직접 입력"으로 바로 넣을 수 있습니다.',startLabel:'내 글 확인 실행',again:'다시 확인 실행',doneLink:{id:'mn-board-card',label:'내 글 게시판 보기'}}));
 root.appendChild(mnManualCard());
 var kids=[h('summary',null,'로그인된 Threads 인사이트를 작업 세션이 읽게 맡기기 (선택)'),h('p',{class:'small'},'조회수를 직접 입력하기 번거로울 때 지시함에 저장하면 매시 정각 작업 세션이 인사이트에서 읽어 옵니다(최대 1시간). 위의 실행·직접 입력은 이것과 별개로 바로 반영됩니다.'),h('div',{class:'gl-row'},[btn])];
 if(pub())kids.push(h('p',{class:'small'},'공개 화면은 서버가 없어 요청을 저장하지 않습니다. 이 화면은 공개 시점의 스냅샷입니다.'));
 kids.push(h('div',{id:'mn-res-status'}));root.appendChild(h('details',{class:'card'},kids));
 /* 계정 30일 */
 var snaps=((S&&S.snapshots)||[]).filter(function(s){return s.scope==='account_30d'&&s.observedAt;}).sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);}),latest=snaps[0];
 if(latest){var m=latest.metrics||{},gr=h('div',{class:'grid g5'});[['조회(노출)','views'],['고유 조회자','viewers'],['순 팔로워','netFollowers'],['반응','reactions'],['프로필 클릭','profileClicks']].forEach(function(i){gr.appendChild(h('div',{class:'kpi'+(m[i[1]]==null?' unk':'')},[h('div',{class:'v'},fmt(m[i[1]])),h('div',{class:'l'},i[0])]));});
  root.appendChild(h('div',{class:'card'},[h('h2',null,'계정 최근 30일 (최신 관측)'),h('p',{class:'small'},'기간 '+latest.periodStart+' ~ '+latest.periodEnd+' · 관측 '+dt(latest.observedAt)+' · 출처: '+latest.source+(snaps.length>1?' · 이전 관측 '+(snaps.length-1)+'건':'')),gr,latest.note?h('p',{class:'small'},'메모: '+latest.note):null]));}
 /* 내 글 게시판 */
 posts.sort(function(a,b){return (Date.parse(b.publishedAt||0)||0)-(Date.parse(a.publishedAt||0)||0);});
 var addedIds=lu?(lu.added||[]).map(function(x){return x.id;}):[],chgIds=lu?(lu.changed||[]).map(function(x){return x.id;}):[];
 var rows=posts.map(function(p){
  var m=stLastObs(p),age=stAge(p),due=stDue(p),u=safeUrl(p.insightUrl),pl=safeUrl(p.permalink),tags=[];
  if(addedIds.indexOf(p.id)>=0)tags.push(h('span',{class:'gl-tag new'},'신규'));if(chgIds.indexOf(p.id)>=0)tags.push(h('span',{class:'gl-tag chg'},'변동'));
  var ageTxt=age==null?'게시 시각 미확인':age<24?'신생(24시간 전)':age<72?'24시간 경과':'72시간 경과';
  return h('tr',null,[h('td',null,[h('b',null,p.title),' ',tags,h('div',{class:'small mono'},p.id)]),h('td',null,p.publishedAt?dt(p.publishedAt):'미확인'),h('td',null,m&&m.views!=null?[glNum(m.views),h('div',{class:'small'},dt(m.observedAt)+' 관측')]:h('span',{class:'small'},'관측 없음')),h('td',null,String((p.metrics||[]).length)),h('td',null,[ageTxt,due.length?h('div',{class:'small err'},due.map(function(x){return x+'시간 재측정 필요';}).join(', ')):null]),h('td',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},'인사이트'):null,u&&pl?' · ':null,pl?h('a',{href:pl,target:'_blank',rel:'noopener noreferrer'},'글'):null])]);});
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['제목','게시 시각','조회(최신 관측)','관측 횟수','경과·재측정','링크'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 root.appendChild(h('div',{class:'card',id:'mn-board-card'},[h('h2',null,'내 글 게시판 ('+posts.length+'건)'),lu?h('p',{class:'small'},'최근 갱신: '+dt(lu.at)+' · 기존 글과 기록은 지워지지 않습니다'):null,h('div',{class:'gl-tw'},tb),h('p',{class:'small'},'조회수는 관측 시점의 누적값입니다. 게시 후 경과 시간이 글마다 달라서 숫자만으로 글을 비교하면 안 됩니다.')]));
 /* 규칙 기반 분석 */
 var withViews=posts.map(function(p){var m=stLastObs(p);return {p:p,v:m&&m.views!=null?m.views:null,at:m?m.observedAt:null};}).filter(function(x){return x.v!=null;}).sort(function(a,b){return b.v-a.v;});
 var dueAll=[];posts.forEach(function(p){stDue(p).forEach(function(hh){dueAll.push(p.title+' · '+hh+'시간');});});
 var meta=posts.filter(function(p){return /\(by 메타\)\s*$/.test(p.title);}).length,withAtt=posts.filter(function(p){return p.attachments&&p.attachments.length;}).length;
 var an=[h('h2',null,'관측값으로 본 분석 (규칙 기반)')];
 if(withViews.length>=2){an.push(h('p',null,[h('b',null,'조회 관측이 있는 글 '+withViews.length+'건 중 상위: '),withViews.slice(0,3).map(function(x){return x.p.title+' ('+glNum(x.v)+')';}).join(' / ')]));if(withViews.length>3)an.push(h('p',null,[h('b',null,'하위: '),withViews.slice(Math.max(3,withViews.length-2)).map(function(x){return x.p.title+' ('+glNum(x.v)+')';}).join(' / ')]));an.push(h('p',{class:'small'},'관측 시각과 게시 경과 시간이 글마다 다릅니다. 이 순서는 원인이나 글 유형의 우열을 뜻하지 않습니다.'));}
 else an.push(h('p',null,'비교할 만큼 조회 관측이 쌓인 글이 아직 없습니다. 위의 갱신 요청으로 관측을 쌓으세요.'));
 an.push(h('p',null,[h('b',null,'재측정이 필요한 글: '),dueAll.length?dueAll.join(' / '):'지금은 없습니다. 24시간, 72시간이 지난 글만 표시합니다.']));
 an.push(h('p',{class:'small'},'제목 끝 (by 메타) 표기가 있는 글 '+meta+'/'+posts.length+'건 · 그림을 붙여 올린 글 '+withAtt+'건 중 수치가 관측된 글은 '+posts.filter(function(p){return p.attachments&&p.attachments.length&&stLastObs(p)&&stLastObs(p).views!=null;}).length+'건입니다. 그림 유무의 효과는 비교할 수 없습니다.'));
 root.appendChild(h('div',{class:'card'},an));
 root.appendChild(maCard());
 root.appendChild(maCauseCard());
 /* 3단계로 넘길 내용 */
 root.appendChild(h('div',{class:'st-basis'},[h('b',null,'3단계로 넘어가는 내용'),h('p',{class:'small'},'3단계 초안은 내 기존 글 '+posts.length+'건의 제목과 겹치는지 자동으로 점검합니다. 재측정 대기 '+dueAll.length+'건은 새 글을 올리기 전에 먼저 확인하면 좋습니다.')]));
 root.appendChild(plNextCard('mine'));root.appendChild(rpCard('step2'));
 /* 갱신 기록 */
 if(mu.length){var ent=mu.slice(0,5).map(mnLogEntry),rest=mu.slice(5).map(mnLogEntry),lk=[h('h2',null,'내 글 갱신 기록 ('+mu.length+'회)'),h('p',{class:'small'},'갱신할 때마다 한 줄씩 쌓입니다. 최신순입니다.')].concat(ent);if(rest.length)lk.push(h('details',null,[h('summary',null,'이전 기록 '+rest.length+'회 더 보기')].concat(rest)));root.appendChild(h('div',{class:'card'},lk));}
 root.appendChild(stNext('mine'));
 if(!pub())setTimeout(mnLoad,0);
 return root;
}
/* ---------- 3단계 근거 상자 (1·2단계 결과) ---------- */
function stBasis(){
 var sel=glSelSeed(),seeds=glSeeds(),lu=glLatestUpdate(),posts=stPosts().slice().sort(function(a,b){return (Date.parse(b.publishedAt||0)||0)-(Date.parse(a.publishedAt||0)||0);}),dueN=0;
 posts.forEach(function(p){dueN+=stDue(p).length;});
 var warn=seeds.filter(function(s){return glVerCls((s.verification||{}).status)!=='ok';}).length;
 return h('div',{class:'st-basis'},[h('b',null,'1·2단계에서 가져온 근거'),
  h('p',null,[h('b',null,'1단계 해외 글: '),sel?'직접 고른 글 "'+sel.hookTitle+'" ('+sel.author+')':'자동 선택 (주제에 맞는 글을 앱이 고름)',' · 조사한 글 '+seeds.length+'건'+(lu?' · 최근 조사 '+dt(lu.at):''),' · 확인 상태가 완전하지 않은 글 '+warn+'건은 사실로 단정하지 않습니다. ',h('button',{class:'btn alt',type:'button',on:{click:function(){stGo('global');}}},'1단계 보기')]),
  h('p',null,[h('b',null,'2단계 내 글: '),'기존 글 '+posts.length+'건과 제목이 겹치면 점검에서 경고합니다 · 재측정 대기 '+dueN+'건 · 최근 글: '+(posts.slice(0,2).map(function(p){return p.title;}).join(' / ')||'없음')+' ',h('button',{class:'btn alt',type:'button',on:{click:function(){stGo('mine');}}},'2단계 보기')])]);
}

/* ---------- 실시간 작업 패널: 서버에서 실제로 실행되는 작업의 진행을 계속 보여 준다 ---------- */
var JOB={d:{}};
(function(){if(document.getElementById('job-style'))return;var st=document.createElement('style');st.id='job-style';st.textContent='.app .job-head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.app .job-chip{font-size:12px;border-radius:99px;padding:1px 10px;color:#fff;background:#64748b}.app .job-chip.running{background:#2563eb}.app .job-chip.done{background:#16a34a}.app .job-chip.failed{background:#dc2626}.app .job-chip.cancelled{background:#d97706}.app .job-bar{height:10px;border-radius:99px;background:#e2e8f0;overflow:hidden;margin:8px 0}.app .job-bar i{display:block;height:100%;background:#2563eb;transition:width .4s}.app .job-bar.running i{background-image:linear-gradient(90deg,#2563eb,#60a5fa,#2563eb);background-size:200% 100%;animation:jobmove 1.2s linear infinite}@keyframes jobmove{to{background-position:-200% 0}}.app ul.job-log{list-style:none;margin:6px 0;padding:8px 10px;max-height:340px;overflow:auto;background:#0f172a;color:#e2e8f0;border-radius:10px;font:12.5px/1.6 ui-monospace,Consolas,monospace}.app ul.job-log li{display:flex;gap:8px}.app ul.job-log .t{color:#94a3b8;flex:0 0 auto}.app ul.job-log .ok .m{color:#86efac}.app ul.job-log .warn .m{color:#fcd34d}.app ul.job-log .err .m{color:#fca5a5}.app .job-hist{font-size:12.5px;color:#475569;margin:4px 0}.app .job-form table{width:100%;border-collapse:collapse}.app .job-form td,.app .job-form th{padding:4px 6px;border-bottom:1px solid #e2e8f0;font-size:13px;text-align:left}.app .job-form input[type=number],.app .job-form input[type=date]{width:100%;max-width:130px}.app .job-spin{display:inline-block;width:12px;height:12px;border:2px solid #bfdbfe;border-top-color:#2563eb;border-radius:50%;animation:jobspin .8s linear infinite}@keyframes jobspin{to{transform:rotate(360deg)}}';document.head.appendChild(st);})();
function jb(kind){return JOB.d[kind]||(JOB.d[kind]={id:null,job:null,list:[],busy:false,err:'',stick:true,opts:null,timer:null,after:null,listAt:0});}
function jobApi(p,o){return fetch(p,o).then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,status:r.status,body:j};});});}
function jobTime(iso){try{return new Date(iso).toLocaleTimeString('ko-KR',{hour12:false});}catch(e){return '';}}
function jobElapsed(job){var a=Date.parse(job.startedAt),b=job.finishedAt?Date.parse(job.finishedAt):Date.now(),s=Math.max(0,Math.round((b-a)/1000));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function jobStart(kind,payload,after){
 var s=jb(kind);if(s.busy||(s.job&&s.job.status==='running'))return;s.busy=true;s.err='';jobPaint(kind);
 jobApi('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:kind,payload:payload||{}})}).then(function(r){s.busy=false;if(!r.body||!r.body.id)throw new Error((r.body&&r.body.error)||'HTTP '+r.status);s.id=r.body.id;s.after=after||null;s.stick=true;s.job={id:s.id,kind:kind,status:'running',startedAt:new Date().toISOString(),steps:[],progress:{done:0,total:0}};jobPoll(kind);}).catch(function(e){s.busy=false;s.err='시작하지 못했습니다: '+String(e.message||e);jobPaint(kind);});
}
function jobPoll(kind){
 var s=jb(kind);if(s.timer){clearTimeout(s.timer);s.timer=null;}if(!s.id)return;
 jobApi('/api/jobs/'+s.id).then(function(r){if(!r.ok||!r.body||!r.body.steps)throw new Error('HTTP '+r.status);s.job=r.body;s.err='';jobPaint(kind);if(r.body.status==='running')s.timer=setTimeout(function(){jobPoll(kind);},700);else jobFinished(kind);}).catch(function(e){s.err='진행 상황을 읽지 못했습니다 ('+String(e.message||e)+'). 서버가 꺼졌을 수 있습니다. 계속 다시 시도합니다.';jobPaint(kind);s.timer=setTimeout(function(){jobPoll(kind);},2000);});
}
function jobFinished(kind){var s=jb(kind);s.listAt=0;jobLoadList(kind);forceView=true;viewSig=null;if(typeof load==='function')load();var f=s.after;s.after=null;if(f)f(s.job);}
function jobLoadList(kind){
 var s=jb(kind);if(Date.now()-s.listAt<2500)return;s.listAt=Date.now();
 jobApi('/api/jobs?kind='+kind+'&limit=5').then(function(r){s.list=(r.body&&r.body.items)||[];var cur=s.list[0];if(!s.id&&cur){s.id=cur.id;return jobApi('/api/jobs/'+cur.id).then(function(x){if(x.ok&&x.body&&x.body.steps){s.job=x.body;if(x.body.status==='running')jobPoll(kind);}});}}).then(function(){jobPaint(kind);}).catch(function(){});
}
function jobCancel(kind){var s=jb(kind);if(!s.id)return;jobApi('/api/jobs/'+s.id+'/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(){jobPoll(kind);});}
function jobView(kind,id){var s=jb(kind);if(s.job&&s.job.status==='running')return;s.id=id;jobApi('/api/jobs/'+id).then(function(x){if(x.ok&&x.body&&x.body.steps){s.job=x.body;jobPaint(kind);}});}
function jobPaint(kind){
 var s=jb(kind),el=document.getElementById('job-'+kind);if(!el||!s.opts)return;var o=s.opts,j=s.job,running=j&&j.status==='running'||s.busy;
 var oldLog=el.querySelector('ul.job-log'),keepTop=oldLog?oldLog.scrollTop:0;el.textContent='';
 var kids=[h('h2',null,o.title)];if(o.desc)kids.push(h('p',{class:'small'},o.desc));
 if(pub()){el.appendChild(h('div',null,kids.concat([h('p',{class:'small'},'공개 화면은 서버가 없어 실행할 수 없습니다. 로컬 앱에서 실행하세요.')])));return;}
 var start=h('button',{class:'btn',type:'button',on:{click:function(){jobStart(kind,o.payload?o.payload():{},o.after);}}},running?'실행 중…':(j&&!j.status.match(/running/)?o.again||'다시 실행':o.startLabel));if(running)start.disabled=true;
 var head=[start];if(j&&j.status==='running')head.push(h('button',{class:'btn alt',type:'button',on:{click:function(){jobCancel(kind);}}},'중단'));
 if(j){var label={running:'실행 중',done:'완료',failed:'실패',cancelled:'중단됨'}[j.status]||j.status;head.push(h('span',{class:'job-chip '+j.status},[j.status==='running'?h('span',{class:'job-spin','aria-hidden':'true'}):null,' '+label]));head.push(h('span',{class:'small'},'경과 '+jobElapsed(j)+(j.progress&&j.progress.total?' · '+j.progress.done+'/'+j.progress.total:'')));}
 kids.push(h('div',{class:'job-head'},head));
 if(j){var pct=j.progress&&j.progress.total?Math.min(100,Math.round(j.progress.done/j.progress.total*100)):(j.status==='done'?100:0);kids.push(h('div',{class:'job-bar'+(j.status==='running'?' running':''),role:'progressbar','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(pct),'aria-label':o.title+' 진행률'},h('i',{style:'width:'+(j.status==='running'&&!pct?8:pct)+'%'})));
  var ul=h('ul',{class:'job-log',role:'log','aria-live':'polite','aria-label':o.title+' 진행 기록'},j.steps.map(function(x){return h('li',{class:x.level},[h('span',{class:'t'},jobTime(x.at)),h('span',{class:'m'},({ok:'✓ ',warn:'! ',err:'✕ ',info:'… '}[x.level]||'')+x.text)]);}));
  ul.addEventListener('scroll',function(){s.stick=ul.scrollTop+ul.clientHeight>=ul.scrollHeight-24;});kids.push(ul);
  if(j.status!=='running'&&j.result)kids.push(h('p',{class:j.result.ok===false?'err':null},[h('b',null,'결과: '),j.result.text||'']));
  if(j.status!=='running'&&o.doneLink&&j.result&&j.result.ok)kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){var t=document.getElementById(o.doneLink.id);if(t)t.scrollIntoView({behavior:'smooth',block:'start'});}}},o.doneLink.label)]));
  setTimeout(function(){var u=el.querySelector('ul.job-log');if(!u)return;if(s.stick&&j.status==='running')u.scrollTop=u.scrollHeight;else u.scrollTop=keepTop||(j.status!=='running'?0:u.scrollTop);},0);
 }else kids.push(h('p',{class:'small'},'아직 실행한 적이 없습니다. 누르면 바로 시작하고, 진행 상황이 여기에 계속 표시됩니다. 오래 걸려도 이 화면에서 기다릴 필요 없이 다른 단계를 둘러봐도 계속 실행됩니다.'));
 if(s.err)kids.push(h('p',{class:'err',role:'alert'},s.err));
 var prev=(s.list||[]).filter(function(x){return !j||x.id!==j.id;}).slice(0,3);
 if(prev.length)kids.push(h('div',{class:'job-hist'},[h('b',null,'이전 실행: ')].concat(prev.map(function(x){return h('span',null,[h('button',{class:'gl-chip',type:'button',on:{click:function(){jobView(kind,x.id);}}},dt(x.startedAt)+' · '+({done:'완료',failed:'실패',cancelled:'중단',running:'실행 중'}[x.status]||x.status)),' ']);}))));
 kids.forEach(function(k){if(k)el.appendChild(k);});
}
function jobPanel(kind,opts){
 var s=jb(kind);s.opts=opts;var el=h('div',{class:'card job',id:'job-'+kind});
 setTimeout(function(){jobPaint(kind);if(!pub()){jobLoadList(kind);if(s.job&&s.job.status==='running'&&!s.timer)jobPoll(kind);}},0);
 return el;
}
setInterval(function(){Object.keys(JOB.d).forEach(function(k){var s=JOB.d[k];if(s.job&&s.job.status==='running'&&document.getElementById('job-'+k))jobPaint(k);});},1000);
