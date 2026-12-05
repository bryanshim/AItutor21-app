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

/* ---------- Jev 컨텍스트그래프: 누가 언제 무슨 근거로 판단했나 ----------
 * 이 브라우저에서 보낸 Jev 호출을 기록해 "요청 → 질문 → Jev 답 → 코드 규칙 경로 → 사람 판단" 그래프로 그린다.
 * 기록은 이 브라우저의 localStorage(jev.ctx.v1)에만 30건까지 둔다. 요청 본문(글, 이벤트 설명)은 저장하지 않고 글자 수만 남긴다. */
var JX_KEY='jev.ctx.v1',JX_MAX=30,jxCtx={sel:null,node:null,last:null,subs:[]};
var JX_WHO={user:['사용자','#dcfce7','#15803d'],app:['앱 규칙(사람이 쓴 기준)','#dbeafe','#1d4ed8'],jev:['Jev 모델(확률 추정)','#ffedd5','#c2410c'],code:['코드 규칙(임계값)','#ede9fe','#6d28d9'],human:['사람(최종 판단)','#fef3c7','#b45309'],none:['기록 없음·미확인','#f8fafc','#94a3b8']};
var JX_ROUTE_TXT={human_approval:'사람 승인 필요',queue:'사람 검토 큐',fallback:'폴백: 사람 검토',close_logged:'닫고 기록',step_up:'추가 인증 요구',allow_logged:'허용하고 기록'};
function jxLoad(){var v=jevLoad(JX_KEY,[]);return Array.isArray(v)?v:[];}
function jxSave(a){jevSave(JX_KEY,a.slice(0,JX_MAX));}
function jxNotify(){jxCtx.subs=jxCtx.subs.filter(function(f){return f.el&&document.body.contains(f.el);});jxCtx.subs.forEach(function(f){f.fn();});}
function jxScreen(){try{var t=typeof tab!=='undefined'?tab:'';var hit=(typeof TABS!=='undefined'?TABS:[]).filter(function(x){return x[0]===t;})[0];return hit?hit[1]:(t||'알 수 없음');}catch(e){return '알 수 없음';}}
function jxAnsText(a){if(!a)return '답 없음';if(a.type==='noul')return '예 '+jvPct(a.noul);if(a.type==='score')return '점수 '+(a.score!=null?Number(a.score).toFixed(2):'-')+' · 확신 '+jvPct(a.confidence);if(a.type==='choice')return a.choice+' · 확신 '+jvPct(a.confidence);return '형식 확인 필요';}
/* jvAsk를 감싸 호출마다 기록을 남긴다(요청 본문은 저장하지 않음) */
(function(){if(typeof jvAsk!=='function')return;var _a=jvAsk;jvAsk=function(req){var at=new Date().toISOString(),qs=req&&req.questions||{};
 var rec={id:'jx'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:at,screen:jxScreen(),chars:String(req&&req.state||'').length,
  qs:Object.keys(qs).map(function(k){return {id:k,type:qs[k].type,ins:String(qs[k].instructions||'').slice(0,160)};}),ok:false,answers:{},model:null,tokens:null,error:null,route:null};
 jxCtx.last={rec:rec,t:Date.now()};
 return _a.apply(this,arguments).then(function(r){rec.ok=r.status===200;if(rec.ok){rec.answers=r.body.answers||{};rec.model=r.body.model||null;rec.tokens=r.body.usage?r.body.usage.input_tokens:null;}else rec.error=String((r.body&&r.body.error)||('HTTP '+r.status)).slice(0,160);
  var a=jxLoad();a.unshift(rec);jxSave(a);jxCtx.sel=rec.id;jxCtx.node=null;setTimeout(jxNotify,0);return r;},function(e){rec.error=String(e&&e.message||e).slice(0,160);var a=jxLoad();a.unshift(rec);jxSave(a);jxCtx.sel=rec.id;setTimeout(jxNotify,0);throw e;});};})();
/* 보안 판정 실습의 코드 규칙 경로를 같은 기록에 붙인다 */
(function(){if(typeof jevDecide!=='function')return;var _d=jevDecide;jevDecide=function(kind,ans,th){var d=_d.apply(this,arguments);var L=jxCtx.last;
 if(L&&Date.now()-L.t<15000){var t=Object.assign({},typeof JEV_TH!=='undefined'?JEV_TH:{},th||{});var a=jxLoad(),hit=a.filter(function(x){return x.id===L.rec.id;})[0];
  var route={kind:kind,route:d.route,why:d.why,action:d.action,human:!!d.human,minConf:t.minConf,noul:t.noul};if(hit){hit.route=route;jxSave(a);setTimeout(jxNotify,0);}else L.rec.route=route;}
 return d;};})();
/* 기록 하나를 그래프로: 노드 [id, 제목, 누가(JX_WHO 키), 언제, 근거, 출처 수준] */
function jxGraph(rec){
 var N=[],E=[],when=rec.at?rec.at.replace('T',' ').slice(0,16)+' UTC':'시점 없음';
 N.push(['req','요청: '+rec.screen,'user',when,'사용자가 "'+(rec.route?'Jev로 판정':'Jev로 실행')+'" 버튼을 눌러 보냄. 입력 '+rec.chars+'자(본문은 기록하지 않음)','사용자 행동']);
 rec.qs.forEach(function(q,i){var qid='q'+i,a=rec.answers&&rec.answers[q.id];
  N.push([qid,'질문: '+q.id+' ('+q.type+')','app','화면을 만들 때 정함','판정 기준: '+(q.ins||'(지시문 없음)'),'앱 설계(사람이 쓴 기준)']);E.push(['req',qid,'묻는다']);
  if(rec.ok){N.push(['a'+i,'답: '+jxAnsText(a),a?'jev':'none',when,a?'Jev가 보정된 확률로 답함. 사실 확인이 아님':'이 질문의 답이 응답에 없었음',a?'모델 추정('+(rec.model||'모델 이름 없음')+')':'미확인']);E.push([qid,'a'+i,'답한다']);}});
 var tail=rec.ok?rec.qs.map(function(q,i){return 'a'+i;}):rec.qs.map(function(q,i){return 'q'+i;});
 if(!rec.ok&&!rec.example){N.push(['err','호출 실패','none',when,rec.error||'원인 미상','서버 응답']);tail.forEach(function(t){E.push([t,'err','실패']);});tail=['err'];}
 if(rec.example){N.push(['ex','답: 아직 호출 전','none','-','예시라 Jev의 답이 없습니다. "바로 실행해 보기"를 누르면 실제 기록으로 바뀝니다.','미확인']);tail.forEach(function(t){E.push([t,'ex','답한다']);});tail=['ex'];}
 if(rec.route){var r=rec.route;N.push(['route','경로: '+(JX_ROUTE_TXT[r.route]||r.route),'code',when,r.why+' → '+r.action,'코드 규칙(최소 확신 '+Math.round((r.minConf||0)*100)+'%, 높음 기준 '+Math.round((r.noul||0)*100)+'%)']);tail.forEach(function(t){E.push([t,'route','기준과 비교']);});tail=['route'];}
 N.push(['human',rec.route&&!rec.route.human?'사람: 표본 검수(사후)':'사람: 최종 판단','human','기록 없음','Jev의 답과 코드 경로는 참고값입니다. 조치(차단, 게시, 승인)는 사람이 정합니다. 이 앱은 어떤 조치도 실행하지 않습니다.','사람 결정(앱에 기록되지 않음)']);
 tail.forEach(function(t){E.push([t,'human',rec.route?'넘긴다':'참고로 넘긴다']);});
 return {nodes:N,edges:E};
}
function jxLayout(g){
 var col={},cols=[];g.nodes.forEach(function(n){var c=n[0]==='req'?0:n[0].charAt(0)==='q'?1:(n[0].charAt(0)==='a'||n[0]==='err'||n[0]==='ex')?2:n[0]==='route'?3:4;col[n[0]]=c;(cols[c]=cols[c]||[]).push(n[0]);});
 var used=cols.map(function(x,i){return x?i:-1;}).filter(function(i){return i>=0;}),W=180,H=58,GX=56,GY=18,maxR=Math.max.apply(null,used.map(function(i){return cols[i].length;})),height=Math.max(1,maxR)*(H+GY)+GY+10,pos={};
 used.forEach(function(ci,k){var list=cols[ci],top=(height-list.length*(H+GY)+GY)/2;list.forEach(function(id,j){pos[id]={x:16+k*(W+GX),y:top+j*(H+GY),w:W,h:H};});});
 return {pos:pos,width:32+used.length*(W+GX)-GX,height:height};
}
function jxSvg(g,onSel){
 var lay=jxLayout(g),svg=jcS('svg',{viewBox:'0 0 '+lay.width+' '+lay.height,role:'group','aria-label':'Jev 컨텍스트그래프',style:'width:100%;height:auto;min-width:'+Math.min(lay.width,900)+'px;display:block'});
 svg.appendChild(jcS('defs',{},[jcS('marker',{id:'jx-ar',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto-start-reverse'},[jcS('path',{d:'M0 0L10 5L0 10z',fill:'#475569'})])]));
 g.edges.forEach(function(e){var a=lay.pos[e[0]],b=lay.pos[e[1]];if(!a||!b)return;var x1=a.x+a.w,y1=a.y+a.h/2,x2=b.x-2,y2=b.y+b.h/2,hot=!jxCtx.node||e[0]===jxCtx.node||e[1]===jxCtx.node;
  svg.appendChild(jcS('path',{d:'M'+x1+' '+y1+' C'+(x1+28)+' '+y1+' '+(x2-28)+' '+y2+' '+x2+' '+y2,fill:'none',stroke:'#475569','stroke-width':hot?'1.6':'1',opacity:hot?'1':'0.25','stroke-dasharray':e[1]==='human'?'5 4':'','marker-end':'url(#jx-ar)'}));
  var t=jcS('text',{x:(x1+x2)/2,y:(y1+y2)/2-4,'text-anchor':'middle','font-size':'10.5',fill:'#334155',stroke:'#fff','stroke-width':'3','paint-order':'stroke',opacity:hot?'1':'0.3'});t.textContent=e[2];svg.appendChild(t);});
 g.nodes.forEach(function(n){var p=lay.pos[n[0]],c=JX_WHO[n[2]]||JX_WHO.none,gg=jcS('g',{class:'jc-node'+(jxCtx.node===n[0]?' sel':''),tabindex:'0',role:'button','aria-label':n[1]+', 판단 주체 '+c[0]});
  gg.appendChild(jcS('rect',{class:'jc-box',x:p.x,y:p.y,width:p.w,height:p.h,rx:'8',fill:c[1],stroke:c[2],'stroke-width':'1.5','stroke-dasharray':n[2]==='none'||n[2]==='human'?'5 3':''}));
  var lines=jcWrap(n[1],14);lines.forEach(function(ln,i){var t=jcS('text',{x:p.x+p.w/2,y:p.y+(p.h-lines.length*15)/2+12+i*15,'text-anchor':'middle','font-size':'12',fill:'#0f172a'});t.textContent=ln;gg.appendChild(t);});
  function pick(){jxCtx.node=jxCtx.node===n[0]?null:n[0];onSel();}
  gg.addEventListener('click',pick);gg.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick();}});svg.appendChild(gg);});
 return svg;
}
function jxExample(){var s=jhSample();return {id:'example',example:true,at:null,screen:'Jev AI (예시)',chars:s.state.length,qs:Object.keys(s.questions).map(function(k){return {id:k,type:s.questions[k].type,ins:s.questions[k].instructions};}),ok:false,answers:{},route:null};}
function jxCtxCard(){
 var card=h('div',{class:'card'});
 function paint(){card.textContent='';var recs=jxLoad(),rec=recs.filter(function(r){return r.id===jxCtx.sel;})[0]||recs[0]||jxExample();
  card.appendChild(h('h2',null,'컨텍스트그래프: 누가 언제 무슨 근거로 판단했나'));
  card.appendChild(h('p',{class:'small'},'이 브라우저에서 보낸 Jev 호출을 "요청 → 질문 → Jev 답 → 코드 규칙 경로 → 사람 판단"으로 잇습니다. 노드 색은 판단 주체입니다. 보안 공부의 판정 실습으로 보내면 코드 규칙 경로까지 붙습니다. 기록은 이 브라우저에만 최근 '+JX_MAX+'건 남고, 보낸 글이나 이벤트 본문은 저장하지 않습니다.'));
  if(rec.example)card.appendChild(h('div',{class:'jc-note',role:'note'},'아직 기록이 없어 위 "바로 실행해 보기"의 가상 예시로 구조만 보여 줍니다. Jev의 답 칸은 비어 있습니다.'));
  card.appendChild(h('div',{class:'jc-legend'},Object.keys(JX_WHO).map(function(k){var c=JX_WHO[k];return h('span',null,[h('span',{class:'jc-sw',style:'background:'+c[1]+';border-color:'+c[2]}),c[0]]);}).concat([h('span',null,'점선 화살표: 앱 밖에서 사람이 하는 일')])));
  var g=jxGraph(rec),gw=h('div',{class:'jc-svgwrap'}),det=h('div');
  function paintDet(){det.textContent='';var n=g.nodes.filter(function(x){return x[0]===jxCtx.node;})[0];
   if(!n){det.appendChild(h('div',{class:'jc-det'},'노드를 누르면 누가, 언제, 무슨 근거로 판단했는지 보입니다. 키보드는 Tab으로 이동하고 Enter로 선택합니다.'));return;}
   var w=JX_WHO[n[2]]||JX_WHO.none;det.appendChild(h('div',{class:'jc-det',role:'status'},[h('b',null,n[1]),h('div',null,[h('b',{class:'k'},'누가 '),w[0]]),h('div',null,[h('b',{class:'k'},'언제 '),n[3]]),h('div',null,[h('b',{class:'k'},'근거 '),n[4]]),h('div',null,[h('b',{class:'k'},'출처 수준 '),n[5]])]));}
  function paintG(){gw.textContent='';gw.appendChild(jxSvg(g,function(){paintG();paintDet();}));}
  paintG();paintDet();card.appendChild(gw);card.appendChild(det);
  if(recs.length){
   var rows=recs.map(function(r){var b=h('button',{class:'btn'+(r.id===rec.id?'':' alt'),type:'button',on:{click:function(){jxCtx.sel=r.id;jxCtx.node=null;paint();}}},r.id===rec.id?'보는 중':'그래프로');
    return [b,r.at?r.at.replace('T',' ').slice(0,16):'-',r.screen,r.qs.map(function(q){return q.id;}).join(', '),r.ok?jevChip('응답 받음','ok'):jevChip('실패','warn'),r.route?(JX_ROUTE_TXT[r.route.route]||r.route.route):'경로 없음(사람 판단)',r.model||'-'];});
   card.appendChild(h('details',null,[h('summary',null,'판단 기록 '+recs.length+'건 (시각은 UTC)'),jxTable(['보기','시각','화면','질문','결과','코드 경로','모델'],rows),
    h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){if(!confirm('이 브라우저의 Jev 판단 기록 '+recs.length+'건을 지울까요?'))return;jxSave([]);jxCtx.sel=null;jxCtx.node=null;paint();}}},'기록 지우기')])]));}
 }
 jxCtx.subs.push({el:card,fn:paint});paint();return card;
}
(function(){var _v=vJevHub;vJevHub=function(){var root=_v(),run=null;Array.prototype.forEach.call(root.querySelectorAll('.card'),function(c){var t=c.querySelector('h2');if(t&&t.textContent==='바로 실행해 보기')run=c;});
 var card=jxCtxCard();if(run&&run.nextSibling)root.insertBefore(card,run.nextSibling);else root.appendChild(card);return root;};})();
