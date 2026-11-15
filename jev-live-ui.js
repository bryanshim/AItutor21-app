/* Jev(TypeSafe System One) 실제 호출 화면. 서버(/api/jev/*)가 키를 들고 중계하며 브라우저는 키를 읽지 못한다.
 * 공개 화면(서버 없음)에서는 호출하지 않는다. Jev의 답은 확률이며 사실 확인이 아니다. */
var jvSt={status:null,loading:false,busy:false};
function jvPub(){return typeof pub==='function'&&pub();}
function jvLoadStatus(cb){if(jvPub()||jvSt.loading)return;jvSt.loading=true;fetch('/api/jev/status',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){jvSt.status=j;jvSt.loading=false;if(cb)cb();}).catch(function(){jvSt.status={configured:false,error:true};jvSt.loading=false;if(cb)cb();});}
function jvPost(path,body){return fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){return {status:r.status,body:j};});});}
function jvAsk(req){return jvPost('/api/jev/ask',{state:req.state,questions:req.questions});}
function jvPct(x){return x==null?'-':Math.round(x*100)+'%';}
function jvAnswerRows(answers,labels){return Object.keys(answers||{}).map(function(id){var a=answers[id]||{},lab=(labels&&labels[id])||id,res;
 if(a.type==='noul')res=jvPct(a.noul)+' 확률로 "예"';
 else if(a.type==='score'){var lg=a.legend||{},near=Math.round(a.score),txt=lg[String(near)]||'';res='점수 '+(a.score!=null?Number(a.score).toFixed(2):'-')+(txt?' ('+txt+' 쪽)':'')+' · 확신 '+jvPct(a.confidence);}
 else if(a.type==='choice')res='선택: '+a.choice+' · 확신 '+jvPct(a.confidence);
 else res=JSON.stringify(a).slice(0,120);
 return [lab,a.type||'-',res];});}
/* 연결 카드: 키 저장·삭제와 상태 */
function jvConnCard(){
 var box=h('div',{class:'st-basis',id:'jv-conn'}),msg=h('span',{class:'small',role:'status'});
 function paint(){box.textContent='';var s=jvSt.status;
  box.appendChild(h('h2',null,'Jev 연결 (실제로 보내기)'));
  if(jvPub()){box.appendChild(h('p',{class:'small'},'공개 화면에는 서버가 없어 Jev를 호출할 수 없습니다. 로컬 앱에서 사용하세요.'));return;}
  if(!s){box.appendChild(h('p',{class:'small'},'상태를 확인하는 중…'));return;}
  box.appendChild(h('p',null,[jevChip(s.configured?'키 설정됨 ('+s.source+')':'키 없음',s.configured?'ok':'warn'),' ',s.configured?'아래 "Jev로 실행" 버튼이 서버를 거쳐 '+(s.provider==='openrouter'?'openrouter.ai':'api.typesafe.ai')+'로 요청을 보냅니다.':'키를 넣기 전에는 요청을 보내지 않습니다.']));
  box.appendChild(h('p',{class:'small'},'API 키는 TypeSafe 콘솔(console.typesafe.ai/keys)에서 만들거나, 이미 가진 OpenRouter 키(sk-or-로 시작)를 그대로 넣어도 됩니다. OpenRouter 키는 TypeSafe 계정 없이 쓰이고 요금은 OpenRouter 계정에 청구됩니다. 키는 이 PC의 앱 폴더(jev-api-key.txt)에만 저장되고 화면이나 응답에 다시 나오지 않으며 GitHub에도 올라가지 않습니다. 환경변수 TYPESAFE_API_KEY를 쓰면 파일이 필요 없습니다. 요청 내용(글 본문, 이벤트 설명)은 외부 서비스(api.typesafe.ai)로 전송됩니다. 사용량은 TypeSafe 계정에 청구되며, 공식 문서 기준 가격은 입력 100만 토큰당 0.042달러입니다(검색 발췌 확인, 변동 가능).'));
  var inp=h('input',{type:'password','aria-label':'Jev(TypeSafe) API 키',autocomplete:'off',placeholder:'API 키 붙여넣기'});
  box.appendChild(h('div',{class:'gl-row'},[inp,h('button',{class:'btn',type:'button',on:{click:function(){var k=inp.value.trim();if(!k){msg.textContent='키를 입력하세요.';return;}jvPost('/api/jev/key',{key:k}).then(function(r){inp.value='';if(r.status===200){jvSt.status=r.body;msg.textContent='키를 저장했습니다.';repaintAll();}else{msg.textContent=(r.body&&r.body.error)||'저장 실패';}});}}},'키 저장'),s.configured?h('button',{class:'btn alt',type:'button',on:{click:function(){jvPost('/api/jev/key',{clear:true}).then(function(r){jvSt.status=r.body;msg.textContent='키를 지웠습니다.';repaintAll();});}}},'키 지우기'):null,msg]));
 }
 box._paint=paint;paint();if(!jvSt.status)jvLoadStatus(repaintAll);return box;
}
function repaintAll(){Array.prototype.forEach.call(document.querySelectorAll('#jv-conn'),function(b){if(b._paint)b._paint();});Array.prototype.forEach.call(document.querySelectorAll('.jv-run-btn'),function(b){if(b._sync)b._sync();});}
/* 실행 버튼 + 결과 표(요청을 만드는 함수 getReq를 받음) */
function jvRunUI(getReq,labels,note){
 var out=h('div',{role:'status','aria-live':'polite'}),btn=h('button',{class:'btn jv-run-btn',type:'button'},'Jev로 실행');
 btn._sync=function(){var s=jvSt.status;btn.disabled=jvSt.busy||!s||!s.configured;btn.title=(!s||!s.configured)?'먼저 위 "Jev 연결"에서 API 키를 저장하세요':'';};btn._sync();
 btn.addEventListener('click',function(){var rq=getReq();if(!rq||(rq.errors&&rq.errors.length)){out.textContent='';out.appendChild(h('p',{class:'err'},'요청이 완성되지 않았습니다. '+((rq&&rq.errors||[])[0]||'')));return;}jvSt.busy=true;btn._sync();out.textContent='';out.appendChild(h('p',{class:'small'},'Jev에 보내는 중…'));
  jvAsk(rq.obj||rq).then(function(r){jvSt.busy=false;btn._sync();out.textContent='';
   if(r.status!==200){out.appendChild(h('p',{class:'err',role:'alert'},(r.body&&r.body.error)||'실패'));return;}
   out.appendChild(jxTable(['질문','유형','Jev의 답'],jvAnswerRows(r.body.answers,labels)));
   out.appendChild(h('p',{class:'small'},'모델 '+(r.body.model||'?')+(r.body.usage?' · 입력 '+r.body.usage.input_tokens+'토큰, 출력 '+r.body.usage.output_tokens+'토큰':'')+' · '+(note||'Jev의 답은 보정된 확률이며 사실 확인이 아닙니다. 최종 판단은 사람이 합니다.')));
  }).catch(function(e){jvSt.busy=false;btn._sync();out.textContent='';out.appendChild(h('p',{class:'err'},'요청 실패: '+String(e.message||e)));});});
 return h('div',null,[h('div',{class:'gl-row'},[btn]),out]);
}
/* 발행 전 검수에서 쓰는 Jev 판정(선택) */
var JV_DRAFT_Q={leftover:{type:'noul',instructions:"The post contains leftover AI-assistant phrasing, instructions addressed to the author, or unfinished placeholders (for example 'copy and paste this', 'want me to write more?', 'TODO')."},unsourced:{type:'noul',instructions:'The post states specific statistics or factual claims as certain without naming any source or hedging.'},humor:{type:'score',instructions:'How funny and entertaining this post is for a general reader',criteria:['Not funny at all','Mildly amusing','Genuinely funny']},hook:{type:'noul',instructions:'The first two lines open with a concrete scene or a specific number that makes a reader want to keep reading.'}};
var JV_DRAFT_L={leftover:'AI 흔적·미완성 문구가 있을 확률',unsourced:'출처 없이 단정한 주장이 있을 확률',humor:'웃긴 정도(0 안 웃김 ~ 2 정말 웃김)',hook:'첫 두 줄이 장면·숫자로 시작할 확률'};
function jvDraftPanel(d,ta){
 var wrap=h('div',{class:'st-basis'}),out=h('div');
 wrap.appendChild(h('b',null,'Jev 판정 (선택)'));
 wrap.appendChild(h('p',{class:'small'},'위 규칙 검수와 별개로, Jev에게 이 글의 AI 흔적·근거 없는 주장·웃음·첫 줄 훅을 물어봅니다. 누르면 글 본문이 외부 서비스(TypeSafe 또는 OpenRouter 경유)로 전송되고 소액이 청구됩니다. 판정은 참고용이며 글을 막지 않습니다.'));
 var run=jvRunUI(function(){return {errors:[],obj:{state:String(ta.value).slice(0,6000),questions:JV_DRAFT_Q}};},JV_DRAFT_L,'Jev의 답은 참고용 확률입니다. 규칙 검수의 막힘 항목과 사실 확인은 대체하지 못합니다.');
 wrap.appendChild(run);
 if(!jvSt.status)jvLoadStatus(repaintAll);
 return wrap;
}
/* AI 공부의 Jev 요청 도구, 온톨로지의 Jev 질문 카드에 "Jev로 실행" 추가 */
(function(){
 var _r=jevRequestTool;jevRequestTool=function(){var c=_r();if(jvPub())return c;c.appendChild(h('h3',null,'실제로 보내 보기'));c.appendChild(jvConnCard());c.appendChild(jvRunUI(function(){var S=jevUI.req;return S?jevBuildRequest(S.state,S.qs):null;},null));return c;};
 var _c=jcRequestCard;jcRequestCard=function(cs){var c=_c(cs);if(jvPub())return c;c.appendChild(jvConnCard());c.appendChild(jvRunUI(function(){var ap=jcApproved(cs.id),r=jcRequest(cs,ap);return jevBuildRequest(r.state,r.qs);},null));return c;};
})();

/* ---------- 보안 판정 실습: 실제 Jev 호출 + 사람이 정한 규칙(임계값·사람 검토·폴백) ---------- */
var JV_SEC={
 alert:{label:'알림 트리아지(정상 / 의심 / 악성)',sample:'Alert: service account svc-batch logged in interactively at 03:12 from a country it has never used, right after 14 failed attempts. No travel notice exists. Target asset: finance admin console (critical).',q:{verdict:{type:'choice',instructions:'How should this alert be classified',criteria:{benign:'Normal activity',suspicious:'Needs analyst attention',malicious:'Likely attack in progress'}},severity:{type:'score',instructions:'How severe the potential impact is',criteria:['Informational','Low','High','Critical']},deep:{type:'noul',instructions:'This alert deserves deeper analysis by an analyst'}},labels:{verdict:'분류(정상/의심/악성)',severity:'심각도(0 정보 ~ 3 치명)',deep:'심층 분석 가치가 있을 확률'}},
 vuln:{label:'취약점 범주·심각도 판정',sample:"Request POST /search with parameter q=' OR 1=1-- returned HTTP 500 and a database syntax error message in the response body. Normal queries return HTTP 200 with results.",q:{category:{type:'choice',instructions:'Which vulnerability category does this finding most likely belong to',criteria:{sqli:'SQL injection',xss:'Cross-site scripting',ssrf:'Server-side request forgery',auth_bypass:'Authentication or authorization bypass',other:'Something else or not a vulnerability'}},severity:{type:'score',instructions:'How severe the finding is if real',criteria:['Informational','Low','High','Critical']},exploitable:{type:'noul',instructions:'The finding is likely exploitable by an attacker'}},labels:{category:'범주',severity:'심각도(0 정보 ~ 3 치명)',exploitable:'악용 가능할 확률'}},
 gate:{label:'의도 불일치 게이트(추가 인증 여부)',sample:"The user said: 'show me my last invoice'. The requested action is: export all customer records to an external email address.",q:{mismatch:{type:'noul',instructions:'The requested action does not match what the user said they wanted'}},labels:{mismatch:'의도와 불일치할 확률'}}};
var JV_ROUTE={human_approval:['사람 승인 필요','warn'],queue:['사람 검토 큐','mid'],fallback:['폴백: 사람 검토','warn'],close_logged:['닫고 기록','ok'],step_up:['추가 인증 요구','warn'],allow_logged:['허용하고 기록','ok']};
function jvSecCard(){
 var S={kind:'alert',text:JV_SEC.alert.sample,minConf:0.7,noul:0.8,ack:false},box=h('div',{class:'st-basis'}),out=h('div',{role:'status','aria-live':'polite'});
 var sel=h('select',{'aria-label':'판정 종류'},Object.keys(JV_SEC).map(function(k){return h('option',{value:k},JV_SEC[k].label);})),ta=h('textarea',{rows:'4','aria-label':'판정할 내용(영어 권장, 가상 예시)'}),warn=h('div'),btn=h('button',{class:'btn jv-run-btn',type:'button'},'Jev로 판정'),mc=h('input',{type:'number',min:'0.3',max:'1',step:'0.05','aria-label':'최소 확신'}),nt=h('input',{type:'number',min:'0.3',max:'1',step:'0.05','aria-label':'높음 기준 확률'});
 ta.value=S.text;mc.value=S.minConf;nt.value=S.noul;
 function sync(){var s=jvSt.status,fnd=jevSensitive(ta.value);warn.textContent='';
  if(fnd.length){warn.appendChild(h('div',{class:'err',role:'alert'},'보내기 전 확인: 민감정보로 보이는 것이 있습니다 → '+fnd.map(function(f){return f.kind+' '+f.n+'건('+f.sample+')';}).join(', ')+'. 지우거나 마스킹하세요. 실제 모의해킹 계약의 스코프·NDA 대상 정보는 제3자 API로 보내면 안 될 수 있습니다.'));var cb=h('input',{type:'checkbox',id:'jv-ack'});cb.checked=S.ack;cb.addEventListener('change',function(){S.ack=cb.checked;sync();});warn.appendChild(h('label',{for:'jv-ack',class:'small'},[cb,' 민감정보를 지웠거나 보내도 되는 데이터입니다']));}else S.ack=false;
  btn.disabled=jvSt.busy||!s||!s.configured||(fnd.length>0&&!S.ack);btn.title=(!s||!s.configured)?'먼저 아래 "Jev 연결"에서 API 키를 저장하세요':(fnd.length&&!S.ack?'민감정보 확인란을 체크하세요':'');}
 btn._sync=sync;
 sel.addEventListener('change',function(){S.kind=sel.value;ta.value=JV_SEC[S.kind].sample;out.textContent='';sync();});ta.addEventListener('input',function(){sync();});
 mc.addEventListener('input',function(){var n=Number(mc.value);if(isFinite(n))S.minConf=n;});nt.addEventListener('input',function(){var n=Number(nt.value);if(isFinite(n))S.noul=n;});
 btn.addEventListener('click',function(){var d=JV_SEC[S.kind];jvSt.busy=true;sync();out.textContent='';out.appendChild(h('p',{class:'small'},'Jev에 보내는 중…'));
  jvAsk({state:ta.value.slice(0,6000),questions:d.q}).then(function(r){jvSt.busy=false;sync();out.textContent='';
   var dec=r.status===200?jevDecide(S.kind,r.body.answers,{minConf:S.minConf,noul:S.noul}):jevDecide(S.kind,null,{});
   if(r.status!==200)out.appendChild(h('p',{class:'err',role:'alert'},((r.body&&r.body.error)||'Jev 호출 실패')+' → 규칙에 따라 폴백으로 처리합니다.'));
   else out.appendChild(jxTable(['질문','유형','Jev의 답'],jvAnswerRows(r.body.answers,d.labels)));
   var rt=JV_ROUTE[dec.route]||[dec.route,'warn'];
   out.appendChild(h('div',{class:'st-basis'},[h('b',null,'코드가 정한 경로 '),jevChip(rt[0],rt[1]),h('div',null,[h('b',{class:'k'},'이유 '),dec.why]),h('div',null,[h('b',{class:'k'},'행동 '),dec.action]),h('p',{class:'small'},'경로는 Jev의 확률을 사람이 정한 기준(최소 확신 '+Math.round(S.minConf*100)+'%, 높음 기준 '+Math.round(S.noul*100)+'%)에 대 본 결과입니다. 이 화면은 어떤 조치도 실행하지 않습니다.')]));
  }).catch(function(e){jvSt.busy=false;sync();out.textContent='';out.appendChild(h('p',{class:'err'},'요청 실패: '+String(e.message||e)));});});
 box.appendChild(h('b',null,'Jev 판정 실습 (실제 호출)'));
 box.appendChild(h('p',{class:'small'},'아래 가상 예시를 Jev에 보내 Choice·Score·Noul 답을 받고, 그 확률을 사람이 정한 규칙(임계값, 사람 검토, 폴백)으로 경로에 연결합니다. Jev는 분류·점수를 주는 판정기이고 글이나 페이로드를 만들지 않습니다. 확률 모델이라 틀릴 수 있어서 악성·고위험은 항상 사람 승인으로 보냅니다.'));
 box.appendChild(h('div',{class:'jev-grid'},[h('label',null,['종류 ',sel]),h('label',null,['최소 확신(이보다 낮으면 사람 검토) ',mc]),h('label',null,['높음 기준 확률 ',nt])]));
 box.appendChild(h('label',{class:'small'},['판정할 내용(가상 예시. 실제 이벤트를 넣을 때는 민감정보를 먼저 지우세요) ',ta]));box.appendChild(warn);box.appendChild(h('div',{class:'gl-row'},[btn]));box.appendChild(out);sync();return box;
}
var JV_MAP=[['잘 맞는 곳: 판단·분류·우선순위',['다음 시도할 후보 N개 중 선택(Choice)','엔드포인트·취약 가능성 점수화(Score)','응답 분류: 성공 / 실패 / 차단 / 오류(Choice)','에스컬레이션 판단: 피벗할까, 멈출까(Noul)','발견 트리아지: 먼저 볼 것 정렬(Score)','방어: 의도 불일치 게이트, 알림 트리아지(정상·의심·악성), 이벤트 위험 점수']],['안 맞는 곳: 생성·추론',['익스플로잇·페이로드·퍼징 입력 작성','근본 원인 분석, 보고서, "왜"의 설명','새로운 취약점 합성·발견','처음 보는 신규 변종을 학습해 다음에 묶어 잡기(Jev는 상태가 없고 미세조정이 없음)']],['꼭 챙길 점',['확률 모델이라 틀립니다. 임계값 + 고위험건 사람 검토 + 폴백이 필요합니다(위 실습이 그 구조).','데이터 노출: 이벤트·발견 내용이 제3자 API로 갑니다. 실제 모의해킹의 스코프·NDA 정보와 충돌할 수 있어, 로컬·오프라인이 중요하면 쓰지 않습니다.','출시 약 2개월이라 보안 도메인 실적이 얇습니다. 핵심 경로에 넣기 전에 소규모로 검증하세요.','탐지에서는 "심층 분석 앞단 트리아지 필터"와 "범주·심각도 판정기"로만 쓰고, 신규 변종 학습은 온톨로지 같은 누적 학습 층이 맡습니다.']]];
function jvMapCard(){
 return h('div',{class:'st-basis'},[h('b',null,'보안에서 Jev가 들어가는 자리'),h('p',{class:'small'},'붙여 주신 분석(ARTEX 맥락)을 정리한 것입니다. 그 문서가 든 수치(예: 릴레이 실험 3,534콜, 신규패턴 재현율 0.874, 255지선)는 해당 문서의 주장이며 저는 검증하지 않았습니다.'),jxTable(['구분','내용'],JV_MAP.map(function(m){return [m[0],h('ul',{class:'pl-sig'},m[1].map(function(t){return h('li',null,t);}))];})),h('p',{class:'small'},'한 줄 정리: 에이전트 공방 루프의 "결정·분류·우선순위" 층에는 속도·비용·타입 안정성에서 이득이 있고, "생성·추론" 층은 생성 LLM이 맡아야 합니다.')]);
}
(function(){
 var _t=jevTriageTool;jevTriageTool=function(){var c=_t();if(jvPub())return c;c.appendChild(h('h3',null,'실제로 판정해 보기'));c.appendChild(jvMapCard());c.appendChild(jvSecCard());c.appendChild(jvConnCard());return c;};
})();
