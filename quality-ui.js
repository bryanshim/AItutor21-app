function vQuality(){
 var root=h('div',{'data-v':'quality'}),q=S.quality;
 root.appendChild(h('h1',null,'점검·자기평가'));
 if(!q){root.appendChild(h('p',null,'아직 평가 기록이 없습니다.'));return root;}
 root.appendChild(h('p',{class:'sub'},'실제 지시 이력과 감점 사유를 남깁니다. 자기평가는 사용자 평가·객관적 성능 시험 점수가 아닙니다.'));
 var top=h('div',{class:'card'},[h('div',{class:'small'},'최신 자기평가 · '+dt(q.evaluatedAt)+((S.qualityHistory||[]).length>1?' · 이전 '+S.qualityHistory[S.qualityHistory.length-2].score+'점':'')),h('div',{style:'display:flex;align-items:baseline;gap:8px;margin:6px 0'},[h('b',{style:'font-size:46px;font-weight:750;color:#b45309'},q.score),h('span',{class:'small'},'/ '+q.maxScore+'점')]),h('p',null,q.summary)]);root.appendChild(top);
 root.appendChild(h('h2',null,'반복 지시 횟수'));
 root.appendChild(h('p',{class:'small'},q.countScope));
 var table=h('table',null,[h('thead',null,h('tr',null,['항목','확인된 지시','재지시','실제 문제'].map(function(s){return h('th',null,s);}))),h('tbody',null,q.repeatedInstructions.map(function(x){return h('tr',null,[h('td',null,x.label),h('td',null,(x.minimum?'최소 ':'')+x.instructionCount+'회'),h('td',null,(x.minimum?'최소 ':'')+x.repeatCount+'회'),h('td',null,x.failure)]);}))]);root.appendChild(h('div',{class:'tablewrap',style:'margin-bottom:18px'},table));
 root.appendChild(h('h2',null,'100점 배점과 감점 근거'));
 q.rubric.forEach(function(x){var bar=h('div',{style:'height:5px;background:#e2e8f0;border-radius:6px;overflow:hidden;margin:8px 0'},h('div',{style:'height:100%;width:'+(100*x.score/x.max)+'%;background:#64748b'}));root.appendChild(h('div',{class:'card'},[h('div',{style:'display:flex;justify-content:space-between;gap:12px'},[h('b',null,x.label),h('span',null,x.score+' / '+x.max)]),bar,h('p',{class:'small'},x.reason)]));});
 root.appendChild(h('h2',null,'아직 남은 일 (평가 시점 기준)'));
 root.appendChild(h('div',{class:'card'},h('ul',{class:'ul'},q.openIssues.map(function(t){return h('li',null,t);})))) ;
 if((S.qualityHistory||[]).length){root.appendChild(h('h2',null,'점수 이력'));root.appendChild(h('div',{class:'card'},S.qualityHistory.map(function(x){return h('p',null,[h('b',null,x.score+'점'),' · '+dt(x.at)+' · '+x.reason]);})));}
 root.appendChild(h('p',{class:'small'},'새 기능 요청을 반복 실패로 세지 않았습니다. 이후 수정하더라도 과거 재지시 횟수는 지우지 않습니다. 점수 변경은 새 근거와 함께 별도 이력으로 남깁니다.'));
 var row=h('div',{class:'write-actions'});row.appendChild(h('button',{class:'btn',on:{click:function(){tab='office';forceView=true;viewSig=null;render();window.scrollTo(0,0);}}},'현재 오피스 화면 보기'));row.appendChild(h('button',{class:'btn alt',on:{click:function(){tab='analysis';proposalUI.selected='ap-design-v2';forceView=true;viewSig=null;render();}}},'개선 분석 기록 보기'));root.appendChild(row);return root;
}
