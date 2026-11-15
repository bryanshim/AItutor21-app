/* 레퍼런스: 제공 문서의 분류와 실행 파이프라인 제안을 확인 범위와 함께 보여준다. */
function vRefPlus(){
 var root=vRef(),plan=S.referencePlan;
 if(!plan)return root;
 var anchor=root.children[1]?root.children[2]:null;
 function put(el){if(anchor)root.insertBefore(el,anchor);else root.appendChild(el);}
 var refs=(S.references||[]);
 function byId(id){return refs.filter(function(r){return r.id===id;})[0]||{};}
 plan.groups.forEach(function(g){
  var card=h('div',{class:'card'},[h('h2',null,g.label),h('p',{class:'small'},g.note)]);
  g.items.forEach(function(it){
   var r=byId(it.id),u=safeUrl(r.url);
   card.appendChild(h('div',{class:'draft'},[
    h('b',null,(r.title||it.id)),
    h('div',{class:'small'},(r.channel||'')),
    h('p',null,[h('b',null,'제공 문서의 설명(미검증): '),it.docClaim]),
    h('p',null,[h('b',null,'실제로 확인한 범위: '),r.verifiedScope||'미확인']),
    it.gap?h('p',{class:'small'},'차이: '+it.gap):null,
    u?h('a',{class:'tsl',href:u,target:'_blank',rel:'noopener noreferrer'},'영상 열기'):null
   ]));
  });
  put(card);
 });
 var pc=h('div',{class:'card'},[h('h2',null,'실행 파이프라인 제안 3단계'),h('p',{class:'small'},plan.pipelineNote)]);
 plan.pipeline.forEach(function(s,i){
  pc.appendChild(h('div',{class:'draft'},[
   h('b',null,(i+1)+'. '+s.title),
   h('p',null,[h('b',null,'제안 내용: '),s.proposal]),
   h('p',null,[h('b',null,'현재 앱 상태: '),s.current]),
   h('div',{class:'blk'},[h('b',null,'보류·정정: '),s.caution]),
   h('button',{class:'btn alt',type:'button',on:{click:function(){openDecisionWorkbench(s.action.groupId,s.action.optionId);}}},s.action.label)
  ]));
 });
 put(pc);
 return root;
}
