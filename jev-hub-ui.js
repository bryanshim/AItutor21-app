/* "Jev AI" 메뉴: Jev 기능의 입구. 연결 상태, 바로 실행해 보기, Jev가 쓰이는 화면 목록을 한곳에 모은다.
 * 실제 호출은 jev-live-ui.js의 서버 중계(/api/jev/ask)를 그대로 쓴다. 공개 공유본에는 서버가 없어 실행과 키 입력이 숨겨진다. */
function jhGo(id){var b=document.querySelector('[data-t="'+id+'"]');if(b)b.click();}
function jhSample(){
 return {state:'가상 예시: 사내 시스템에서 오전 3시에 처음 보는 국가의 IP로 로그인이 한 번 성공했고, 이후 다른 행동은 없었다.',
  questions:{verdict:{type:'choice',instructions:'Classify this security alert.',criteria:{benign:'Normal activity',suspicious:'Suspicious activity that needs a look',malicious:'Clearly malicious'}},
   deep:{type:'noul',instructions:'Is this worth a human analyst spending time on a deeper investigation?'}}};
}
function vJevHub(){
 var root=h('div',{'data-v':'jevhub'});
 root.appendChild(h('h1',null,'Jev AI'));
 root.appendChild(h('p',{class:'sub'},'Jev는 글을 쓰는 AI가 아니라 "이게 맞나, 어느 쪽인가, 얼마나 심한가"를 확률로 답하는 판정 모델입니다. 이 앱에서는 아래 네 곳에서 쓰입니다.'));
 var pubMode=typeof jvPub==='function'&&jvPub();
 var uses=h('div',{class:'card'},[h('h2',null,'Jev가 들어간 곳'),h('div',{class:'tablewrap'},h('table',null,[
  h('tr',null,['메뉴','하는 일','바로 가기'].map(function(x){return h('th',null,x);})),
  h('tr',null,[h('td',null,'보안 공부'),h('td',null,'알림 분류, 취약점 심각도, 의도 불일치 게이트를 판정하고 사람이 정한 임계값으로 경로(사람 승인, 큐, 폴백)에 연결'),h('td',null,h('button',{class:'btn alt',type:'button',on:{click:function(){jhGo('jevsec');}}},'열기'))]),
  h('tr',null,[h('td',null,'AI 공부'),h('td',null,'Jev 요청 JSON을 만들어 검사하고 "Jev로 실행"으로 실제 호출'),h('td',null,h('button',{class:'btn alt',type:'button',on:{click:function(){jhGo('jevai');}}},'열기'))]),
  h('tr',null,[h('td',null,'온톨로지 그래프'),h('td',null,'내 그래프를 Jev 질문 JSON으로 내보내 실행'),h('td',null,h('button',{class:'btn alt',type:'button',on:{click:function(){jhGo('jevonto');}}},'열기'))]),
  h('tr',null,[h('td',null,'3. 스레드 글 자동화'),h('td',null,'글을 만든 뒤 "Jev 판정(선택)"으로 AI 흔적, 출처 없는 단정, 웃음, 첫 줄 훅을 확률로 확인(글을 막지는 않음)'),h('td',null,h('button',{class:'btn alt',type:'button',on:{click:function(){jhGo('writing');}}},'열기'))])
 ]))]);
 root.appendChild(uses);
 if(pubMode){
  root.appendChild(h('div',{class:'card'},[h('h2',null,'공유본에서는 실행되지 않습니다'),h('p',null,'이 화면은 서버가 없는 읽기 전용 스냅샷이라 키 저장과 Jev 실행 버튼이 숨겨집니다. 로컬 앱(127.0.0.1:18767)에서 쓰세요.')]));
  return root;
 }
 root.appendChild(typeof jvConnCard==='function'?jvConnCard():h('div',{class:'card'},'Jev 연결 카드를 불러오지 못했습니다.'));
 var run=h('div',{class:'card'},[h('h2',null,'바로 실행해 보기'),h('p',{class:'small'},'아래 가상 예시(오전 3시 낯선 국가 로그인)를 Jev에 보내 Choice와 Noul 답을 받아 봅니다. 가상 예시이며 실제 이벤트나 개인정보가 아닙니다. 누르면 요청 내용이 외부 서비스(TypeSafe 또는 OpenRouter 경유)로 전송되고 입력 토큰만큼 소액이 청구됩니다. 실제로 1회 보냈을 때 입력은 396토큰이었고 단가로 계산하면 약 0.00002달러입니다.')]);
 if(typeof jvRunUI==='function')run.appendChild(jvRunUI(jhSample,{verdict:'분류(정상/의심/악성)',deep:'심층 분석 가치가 있을 확률'},'결과는 확률이며 틀릴 수 있습니다. 이 화면은 어떤 조치도 실행하지 않습니다.'));
 root.appendChild(run);
 root.appendChild(h('div',{class:'card'},[h('h2',null,'키와 비용'),h('ul',{class:'pl-sig'},[
  h('li',null,'키는 TypeSafe 콘솔(console.typesafe.ai/keys) 또는 OpenRouter 키(sk-or-로 시작)를 쓸 수 있습니다. OpenRouter 키는 TypeSafe 계정 없이 쓰이고 OpenRouter 계정에 청구됩니다.'),
  h('li',null,'공식 문서 기준 입력 100만 토큰당 0.042달러, 출력 무료입니다(변동 가능, 수수료 유무는 확인하지 못했습니다).'),
  h('li',null,'키는 서버에만 저장되고 화면에 다시 나오지 않습니다. 앱에서 저장한 키가 환경변수(OPENROUTER_API_KEY, TYPESAFE_API_KEY)의 키보다 우선합니다. 환경변수의 옛 키는 그대로 두어도 됩니다.'),
  h('li',null,'Jev는 확률 판정기라 틀릴 수 있고, 글이나 페이로드를 만들지 못합니다. 악성·고위험 판정은 항상 사람 승인으로 보냅니다.')])]));
 return root;
}
