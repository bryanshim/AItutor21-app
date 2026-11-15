/* JEV 공모전 준비 교육 메뉴 3개: 보안 공부, 사업계획서 공부, AI 공부.
 * 데이터는 JEV_DATA(jev-data.json), 계산은 jev-core.js. 이 화면은 읽기와 복사만 하고 서버에 아무것도 저장하지 않는다.
 * 공모전 정보와 체크 상태는 이 브라우저의 localStorage에만 저장한다. */
var jevUI={role:'both',min:0,preview:{},triage:null,econ:null,req:null};
var JEV_CK='jev.contest.v1',JEV_CL='jev.checklist.v1';
(function(){if(document.getElementById('jev-style'))return;var st=document.createElement('style');st.id='jev-style';st.textContent='.app .jev-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}.app .jev-grid label{display:block;font-size:12.5px;color:#334155}.app .jev-grid input[type=text],.app .jev-grid textarea{width:100%;box-sizing:border-box}.app .jev-chip{display:inline-block;font-size:12px;border-radius:99px;padding:1px 10px;border:1px solid #cbd5e1;background:#fff;margin:2px 4px 2px 0}.app .jev-chip.ok{border-color:#86efac;background:#f0fdf4;color:#166534}.app .jev-chip.mid{border-color:#fde68a;background:#fffbeb;color:#92400e}.app .jev-chip.warn{border-color:#fdba74;background:#fff7ed;color:#9a3412}.app .jev-mod h3{margin:0 0 4px}.app .jev-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.app .jev-mod details{margin:8px 0;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;background:#fff}.app .jev-mod summary{cursor:pointer;font-weight:600;font-size:13.5px}.app .jev-mod ul,.app .jev-mod ol{margin:6px 0 6px 18px;padding:0}.app .jev-mod li{margin:3px 0;font-size:13.5px;line-height:1.55}.app .jev-wf{border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fff}.app .jev-wf p{margin:3px 0;font-size:13px}.app .jev-tool{border:1px solid #bfdbfe;background:#eff6ff;border-radius:12px;padding:12px 14px}.app .jev-out{background:#0f172a;color:#e2e8f0;border-radius:10px;padding:10px 12px;font:12.5px/1.6 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}.app .jev-res{border:1px solid #e2e8f0;border-radius:10px;background:#fff;padding:10px 12px;margin-top:8px;font-size:13.5px}.app .jev-res b.k{display:inline-block;min-width:130px}.app table.jev-t{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.app table.jev-t th,.app table.jev-t td{border-bottom:1px solid #e2e8f0;padding:5px 8px;text-align:left}.app .jev-track{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}';document.head.appendChild(st);})();
function jevLoad(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function jevSave(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function jevRefresh(){forceView=true;viewSig=null;render();}
function jevNum(n,d){return n==null||!isFinite(n)?'계산 불가':Number(n).toLocaleString('ko-KR',{maximumFractionDigits:d==null?0:d});}
function jevChip(t,c){return h('span',{class:'jev-chip'+(c?' '+c:'')},t);}
function jevStatusCls(st){return st==='열람 확인'?'ok':st==='검색 발췌 확인'?'mid':'warn';}
function jevSrcLink(id){var s=JEV_DATA.sources[id];if(!s)return h('span',null,id);var u=safeUrl(s.u);return h('li',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},s.t):s.t,' ',jevChip(s.st,jevStatusCls(s.st)),h('div',{class:'small'},s.n||'')]);}
/* ---------- 공모전 정보 ---------- */
function jevContest(){return jevLoad(JEV_CK,{});}
function jevContestCard(){
 var D=JEV_DATA,c=jevContest(),ck=jevLoad(JEV_CL,{}),chip=h('span',null,'');
 function paintChip(){var cc=jevContest();chip.textContent='';chip.appendChild(cc.url||cc.name?jevChip('공고 내용은 직접 입력한 값입니다 (이 앱이 확인한 것이 아님)','mid'):jevChip('공식 공고 미확인','warn'));}paintChip();
 var inputs=D.contest.fields.map(function(f){var big=f[0]==='criteria'||f[0]==='team'||f[0]==='deliver';var el=big?h('textarea',{rows:'3','aria-label':f[1]}):h('input',{type:'text','aria-label':f[1]});el.value=c[f[0]]||'';el.addEventListener('input',function(){var cur=jevContest();cur[f[0]]=el.value;jevSave(JEV_CK,cur);paintChip();});return h('label',null,[f[1],el]);});
 var list=h('ul',{style:'list-style:none;padding:0;margin:6px 0'},D.contest.checklist.map(function(t,i){var cb=h('input',{type:'checkbox',id:'jev-ck-'+i});cb.checked=!!ck[i];cb.addEventListener('change',function(){var cur=jevLoad(JEV_CL,{});cur[i]=cb.checked;jevSave(JEV_CL,cur);});return h('li',null,h('label',{for:'jev-ck-'+i,class:'small'},[cb,' '+t]));}));
 var seen=h('details',null,[h('summary',null,'검색에서 찾았지만 이번 공모전이 아닌 것 ('+D.contest.seen.length+'건)'),h('ul',null,D.contest.seen.map(function(s){var u=s.url?safeUrl(s.url):(s.src&&D.sources[s.src]?safeUrl(D.sources[s.src].u):null);return h('li',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},s.name):s.name,' · '+s.status,h('div',{class:'small'},s.note)]);}))]);
 return h('div',{class:'card'},[h('h2',null,'공모전 정보 (공고를 보고 직접 입력)'),h('div',null,[chip]),h('p',{class:'small'},D.contest.note),h('p',{class:'small'},'입력한 값은 이 브라우저에만 저장되고, 아래에서 만드는 교육 자료의 머리말에 들어갑니다.'),h('div',{class:'jev-grid'},inputs),h('h3',null,'먼저 확인할 것'),list,seen]);
}
function jevWorkflowCard(){
 var D=JEV_DATA;return h('details',{class:'card'},[h('summary',null,'JEV 공식 워크플로우 4개 한눈에 보기 (공식 평가 사례 '+D.workflows.reduce(function(a,w){return a+w.cases;},0)+'건)'),h('p',{class:'small'},'네 가지 모두 "State(판단 재료) → 질문 → 코드가 정하는 행동" 구조입니다. 일치도는 참조 모델과의 일치도이며 정답률이 아닙니다(제3자 정리 표 기준).')].concat(D.workflows.map(function(w){return h('div',{class:'jev-wf'},[h('b',null,w.name+' ('+w.id+')'),h('div',null,[jevChip('공식 평가 '+w.cases+'건'),jevChip('Jev 일치도 '+w.agree+' (1위 '+w.best+')','mid')]),h('p',null,[h('b',null,'State: '),w.state]),h('p',null,[h('b',null,'질문: '),w.questions]),h('p',null,[h('b',null,'코드가 하는 일: '),w.code]),h('p',{class:'small'},'주의: '+w.note)]);})));
}
/* ---------- 도구 1: 알림 분류 연습기 ---------- */
function jevTriageTool(){
 var S=jevUI.triage||(jevUI.triage={a:{unauthorized:0.9,explained:0.1,evidence:0.8,asset:'critical',approved:false},t:{closeExplained:0.8,closeUnauthorized:0.3,actUnauthorized:0.7,actEvidence:0.7}});
 var out=h('div',{class:'jev-res',role:'status','aria-live':'polite'});
 function paint(){var r=jevTriage(S.a,S.t);out.textContent='';out.appendChild(h('div',null,[h('b',{class:'k'},'코드가 정한 경로'),jevChip(r.route==='act'?'Act (조치)':r.route==='close'?'Close (닫음)':'Queue (큐)',r.route==='act'?'warn':r.route==='close'?'ok':'mid')]));out.appendChild(h('div',null,[h('b',{class:'k'},'이유'),r.why]));out.appendChild(h('div',null,[h('b',{class:'k'},'행동'),r.action]));}
 function slider(key,label){var v=h('span',{class:'small'},String(S.a[key])),i=h('input',{type:'range',min:'0',max:'1',step:'0.05','aria-label':label});i.value=S.a[key];i.addEventListener('input',function(){S.a[key]=Number(i.value);v.textContent=i.value;paint();});return h('label',null,[label+' ',i,' ',v]);}
 var asset=h('select',{'aria-label':'자산 중요도'},[['critical','중요 자산'],['normal','일반 자산']].map(function(o){var op=h('option',{value:o[0]},o[1]);if(S.a.asset===o[0])op.selected=true;return op;}));asset.addEventListener('change',function(){S.a.asset=asset.value;paint();});
 var ap=h('input',{type:'checkbox',id:'jev-appr'});ap.checked=S.a.approved;ap.addEventListener('change',function(){S.a.approved=ap.checked;paint();});
 function th(key,label){var i=h('input',{type:'number',min:'0',max:'1',step:'0.05','aria-label':label});i.value=S.t[key];i.addEventListener('input',function(){var n=Number(i.value);if(isFinite(n)){S.t[key]=n;paint();}});return h('label',null,[label+' ',i]);}
 paint();
 return h('div',{class:'card jev-tool'},[h('h2',null,'연습 도구: 알림 분류기 (Close / Queue / Act)'),h('p',{class:'small'},'아래 세 확률은 모델(Jev 같은)이 준다고 가정한 값입니다. 이 도구는 실제 Jev를 호출하지 않고, 코드가 확률과 자산 중요도로 경로를 정하는 부분만 연습합니다. 슬라이더를 움직여 보세요.'),h('div',{class:'jev-grid'},[slider('unauthorized','승인되지 않은 활동일 확률'),slider('explained','기존 기록으로 설명될 확률'),slider('evidence','부정의 증거가 강할 확률'),h('label',null,['자산 ',asset]),h('label',null,[ap,' 승인자가 격리를 확인함'])]),h('details',null,[h('summary',null,'임계값 바꿔 보기'),h('div',{class:'jev-grid'},[th('closeExplained','Close: 설명 확률 이상'),th('closeUnauthorized','Close: 미승인 확률 미만'),th('actUnauthorized','Act: 미승인 확률 이상'),th('actEvidence','Act: 증거 확률 이상')])]),out]);
}
/* ---------- 도구 2: 단위경제 계산기 ---------- */
function jevEconTool(){
 var S=jevUI.econ||(jevUI.econ={n:10000,tokens:1500,price:0.042,fx:1400,reviewPct:10,minutes:3,wage:15000,fee:3000000});
 var out=h('div',{class:'jev-res',role:'status','aria-live':'polite'});
 function paint(){out.textContent='';var e=jevEconValid(S);if(e.length){e.forEach(function(x){out.appendChild(h('div',{class:'err'},x));});return;}
  var r=jevEcon(S);function row(k,v){return h('tr',null,[h('th',null,k),h('td',null,v)]);}
  var sens=[5,10,20].map(function(p){var x=jevEcon(Object.assign({},S,{reviewPct:p}));return h('tr',null,[h('td',null,p+'%'),h('td',null,jevNum(x.varKrw)+'원'),h('td',null,jevNum(x.grossProfit)+'원'),h('td',null,x.marginPct==null?'계산 불가':jevNum(x.marginPct,1)+'%')]);});
  out.appendChild(h('table',{class:'jev-t'},[row('월 입력 토큰',jevNum(r.tokens)+' 개'),row('모델 호출비',jevNum(r.modelKrw)+'원 (약 '+jevNum(r.modelUsd,2)+'달러)'),row('사람 검토 시간',jevNum(r.reviewHours,1)+' 시간'),row('사람 검토비',jevNum(r.reviewKrw)+'원'),row('월 변동비 합계',jevNum(r.varKrw)+'원'),row('월 매출총이익',jevNum(r.grossProfit)+'원'),row('매출총이익률',r.marginPct==null?'계산 불가':jevNum(r.marginPct,1)+'%'),row('1건당 변동비',jevNum(r.perDecisionKrw,1)+'원'),row('변동비 중 사람 검토 비중',r.reviewShare==null?'계산 불가':jevNum(r.reviewShare,1)+'%')]));
  out.appendChild(h('div',{class:'small'},'검토 비율에 따라 (다른 가정은 그대로)'));out.appendChild(h('table',{class:'jev-t'},[h('thead',null,h('tr',null,['검토 비율','월 변동비','월 매출총이익','이익률'].map(function(t){return h('th',null,t);}))),h('tbody',null,sens)]));
  out.appendChild(h('div',{class:'small'},'제외한 비용: 재시도, 전처리, 저장, 인프라, 개발·영업 인건비, 세금. 이 계산은 사업계획서의 "가정" 칸에 쓸 초안입니다.'));}
 function f(key,label,step){var i=h('input',{type:'number',min:'0',step:step||'1','aria-label':label});i.value=S[key];i.addEventListener('input',function(){var n=i.value===''?NaN:Number(i.value);S[key]=n;paint();});return h('label',null,[label+' ',i]);}
 paint();
 return h('div',{class:'card jev-tool'},[h('h2',null,'연습 도구: 단위경제 계산기 (고객 한 곳의 한 달)'),h('p',{class:'small'},'칸의 숫자는 모두 예시 가정이며 사실이 아닙니다. 토큰 가격 0.042달러(입력 100만 토큰당, 출력 무료)만 Jev 공식 모델 문서의 값이고, 환율·시급·구독료는 직접 바꾸세요.'),h('div',{class:'jev-grid'},[f('n','월 처리 건수'),f('tokens','건당 입력 토큰'),f('price','토큰 가격(달러/100만 입력 토큰)','0.001'),f('fx','환율(원/달러)'),f('reviewPct','사람 검토 비율(%)'),f('minutes','검토 1건 시간(분)','0.5'),f('wage','검토자 시급(원)'),f('fee','월 구독료(원)','10000')]),out]);
}
/* ---------- 도구 3: Jev 요청 JSON 만들기 ---------- */
function jevRequestTool(){
 var S=jevUI.req||(jevUI.req={state:'Our API integration started returning 500 errors on every request about 20 minutes ago, and we cannot process any customer orders until this is fixed.',qs:[{id:'department',type:'choice',instructions:'Which team should handle this',criteria:'billing: Payment or subscription issues\ntechnical: Bugs or integration problems\nsales: Pricing or account questions'},{id:'frustration',type:'score',instructions:'How frustrated the customer appears',criteria:'Calm, just stating facts\nFrustrated but civil\nVery angry, strong language'},{id:'is_urgent',type:'noul',instructions:'The message conveys urgency or time-sensitivity',criteria:''}]});
 var out=h('div'),n1=h('span',{class:'small',role:'status'}),n2=h('span',{class:'small',role:'status'}),box=h('div');
 function paint(){var r=jevBuildRequest(S.state,S.qs);out.textContent='';if(r.errors.length){r.errors.forEach(function(x){out.appendChild(h('div',{class:'err'},'! '+x));});return;}
  out.appendChild(h('div',{class:'small'},'request.json'));out.appendChild(h('pre',{class:'jev-out'},r.json));out.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){glCopy(r.json,n1);}}},'JSON 복사'),n1]));
  out.appendChild(h('div',{class:'small'},'보내기 (키는 환경변수에 두고 코드에 넣지 않음)'));out.appendChild(h('pre',{class:'jev-out'},r.curl));out.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(r.curl,n2);}}},'curl 복사'),n2]));out.appendChild(h('p',{class:'small'},'JSON·curl 복사 버튼은 요청을 보내지 않습니다. 형식은 Jev 공식 퀵스타트의 예시와 같습니다. 아래 "실제로 보내 보기"는 API 키를 저장하면 서버가 대신 보냅니다.'));}
 function rows(){box.textContent='';S.qs.forEach(function(q,idx){
  var id=h('input',{type:'text','aria-label':'질문 '+(idx+1)+' id'});id.value=q.id;id.addEventListener('input',function(){q.id=id.value;paint();});
  var ty=h('select',{'aria-label':'질문 '+(idx+1)+' 유형'},['choice','score','noul'].map(function(t){var o=h('option',{value:t},t);if(q.type===t)o.selected=true;return o;}));ty.addEventListener('change',function(){q.type=ty.value;rows();paint();});
  var ins=h('input',{type:'text','aria-label':'질문 '+(idx+1)+' 문장'});ins.value=q.instructions;ins.addEventListener('input',function(){q.instructions=ins.value;paint();});
  var cr=h('textarea',{rows:'3','aria-label':'질문 '+(idx+1)+' 기준',placeholder:q.type==='choice'?'이름: 설명 (한 줄에 하나)':'낮은 쪽부터 한 줄에 하나'});cr.value=q.criteria||'';cr.addEventListener('input',function(){q.criteria=cr.value;paint();});if(q.type==='noul')cr.style.display='none';
  var del=h('button',{class:'btn alt',type:'button',on:{click:function(){S.qs.splice(idx,1);rows();paint();}}},'삭제');
  box.appendChild(h('div',{class:'jev-wf'},[h('div',{class:'jev-grid'},[h('label',null,['id ',id]),h('label',null,['유형 ',ty]),h('label',null,['질문 문장 ',ins])]),cr,del]));});}
 var st=h('textarea',{rows:'3','aria-label':'State(판단할 내용)'});st.value=S.state;st.addEventListener('input',function(){S.state=st.value;paint();});
 var add=h('button',{class:'btn alt',type:'button',on:{click:function(){if(S.qs.length>=8)return;S.qs.push({id:'q'+(S.qs.length+1),type:'noul',instructions:'',criteria:''});rows();paint();}}},'질문 추가');
 rows();paint();
 return h('div',{class:'card jev-tool'},[h('h2',null,'연습 도구: Jev 요청 JSON 만들기'),h('p',{class:'small'},'State(판단 재료)와 질문(choice 보기 선택, score 점수, noul 예/아니오 확률)을 넣으면 공식 형식의 요청 JSON이 만들어집니다. 기본값은 공식 퀵스타트의 예시입니다.'),h('label',{class:'small'},['State ',st]),box,h('div',{class:'gl-row'},[add]),out]);
}
/* ---------- 모듈 카드 ---------- */
function jevModuleCard(m,idx){
 var D=JEV_DATA,t=jevUI.min||m.min,role=jevUI.role,c=jevContest(),n1=h('span',{class:'small',role:'status'}),n2=h('span',{class:'small',role:'status'}),pv=h('div');
 function showPreview(){pv.textContent='';if(!jevUI.preview[m.id])return;pv.appendChild(h('pre',{class:'jev-out'},jevHandout(m,role,t,c)));}
 var bar=h('div',{class:'jev-bar'},[h('button',{class:'btn',type:'button',on:{click:function(){glCopy(jevHandout(m,role,t,jevContest()),n1);}}},'강의 자료 복사'),h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(jevSlides(m,role),n2);}}},'슬라이드 개요 복사'),h('button',{class:'btn alt',type:'button','aria-expanded':jevUI.preview[m.id]?'true':'false',on:{click:function(){jevUI.preview[m.id]=!jevUI.preview[m.id];jevRefresh();}}},jevUI.preview[m.id]?'미리보기 닫기':'강의 자료 미리보기'),n1,n2]);
 showPreview();
 var cs=jevCodeStatus(m),p=m.practice,code=p.code;
 var parts=[
  h('details',null,[h('summary',null,'핵심 개념'),h('ol',null,m.concepts.map(function(x){return h('li',null,x);}))]),
  h('details',null,[h('summary',null,'JEV 연결'),h('p',null,m.jev),h('ul',null,m.wf.map(function(id){var w=D.workflows.filter(function(x){return x.id===id;})[0];return w?h('li',null,[h('b',null,w.name+': '),w.questions]):null;}))]),
  h('details',null,[h('summary',null,'실습: '+p.title+' ('+p.min+'분)'),h('ol',null,p.steps.map(function(x){return h('li',null,x);})),code?[h('div',{class:'small'},'실행 방법: '+code.run),h('pre',{class:'jev-out'},code.code),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(e){glCopy(code.code,e.target.nextSibling);}}},'코드 복사'),h('span',{class:'small',role:'status'})]),h('p',{class:'small'},'기대 결과: '+code.expect),h('p',{class:'small'},'검증 상태: '+code.verified)]:h('p',{class:'small'},'이 모듈의 실습은 코드가 없습니다. 위 단계를 문서로 작성합니다.')]),
  h('details',null,[h('summary',null,'확인 퀴즈 3문항'),h('ol',null,m.quiz.map(function(q){return h('li',null,[q.q,h('details',null,[h('summary',null,'정답 보기'),h('div',null,q.a),h('div',{class:'small'},q.w)])]);}))]),
  h('details',null,[h('summary',null,'읽을 자료 ('+m.reads.length+'건)'),h('ul',null,m.reads.map(jevSrcLink))]),
  m.gh.length?h('details',null,[h('summary',null,'GitHub ('+m.gh.length+'곳)'),h('ul',null,m.gh.map(function(id){var g=D.github[id],u=safeUrl(g.url);return h('li',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},g.name):g.name,' ',jevChip('별 '+g.stars+' · '+g.lic),h('div',{class:'small'},g.rel+' · 확인일 '+D.checkedOn)]);}))]):null,
  h('details',null,[h('summary',null,'산출물과 역할별 안내'),h('p',null,[h('b',null,'산출물: '),m.deliver]),h('p',null,[h('b',null,'개발자: '),m.role.dev]),h('p',null,[h('b',null,'기획자: '),m.role.plan])])
 ];
 return h('div',{class:'card jev-mod',id:'jev-'+m.id},[h('h3',null,(idx+1)+'. '+m.title),h('div',null,[jevChip(m.min+'분'),jevChip('실습 코드: '+cs,cs==='실행 확인'?'ok':cs==='미검증'?'warn':''),m.wf.length?jevChip('JEV: '+m.wf.map(jevWfName).join(', ')):jevChip('JEV 공통')]),h('p',{class:'small'},m.goal),bar,pv].concat(parts));
}
/* ---------- 트랙 화면 ---------- */
function jevTrackView(track,tool){
 var D=JEV_DATA,T=D.tracks[track],ms=jevTrackModules(track),total=ms.reduce(function(a,m){return a+m.min;},0),root=h('div',{'data-v':'jev-'+track});
 root.appendChild(h('h1',null,'JEV 공모전 준비 · '+T.title));root.appendChild(h('p',{class:'sub'},T.sub));
 root.appendChild(h('div',{class:'jev-track',role:'group','aria-label':'JEV 공모전 준비 메뉴 이동'},[['jevsec','보안 공부','sec'],['jevcase','보안 사례','x1'],['jevonto','온톨로지 그래프','x2'],['jevpack','공모전 자료팩','x3'],['jevbiz','사업계획서 공부','biz'],['jevai','AI 공부','ai']].map(function(x){var props={class:'btn'+(x[2]===track?'':' alt'),type:'button',on:{click:function(){if(x[2]!==track)stGo(x[0]);}}};if(x[2]===track)props['aria-current']='page';return h('button',props,x[1]);})));
 root.appendChild(jevContestCard());
 root.appendChild(jevWorkflowCard());
 if(tool)root.appendChild(tool());
 var rsel=h('select',{'aria-label':'교육 대상'},[['both','개발자·기획자 모두'],['dev','개발자'],['plan','기획자']].map(function(o){var op=h('option',{value:o[0]},o[1]);if(jevUI.role===o[0])op.selected=true;return op;}));rsel.addEventListener('change',function(){jevUI.role=rsel.value;jevRefresh();});
 var tsel=h('select',{'aria-label':'교육 시간'},[[0,'모듈 기본 시간'],[30,'30분'],[60,'60분'],[90,'90분']].map(function(o){var op=h('option',{value:String(o[0])},o[1]);if(jevUI.min===o[0])op.selected=true;return op;}));tsel.addEventListener('change',function(){jevUI.min=Number(tsel.value);jevRefresh();});
 var nAll=h('span',{class:'small',role:'status'});
 root.appendChild(h('div',{class:'card'},[h('h2',null,'교육 자료 만들기'),h('p',{class:'small'},'대상과 시간을 고른 뒤 모듈마다 강의 자료(마크다운)와 슬라이드 개요를 복사하세요. 기획자용은 코드 대신 기대 결과와 예측 질문이 들어갑니다. 총 '+ms.length+'개 모듈, 기본 '+total+'분입니다.'),h('div',{class:'jev-bar'},[h('label',{class:'small'},['대상 ',rsel]),h('label',{class:'small'},['시간 ',tsel]),h('button',{class:'btn',type:'button',on:{click:function(){glCopy(jevTrackDoc(track,jevUI.role,jevContest()),nAll);}}},'트랙 전체 커리큘럼 복사'),nAll])]));
 ms.forEach(function(m,i){root.appendChild(jevModuleCard(m,i));});
 var src=h('div',{class:'card'},[h('h2',null,'이 메뉴가 쓴 출처 전체'),h('p',{class:'small'},'"열람 확인"은 원문을 읽은 것, "검색 발췌 확인"은 검색 결과의 발췌만 본 것입니다. 후자는 사용하기 전에 원문을 직접 여세요.'),h('ul',null,Object.keys(D.sources).map(function(k){return jevSrcLink(k);}))]);root.appendChild(src);
 return root;
}
function vJevSec(){return jevTrackView('sec',jevTriageTool);}
function vJevBiz(){return jevTrackView('biz',jevEconTool);}
function vJevAi(){return jevTrackView('ai',jevRequestTool);}
