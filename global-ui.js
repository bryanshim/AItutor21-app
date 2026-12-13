/* 해외 인기글 글쓰기: 주제 입력 -> 방향 3개 선택 -> 재미있는 글 + ChatGPT 그림 요청문 */
var glUI={topic:'',shown:'',angle:null,body:'',bodyFor:'',msg:'',sent:'',img:null};
var GL_ANGLES=[
 {id:'adapt',label:'해외 글 각색형',desc:'해외에서 터진 글을 우리 사정에 맞춰 풀어쓴다'},
 {id:'joke',label:'일상 공감 개그형',desc:'내 일상 상황으로 웃기고, 해외 근거는 한 줄만 붙인다'},
 {id:'challenge',label:'10분 실습 챌린지형',desc:'따라 하는 4단계 실습으로 끝낸다'}
];
(function(){if(document.getElementById('gl-style'))return;var st=document.createElement('style');st.id='gl-style';st.textContent='.app .gl-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:10px 0 16px}.app .gl-opt{all:unset;box-sizing:border-box;cursor:pointer;background:#fff;border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;display:block}.app .gl-opt:hover{border-color:#64748b}.app .gl-opt:focus-visible{outline:2px solid #3b82f6;outline-offset:2px}.app .gl-opt.on{border-color:#2563eb;box-shadow:0 0 0 2px #bfdbfe;background:#f8fbff}.app .gl-opt b{display:block;font-size:15px;margin-bottom:4px}.app .gl-opt .small{display:block;margin-top:6px}.app .gl-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}.app .gl-row input[type=text]{flex:1 1 240px;width:auto}.app .gl-chip{all:unset;cursor:pointer;border:1px solid #cbd5e1;border-radius:99px;padding:3px 12px;font-size:12.5px;background:#fff}.app .gl-chip:hover{background:#f1f5f9}.app textarea.gl-body{min-height:340px;line-height:1.6}.app .gl-img{display:block;max-width:100%;max-height:420px;border:1px solid #e2e8f0;border-radius:10px;margin-top:8px}.app .gl-pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;margin:6px 0}';document.head.appendChild(st);})();
function glRefresh(){forceView=true;viewSig=null;render();}
function glSeeds(){return (S&&S.globalTopic&&S.globalTopic.seeds)||[];}
function glScore(seed,topic){var t=String(topic||'').toLowerCase(),n=0;(seed.tags||[]).forEach(function(k){if(t.indexOf(String(k).toLowerCase())>=0)n++;});if(n===0&&/교육|학습|공부/.test(t))n=1;return n;}
function glRank(s){var st=((s.verification||{}).status||'');return (st.indexOf('확인됨')===0||st.indexOf('글 내용 확인')===0)?1:0;}
function glReady(s){return !s.auto;}
/* 자동 수집 글감의 관심도 문구: 플랫폼마다 단위가 달라 라벨을 함께 쓴다(HN 추천, dev.to 반응, GitHub 별, Telegram 조회) */
function glPopText(s){var q=s&&s.hn;if(!q)return '';var lab=q.label||'HN 추천';return lab+' '+glNum(q.points)+(lab==='HN 추천'?'점':'');}
function glNewRunId(){return plNewRunId((S&&S.globalTopic&&S.globalTopic.updates)||[]);}
function glOrdered(topic){var a=glSeeds().filter(glReady);a.sort(function(x,y){return glScore(y,topic)-glScore(x,topic)||(glRank(y)-glRank(x))||(((y.metrics||{}).views||0)-((x.metrics||{}).views||0));});return a;}
var glSel=null,glAutoPick=false;
function glSelSeed(){if(!glSel&&!glAutoPick){var __l=glPickList();if(__l.length)glSel=__l[0].id;}if(!glSel)return null;var f=glSeeds().filter(function(x){return x.id===glSel;})[0];return f||null;}
/* 글 세트가 없는 자동 수집 글감을 골랐을 때 쓰는 임시 글감: 확인한 것(제목, 수치, 주소)만 쓰고 없는 것은 솔직하게 비워 둔다. 코드와 GitHub는 없어 게시 승인은 막힌다. */
var glRead={};
function glReadFacts(s){var r=glRead[s.id];if(!r||!r.ok)return null;var q=function(t){t=String(t);return '“'+t+'”';};
 if(r.kind==='hn'){var k=(r.quotes||[])[0];return {fact:'해외 커뮤니티에서 이 글에 달린 상위 댓글(영어 원문 인용): '+(k?q(k.t.slice(0,110)+(k.t.length>110?'…':'')):'없음'),lines:(r.quotes||[]).slice(0,2).map(function(x){return '댓글(영어 원문): '+q(x.t.slice(0,120)+(x.t.length>120?'…':''));}),explain:'기사 본문은 읽지 못했고, 해외 커뮤니티 댓글 일부만 읽었어요. 댓글은 개인 의견이라 사실로 단정하지 않아요.'};}
 if(r.kind==='gh'){return {fact:'저장소 설명(영어 원문): '+q((r.desc||'').slice(0,130)+((r.desc||'').length>130?'…':''))+(r.stars!=null?' 별 '+glNum(r.stars)+'개':'')+(r.license?', '+r.license:'')+(r.pushedAt?', 마지막 푸시 '+r.pushedAt:'')+'.',lines:[],explain:'저장소 설명만 읽었어요. README와 설치 과정은 읽지 않았고 직접 써 보지 않았어요.'};}
 if(r.kind==='dv'){return {fact:'dev.to 글 설명(영어 원문): '+q(((r.desc||(r.paras||[])[0]||'')).slice(0,130)+(((r.desc||(r.paras||[])[0]||'')).length>130?'…':''))+(r.minutes?' (읽는 데 '+r.minutes+'분)':''),lines:(r.paras||[]).slice(0,1).map(function(x){return '앞부분(영어 원문): '+q(x.slice(0,120)+(x.length>120?'…':''));}),explain:'글 설명과 앞부분만 읽었어요. 저자의 의견이며 연구 결과가 아니에요.'};}
 if(r.kind==='tg'){return {fact:'Telegram 글 앞부분(원문 그대로): '+q((r.text||'').slice(0,120)+((r.text||'').length>120?'…':'')),lines:[],explain:'글 앞부분만 읽었고 번역하지 않았어요.'};}
 return null;}
function glTempSeed(s){var title=s.sourceTitle||s.hookTitle,pop=glPopText(s),rf=glReadFacts(s);return Object.assign({},s,{hookKo:'해외에서 이런 글이 올라왔어요:\n“'+title+'”',factOne:rf?rf.fact:'',factLines:rf&&rf.lines.length?rf.lines:(s.factLines||[]),explain:rf?rf.explain:'아직 본문을 읽지 못해 내용을 풀어 쓰지 않았어요. 제목과 반응 수치'+(pop?'('+pop+')':'')+'만 확인했어요.',howTo:'글 세트를 만들면 직접 해볼 코드가 여기에 들어가요.',closer:'본문을 읽고 나서\n다시 이야기해요.',practiceShort:'원문을 열어 핵심 한 줄을 직접 적어 본다.',bubble:'제목만 읽고 말하면 안 되겠죠?',scene:'책상에서 안경 쓴 대표가 해외 글 인쇄물의 제목만 보고 고개를 갸웃하고, 작은 AI 로봇이 돋보기를 건네는 장면',prop:'인쇄물과 돋보기',github:null,code:null,tmp:true});}
function glPickList(){return glSeeds().slice().sort(function(a,b){return (Date.parse(b.addedAt||0)||0)-(Date.parse(a.addedAt||0)||0)||(((b.hn||{}).points||(b.metrics||{}).views||0)-((a.hn||{}).points||(a.metrics||{}).views||0));});}
function glSeedFor(topic,angleId){var p=glSelSeed();if(p)return p.auto?glTempSeed(p):p;var o=glOrdered(topic),i=GL_ANGLES.map(function(x){return x.id;}).indexOf(angleId);return o[i]||o[0]||null;}
function glClean(t){return String(t||'').replace(/\s+/g,' ').trim().slice(0,30);}
function glWrite(angle,topic,seed){
 var t=glClean(topic),title,lines,ex=['쉽게 말하면',seed.explain||'','','해보기',seed.howTo||''];
 if(angle==='adapt'){title=seed.hookTitle+' (by 메타)';lines=[seed.hookKo,''].concat(ex,['',seed.closer]);}
 else if(angle==='joke'){title=(seed.hookTitle?seed.hookTitle:"'"+t+"' 물어봤다가 숙제만 늘었다")+' (by 메타)';var bub=(seed.bubble&&seed.bubble.length<=40)?seed.bubble:(t+' 알려줘');lines=[].concat(seed.hookKo?[seed.hookKo,'']:[],['나: '+bub,'AI: 네, 정답 3페이지 드렸어요.','나: …그래서 뭐였지?',''],(seed.closer&&!seed.tmp)?[seed.closer,'']:[]).concat(ex,['','(참고한 해외 글: '+(seed.platform||'')+' '+(seed.author||'')+')']);}
 else{title="10분 챌린지: '"+t+"' (by 메타)";lines=['오늘 10분 안에 할 일','“'+(seed.hookTitle||'')+'” 글을 보고,',seed.practiceShort||'',''].concat(ex,['','해보고 결과를 댓글로 알려주세요.']);}
 return {title:title,body:title+'\n\n'+lines.join('\n')};
}
function glComment(seed){
 if(seed.auto||seed.tmp){
  /* 자동 수집 글감: 확인된 GitHub 주소(있으면), 원글과 원문 기사 주소, 읽은 범위를 적는다. */
  var ag=seed.github,ar=glRead[seed.id],al=[],read=!!(ar&&ar.ok&&(ar.article||ar.text||ar.desc||(ar.paras&&ar.paras.length)));
  if(ag&&ag.url){al.push('참고 (GitHub)');al.push(ag.url);al.push(ag.relation+'.');if(ag.observed&&ag.observed.stars!=null)al.push('확인: '+String(ag.observed.checkedOn||'').slice(0,10)+' 별 '+glNum(ag.observed.stars)+(ag.observed.license?' · '+ag.observed.license:''));al.push('');}
  else al.push('참고 (원글)');
  al.push('해외 원글: '+seed.url);if(ar&&ar.article&&ar.article.url&&ar.article.url!==seed.url)al.push('원문 기사: '+ar.article.url);
  al.push('확인 상태: '+((seed.verification||{}).status||'미확인'));
  al.push(read?'원문은 앞부분만 읽었고 번역은 기계 번역입니다.':'본문은 아직 읽지 않았습니다.');
  al.push(seed.code?'바로 실습: 다음 댓글의 코드로 이 글의 반응 수치를 직접 확인해 보세요. 직접 쓴 짧은 예제이며 원글이나 저장소의 코드가 아닙니다.':(ag&&ag.url?'실습 코드는 없습니다.':'GitHub 출처와 실습 코드를 찾지 못했습니다. 올리기 전에 직접 추가하세요.'));
  return al.join('\n');
 }
 var g=seed.github||((glSeeds().filter(function(s){return s.github;})[0]||{}).github),l=['참고 (GitHub)'];
 if(g){l.push(g.url);l.push(g.relation+'.');}
 l.push('');l.push('해외 원글: '+seed.url);l.push('확인 상태: '+((seed.verification||{}).status||'미확인'));
 l.push('바로 실습: 다음 댓글의 코드를 실행해 보세요. 코드는 직접 쓴 짧은 예제이며 원글·저장소의 코드가 아닙니다.');
 return l.join('\n');
}
function glCode(seed){var c=seed.code;if(!c)return '';var cm=c.lang==='python'?'#':'//';return cm+' 실습 코드 | 실행: '+c.run+'\n'+c.code+'\n'+cm+' 기대 결과: '+c.expect;}
function glCodeCard(seed){
 var t=glCode(seed),n=[...t].length,note=h('span',{class:'small'});
 if(!t)return h('div',{class:'card'},[h('h2',null,'댓글 2: 바로 해볼 실습 코드'),h('p',{class:'err'},'이 글감에는 실습 코드가 없습니다.')]);
 return h('div',{class:'card'},[h('h2',null,'댓글 2: 바로 해볼 실습 코드'),h('pre',{class:'gl-pre'},t),h('p',{class:'small'},(n)+' / 500자 · '+((seed.code||{}).verified||'')),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(t,note);}}},'코드 댓글 복사'),note])]);
}
function glKey(body){var m=String(body||'').match(/쉽게 말하면\n([^\n]+)/);return m?m[1].trim():'';}
function glPrompt(angle,topic,seed,body){
 var b=String(body||glWrite(angle,topic,seed).body).trim(),key=glKey(b),prop=seed.prop||'';
 var scene={adapt:seed.scene,joke:'대표가 노트북 화면에 정답이 3페이지 길게 뜬 것을 보고 멍한 표정이고, 작은 AI 로봇은 뿌듯하게 엄지를 든다'+(prop?'. 배경에 보이는 것: '+prop:''),challenge:'책상 위에 10분 타이머가 놓여 있다. '+seed.scene}[angle]||seed.scene;
 var bubble={adapt:seed.bubble,joke:'…그래서 뭐였지?',challenge:seed.bubble}[angle]||seed.bubble;
 return '아래 스레드 글의 내용을 한눈에 보여주는 세로 4:5 한 장짜리 웹툰 스타일 컬러 일러스트를 그려줘.\n\n[글 내용]\n'+b+'\n\n[그림이 전할 핵심]\n'+(key||'글의 핵심 장면')+'\n\n[장면]\n'+scene+'.\n\n[등장인물]\n둥근 안경에 남색 카디건을 입은 한국인 중년 대표, 작은 귀여운 AI 로봇.\n\n[말풍선]\n한국어 말풍선 1개만: "'+bubble+'"\n\n[규칙]\n표정과 동작이 살아 있고 배경이 있는 실제 만화 장면으로 그려줘. 설명 카드, 인포그래픽, 표, 로고는 넣지 마. 말풍선 밖에는 글자와 숫자를 넣지 마(제목과 (by 메타)도 그림에 넣지 마). 글에 없는 숫자나 기관 이름을 그림에 새로 만들지 마. 따뜻하고 유머러스하게.';
}
function glCopy(text,note){
 function done(ok){note.textContent=ok?'복사했습니다.':'복사하지 못했습니다. 직접 선택해 복사하세요.';}
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){done(true);},function(){done(false);});else done(false);
}
function glShow(){
 var t=glClean(glUI.topic);
 if(!t){glUI.msg='주제를 먼저 입력하세요.';glUI.shown='';glRefresh();return;}
 glUI.msg='';glUI.shown=t;glUI.angle=null;glUI.sent='';glRefresh();
}
function glPick(id){glUI.angle=id;glUI.sent='';glRefresh();setTimeout(function(){var e=document.getElementById('gl-result');if(e&&e.scrollIntoView)e.scrollIntoView({block:'start',behavior:'smooth'});},30);}
function glSend(prompt,text){
 var payload='해외 인기글 글 다듬기 요청\n주제: '+glUI.shown+'\n방향: '+glUI.angle+'\n\n[현재 초안]\n'+text+'\n\n[그림 요청문]\n'+prompt;
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:payload.slice(0,4900)})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){glUI.sent='요청을 지시함에 저장했습니다. 작업 세션이 읽고 처리합니다(자동 게시 없음).';glRefresh();}).catch(function(e){glUI.sent='저장 실패: '+e.message;glRefresh();});
}
function glSeedCard(s,open){
 var m=s.metrics||{},v=s.verification||{};
 var d=h('details',{class:'draft'},[h('summary',null,[h('b',null,s.platform+' '+s.author),' · '+(s.date||''),' · '+(m.views!=null?'조회 '+m.views.toLocaleString('ko-KR'):'')+(m.likes!=null?' · 좋아요 '+m.likes.toLocaleString('ko-KR'):'')]),
  h('p',{class:'small'},'관측: '+(m.observedAt?dt(m.observedAt):(m.observedDate?m.observedDate+' (시각 미기록)':'미확인'))+' · 누적 수치이며 글이 맞다는 증거가 아님'),
  h('p',null,[h('b',null,'내용 요약: '),s.paraphrase]),
  h('p',null,[h('b',null,'확인 상태: '),(v.status||'미확인')+' · '+(v.note||'')]),
  s.url?h('a',{class:'tsl',href:s.url,target:'_blank',rel:'noopener noreferrer'},'원글 열기'):null,
  (v.sources||[]).map(function(u,i){var x=safeUrl(u);return x?h('a',{class:'tsl',href:x,target:'_blank',rel:'noopener noreferrer'},'확인 자료 '+(i+1)):null;})]);
 if(open)d.open=true;return d;
}
function glVerCls(st){st=String(st||'');return st.indexOf('확인됨')===0?'ok':st.indexOf('글 내용 확인')===0?'mid':'warn';}
function glPicker(topic,onChange){
 glPickStyle();
 var list=h('div',{class:'gl-pick-list',role:'radiogroup','aria-label':'근거로 쓸 해외 글'}),seeds=glPickList();
 function item(id,inner){var inp=h('input',{type:'radio',name:'gl-pick',value:id||'','aria-label':id?'근거 글 선택':'자동 선택'});inp.checked=((glSel||'')===(id||''));
  var lab=h('label',{class:'gl-pick-item'+((glSel||'')===(id||'')?' on':'')},[inp,h('div',null,inner)]);
  inp.addEventListener('change',function(){glAutoPick=!id;glSel=id||null;if(onChange)onChange();});return lab;}
 list.appendChild(item('',[h('b',null,'자동 선택'),h('p',null,'입력한 주제와 맞는 글을 앱이 골라 방향마다 근거로 씁니다. 맞는 글이 없으면 확인된 글 중 조회수 순입니다.')]));
 seeds.forEach(function(s){var m=s.metrics||{},v=s.verification||{},u=safeUrl(s.url),match=glScore(s,topic)>0;
  var views=m.views!=null?'조회 '+m.views.toLocaleString('ko-KR')+(m.observedAt?' (관측 '+String(m.observedAt).slice(0,10)+')':''):(s.hn?glPopText(s):'조회 미확인');
  var meta=h('div',{class:'gl-pick-meta'},[h('span',null,s.platform+' '+s.author),h('span',null,views),h('span',{class:glVerCls(v.status)},v.status||'확인 상태 없음'),s.github?h('span',null,'GitHub '+s.github.name):null,match?h('span',null,'주제 일치'):null,(glNewRunId()&&s.addedRun===glNewRunId())?h('span',{class:'ok'},'신규'):null,s.auto?h('span',{class:'warn'},'글 세트 없음 · 임시 초안'):null,s.addedAt?h('span',null,'조사 '+dt(s.addedAt).slice(0,13)):null]);
  var link=u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer',on:{click:function(e){e.stopPropagation();}}},'원글 열기'):null;
  list.appendChild(item(s.id,[h('b',null,s.hookTitle),meta,h('p',null,s.paraphrase||''),v.note?h('p',{class:'small'},'확인 범위: '+v.note):null,link]));});
 var cur=glSelSeed();
 return h('div',{class:'card gl-pick'},[h('h2',null,'근거 글 고르기'),h('p',{class:'small'},'조사한 해외 글 '+seeds.length+'건입니다. 가장 최근에 조사한 글이 위에 나옵니다. "글 세트 없음" 글은 제목과 수치만 읽은 것이라 고르면 임시 초안만 만들어지고 게시 승인은 되지 않습니다(글 세트를 먼저 만들어야 함). 고른 글이 있으면 올릴 글 1개, 댓글, 그림 요청문이 모두 그 글만 근거로 만들어집니다. 확인 상태가 노랑·주황인 글은 사실로 단정하지 않고 확인 범위를 글에 남깁니다.'),h('p',{class:'small',role:'status'},cur?'지금 선택: '+cur.hookTitle+' ('+cur.author+')':'지금 선택: 자동'),list]);
}
function glPickStyle(){
 if(document.getElementById('gl-pick-style'))return;var st=document.createElement('style');st.id='gl-pick-style';st.textContent='.app .gl-pick-list{display:grid;gap:8px;margin-top:8px}.app .gl-pick-item{display:flex;gap:10px;align-items:flex-start;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;background:#fff;cursor:pointer}.app .gl-pick-item:hover{border-color:#94a3b8}.app .gl-pick-item.on{border-color:#2563eb;background:#eff6ff;box-shadow:0 0 0 1px #2563eb}.app .gl-pick-item input{margin-top:4px;flex:0 0 auto}.app .gl-pick-item b{display:block}.app .gl-pick-meta{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0;font-size:12px}.app .gl-pick-meta span{border:1px solid #cbd5e1;border-radius:99px;padding:0 8px;background:#fff}.app .gl-pick-meta span.ok{border-color:#86efac;background:#f0fdf4;color:#166534}.app .gl-pick-meta span.mid{border-color:#fde68a;background:#fffbeb;color:#92400e}.app .gl-pick-meta span.warn{border-color:#fdba74;background:#fff7ed;color:#9a3412}.app .gl-pick-item p{margin:2px 0;font-size:13px;color:#334155}.app .gl-pack textarea{min-height:260px}.app .gl-pack details{margin:8px 0;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;background:#fff}.app .gl-pack summary{cursor:pointer;font-weight:600;font-size:13.5px}.app .gl-chip.on{background:#2563eb;color:#fff;border-color:#2563eb}.app .gl-tw{overflow-x:auto}.app table.gl-board{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}.app table.gl-board th,.app table.gl-board td{border-bottom:1px solid #e2e8f0;padding:6px 8px;text-align:left;vertical-align:top}.app table.gl-board th{background:#f8fafc;font-weight:600;white-space:nowrap}.app .gl-tag{display:inline-block;font-size:11px;border-radius:99px;padding:0 7px;margin-left:2px;color:#fff}.app .gl-tag.new{background:#16a34a}.app .gl-tag.chg{background:#d97706}.app .gl-log{border-top:1px solid #e2e8f0;padding:8px 0}.app .gl-pack.gl-flash{box-shadow:0 0 0 3px #93c5fd}';document.head.appendChild(st);
}
function glPack(seed,topic){
 glPickStyle();
 if(!glUI.cards)glUI.cards={};
 var st=glUI.cards[seed.id];if(!st||st.topic!==topic){st=glUI.cards[seed.id]={angle:(st&&st.angle)||'adapt',topic:topic,body:{}};}
 var box=h('div',{class:'card gl-pack',id:'gl-seed-'+seed.id});
 function paint(){
  box.textContent='';
  var ang=st.angle,w=glWrite(ang,topic,seed),code=glCode(seed);
  var bodyNow=(st.body[ang]!=null)?st.body[ang]:w.body;
  var m=seed.metrics||{},v=seed.verification||{},u=safeUrl(seed.url);
  var views=m.views!=null?'조회 '+m.views.toLocaleString('ko-KR')+(m.observedAt?' (관측 '+String(m.observedAt).slice(0,10)+')':''):(seed.hn?glPopText(seed):'조회 미확인');
  var meta=h('div',{class:'gl-pick-meta'},[h('span',null,seed.platform+' '+seed.author),h('span',null,views),h('span',{class:glVerCls(v.status)},v.status||'확인 상태 없음'),seed.github?h('span',null,'GitHub '+seed.github.name):null]);
  var chips=h('div',{class:'gl-row',role:'group','aria-label':'글 방향'},GL_ANGLES.map(function(a){return h('button',{class:'gl-chip'+(a.id===ang?' on':''),type:'button','aria-pressed':a.id===ang?'true':'false',on:{click:function(){st.angle=a.id;paint();}}},a.label);}));
  var ta=h('textarea',{'aria-label':seed.hookTitle+' 글. 직접 고칠 수 있습니다'});ta.value=bodyNow;
  var cnt=h('span',{class:'small'}),nA=h('span',{class:'small',role:'status'}),nB=h('span',{class:'small',role:'status'}),nC=h('span',{class:'small',role:'status'}),nD=h('span',{class:'small',role:'status'}),nE=h('span',{class:'small',role:'status'});
  var comment=glComment(seed),promptPre=h('pre',{class:'gl-pre'},''),chatA=h('a',{class:'btn alt',target:'_blank',rel:'noopener noreferrer'},'ChatGPT에서 그림 그리기');
  var prompt='';
  function upd(){var n=[...ta.value].length;st.body[ang]=ta.value;cnt.textContent='글 '+n+' / 500자 · GitHub 댓글 '+[...comment].length+' / 500자 · 코드 댓글 '+[...code].length+' / 500자';cnt.className=(n>500||[...comment].length>500||[...code].length>500)?'err':'small';prompt=glPrompt(ang,topic,seed,ta.value);promptPre.textContent=prompt;chatA.href='https://chatgpt.com/?q='+encodeURIComponent(prompt);}
  ta.addEventListener('input',upd);upd();
  function btn(label,cls,fn){return h('button',{class:'btn '+cls,type:'button',on:{click:fn}},label);}
  var row1=h('div',{class:'gl-row'},[btn('글 복사','',function(){glCopy(ta.value,nA);}),nA,btn('GitHub 댓글 복사','alt',function(){glCopy(comment,nB);}),nB,btn('코드 댓글 복사','alt',function(){glCopy(code,nC);}),nC]);
  var row2=h('div',{class:'gl-row'},[btn('그림 요청문 복사','alt',function(){glCopy(prompt,nD);}),nD,chatA,btn('글+댓글 2개 한 번에 복사','alt',function(){glCopy(ta.value+'\n\n---- 댓글 1 (GitHub) ----\n'+comment+'\n\n---- 댓글 2 (실습 코드) ----\n'+code,nE);}),nE]);
  box.appendChild(h('h2',null,seed.hookTitle));box.appendChild(meta);
  box.appendChild(h('p',{class:'small'},seed.paraphrase||''));
  if(v.note)box.appendChild(h('p',{class:'small'},'확인 범위: '+v.note));
  if(u)box.appendChild(h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},'원글 열기'));
  box.appendChild(glHistoryBox(seed));
  box.appendChild(chips);box.appendChild(ta);box.appendChild(cnt);box.appendChild(row1);box.appendChild(row2);
  box.appendChild(h('details',null,[h('summary',null,'댓글 1: GitHub 소스 보기'),h('pre',{class:'gl-pre'},comment)]));
  box.appendChild(h('details',null,[h('summary',null,'댓글 2: 바로 해볼 실습 코드 보기'),h('pre',{class:'gl-pre'},code),h('p',{class:'small'},(seed.code||{}).verified||'')]));
  box.appendChild(h('details',null,[h('summary',null,'그림 요청문 보기 (글 내용으로 만들어짐)'),promptPre]));
 }
 paint();return box;
}
var glRes={queue:[],err:'',msg:'',busy:false};
function glNum(n){return n==null?'미확인':Number(n).toLocaleString('ko-KR');}
function glHist(s){return (Array.isArray(s.history)&&s.history.length)?s.history:[{observedAt:(s.metrics||{}).observedAt||'',views:(s.metrics||{}).views,likes:(s.metrics||{}).likes,reposts:(s.metrics||{}).reposts,replies:(s.metrics||{}).replies,source:'최초 조사'}];}
function glDelta(s){var h0=glHist(s),a=h0[0].views,b=h0[h0.length-1].views;if(a==null||b==null||h0.length<2)return null;return {d:b-a,p:a?Math.round((b-a)/a*1000)/10:null};}
function glSortSeeds(list){var k=glUI.sort||'recent',a=list.slice();
 a.sort(function(x,y){if(k==='views')return ((y.metrics||{}).views||0)-((x.metrics||{}).views||0);if(k==='change'){var dx=glDelta(x),dy=glDelta(y);return ((dy&&dy.d)||0)-((dx&&dx.d)||0)||(((y.metrics||{}).views||0)-((x.metrics||{}).views||0));}
  return (Date.parse(y.addedAt||0)-Date.parse(x.addedAt||0))||(((y.metrics||{}).views||0)-((x.metrics||{}).views||0));});return a;}
function glLatestUpdate(){var u=(S.globalTopic&&S.globalTopic.updates)||[];return u[0]||null;}
function glHistoryBox(s){
 var hs=glHist(s),rows=hs.map(function(x,i){return h('tr',null,[h('td',null,x.observedAt?dt(x.observedAt):''),h('td',null,glNum(x.views)),h('td',null,glNum(x.likes)),h('td',null,glNum(x.reposts)),h('td',null,glNum(x.replies)),h('td',null,x.source||'')]);});
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['관측 시각','조회','좋아요','재게시','답글','출처'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 var parts=[h('summary',null,'변화 기록 ('+hs.length+'회 관측'+(s.addedAt?' · 등록 '+dt(s.addedAt):'')+')'),h('div',{class:'gl-tw'},tb),h('p',{class:'small'},'수치는 관측 시점의 누적값입니다. 조회, 좋아요, 재게시, 답글은 서로 다른 지표이며 매출이나 인과를 뜻하지 않습니다.')];
 (s.verificationLog||[]).forEach(function(v){parts.push(h('p',{class:'small'},'확인 상태 변경 '+dt(v.at)+': '+v.from+' → '+v.to+' · '+v.note));});
 return h('details',null,parts);
}
function glBoard(){
 glPickStyle();
 var all=glSeeds(),lu=glLatestUpdate(),luId=lu&&lu.id,changedIds=lu?(lu.changed||[]).map(function(c){return c.id;}):[];
 var sorted=glSortSeeds(all),order=all.slice().sort(function(a,b){return Date.parse(a.addedAt||0)-Date.parse(b.addedAt||0);}).map(function(s){return s.id;});
 var sel=h('select',{'aria-label':'정렬'},[['recent','최근 등록순'],['views','조회수순'],['change','조회 증가순']].map(function(o){var op=h('option',{value:o[0]},o[1]);if((glUI.sort||'recent')===o[0])op.selected=true;return op;}));
 sel.addEventListener('change',function(){glUI.sort=sel.value;glRefresh();});
 var rows=sorted.map(function(s){
  var d=glDelta(s),m=s.metrics||{},v=s.verification||{},tags=[];
  if(glNewRunId()&&s.addedRun===glNewRunId())tags.push(h('span',{class:'gl-tag new'},'신규'));if(s.topPick&&glNewRunId()&&s.addedRun===glNewRunId())tags.push(h('span',{class:'gl-tag new'},'이번 조사 최고 인기'));if(s.auto)tags.push(h('span',{class:'gl-tag'},'자동 수집 · 글 세트 없음'));if(changedIds.indexOf(s.id)>=0)tags.push(h('span',{class:'gl-tag chg'},'변동'));
  var link=h('a',{href:'#gl-seed-'+s.id,on:{click:function(e){e.preventDefault();var el=document.getElementById('gl-seed-'+s.id);if(el){el.scrollIntoView({behavior:'smooth',block:'start'});el.classList.add('gl-flash');setTimeout(function(){el.classList.remove('gl-flash');},1600);}}}},(typeof glShowTitle==='function'?glShowTitle(s):s.hookTitle));
  return h('tr',null,[h('td',null,String(order.indexOf(s.id)+1)),h('td',null,[link,' ',tags]),h('td',null,s.platform+' '+s.author),h('td',null,s.addedAt?dt(s.addedAt).slice(0,13):''),h('td',null,[s.hn&&m.views==null?glPopText(s):glNum(m.views),h('div',{class:'small'},m.observedAt?'관측 '+String(m.observedAt).slice(0,10):'')]),h('td',null,d?[(d.d>0?'+':'')+glNum(d.d),h('div',{class:'small'},d.p!=null?(d.p>0?'+':'')+d.p+'%':'')]:h('span',{class:'small'},'기록 1회')),h('td',null,h('span',{class:'gl-pick-meta'},h('span',{class:glVerCls(v.status)},v.status||'없음'))),h('td',null,String(glHist(s).length))]);});
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['#','제목','출처','등록','조회(최신)','조회 변화','확인 상태','관측'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 return h('div',{class:'card',id:'gl-board-card'},[h('h2',null,'조사 게시판 ('+all.length+'건)'),h('div',{class:'gl-row'},[h('label',{class:'small'},['정렬: ',sel]),h('span',{class:'small'},lu?'최근 갱신: '+dt(lu.at)+' · 기존 글은 지워지지 않고 쌓입니다':'')]),h('div',{class:'gl-tw'},tb),h('p',{class:'small'},'제목을 누르면 아래에서 그 글의 복사용 세트가 열립니다. "조회 변화"는 최초 관측 대비 최신 관측의 차이이며, 관측이 2회 이상일 때만 계산합니다.')]);
}
function glLogEntry(u){
 var L=[];
 if(u.added&&u.added.length)L.push('새 글 '+u.added.length+'건: '+u.added.map(function(x){return x.title;}).join(', '));
 (u.changed||[]).forEach(function(c){var parts=[];[['views','조회'],['likes','좋아요'],['replies','답글'],['reposts','재게시']].forEach(function(k){var x=c[k[0]];if(x&&x.to!=null&&x.from!==x.to){var dv=x.from!=null?x.to-x.from:null;parts.push(k[1]+' '+glNum(x.from)+' → '+glNum(x.to)+(dv!=null?' ('+(dv>0?'+':'')+glNum(dv)+')':''));}});L.push('수치 변동: '+c.title+' · '+(parts.join(' · ')||'수치 갱신'));});
 if(u.unchanged&&u.unchanged.length)L.push('다시 확인했지만 변화 없음 '+u.unchanged.length+'건');
 (function(){var seen={};(u.github||[]).forEach(function(g){if(seen[g.name])return;seen[g.name]=1;L.push('GitHub 변동: '+g.name+' ★ '+glNum(g.stars&&g.stars.from)+' → '+glNum(g.stars&&g.stars.to)+(g.license?' · 라이선스 '+(g.license.from||'미표기')+' → '+(g.license.to||'미표기'):'')+(g.archived?' · 보관됨':''));});})();
 if(u.autoAdded&&u.autoAdded.length)L.push('새 글감 자동 추가 '+u.autoAdded.length+'건: '+u.autoAdded.map(function(x){return x.title+' (HN '+glNum(x.points)+'점)';}).join(', '));
 (u.upgraded||[]).forEach(function(x){L.push('자동 수집 글감 → 글 세트: '+x.title);});
 if(u.candidatesAdded&&u.candidatesAdded.length)L.push('새 후보 '+u.candidatesAdded.length+'건: '+u.candidatesAdded.map(function(x){return x.title+' ('+glNum(x.points)+'점)';}).join(', '));
 (u.candidatesChanged||[]).forEach(function(c){L.push('후보 점수 변동: '+c.title+' · '+glNum(c.points&&c.points.from)+' → '+glNum(c.points&&c.points.to));});
 (u.promoted||[]).forEach(function(p){L.push('후보 → 글감: '+p.title);});
 (u.verification||[]).forEach(function(v){L.push('확인 상태 변경: '+v.title+' · '+v.from+' → '+v.to);});
 if(u.searched&&u.searched.length)L.push('조사 범위: '+u.searched.map(function(x){return x.platform+(x.query?' "'+x.query+'"':'')+(x.found!=null?' '+x.found+'건 발견':'');}).join(' / '));
 var warn=[];(u.rejected||[]).forEach(function(x){warn.push('반영 거절: '+x.id+' · '+x.reason);});(u.failed||[]).forEach(function(x){warn.push('실패: '+x.what+' · '+x.reason);});
 return h('div',{class:'gl-log'},[h('b',null,dt(u.at)+' · '+(u.from||'조사')),u.query?h('div',{class:'small'},'검색어: '+u.query):null].concat(L.map(function(t){return h('div',{class:'small'},'· '+t);}),warn.map(function(t){return h('div',{class:'small err'},'! '+t);}),[u.note?h('div',{class:'small'},u.note):null]));
}
function glLogCard(){
 var us=(S.globalTopic&&S.globalTopic.updates)||[];if(!us.length)return null;
 var first=us.slice(0,5).map(glLogEntry),rest=us.slice(5).map(glLogEntry),kids=[h('h2',null,'갱신 기록 ('+us.length+'회)'),h('p',{class:'small'},'조사·갱신을 할 때마다 한 줄씩 쌓입니다. 최신순입니다.')].concat(first);
 if(rest.length)kids.push(h('details',null,[h('summary',null,'이전 기록 '+rest.length+'회 더 보기')].concat(rest)));return h('div',{class:'card'},kids);
}
function glResLoad(){
 if(pub())return;
 fetch('/api/inbox',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(j){glRes.queue=((j&&j.items)||[]).filter(function(x){return String(x.text||'').indexOf('[글감 조사 요청]')===0;}).sort(function(a,b){return Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0);}).slice(0,3);glRes.err='';glResPaint();}).catch(function(e){glRes.err=String(e.message||e);glResPaint();});
}
function glResPaint(){
 var box=document.getElementById('gl-res-status');if(!box)return;box.textContent='';
 var btn=document.getElementById('gl-res-btn'),pend=glRes.queue.some(function(x){return x.status==='pending';});
 if(btn){btn.disabled=pend||glRes.busy;btn.textContent=pend?'조사 요청 대기 중':'조사·갱신 요청';}
 if(glRes.err)box.appendChild(h('p',{class:'err'},'요청 상태를 불러오지 못했습니다: '+glRes.err));
 if(glRes.msg)box.appendChild(h('p',{class:'small',role:'status'},glRes.msg));
 if(!glRes.queue.length&&!glRes.err)box.appendChild(h('p',{class:'small'},'보낸 조사 요청이 아직 없습니다.'));
 glRes.queue.forEach(function(it){var st=it.status==='processed'?'처리 완료'+(it.processedAt?' '+dt(it.processedAt):'')+(it.result&&it.result.summary?' · '+it.result.summary:''):it.status==='needs-human'?'사람 확인 필요'+(it.reason||it.note?' · '+(it.reason||it.note):''):it.status==='pending'?'대기 (매시 정각에 작업 세션이 조사합니다)':it.status;box.appendChild(h('div',{class:'small'},dt(it.createdAt)+' · '+st));});
}
function glResSend(){
 if(glRes.busy)return;glRes.busy=true;glRes.msg='저장하는 중…';glResPaint();
 var ids=glSeeds().map(function(s){return s.id;}),text='[글감 조사 요청]\n요청 시각: '+new Date().toISOString()+'\n조사 범위: X, Threads, Telegram의 AI 교육 관련 해외 인기글\n현재 글감 '+ids.length+'건: '+ids.join(', ')+'\n처리 지침: routine-research.md (기존 글은 지우지 않고 추가·갱신만)'+((typeof fgStepText==='function'&&fgStepText(1))?'\n\n'+fgStepText(1):'');
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){glRes.busy=false;glRes.msg='조사 요청을 저장했습니다 (ID '+j.id+'). 처리되면 아래 게시판과 갱신 기록에 자동으로 반영됩니다.';glResLoad();}).catch(function(e){glRes.busy=false;glRes.msg='저장하지 못했습니다: '+e.message;glResPaint();});
}
function glResearchCard(){
 var btn=h('button',{class:'btn alt',type:'button',id:'gl-res-btn',on:{click:glResSend}},'작업 세션에 맡기기');if(pub())btn.disabled=true;
 var queue=h('details',{class:'card'},[h('summary',null,'앱이 못 하는 조사는 작업 세션에 맡기기 (선택)'),h('p',{class:'small'},'로그인이 필요한 X·Threads 검색, 후보 글을 글 세트로 쓰는 일처럼 AI가 필요한 조사는 지시함에 저장하면 매시 정각 작업 세션이 처리합니다(최대 1시간). 위의 "조사 실행"은 이것과 별개로 바로 실행됩니다.'),h('div',{class:'gl-row'},[btn]),h('div',{id:'gl-res-status'})]);
 return h('div',null,[jobPanel('research',{title:'조사 실행 (지금 바로)',desc:'누르면 바로 시작합니다. GitHub 저장소 별·라이선스, X 좋아요·답글, Telegram 조회수를 다시 읽고, Hacker News에서 최근 30일 AI 교육 인기글 후보를 찾아 아래 게시판에 쌓습니다. 기존 글은 지워지지 않습니다. X 조회수와 Threads 수치는 공개 자료에 없어 읽지 못합니다.',startLabel:'조사 실행',again:'다시 조사 실행',doneLink:{id:'gl-board-card',label:'게시판 보기'}}),queue]);
}
function glCandCard(){
 var cs=(S.globalTopic&&S.globalTopic.candidates)||[];if(!cs.length)return null;
 var rows=cs.slice().sort(function(a,b){return Date.parse(b.foundAt||0)-Date.parse(a.foundAt||0)||((b.metrics||{}).points||0)-((a.metrics||{}).points||0);}).map(function(c){
  var m=c.metrics||{},hs=c.history||[],d=hs.length>1&&hs[0].points!=null?m.points-hs[0].points:null,u=safeUrl(c.url),src=safeUrl(c.sourceUrl);
  var act=c.status==='글감 작성됨'?h('span',{class:'gl-tag new'},'글감 작성됨'):/^글감으로 자동 추가/.test(c.status||'')?h('span',{class:'gl-tag'},'글감으로 추가됨 (글 세트 전)'):(pub()?h('span',{class:'small'},'후보'):h('button',{class:'btn alt',type:'button',on:{click:function(e){glCandSend(c,e.target);}}},'글 세트 만들기 요청'));
  return h('tr',null,[h('td',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},c.title):c.title,src?h('div',{class:'small'},[h('a',{href:src,target:'_blank',rel:'noopener noreferrer'},'원문 링크')]):null]),h('td',null,c.platform+(c.author?' · '+c.author:'')),h('td',null,glNum(m.points)),h('td',null,glNum(m.comments)),h('td',null,d?(d>0?'+':'')+glNum(d):h('span',{class:'small'},'기록 1회')),h('td',null,String(c.date||'')),h('td',null,act)]);});
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['제목','출처','점수','댓글','점수 변화','게시일','다음 단계'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 return h('div',{class:'card',id:'gl-cand-card'},[h('h2',null,'새 후보 ('+cs.length+'건)'),h('p',{class:'small'},'조사 실행이 찾은 해외 인기글입니다. 아직 글 세트(쉬운 설명, 코드 실습, GitHub)가 없어 복사용 세트는 없습니다. 점수는 Hacker News 추천 수이며 확인된 사실이 아니라 관심도입니다. "글 세트 만들기 요청"은 AI가 필요해서 작업 세션에 맡깁니다.'),h('div',{class:'gl-tw'},tb)]);
}
function glAutoCard(){
 var as=glSeeds().filter(function(s){return s.auto;});if(!as.length)return null;
 var rows=as.slice().sort(function(a,b){return Date.parse(b.addedAt||0)-Date.parse(a.addedAt||0)||((b.hn||{}).points||0)-((a.hn||{}).points||0);}).map(function(s){
  var u=safeUrl(s.url),src=safeUrl(s.sourceUrl),n=s.hn||{},fake={id:s.candidateId||s.id,title:s.sourceTitle||s.hookTitle,url:s.url,metrics:{points:n.points,comments:n.comments}};
  var act=pub()?h('span',{class:'small'},'글 세트 전'):h('button',{class:'btn alt',type:'button',on:{click:function(e){glCandSend(fake,e.target);}}},'글 세트 만들기 요청');
  return h('tr',null,[h('td',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},s.sourceTitle||s.hookTitle):(s.sourceTitle||s.hookTitle),src?h('div',{class:'small'},[h('a',{href:src,target:'_blank',rel:'noopener noreferrer'},'원문 링크')]):null]),h('td',null,s.platform+(s.author?' · '+s.author:'')),h('td',null,glPopText(s)),h('td',null,glNum(n.comments)),h('td',null,s.addedAt?dt(s.addedAt).slice(0,13):''),h('td',null,act)]);});
 var tb=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['원문 제목(영어, 번역 전)','출처','관심도','댓글','추가 시각','다음 단계'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)]);
 return h('div',{class:'card',id:'gl-auto-card'},[h('h2',null,'조사 실행이 새로 추가한 글감 ('+as.length+'건)'),h('p',{class:'small'},'조사 실행 버튼이 찾은 새 글을 바로 게시판에 올린 것입니다. 앱은 제목, 추천 수, 댓글 수, 주소만 읽었고 본문은 읽지 않았습니다. 한국어 훅, 쉬운 설명, GitHub 출처, 실습 코드가 없어 복사용 글 세트와 3단계 자동 선택에서는 빠져 있습니다. 글 세트는 AI가 필요해서 "글 세트 만들기 요청"으로 작업 세션에 맡기며, 완성되면 이 줄이 글 세트 카드로 바뀝니다.'),h('div',{class:'gl-tw'},tb)]);
}
function glCandSend(c,btn){
 if(btn){btn.disabled=true;btn.textContent='저장하는 중…';}
 var text='[글감 작성 요청]\n후보 ID: '+c.id+'\n제목: '+c.title+'\n주소: '+c.url+'\n점수: '+((c.metrics||{}).points)+' / 댓글: '+((c.metrics||{}).comments)+'\n처리 지침: routine-research.md의 "후보를 글감으로" 절차 (확인된 사실만, 기존 글은 지우지 않음)'+((typeof fgStepText==='function'&&fgStepText(1))?'\n\n'+fgStepText(1):'');
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(){if(btn)btn.textContent='요청 저장됨 (매시 정각 처리)';}).catch(function(e){if(btn){btn.disabled=false;btn.textContent='저장 실패: '+e.message;}});
}
setInterval(function(){if(!pub()&&typeof tab!=='undefined'&&tab==='global'&&document.getElementById('gl-res-status')&&document.visibilityState==='visible')glResLoad();},8000);
function vGlobal(){
 var root=h('div',{'data-v':'global'}),seeds=glSortSeeds(glSeeds());
 root.appendChild(h('h1',null,'1. 해외 인기글 조사'));
 root.appendChild(h('p',{class:'sub'},'조사한 해외 글 '+seeds.length+'건이 게시판처럼 쌓이고(글 세트가 있는 것 '+seeds.filter(glReady).length+'건), 글 세트가 있는 글은 바로 스레드에 붙여넣을 수 있는 세트로 준비돼 있습니다. 글, GitHub 댓글, 실습 코드 댓글, 그림 요청문을 버튼 하나로 복사할 수 있고, 3단계 글 자동화는 여기서 고른 글을 근거로 씁니다.'));
 root.appendChild(glStepper('global'));
 if(!seeds.length){root.appendChild(h('div',{class:'card'},'조사한 해외 글이 아직 없습니다.'));return root;}
 root.appendChild(glResearchCard());root.appendChild(glBoard());root.appendChild(plNextCard('global'));root.appendChild(rpCard('step1'));root.appendChild(rpCard('board'));var ac=glAutoCard();if(ac)root.appendChild(ac);var cc=glCandCard();if(cc)root.appendChild(cc);var lg=glLogCard();if(lg)root.appendChild(lg);if(!pub())setTimeout(glResLoad,0);
 var topic=glClean(glUI.topic)||'AI 교육';
 var inp=h('input',{type:'text',id:'gl-topic',maxlength:'30','aria-label':'글 주제(선택)',placeholder:'비워 두면 AI 교육',value:glUI.topic});
 inp.addEventListener('input',function(){glUI.topic=inp.value;});
 inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();glRefresh();}});
 root.appendChild(h('div',{class:'card'},[h('h2',null,'주제 (선택)'),h('div',{class:'gl-row'},[inp,h('button',{class:'btn',type:'button',on:{click:function(){glRefresh();}}},'주제 적용')]),h('p',{class:'small'},'주제는 개그형·챌린지형 글의 제목과 대사에만 들어갑니다. 글마다 방향 3개를 바꿔 볼 수 있고, 글은 직접 고칠 수 있습니다. 이 앱은 게시하지 않습니다. 올리기 전에 확인 범위를 읽고 직접 붙여넣으세요.')]));
 seeds.filter(glReady).forEach(function(s){root.appendChild(glPack(s,topic));});
 var all=h('div',{class:'card'},[h('h2',null,'조사 방법과 한계'),h('p',{class:'small'},(S.globalTopic.method||'')+' 조회수·좋아요는 관측 시점의 누적 값입니다.')]);
 (S.globalTopic.limits||[]).forEach(function(x){all.appendChild(h('p',{class:'small'},'· '+x));});
 root.appendChild(all);
 root.appendChild(stNext('global'));
 return root;
}

