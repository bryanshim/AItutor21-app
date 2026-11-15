/* JEV 공모전 준비 교육: 순수 계산 로직. 화면(jev-ui.js)과 시험(test-jev.mjs)이 함께 쓴다.
 * JEV_DATA(jev-data.json)가 먼저 정의되어 있어야 한다. */
function jevRoleLabel(r){return r==='dev'?'개발자':r==='plan'?'기획자':'개발자·기획자';}
function jevWfName(id){var w=(JEV_DATA.workflows||[]).filter(function(x){return x.id===id;})[0];return w?w.name:id;}
function jevModule(id){return JEV_DATA.modules.filter(function(m){return m.id===id;})[0]||null;}
function jevTrackModules(track){return JEV_DATA.modules.filter(function(m){return m.track===track;});}
/* 전체 시간을 도입 10%, 개념 30%, 실습 40%, 퀴즈 10%, 정리 10%로 나눈다. 합계는 항상 total과 같다. */
function jevSplit(total){
 total=Math.max(20,Math.round(total/5)*5);var a=Math.round(total*0.1),b=Math.round(total*0.3),d=Math.round(total*0.1),e=Math.round(total*0.1),c=total-a-b-d-e;
 return {total:total,intro:a,concepts:b,practice:c,quiz:d,wrap:e};
}
function jevReadLine(id){var s=JEV_DATA.sources[id];return s?'- '+s.t+' ['+s.st+'] '+s.u+(s.n?' ('+s.n+')':''):'- '+id;}
function jevGhLine(id){var g=JEV_DATA.github[id];return g?'- '+g.name+' | '+g.rel+' | '+g.url+' | 별 '+g.stars+'개, 라이선스 '+g.lic+', 확인일 '+JEV_DATA.checkedOn:'- '+id;}
function jevContestLine(c){return c&&c.name?'대상 공모전: '+c.name+(c.url?' ('+c.url+')':' (공고 URL 미입력)'):'대상 공모전: 공식 공고 미확인 (마감, 팀 자격, 심사 기준은 확인하지 않음)';}
function jevCodeStatus(m){var c=m.practice&&m.practice.code;return !c?'코드 없음':/^Node로 실행/.test(c.verified)?'실행 확인':/^미검증/.test(c.verified)?'미검증':'확인 상태 확인 필요';}
/* 강의 자료(마크다운). role: dev | plan | both */
function jevHandout(m,role,min,contest){
 var D=JEV_DATA,t=jevSplit(min||m.min),L=[],p=m.practice;
 L.push('# '+m.title);
 L.push('트랙: '+D.tracks[m.track].title+' | 대상: '+jevRoleLabel(role)+' | 시간: '+t.total+'분');
 L.push(jevContestLine(contest));
 L.push('JEV 연결: '+(m.wf.length?m.wf.map(jevWfName).join(', '):'공통'));
 L.push('');L.push('## 학습 목표');L.push(m.goal);L.push('');
 L.push('## 시간표 ('+t.total+'분)');
 var at=0;[['도입: 왜 이 주제가 공모전에 필요한가',t.intro],['핵심 설명',t.concepts],['실습: '+p.title,t.practice],['확인 퀴즈',t.quiz],['정리와 산출물 확인',t.wrap]].forEach(function(r){L.push('- '+at+'~'+(at+r[1])+'분 '+r[0]);at+=r[1];});
 L.push('');L.push('## 핵심 설명');m.concepts.forEach(function(c,i){L.push((i+1)+'. '+c);});
 L.push('');L.push('## JEV 연결');L.push(m.jev);
 (m.wf||[]).forEach(function(id){var w=D.workflows.filter(function(x){return x.id===id;})[0];if(w){L.push('');L.push('### '+w.name+' ('+w.id+', 공식 평가 '+w.cases+'건)');L.push('- 입력(State): '+w.state);L.push('- 질문: '+w.questions);L.push('- 코드가 하는 일: '+w.code);L.push('- 주의: '+w.note);}});
 L.push('');L.push('## 실습 ('+t.practice+'분): '+p.title);p.steps.forEach(function(s,i){L.push((i+1)+'. '+s);});
 if(p.code){if(role==='plan'){L.push('');L.push('코드는 개발자가 실행해 결과를 보여 줍니다. 기획자는 아래 기대 결과를 읽고, 숫자를 바꿨을 때 결과가 어떻게 달라질지 예측해 봅니다.');L.push('기대 결과: '+p.code.expect);}else{L.push('');L.push('실행 방법: '+p.code.run);L.push('```'+(p.code.lang==='shell'?'sh':p.code.lang));L.push(p.code.code);L.push('```');L.push('기대 결과: '+p.code.expect);L.push('검증 상태: '+p.code.verified);}}
 L.push('');L.push('## 확인 퀴즈');m.quiz.forEach(function(q,i){L.push('Q'+(i+1)+'. '+q.q);});
 L.push('');L.push('## 정답과 해설');m.quiz.forEach(function(q,i){L.push('A'+(i+1)+'. '+q.a+' ('+q.w+')');});
 L.push('');L.push('## 읽을 자료');m.reads.forEach(function(id){L.push(jevReadLine(id));});
 if(m.gh.length){L.push('');L.push('## GitHub');m.gh.forEach(function(id){L.push(jevGhLine(id));});}
 L.push('');L.push('## 산출물');L.push(m.deliver);
 L.push('');L.push('## 역할별 안내');if(role!=='plan')L.push('- 개발자: '+m.role.dev);if(role!=='dev')L.push('- 기획자: '+m.role.plan);
 L.push('');L.push('## 이 자료의 한계');L.push('- '+D.contest.note);L.push('- 출처 상태가 "검색 발췌 확인"인 자료는 원문 전체를 읽지 않았다. 사용하기 전에 원문을 직접 연다.');L.push('- 수치는 출처마다 근거 수준이 다르다(공식 문서, 제3자 정리, 회사 주장). 표기된 수준을 지킨다.');L.push('- '+D.spelling);
 return L.join('\n');
}
/* 슬라이드 개요 */
function jevSlides(m,role){
 var D=JEV_DATA,L=[],p=m.practice,n=0;
 var s=function(title,bul,note){n++;L.push('### 슬라이드 '+n+': '+title);bul.forEach(function(b){L.push('- '+b);});if(note)L.push('발표자 노트: '+note);L.push('');};
 L.push('# '+m.title+' 슬라이드 개요 ('+jevRoleLabel(role)+')');L.push('');
 s('제목',[m.title,D.tracks[m.track].title+' | '+jevRoleLabel(role)],'이 교육이 공모전 준비의 어느 단계인지 한 문장으로 말한다.');
 s('왜 필요한가',[m.goal],'공고의 심사 기준과 연결해서 말한다. 공고를 아직 확인하지 않았다면 그 사실을 먼저 말한다.');
 s('JEV와의 연결',[m.jev].concat(m.wf.map(function(id){return jevWfName(id);})),'네 워크플로우 모두 "State, 질문, 코드, 행동" 구조라는 점을 짚는다.');
 s('핵심 개념 1',m.concepts.slice(0,2),'각 항목의 출처 상태를 함께 말한다.');
 if(m.concepts.length>2)s('핵심 개념 2',m.concepts.slice(2),'권고 표시가 붙은 항목은 근거가 아니라 의견이라고 말한다.');
 s('실습 시연: '+p.title,p.steps.concat(p.code?['기대 결과: '+p.code.expect]:[]),p.code&&role!=='plan'?'코드를 실제로 실행해 보여 준다. 검증 상태: '+p.code.verified:'결과표를 보여 주고 숫자를 바꿨을 때를 청중에게 예측시킨다.');
 s('확인 퀴즈',m.quiz.map(function(q,i){return 'Q'+(i+1)+'. '+q.q;}),'정답은 다음 장에서 공개한다.');
 s('정답, 산출물, 다음 단계',m.quiz.map(function(q,i){return 'A'+(i+1)+'. '+q.a;}).concat(['산출물: '+m.deliver]),'다음 모듈로 이어지는 질문 하나를 남긴다.');
 return L.join('\n');
}
function jevTrackDoc(track,role,contest){
 var D=JEV_DATA,ms=jevTrackModules(track),L=['# '+D.tracks[track].title+' 커리큘럼 ('+jevRoleLabel(role)+')',D.tracks[track].sub,jevContestLine(contest),'','## 모듈 목록'];
 var total=0;ms.forEach(function(m,i){total+=m.min;L.push((i+1)+'. '+m.title+' ('+m.min+'분) | 산출물: '+m.deliver);});L.push('총 '+total+'분');L.push('');
 ms.forEach(function(m){L.push('---');L.push(jevHandout(m,role,m.min,contest));L.push('');});
 return L.join('\n');
}
/* 단위경제: 한 고객의 한 달. 모델 호출비와 사람 검토비만 계산한다(재시도, 전처리, 인건비, 인프라, 세금은 제외). */
function jevEcon(i){
 var tokens=i.n*i.tokens,modelUsd=tokens/1e6*i.price,modelKrw=modelUsd*i.fx,reviewHours=i.n*(i.reviewPct/100)*(i.minutes/60),reviewKrw=reviewHours*i.wage,varKrw=modelKrw+reviewKrw,gp=i.fee-varKrw;
 return {tokens:tokens,modelUsd:modelUsd,modelKrw:modelKrw,reviewHours:reviewHours,reviewKrw:reviewKrw,varKrw:varKrw,grossProfit:gp,marginPct:i.fee>0?gp/i.fee*100:null,perDecisionKrw:i.n>0?varKrw/i.n:null,reviewShare:varKrw>0?reviewKrw/varKrw*100:null};
}
function jevEconValid(i){
 var e=[];[['n','월 처리 건수'],['tokens','건당 입력 토큰'],['price','토큰 가격(달러/100만)'],['fx','환율'],['reviewPct','사람 검토 비율(%)'],['minutes','검토 1건 시간(분)'],['wage','검토자 시급(원)'],['fee','월 구독료(원)']].forEach(function(f){var v=i[f[0]];if(typeof v!=='number'||!isFinite(v)||v<0)e.push(f[1]+'은 0 이상의 숫자여야 합니다');});
 if(typeof i.reviewPct==='number'&&i.reviewPct>100)e.push('사람 검토 비율은 100%를 넘을 수 없습니다');return e;
}
/* Jev 요청 JSON (공식 퀵스타트 형식). 키는 절대 넣지 않는다. */
function jevBuildRequest(state,qs){
 var errors=[],questions={},seen={};
 if(!String(state||'').trim())errors.push('State(판단할 내용)를 입력하세요');
 if(!qs||!qs.length)errors.push('질문을 하나 이상 추가하세요');
 (qs||[]).forEach(function(q,idx){
  var n='질문 '+(idx+1),id=String(q.id||'').trim();
  if(!/^[a-z][a-z0-9_]{0,39}$/.test(id)){errors.push(n+': id는 영문 소문자로 시작하는 영문 소문자·숫자·밑줄(40자 이내)');return;}
  if(seen[id]){errors.push(n+': id가 중복됩니다('+id+')');return;}seen[id]=1;
  if(!String(q.instructions||'').trim()){errors.push(n+': 질문 문장(instructions)이 비었습니다');return;}
  var lines=String(q.criteria||'').split('\n').map(function(x){return x.trim();}).filter(Boolean);
  if(q.type==='noul'){questions[id]={type:'noul',instructions:String(q.instructions).trim()};}
  else if(q.type==='score'){if(lines.length<2){errors.push(n+': 점수 기준(criteria)을 2줄 이상 쓰세요');return;}questions[id]={type:'score',instructions:String(q.instructions).trim(),criteria:lines};}
  else if(q.type==='choice'){var map={},bad=false;lines.forEach(function(l){var k=l.indexOf(':');if(k<1){bad=true;return;}var key=l.slice(0,k).trim(),val=l.slice(k+1).trim();if(!/^[A-Za-z0-9_]+$/.test(key)||!val)bad=true;else map[key]=val;});
   if(bad||Object.keys(map).length<2){errors.push(n+': 보기는 "이름: 설명" 형식으로 2줄 이상 쓰세요');return;}questions[id]={type:'choice',instructions:String(q.instructions).trim(),criteria:map};}
  else errors.push(n+': 유형은 choice, score, noul 중 하나');
 });
 var obj={state:String(state||'').trim(),model:'jev-latest',questions:questions},json=JSON.stringify(obj,null,2);
 var curl='curl --fail-with-body --silent --show-error https://api.typesafe.ai/v1/systemone \\\n  -H "Authorization: Bearer $TYPESAFE_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  --data-binary @request.json';
 return {errors:errors,obj:obj,json:json,curl:curl};
}
/* 알림 분류 연습: 확률은 모델이 준다고 가정하고, 행동은 코드가 정한다. */
function jevTriage(a,t){
 var route=a.explained>=t.closeExplained&&a.unauthorized<t.closeUnauthorized?'close':(a.unauthorized>=t.actUnauthorized&&a.evidence>=t.actEvidence&&a.asset==='critical')?'act':'queue';
 var why=route==='close'?'기존 기록으로 설명되고(설명 '+a.explained+' >= '+t.closeExplained+') 승인되지 않았을 가능성이 낮다('+a.unauthorized+' < '+t.closeUnauthorized+')':route==='act'?'승인되지 않았을 가능성('+a.unauthorized+' >= '+t.actUnauthorized+')과 증거('+a.evidence+' >= '+t.actEvidence+')가 모두 강하고 자산이 중요하다':'닫을 만큼 설명되지 않고, 바로 조치할 만큼 강하지도 않다';
 var action=route==='act'?(a.approved?'승인자가 확인했으므로 격리 실행':'격리는 사람 승인 전에는 실행하지 않는다'):route==='close'?'알림을 닫고 판단 확률을 로그에 남긴다':'분석가 큐에 넣는다';
 return {route:route,why:why,action:action};
}

/* ---------- Jev 답을 사람이 정한 규칙으로 바꾸는 층: 임계값 + 사람 검토 + 폴백. 모델 확률은 틀릴 수 있으므로 위험한 행동은 항상 사람 승인 ---------- */
var JEV_TH={minConf:0.7,noul:0.8,low:0.5};
function jevSensitive(text){
 var t=String(text||''),out=[];
 function add(kind,re,mask){var m=t.match(re);if(m)out.push({kind:kind,n:m.length,sample:mask?mask(m[0]):m[0].slice(0,12)+'…'});}
 add('IP 주소',/\b(?!127\.|0\.|10\.0\.0\.0)(?:\d{1,3}\.){3}\d{1,3}\b/g,function(s){return s.split('.').slice(0,2).join('.')+'.x.x';});
 add('이메일',/[\w.+-]+@[\w-]+\.[\w.-]+/g,function(s){return s.slice(0,2)+'***@'+s.split('@')[1];});
 add('키·토큰으로 보이는 긴 문자열',/\b(?=[A-Za-z0-9_\-]{32,}\b)(?=[A-Za-z0-9_\-]*\d)(?=[A-Za-z0-9_\-]*[A-Za-z])[A-Za-z0-9_\-]{32,}\b/g,function(s){return s.slice(0,4)+'…';});
 add('비밀번호·키 항목',/(password|passwd|secret|api[_-]?key|token|bearer)\s*[:=]\s*\S+/gi,function(s){return s.split(/[:=]/)[0]+'=***';});
 add('내부 주소',/\b[\w-]+\.(internal|corp|local|intra|lan)\b/gi,function(s){return '*.'+s.split('.').pop();});
 add('개인키 머리글',/-----BEGIN [A-Z ]*PRIVATE KEY-----/g,function(){return 'PRIVATE KEY';});
 return out;
}
function jevDecide(kind,ans,th){
 th=Object.assign({},JEV_TH,th||{});ans=ans||{};
 var need=kind==='alert'?['verdict','severity','deep']:kind==='vuln'?['category','severity','exploitable']:['mismatch'];
 for(var i=0;i<need.length;i++){if(!ans[need[i]])return {route:'fallback',human:true,why:'답이 빠졌거나 형식이 맞지 않아 사람 검토로 보냅니다(폴백)',action:'분석가 큐에 넣고 자동 조치는 하지 않는다'};}
 var conf=function(a){return a&&a.confidence!=null?a.confidence:1;},sev=function(a){return a&&typeof a.score==='number'?a.score:null;},nl=function(a){return a&&typeof a.noul==='number'?a.noul:null;};
 if(kind==='alert'){
  var v=ans.verdict,s=sev(ans.severity),d=nl(ans.deep);
  if(v.type!=='choice'||s==null||d==null)return {route:'fallback',human:true,why:'답 유형이 맞지 않아 사람 검토(폴백)',action:'분석가 큐'};
  if(conf(v)<th.minConf)return {route:'queue',human:true,why:'분류 확신 '+Math.round(conf(v)*100)+'%가 기준 '+Math.round(th.minConf*100)+'%보다 낮아 사람이 봅니다',action:'분석가 큐'};
  if(v.choice==='malicious')return {route:'human_approval',human:true,why:'악성 판정은 확률이므로 오탐 가능성이 있습니다. 격리·차단은 사람이 승인하기 전에는 실행하지 않습니다',action:'승인 요청을 만들고 대기'};
  if(v.choice==='benign'&&s<1&&d<th.low)return {route:'close_logged',human:false,why:'정상으로 분류, 심각도 낮음, 심층 분석 가치 낮음. 닫되 확률을 기록하고 일부는 표본 검수합니다',action:'알림을 닫고 Jev 답을 로그에 남김(표본 검수 대상)'};
  return {route:'queue',human:true,why:'의심 분류이거나 심층 분석 가치가 있어 사람이 봅니다',action:'분석가 큐(심각도 '+s.toFixed(1)+' 순서)'};
 }
 if(kind==='vuln'){
  var c=ans.category,sv=sev(ans.severity),ex=nl(ans.exploitable);
  if(c.type!=='choice'||sv==null||ex==null)return {route:'fallback',human:true,why:'답 유형이 맞지 않아 사람 검토(폴백)',action:'분석가 큐'};
  if(conf(c)<th.minConf)return {route:'queue',human:true,why:'범주 확신 '+Math.round(conf(c)*100)+'%가 기준보다 낮아 사람이 범주를 정합니다',action:'분석가 큐'};
  if(sv>=2||ex>=th.noul)return {route:'human_approval',human:true,why:'심각도 '+sv.toFixed(1)+' 또는 악용 가능성 '+Math.round(ex*100)+'%가 높아 재현·보고 전에 사람이 검토합니다',action:'우선 검토 큐 맨 앞'};
  return {route:'queue',human:true,why:'범주 '+c.choice+', 심각도 '+sv.toFixed(1)+'. 우선순위만 정하고 사람이 확인합니다',action:'심각도 순 큐'};
 }
 var m=nl(ans.mismatch);if(m==null)return {route:'fallback',human:true,why:'답 형식 오류, 추가 인증으로 보냅니다(폴백)',action:'추가 인증 요구'};
 if(m>=th.noul)return {route:'step_up',human:true,why:'요청이 사용자의 말과 다를 확률 '+Math.round(m*100)+'%. 추가 인증을 요구합니다',action:'추가 인증 후에만 실행'};
 if(m>=th.low)return {route:'queue',human:true,why:'불일치 확률 '+Math.round(m*100)+'%로 애매합니다. 사람이 확인합니다',action:'사람 확인 후 실행'};
 return {route:'allow_logged',human:false,why:'불일치 확률 '+Math.round(m*100)+'%로 낮습니다. 허용하되 기록합니다. 고위험 작업은 이 판정과 관계없이 항상 사람 승인입니다',action:'허용하고 로그에 남김'};
}
