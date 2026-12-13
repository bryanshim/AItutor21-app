/* 3단계 글 계획 화면: 1단계 글감과 2단계 내 글 기록으로 만든 순위를 보여 주고, 버튼 한 번으로 3단계 글 만들기를 시작한다.
 * 1·2단계 화면에서도 "3단계로 바로 가기"를 제공한다. 게시는 하지 않는다(승인 절차는 3단계 카드). */
function plRun(){return plPlan({seeds:glSeeds(),posts:stPosts(),updates:(S&&S.globalTopic&&S.globalTopic.updates)||[],analysis:maAnalyze(stPosts()),follower:true,now:Date.now(),topic:(typeof wsTopic==='function'&&typeof wsUI!=='undefined')?wsTopic(wsUI.prompt):''});}
/* 다른 단계 화면에서: 근거 글을 정하고 3단계로 이동해 바로 시작한다 */
function plGo(id){glSel=id;glAutoPick=false;if(typeof PF!=='undefined')PF.use=null;wsUI.run=null;wsUI.ai=null;wsUI.aiState=null;wsUI.pickStarted=null;try{wsSyncPrompt(true);}catch(e){}wsUI.autostart=true;stGo('writing');}
/* 3단계 화면에서: 근거 글을 정하고 그 자리에서 시작한다 */
function plStartHere(id){glSel=id;wsStart();}
(function(){if(document.getElementById('pl-style'))return;var st=document.createElement('style');st.id='pl-style';st.textContent='.app .pl-sig{margin:6px 0 10px;padding-left:18px}.app .pl-sig li{margin:3px 0;font-size:13.5px;line-height:1.55}.app .pl-rec{border:2px solid #2563eb;background:#eff6ff;border-radius:12px;padding:10px 14px;margin:8px 0}.app .pl-why{font-size:12.5px;color:#475569;margin:2px 0}.app .pl-row-rec td{background:#eff6ff}';document.head.appendChild(st);})();
function plSignalList(sg){
 var items=[];
 items.push(sg.last?'마지막 게시: "'+sg.last.title+'" · '+plHoursText(sg.hoursAgo)+(sg.guardOk?' · 같은 계정 게시 간격 보호('+sg.guardHours+'시간) 통과':' · 간격 보호('+sg.guardHours+'시간)까지 약 '+sg.waitHours+'시간 남음. 승인한 글은 사용자 지시가 우선이라 막지는 않지만, 같은 계정에 연달아 올리는 것은 피하는 편이 좋습니다'):'마지막 게시: 기록 없음');
 items.push(sg.due.length?'재측정 대기 '+sg.due.length+'건: '+sg.due.slice(0,3).map(function(x){return x.title+' · '+x.hours+'시간';}).join(' / ')+(sg.due.length>3?' 외':'')+'. 새 글을 올리기 전에 2단계에서 먼저 확인하면 비교가 쉬워집니다':'재측정 대기: 지금은 없습니다');
 items.push(sg.top.length?'관측된 조회 상위: '+sg.top.map(function(x){return x.title+' ('+glNum(x.views)+', '+dt(x.at).slice(0,13)+' 관측)';}).join(' / ')+'. 게시 후 경과 시간이 달라 글 유형의 우열로 읽지 않습니다':'관측된 조회 수치가 있는 글이 아직 없습니다');
 return h('ul',{class:'pl-sig'},items.map(function(t){return h('li',null,t);}));
}
function plAnalysisBox(an){
 if(!an||!an.ok)return h('p',{class:'small'},'내 인기 글 분석: '+((an&&an.reason)||'아직 분석할 수 없습니다')+' 2단계에서 "내 글 확인 실행"을 누르면 분석됩니다.');
 var ang={adapt:'해외 글 각색형',joke:'일상 공감 개그형',challenge:'10분 실습 챌린지형'}[an.angle]||an.angle;
 return h('div',{class:'pl-rec'},[h('b',null,'2단계 내 인기 글 분석 반영 (조회 관측 '+an.n+'건 중 상위 '+an.k+'건)'),h('ul',{class:'pl-sig'},an.takeaways.slice(0,3).map(function(t){return h('li',null,t);}).concat([h('li',null,'먼저 권하는 글 방향: '+ang+'. '+an.angleWhy)])),h('div',{class:'pl-why'},'글감 순위에는 상위 글과 겹치는 주제어가 있으면 가산점(최대 20점)이 붙고, 3단계 초안은 권하는 방향이 맨 위에 나옵니다. '+an.caveat)]);
}
function plRowCells(r,pl,here){
 var s=r.seed,isRec=pl.recommended===s.id,chips=[];
 if(isRec)chips.push(h('span',{class:'gl-tag new'},'추천'));if(r.isNew)chips.push(h('span',{class:'gl-tag'},'신규'));
 chips.push(h('span',{class:'gl-tag'},r.ready?'글 세트 있음':'글 세트 없음'));if(r.dup)chips.push(h('span',{class:'gl-tag chg'},'내 글과 겹침'));
 var m=s.hn&&(s.metrics||{}).views==null?glPopText(s):(s.metrics||{}).views!=null?s.platform+' 조회 '+glNum(s.metrics.views):'수치 미확인';
 var btn;
 if(r.ready)btn=h('button',{class:'btn'+(isRec?'':' alt'),type:'button',on:{click:function(){if(here)plStartHere(s.id);else plGo(s.id);}}},isRec?'추천대로 글 만들기':'이 글감으로 글 만들기');
 else if(pub())btn=h('span',{class:'small'},'글 세트 전');
 else{var fake={id:s.candidateId||s.id,title:s.sourceTitle||s.hookTitle,url:s.url,metrics:{points:(s.hn||{}).points,comments:(s.hn||{}).comments}};btn=h('button',{class:'btn alt',type:'button',on:{click:function(e){glCandSend(fake,e.target);}}},'글 세트 만들기 요청');}
 return {chips:chips,metric:m,btn:btn,isRec:isRec};
}
/* 3단계 맨 위: 1·2단계 결과로 정한 오늘의 글 계획 */
function stPlanCard(){
 var pl=plRun(),sg=pl.signals,rec=pl.rows.filter(function(r){return r.seed.id===pl.recommended;})[0];
 var kids=[h('h2',null,'1·2단계 결과로 정한 오늘의 글 계획'),h('p',{class:'small'},'1단계 글감 '+pl.rows.length+'건의 순위를 2단계 내 글 기록과 맞춰 정했습니다. 순위는 아래 규칙의 합이며 성과를 예측하지 않습니다.'),h('b',null,'2단계에서 가져온 신호'),plSignalList(sg),plAnalysisBox(pl.analysis)];
 if(rec){kids.push(h('div',{class:'pl-rec'},[h('b',null,'추천 글감: '+rec.seed.hookTitle),h('div',{class:'pl-why'},rec.reasons.join(' · ')),h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){plStartHere(rec.seed.id);}}},'추천대로 3단계 글 만들기')])]));}
 else kids.push(h('p',{class:'err'},'글 세트가 있는 글감이 없어 추천할 수 없습니다. 1단계에서 "글 세트 만들기 요청"을 보내세요.'));
 var rows=pl.rows.map(function(r){var c=plRowCells(r,pl,true);return h('tr',{class:c.isRec?'pl-row-rec':''},[h('td',null,[h('b',null,r.seed.hookTitle),h('div',null,c.chips),h('div',{class:'pl-why'},r.reasons.join(' · '))]),h('td',null,r.seed.platform),h('td',null,c.metric),h('td',null,String(r.score)),h('td',null,c.btn)]);});
 kids.push(h('div',{class:'gl-tw'},h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['글감(이유)','출처','수치','점수','시작'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)])));
 kids.push(h('p',{class:'small'},'점수 규칙: 글 세트가 있으면 100, 이번 조사의 신규 글감 +30, 확인 상태 양호 +15, 주제 태그 일치 최대 +15, 내 기존 글과 제목 겹침 -40, 관심도(조회 또는 HN 추천) 최대 +10. 글 세트가 없는 글감은 글을 만들 수 없어 순위만 표시합니다.'));
 return h('div',{class:'card',id:'pl-card'},kids);
}
/* 1·2단계 화면: 3단계로 바로 가기 */
function plNextCard(cur){
 var pl=plRun(),rec=pl.rows.filter(function(r){return r.seed.id===pl.recommended;})[0],fresh=pl.rows.filter(function(r){return r.isNew&&r.ready&&r!==rec;});
 var kids=[h('h2',null,'이 결과로 3단계 글 만들기'),h('p',{class:'small'},cur==='global'?'방금 쌓인 글감과 2단계 내 글 기록을 함께 보고 추천을 정했습니다. 누르면 3단계로 이동해 바로 올릴 글 1개(유머형), 댓글, 그림 요청을 시작합니다.':'2단계 내 글 기록(제목 겹침, 재측정 대기, 마지막 게시 시각)을 반영해 추천을 정했습니다. 누르면 3단계로 이동해 바로 시작합니다.'),plSignalList(pl.signals),plAnalysisBox(pl.analysis)];
 if(rec){kids.push(h('div',{class:'pl-rec'},[h('b',null,'추천: '+rec.seed.hookTitle+(rec.isNew?' (신규)':'')),h('div',{class:'pl-why'},rec.reasons.join(' · ')),h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){plGo(rec.seed.id);}}},'이 글감으로 3단계 글 만들기')])]));}
 fresh.forEach(function(r){kids.push(h('div',{class:'draft'},[h('b',null,r.seed.hookTitle),h('div',{class:'pl-why'},r.reasons.join(' · ')),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){plGo(r.seed.id);}}},'이 글감으로 3단계 글 만들기')])]));});
 var noSet=pl.rows.filter(function(r){return !r.ready;});if(noSet.length)kids.push(h('p',{class:'small'},'글 세트가 없는 글감 '+noSet.length+'건은 아직 글을 만들 수 없습니다. 1단계의 "글 세트 만들기 요청"으로 보강하세요.'));
 if(!rec)kids.push(h('p',{class:'err'},'글 세트가 있는 글감이 없습니다.'));
 return h('div',{class:'card',id:'pl-next-'+cur},kids);
}
