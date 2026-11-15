/* JEV 공모전 준비: 보안 사례 메뉴와 온톨로지(지식그래프, 컨텍스트그래프) 메뉴.
 * 읽기와 복사만 한다. 서버에 아무것도 저장하지 않고, 승인 표시는 이 브라우저의 localStorage(jev.onto.v1)에만 둔다. */
var jcUI={id:'bn26',mode:'kg',sel:null,al:{a:'TraderTraitor',b:'Lazarus Group'},pv:{}};
var JC_KEY='jev.onto.v1';
(function(){if(document.getElementById('jc-style'))return;var st=document.createElement('style');st.id='jc-style';st.textContent='.app .jc-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.app .jc-warn{border:1px solid #fdba74;background:#fff7ed;color:#7c2d12;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:13px;line-height:1.55}.app .jc-note{border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:13px;line-height:1.55}.app table.jc-t{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.app table.jc-t th,.app table.jc-t td{border-bottom:1px solid #e2e8f0;padding:5px 8px;text-align:left;vertical-align:top}.app .jc-svgwrap{overflow-x:auto;border:1px solid #e2e8f0;border-radius:10px;background:#fff;padding:4px}.app .jc-node{cursor:pointer}.app .jc-node:focus{outline:none}.app .jc-node:focus rect.jc-box,.app .jc-node.sel rect.jc-box{stroke-width:3;stroke:#0f172a}.app .jc-legend{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;font-size:12px}.app .jc-sw{display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid #475569;margin-right:4px;vertical-align:-1px}.app .jc-det{border:1px solid #e2e8f0;border-radius:10px;background:#fff;padding:10px 12px;margin:8px 0;font-size:13.5px;line-height:1.6}.app .jc-case details{margin:8px 0;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;background:#fff}.app .jc-case summary{cursor:pointer;font-weight:600;font-size:13.5px}.app .jc-case ul,.app .jc-case ol{margin:6px 0 6px 18px;padding:0}.app .jc-case li{margin:3px 0;font-size:13.5px;line-height:1.55}';document.head.appendChild(st);})();
function jcLoad(){return jevLoad(JC_KEY,{});}
function jcApproved(id){var a=jcLoad();return a[id]||{};}
function jcSetApproved(cid,rid,on){var a=jcLoad();a[cid]=a[cid]||{};if(on)a[cid][rid]=true;else delete a[cid][rid];jevSave(JC_KEY,a);}
function jcSrc(id){var s=JEV_CASES.sources[id];if(!s)return h('span',null,id);var u=safeUrl(s.u);return h('span',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},s.t):s.t,' ',jevChip(s.st,jevStatusCls(s.st)),h('span',{class:'small'},' '+s.n)]);}
function jcLvlCls(l){return l==='공식'||l==='정부 발표'?'ok':l==='회사 주장'||l==='메인테이너'||l==='보안회사 분석'||l==='민간 평가'||l==='제3자'?'mid':'warn';}
function jcCaseTabs(go){
 return h('div',{class:'jc-tabs',role:'group','aria-label':'사례 선택'},JEV_CASES.cases.map(function(c){var p={class:'btn'+(c.id===jcUI.id?'':' alt'),type:'button',on:{click:function(){if(c.id!==jcUI.id){jcUI.id=c.id;jcUI.sel=null;go();}}}};if(c.id===jcUI.id)p['aria-current']='true';return h('button',p,[c.stack+' · '+c.title.split(':')[0]]);}));
}
function jcMenuTabs(cur){
 return h('div',{class:'jev-track',role:'group','aria-label':'JEV 공모전 준비 메뉴 이동'},[['jevsec','보안 공부'],['jevcase','보안 사례'],['jevonto','온톨로지 그래프'],['jevpack','공모전 자료팩'],['jevbiz','사업계획서 공부'],['jevai','AI 공부']].map(function(x){var p={class:'btn'+(x[0]===cur?'':' alt'),type:'button',on:{click:function(){if(x[0]!==cur)stGo(x[0]);}}};if(x[0]===cur)p['aria-current']='page';return h('button',p,x[1]);}));
}
/* ---------- 보안 사례 ---------- */
function jcCaseView(c){
 var n1=h('span',{class:'small',role:'status'}),n2=h('span',{class:'small',role:'status'});
 var cs=jcCodeStatus(c),p=c.practice,code=p&&p.code;
 var parts=[
  h('details',{open:'open'},[h('summary',null,'확인된 사실 ('+c.facts.length+'건, 출처 수준 표기)'),h('table',{class:'jc-t'},[h('thead',null,h('tr',null,[h('th',null,'내용'),h('th',null,'수준'),h('th',null,'출처')])),h('tbody',null,c.facts.map(function(f){return h('tr',null,[h('td',null,f[0]),h('td',null,jevChip(f[2],jcLvlCls(f[2]))),h('td',null,jcSrc(f[1]))]);}))])]),
  c.timeline&&c.timeline.length?h('details',null,[h('summary',null,'시간순'),h('ul',null,c.timeline.map(function(t){return h('li',null,[h('b',null,t[0]+': '),t[1]]);}))]):null,
  c.conflicts?h('details',{open:'open'},[h('summary',null,c.conflicts.title),h('table',{class:'jc-t'},[h('thead',null,h('tr',null,c.conflicts.head.map(function(x){return h('th',null,x);}))),h('tbody',null,c.conflicts.rows.map(function(r){return h('tr',null,r.map(function(x){return h('td',null,x);}));}))]),h('p',{class:'small'},'다른 값은 하나로 합치지 않고 모두 남깁니다. 대표값은 사람이 출처 정의를 확인한 뒤 고릅니다.')]):null,
  h('details',null,[h('summary',null,'분류(교육용 해석)'),h('ul',null,c.attack.map(function(a){return h('li',null,[h('b',null,a[0]+' '+a[1]+': '),a[2],' ',h('span',{class:'small'},jcSrc(a[3]))]);}).concat(c.cwe.map(function(w){return h('li',null,[h('b',null,w[0]+' '+w[1]),' ',h('span',{class:'small'},jcSrc(w[2]))]);}))),c.attackNote?h('p',{class:'small'},c.attackNote):null]),
  h('details',null,[h('summary',null,'방어 통제 ('+c.controls.length+'개)'),h('ul',null,c.controls.map(function(k){return h('li',null,[h('b',null,k[0]+': '),k[1]]);})),h('p',{class:'small'},JEV_CASES.d3fend.note)]),
  h('details',null,[h('summary',null,'JEV 연결과 기획 관점'),h('ul',null,c.jev.map(function(j){return h('li',null,[h('b',null,jevWfName(j[0])+': '),j[1]]);})),h('p',null,c.biz)]),
  p?h('details',null,[h('summary',null,'실습: '+p.title+' ('+p.min+'분)'),h('ol',null,p.steps.map(function(x){return h('li',null,x);})),code?[h('div',{class:'small'},'실행 방법: '+code.run),h('pre',{class:'jev-out'},code.code),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(e){glCopy(code.code,e.target.nextSibling);}}},'코드 복사'),h('span',{class:'small',role:'status'})]),h('p',{class:'small'},'기대 결과:'),h('pre',{class:'jev-out'},code.expect),h('p',{class:'small'},'검증 상태: '+code.verified)]:null]):null,
  h('details',null,[h('summary',null,'주의할 점 ('+c.caveats.length+'건)'),h('ul',null,c.caveats.map(function(x){return h('li',null,x);}))])
 ];
 var pv=h('div');if(jcUI.pv[c.id])pv.appendChild(h('pre',{class:'jev-out'},jcDoc(c)));
 var bar=h('div',{class:'jev-bar'},[h('button',{class:'btn',type:'button',on:{click:function(){glCopy(jcDoc(c),n1);}}},'강의 자료 복사'),h('button',{class:'btn alt',type:'button','aria-expanded':jcUI.pv[c.id]?'true':'false',on:{click:function(){jcUI.pv[c.id]=!jcUI.pv[c.id];jevRefresh();}}},jcUI.pv[c.id]?'미리보기 닫기':'강의 자료 미리보기'),h('button',{class:'btn alt',type:'button',on:{click:function(){jcUI.mode='kg';stGo('jevonto');}}},'이 사례를 그래프로 보기'),n1,n2]);
 return h('div',{class:'card jc-case',id:'jc-'+c.id},[h('h2',null,c.title),h('div',null,[jevChip(c.kind),jevChip(c.date),jevChip(c.stack),jevChip('실습 코드: '+cs,cs==='실행 확인'?'ok':cs==='미검증'?'warn':'')]),h('p',null,c.summary),bar,pv].concat(parts));
}
function vJevCase(){
 var root=h('div',{'data-v':'jev-case'});
 root.appendChild(h('h1',null,'JEV 공모전 준비 · 보안 사례'));
 root.appendChild(h('p',{class:'sub'},'Binance 해킹 2건, PHP 2건, Node.js 2건을 사건 중심으로 정리했습니다. 교육과 방어를 위한 자료이며, 공격에 쓸 수 있는 코드나 입력은 넣지 않았습니다.'));
 root.appendChild(jcMenuTabs('jevcase'));
 root.appendChild(h('div',{class:'jc-warn',role:'note'},'두 Binance 사건은 별개입니다: 2019년 5월(API 키·2FA 코드 유출, 7,000 BTC)과 2026년 10월 29일(내부 서명 서비스 침해). 2019 공지 페이지에 2026 안내가 덧붙어 있어 섞이기 쉽습니다. 2026 사건의 침투 경로는 회사 글 하나에 의존하며 독립 검증 전입니다.'));
 root.appendChild(jcCaseTabs(jevRefresh));
 root.appendChild(jcCaseView(jcCase(jcUI.id)));
 var used={};JEV_CASES.cases.forEach(function(c){c.facts.forEach(function(f){used[f[1]]=1;});c.attack.forEach(function(a){used[a[3]]=1;});c.cwe.forEach(function(w){used[w[2]]=1;});});
 root.appendChild(h('div',{class:'card'},[h('h2',null,'이 메뉴가 쓴 출처 전체'),h('p',{class:'small'},'"열람 확인"은 원문을 읽은 것, "검색 발췌 확인"은 검색 결과의 발췌만 본 것입니다. 후자는 인용하기 전에 원문을 직접 여세요. 조회일 2026-11-14.'),h('ul',null,Object.keys(used).map(function(k){return h('li',null,jcSrc(k));}))]));
 return root;
}
/* ---------- 온톨로지 그래프 ---------- */
var JC_COL={actor:['#fee2e2','#b91c1c'],technique:['#ffedd5','#c2410c'],asset:['#dbeafe','#1d4ed8'],credential:['#ede9fe','#6d28d9'],outcome:['#fecaca','#7f1d1d'],control:['#dcfce7','#15803d'],claim:['#f1f5f9','#475569'],weakness:['#fef9c3','#a16207'],vuln:['#fef9c3','#a16207']};
var JC_GRADE_COL={'높음':['#dcfce7','#15803d'],'중간':['#fef3c7','#b45309'],'낮음':['#fee2e2','#b91c1c']};
function jcS(tag,attrs,kids){var e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,attrs[k]);});(kids||[]).forEach(function(k){if(k)e.appendChild(k);});return e;}
function jcGraphSvg(c,mode,onSel){
 var lay=jcLayout(c),svg=jcS('svg',{viewBox:'0 0 '+lay.width+' '+lay.height,role:'group','aria-label':(mode==='kg'?'지식그래프: ':'컨텍스트그래프: ')+c.title,style:'width:100%;height:auto;min-width:640px;display:block'});
 var def=jcS('defs',{},[jcS('marker',{id:'jc-ar',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto-start-reverse'},[jcS('path',{d:'M0 0L10 5L0 10z',fill:'#475569'})])]);svg.appendChild(def);
 c.graph.edges.forEach(function(e){var ln=jcEdgeLine(lay,e);if(!ln)return;var dash=e[3]==='공식'?'':'5 4';svg.appendChild(jcS('line',{x1:ln.x1,y1:ln.y1,x2:ln.x2,y2:ln.y2,stroke:'#475569','stroke-width':'1.5','stroke-dasharray':dash,'marker-end':'url(#jc-ar)'}));var t=jcS('text',{x:ln.mx,y:ln.my-3,'text-anchor':'middle','font-size':'11',fill:'#334155',stroke:'#fff','stroke-width':'3','paint-order':'stroke'});t.textContent=e[2];svg.appendChild(t);});
 c.graph.nodes.forEach(function(n){
  var p=lay.pos[n[0]],ctx=jcNodeContext(c,n[0]),col=mode==='kg'?(JC_COL[n[2]]||JC_COL.claim):(ctx.grade?JC_GRADE_COL[ctx.grade]:['#f8fafc','#94a3b8']);
  var g=jcS('g',{class:'jc-node'+(jcUI.sel===n[0]?' sel':''),tabindex:'0',role:'button','aria-label':n[1]+', '+(JC_TYPE_LABEL[n[2]]||n[2])+(mode==='cg'?', 판단 기록 '+ctx.recs.length+'건'+(ctx.grade?', 등급 '+ctx.grade:''):'')});
  g.appendChild(jcS('rect',{class:'jc-box',x:p.x,y:p.y,width:p.w,height:p.h,rx:'8',fill:col[0],stroke:col[1],'stroke-width':'1.5','stroke-dasharray':n[2]==='claim'?'5 3':''}));
  var lines=jcWrap(n[1],13);lines.forEach(function(ln,i){var t=jcS('text',{x:p.x+p.w/2,y:p.y+(p.h-lines.length*15)/2+12+i*15,'text-anchor':'middle','font-size':'12.5',fill:'#0f172a'});t.textContent=ln;g.appendChild(t);});
  if(mode==='cg'&&ctx.recs.length){var b=jcS('text',{x:p.x+p.w-6,y:p.y+12,'text-anchor':'end','font-size':'10.5',fill:col[1]});b.textContent='기록 '+ctx.recs.length;g.appendChild(b);}
  function pick(){jcUI.sel=n[0];onSel();}
  g.addEventListener('click',pick);g.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick();}});
  svg.appendChild(g);});
 return svg;
}
function jcNodeDetail(c,mode){
 if(!jcUI.sel)return h('div',{class:'jc-det'},'노드를 눌러 상세를 보세요. 키보드는 Tab으로 이동하고 Enter로 선택합니다.');
 var n=c.graph.nodes.filter(function(x){return x[0]===jcUI.sel;})[0];if(!n)return h('div',{class:'jc-det'},'선택한 노드가 이 사례에 없습니다.');
 var ctx=jcNodeContext(c,n[0]),ins=c.graph.edges.filter(function(e){return e[1]===n[0];}),outs=c.graph.edges.filter(function(e){return e[0]===n[0];});
 function nm(id){var x=c.graph.nodes.filter(function(m){return m[0]===id;})[0];return x?x[1]:id;}
 var kids=[h('b',null,n[1]),' ',jevChip(JC_TYPE_LABEL[n[2]]||n[2]),h('div',null,n[6]),h('div',{class:'small'},['출처: ',jcSrc(n[5])])];
 if(outs.length)kids.push(h('div',null,['나가는 관계: ',outs.map(function(e){return h('span',null,[jevChip(e[2]+' → '+nm(e[1])+' ('+e[3]+')',e[3]==='공식'?'':'mid')]);})]));
 if(ins.length)kids.push(h('div',null,['들어오는 관계: ',ins.map(function(e){return h('span',null,[jevChip(nm(e[0])+' → '+e[2]+' ('+e[3]+')',e[3]==='공식'?'':'mid')]);})]));
 if(mode==='cg'){kids.push(h('div',null,ctx.recs.length?[h('b',null,'연결된 판단 기록 '+ctx.recs.length+'건 (가장 낮은 등급: '+ctx.grade+')')]:'연결된 판단 기록이 없습니다. 근거 없이 쓰이는 노드는 확인이 필요합니다.'));ctx.recs.forEach(function(r){kids.push(h('div',{class:'small'},'- '+r.claim+' | '+r.lvl+' | 등급 '+r.grade+' | '+r.when));});}
 return h('div',{class:'jc-det',role:'status'},kids);
}
function jcLegend(mode){
 if(mode==='kg')return h('div',{class:'jc-legend'},Object.keys(JC_TYPE_LABEL).filter(function(k){return k!=='vuln';}).map(function(k){return h('span',null,[h('span',{class:'jc-sw',style:'background:'+JC_COL[k][0]+';border-color:'+JC_COL[k][1]}),JC_TYPE_LABEL[k]]);}).concat([h('span',null,'실선: 공식 서술, 점선: 보도·제3자·내 해석')]));
 return h('div',{class:'jc-legend'},['높음','중간','낮음'].map(function(g){return h('span',null,[h('span',{class:'jc-sw',style:'background:'+JC_GRADE_COL[g][0]+';border-color:'+JC_GRADE_COL[g][1]}),'등급 '+g]);}).concat([h('span',null,[h('span',{class:'jc-sw',style:'background:#f8fafc;border-color:#94a3b8'}),'판단 기록 없음'])]));
}
function jcCtxTable(c,rerender){
 var ap=jcApproved(c.id);
 return h('table',{class:'jc-t'},[h('thead',null,h('tr',null,['승인','주장','출처 수준','등급','시점','이유','담당 역할'].map(function(x){return h('th',null,x);}))),h('tbody',null,c.ctx.map(function(r){
  var cb=h('input',{type:'checkbox','aria-label':'큐레이터 승인: '+r.claim});cb.checked=!!ap[r.id];cb.addEventListener('change',function(){jcSetApproved(c.id,r.id,cb.checked);rerender();});
  return h('tr',null,[h('td',null,cb),h('td',null,[r.claim,h('div',{class:'small'},jcSrc(r.src))]),h('td',null,jevChip(r.lvl,jcLvlCls(r.lvl))),h('td',null,jevChip(r.grade,r.grade==='높음'?'ok':r.grade==='중간'?'mid':'warn')),h('td',null,r.when),h('td',null,r.why),h('td',null,r.who)]);}))]);
}
function jcAlignTool(){
 var a=h('input',{type:'text','aria-label':'이름 A'}),b=h('input',{type:'text','aria-label':'이름 B'}),out=h('div',{class:'jev-res',role:'status'});a.value=jcUI.al.a;b.value=jcUI.al.b;
 function paint(){jcUI.al.a=a.value;jcUI.al.b=b.value;var r=jcAlign(a.value,b.value,JEV_CASES.align);out.textContent='';out.appendChild(h('div',null,[jevChip(r.kind==='alias'||r.kind==='same-surface'?'병합 후보':r.kind==='related'?'관계로 연결':r.kind==='different'?'별개':r.kind==='empty'?'입력 필요':'근거 부족',r.kind==='alias'||r.kind==='same-surface'?'ok':'warn'),' ',r.text]));}
 a.addEventListener('input',paint);b.addEventListener('input',paint);paint();
 var ex=[['TraderTraitor','트레이더트레이터'],['TraderTraitor','Lazarus Group'],['PHP','PHP-CGI'],['Binance','바이낸스']].map(function(p){return h('button',{class:'btn alt',type:'button',on:{click:function(){a.value=p[0];b.value=p[1];paint();}}},p[0]+' / '+p[1]);});
 return h('div',{class:'card jev-tool'},[h('h2',null,'연습 도구: 엔티티 정렬(같은 대상인가)'),h('p',{class:'small'},JEV_CASES.align.note),h('div',{class:'jev-grid'},[h('label',null,['이름 A ',a]),h('label',null,['이름 B ',b])]),h('div',{class:'gl-row'},ex),out,h('p',{class:'small'},'위 목록은 이 앱의 예시 4묶음뿐입니다. 목록에 없는 이름은 근거가 생길 때까지 합치지 않는 것이 기본입니다.')]);
}
function jcRequestCard(c){
 var ap=jcApproved(c.id),r=jcRequest(c,ap),req=jevBuildRequest(r.state,r.qs),n1=h('span',{class:'small',role:'status'});
 var kids=[h('h2',null,'그래프를 Jev 질문으로 바꾸기'),h('p',{class:'small'},'판단 기록 표에서 승인한 항목은 "큐레이터 승인"으로 표시되고, 등급이 높음이 아니거나 승인 전인 항목은 질문으로 만들어집니다. 이 앱은 요청을 보내지 않습니다.')];
 if(req.errors.length)req.errors.forEach(function(x){kids.push(h('div',{class:'err'},'! '+x));});
 else{kids.push(h('pre',{class:'jev-out'},req.json));kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){glCopy(req.json,n1);}}},'JSON 복사'),n1]));}
 return h('div',{class:'card jev-tool'},kids);
}
function vJevOnto(){
 var c=jcCase(jcUI.id),root=h('div',{'data-v':'jev-onto'});
 root.appendChild(h('h1',null,'JEV 공모전 준비 · 온톨로지 그래프'));
 root.appendChild(h('p',{class:'sub'},JEV_CASES.tracks.intro));
 root.appendChild(jcMenuTabs('jevonto'));
 root.appendChild(h('div',{class:'jc-note',role:'note'},JEV_CASES.tracks.jevNote));
 root.appendChild(jcCaseTabs(jevRefresh));
 var seg=h('div',{class:'jc-tabs',role:'group','aria-label':'그래프 종류'},[['kg','지식그래프: 무엇이 무엇과 관계인가'],['cg','컨텍스트그래프: 누가 언제 무슨 근거로 판단했나']].map(function(x){var p={class:'btn'+(jcUI.mode===x[0]?'':' alt'),type:'button',on:{click:function(){if(jcUI.mode!==x[0]){jcUI.mode=x[0];jevRefresh();}}}};if(jcUI.mode===x[0])p['aria-pressed']='true';else p['aria-pressed']='false';return h('button',p,x[1]);}));
 var det=h('div'),gwrap=h('div',{class:'jc-svgwrap'});
 function paintDet(){det.textContent='';det.appendChild(jcNodeDetail(c,jcUI.mode));}
 function paintGraph(){gwrap.textContent='';gwrap.appendChild(jcGraphSvg(c,jcUI.mode,function(){paintGraph();paintDet();}));}
 paintGraph();paintDet();
 root.appendChild(h('div',{class:'card'},[h('h2',null,c.title),seg,h('p',{class:'small'},jcUI.mode==='kg'?JEV_CASES.tracks.kgRule:JEV_CASES.tracks.cgRule),jcLegend(jcUI.mode),gwrap,det,
  h('details',null,[h('summary',null,'관계 표 ('+c.graph.edges.length+'개, 화면 읽기용)'),h('table',{class:'jc-t'},[h('thead',null,h('tr',null,['출발','관계','도착','수준','출처'].map(function(x){return h('th',null,x);}))),h('tbody',null,c.graph.edges.map(function(e){function nm(id){var x=c.graph.nodes.filter(function(m){return m[0]===id;})[0];return x?x[1]:id;}return h('tr',null,[h('td',null,nm(e[0])),h('td',null,e[2]),h('td',null,nm(e[1])),h('td',null,jevChip(e[3],e[3]==='공식'?'ok':'mid')),h('td',null,jcSrc(e[4]))]);}))])])]));
 var ctxCard=h('div',{class:'card'},[h('h2',null,'판단 기록 (컨텍스트)'),h('p',{class:'small'},'각 기록은 출처 수준, 관측 시점, 이유, 담당 역할을 가집니다. 승인 체크는 이 브라우저에만 저장되며 큐레이터 검토 흐름을 연습하기 위한 표시입니다.'),jcCtxTable(c,jevRefresh)]);
 root.appendChild(ctxCard);
 if(c.conflicts)root.appendChild(h('div',{class:'card'},[h('h2',null,'충돌하는 값 처리: '+c.conflicts.title),h('table',{class:'jc-t'},[h('thead',null,h('tr',null,c.conflicts.head.map(function(x){return h('th',null,x);}))),h('tbody',null,c.conflicts.rows.map(function(r){return h('tr',null,r.map(function(x){return h('td',null,x);}));}))]),h('p',{class:'small'},'처리 규칙(이 앱의 설명용 규칙): 값을 덮어쓰지 않고 모두 보관하고, 출처 수준과 관측 시점과 정의 차이를 붙인 뒤, 대표값은 사람이 고릅니다.')]));
 root.appendChild(jcAlignTool());
 root.appendChild(jcBuilderCard());
 root.appendChild(jcRequestCard(c));
 root.appendChild(h('div',{class:'card'},[h('h2',null,'참고: MITRE D3FEND'),h('p',null,JEV_CASES.d3fend.note),h('p',{class:'small'},jcSrc('d3fend'))]));
 return root;
}
