/* "스레드·링크드인 분석 결과" 메뉴: 두 분석을 한 화면에서 보고 각 상세 화면으로 이동한다.
 * 숫자는 앱에 저장된 값에서 읽거나 계산한다. 두 플랫폼은 기간과 지표가 달라 서로 비교하지 않는다. */
function shGo(id){var b=document.querySelector('[data-t="'+id+'"]');if(b)b.click();}
function shN(x){return x==null?'-':(typeof glNum==='function'?glNum(x):String(x));}
function vSnsHub(){
 var root=h('div',{'data-v':'sns'});
 root.appendChild(h('h1',null,'스레드·링크드인 분석 결과'));
 root.appendChild(h('p',{class:'sub'},'두 분석 결과를 한 화면에 모았습니다. 기간과 지표가 달라 숫자끼리 비교하지 않습니다. 자세한 내용은 각 카드의 버튼으로 이동하세요.'));
 var posts=(typeof S!=='undefined'&&S&&S.posts)||[];
 /* 팔로워 성장 기준의 결론과 시사점을 항상 맨 위에 보여 준다 */
 var fc=null;try{if(typeof fgCtx==='function'){if(typeof fgLoad==='function')fgLoad(false);fc=fgCtx();root.appendChild(fgSummaryCard(fc,{id:'sh-summary',go:true}));}}catch(e){fc=null;}
 /* Threads: 조회 순이 아니라 조회 1,000회당 팔로우가 높은 순서로 보여 준다 */
 var d=null;try{d=mcConvData(posts);}catch(e){d=null;}
 var th=[h('h2',null,'Threads (@bryanaiphd_)')];
 var accP=fc?fgAccount(fc.obs).latest:null;
 if(accP){var am=accP.metrics||{};th.push(h('p',null,[h('b',null,'계정 30일 '),accP.periodStart+' ~ '+accP.periodEnd+' · 조회 '+fgFmt('views',am.views==null?null:am.views)+' · 조회한 사람 '+fgFmt('viewers',am.viewers==null?null:am.viewers)+' · 순 팔로워 '+fgFmt('netFollowers',am.netFollowers==null?null:am.netFollowers)+' · 홈페이지 링크 클릭 '+fgFmt('linkClicks',am.linkClicks==null?null:am.linkClicks)+'(구매·상담 아님) · '+(accP.observedAt?dt(accP.observedAt)+' 관측':'관측 시각 미확인')+' · '+accP.status]));}
 else if(d&&d.acc){var m=d.acc.metrics;th.push(h('p',null,[h('b',null,'계정 30일 '),d.acc.periodStart+' ~ '+d.acc.periodEnd+' · 조회 '+shN(m.views)+' · 조회한 사람 '+shN(m.viewers)+' · 순 팔로워 +'+shN(m.netFollowers)+' · 반응 '+shN(m.reactions)+' · 홈페이지 링크 클릭 '+shN(m.profileClicks)+'(구매·상담 아님)']));}
 var frows=fc?fc.rows.filter(function(r){return r.followsPer10k!=null;}):[];
 if(frows.length){var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['순위','글','1,000회당 팔로우(명)','팔로우(명)','프로필 방문(회)','조회(회)','관측'].map(function(x){return h('th',null,x);}))),h('tbody',null,frows.slice(0,12).map(function(r,i){return h('tr',null,[h('td',null,String(i+1)),h('td',null,r.title.slice(0,34)),h('td',null,h('b',null,(r.followsPer10k/10).toFixed(2))),h('td',null,shN(r.follows)),h('td',null,shN(r.visits)),h('td',null,shN(r.views)),h('td',{class:'small'},r.status+' · '+fgAgeText(r.observedAt,fc.nowIso))]);}))]);
  th.push(h('p',{class:'small'},'조회 1,000회당 팔로우가 높은 순서입니다(팔로우 관측이 있는 글 '+frows.length+'건). 조회가 큰 글이 위에 오지 않습니다.'));
  th.push(h('div',{class:'tablewrap'},tb));
  th.push(h('p',{class:'small'},'글별 값은 관측 시점의 누적이고 관측 시각이 글마다 달라 참고용입니다. 같은 제목의 조사 글 5건과 AI 답변 문구가 남은 글은 2단계 화면의 "먼저 정리할 것"에 있습니다.'));}
 else th.push(h('p',{class:'small'},'글별 팔로우 기록이 없습니다.'));
 th.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){shGo('mine');setTimeout(function(){var e=document.getElementById('mc-conv-card');if(e)e.scrollIntoView({block:'start'});},400);}}},'2단계 화면에서 자세히 보기'),h('button',{class:'btn alt',type:'button',on:{click:function(){shGo('analysis');}}},'분석·제안 기록 보기')]));
 root.appendChild(h('div',{class:'card'},th));
 /* LinkedIn */
 var lk=[h('h2',null,'링크드인')];
 try{var c=lkdCalc();lk.push(h('p',null,[h('b',null,'붙여 주신 2일치 표(11/14~11/15) '),'게시물 '+shN(c.posts)+'건 · 노출 '+shN(c.imp)+'회 · 반응 합계 '+shN(c.act)+' · 댓글 '+shN(LKD.comments)+' · 신규 팔로워 '+shN(LKD.newFollowers)+' · 참여율 약 '+c.rate.toFixed(2)+'%']));
  lk.push(h('p',null,'노출은 일부 글에 쏠렸습니다. 상위 1건이 '+c.top1.toFixed(1)+'%, 상위 10건이 '+c.top10.toFixed(0)+'%입니다.'));
  lk.push(h('p',{class:'small'},'365일 추세가 아니라 이틀치입니다. 사실 확인 표는 붙여 주신 문서 기준이며 원문을 다시 열어 확인하지 않았습니다.'));}
 catch(e){lk.push(h('p',{class:'small'},'링크드인 값을 불러오지 못했습니다.'));}
 lk.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){shGo('lkd');}}},'링크드인 성과 분석 자세히 보기')]));
 root.appendChild(h('div',{class:'card'},lk));
 /* 비교 주의 */
 root.appendChild(h('div',{class:'card'},[h('h2',null,'두 결과를 함께 볼 때 주의'),h('ul',{class:'pl-sig'},[
  h('li',null,'링크드인은 이틀치 노출, Threads는 30일 조회와 글별 누적입니다. 기간과 지표가 달라 직접 비교할 수 없습니다.'),
  h('li',null,'링크드인의 "신규 팔로워 0"을 Threads에 대입하지 않습니다.'+(accP&&accP.metrics&&accP.metrics.netFollowers!=null?' Threads는 가장 최근 30일 관측에서 순 팔로워가 '+fgFmt('netFollowers',accP.metrics.netFollowers)+'입니다.':'')),
  h('li',null,'같은 소재(온톨로지)가 Threads에서는 프로필 방문·팔로우가 컸고 링크드인에서는 노출만 있었습니다. 플랫폼별로 반응이 다를 수 있다는 관찰일 뿐 원인은 아닙니다.'),
  h('li',null,'두 플랫폼 모두 같은 제목 글을 반복 게시한 기록이 있어 정리가 먼저입니다.')])]));
 return root;
}
