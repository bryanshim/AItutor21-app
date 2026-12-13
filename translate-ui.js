/* 외국어 글을 한국어로 보여 주는 화면 도구. 번역은 서버(/api/translate)가 공개 번역 주소로 한다(기계 번역, 검수 안 됨).
 * 번역 결과는 브라우저에 저장해 다시 요청하지 않는다. 공개 화면(서버 없음)에서는 번역하지 않는다. */
var glKoMap=(function(){try{return JSON.parse(localStorage.getItem('gl.tr.v1')||'{}');}catch(e){return {};}})();
var glTrFail={},glTrBusy=false,glTrPend=[],glTrTimer=null;
function glForeign(t){t=String(t||'');var h=(t.match(/[가-힣]/g)||[]).length,l=(t.match(/[A-Za-z\u0400-\u04FF\u0600-\u06FF\u3040-\u30FF\u4E00-\u9FFF]/g)||[]).length;return l>=8&&l>h*2;}
function glKoCut(t,n){var a=Array.from(String(t||''));return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');}
function glTrKey(t){return String(t||'').trim().slice(0,600);}
function glTrKick(list,cb,always){
 if(typeof pub==='function'&&pub())return;
 var need=[];(list||[]).forEach(function(t){t=glTrKey(t);if(t&&glForeign(t)&&!glKoMap[t]&&!glTrFail[t]&&need.indexOf(t)<0)need.push(t);});
 if(!need.length){if(always&&cb)cb();return;}
 if(glTrBusy){setTimeout(function(){glTrKick(need,cb,always);},700);return;}
 glTrBusy=true;need=need.slice(0,16);
 fetch('/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({texts:need})}).then(function(r){return r.json();}).then(function(j){
  (j.items||[]).forEach(function(x){if(x.ok&&x.ko)glKoMap[x.src]=x.ko;else glTrFail[x.src]=1;});
  try{localStorage.setItem('gl.tr.v1',JSON.stringify(glKoMap));}catch(e){}
  glTrBusy=false;if(cb)cb();
 }).catch(function(){need.forEach(function(t){glTrFail[t]=1;});glTrBusy=false;});
}
function glTrRender(){var y=document.scrollingElement?document.scrollingElement.scrollTop:0;if(typeof wsRefresh==='function')wsRefresh();setTimeout(function(){if(document.scrollingElement)document.scrollingElement.scrollTop=y;},0);}
function glTrSchedule(){if(glTrTimer)return;glTrTimer=setTimeout(function(){glTrTimer=null;var l=glTrPend.slice();glTrPend=[];glTrKick(l,glTrRender);},60);}
/* 제목 한 줄: 외국어면 번역(없으면 원문을 두고 번역을 요청) */
function glShowTitle(s){var t=s.hookTitle;if(!glForeign(t))return t;var src=s.sourceTitle||t,ko=glKoMap[glTrKey(src)];if(ko)return glKoCut(ko,44);glTrPend.push(src);glTrSchedule();return t;}
function glKoOf(t){return glKoMap[glTrKey(t)]||null;}
function glReadStrings(r){if(!r||!r.ok)return [];var o=[];if(r.article){if(r.article.desc)o.push(r.article.desc);(r.article.paras||[]).slice(0,3).forEach(function(p){o.push(p);});}(r.quotes||[]).forEach(function(q){o.push(q.t);});if(r.desc)o.push(r.desc);(r.paras||[]).forEach(function(p){o.push(p);});if(r.text)o.push(r.text);return o;}
/* 읽은 원문을 초안용 사실·설명으로 바꾼다. 번역이 있으면 번역을 쓰고 "기계 번역"이라고 밝힌다. */
function glReadFacts(s){
 var r=glRead[s.id];if(!r||!r.ok)return null;
 function Q(t,n){t=String(t||'');var ko=glKoOf(t),x=ko||t;return '“'+glKoCut(x,n)+'”';}
 function L(t,orig){return glKoOf(t)?'기계 번역':orig;}
 var mt='번역은 기계 번역이라 어색할 수 있어요.';
 function Mo(t,from,n){var ko=glKoOf(t);if(!ko)return '';var a=Array.from(ko);if(a.length<=from+12)return '';return '“'+glKoCut(a.slice(from).join(''),n)+'”';}
 /* 원문 기사를 읽었으면 기사 내용을 앞세운다(앞부분만 읽은 것임을 밝힌다) */
 var A=r.article;if(A&&(A.desc||(A.paras||[]).length)){var p0=A.desc||A.paras[0],p1=(A.paras||[]).filter(function(x){return x!==p0;});
  return {fact:'원문 기사 요지('+L(p0,'영어 원문')+'): '+Q(p0,120),lines:p1.slice(0,2).map(function(x){return '본문('+L(x,'영어 원문')+'): '+Q(x,110);}),explain:'원문 기사 요지('+L(p0,'영어 원문')+'): '+Q(p0,150)+' 기사 앞부분만 읽었고 전체를 확인한 것은 아니에요.',article:true};}
 if(r.kind==='hn'){var k=(r.quotes||[])[0];return {fact:'해외 커뮤니티에서 이 글에 달린 상위 댓글('+(k?L(k.t,'영어 원문'):'없음')+'): '+(k?Q(k.t,110):'없음'),lines:(r.quotes||[]).slice(1,3).map(function(x){return '다른 댓글('+L(x.t,'영어 원문')+'): '+Q(x.t,110);}),explain:'기사 본문은 읽지 못했고 해외 커뮤니티 댓글 일부를 한국어로 옮겼어요. 댓글은 개인 의견이라 사실로 단정하지 않아요. '+mt};}
 if(r.kind==='gh'){return {fact:'저장소 설명('+L(r.desc,'영어 원문')+'): '+Q(r.desc,130)+(r.stars!=null?' 별 '+glNum(r.stars)+'개':'')+(r.license?', '+r.license:'')+(r.pushedAt?', 마지막 푸시 '+r.pushedAt:'')+'.',lines:[],explain:'저장소 설명만 읽어 한국어로 옮겼어요. README와 설치 과정은 읽지 않았고 직접 써 보지 않았어요. '+mt};}
 if(r.kind==='dv'){var d0=r.desc||(r.paras||[])[0]||'';return {fact:'dev.to 글 설명('+L(d0,'영어 원문')+'): '+Q(d0,130)+(r.minutes?' (읽는 데 '+r.minutes+'분)':''),lines:(r.paras||[]).slice(0,1).filter(function(x){return x!==d0;}).map(function(x){return '앞부분('+L(x,'영어 원문')+'): '+Q(x,120);}),explain:(Mo((r.paras||[])[0],0,100)&&(r.paras||[])[0]!==d0?'앞부분 요지(기계 번역): '+Mo((r.paras||[])[0],0,100)+' ':'')+'글 설명과 앞부분만 읽었어요. 저자의 의견이며 연구 결과가 아니에요. '+mt};}
 if(r.kind==='tg'){return {fact:'Telegram 글 앞부분('+L(r.text,'원문 그대로')+'): '+Q(r.text,130),lines:[],explain:(Mo(r.text,130,100)?'이어서 이런 말을 해요(기계 번역): '+Mo(r.text,130,100)+' ':'')+'앞부분만 읽었고 글쓴이의 의견이며 출처는 확인하지 않았어요. '+mt};}
 return null;
}
/* 자동 수집 글감의 GitHub 주소. 원문을 읽을 때 서버가 GitHub API로 확인한 저장소가 있으면 그것을 쓰고(공식 원본인지, 언급만 된 저장소인지 relation에 적힘),
 * 없으면 글이 올라온 곳의 공식 저장소를 쓴다(글 내용의 구현이 아니라고 밝힌다). 기본 저장소 2곳은 2026-12-09에 GitHub API로 존재, 별, 라이선스를 확인했다. */
var GL_AUTO_GH={'Hacker News':{name:'HackerNews/API',url:'https://github.com/HackerNews/API',relation:'원글이 올라온 Hacker News의 공식 API 저장소(공식 원본). 글 내용을 구현한 코드가 아니며, 다음 댓글의 코드가 읽는 자료의 출처입니다',observed:{stars:13489,license:'MIT',checkedOn:'2026-12-09'},fallback:true},
 'dev.to':{name:'forem/forem',url:'https://github.com/forem/forem',relation:'원글이 올라온 dev.to를 만드는 오픈소스 저장소(공식 원본). 글 내용을 구현한 코드가 아닙니다',observed:{stars:22841,license:'AGPL-3.0',checkedOn:'2026-12-09'},fallback:true}};
var GL_REPO_RE=/^https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100})\/?$/;
function glAutoGithub(s){
 var r=glRead[s.id];
 if(r&&r.repo&&r.repo.url)return {name:r.repo.name,url:r.repo.url,relation:r.repo.relation,observed:{stars:r.repo.stars,license:r.repo.license,checkedOn:r.repo.checkedOn}};
 var m=GL_REPO_RE.exec(String(s.url||''));
 if(m)return {name:m[1],url:'https://github.com/'+m[1],relation:'원글이 이 저장소(공식 원본)',observed:(s.hn&&s.hn.label==='GitHub 별'&&s.hn.points!=null)?{stars:s.hn.points,license:null,checkedOn:(s.metrics&&s.metrics.observedAt)||s.addedAt||null}:null};
 return GL_AUTO_GH[s.platform]||null;
}
/* 자동 수집 글감의 실습 코드: 이 글의 반응 수치를 공개 API에서 직접 읽어 보는 세 줄. 세 형식 모두 2026-12-09에 Node 24에서 실행해 한 줄이 나오는 것을 확인했다. */
function glAutoCode(s){
 var u=String(s.url||''),m,V='같은 형식의 코드를 Node 24에서 실행 확인 · 2026-12-09 (인터넷 필요, 숫자는 계속 바뀜)',R='node check.js (Node 18 이상, 인터넷 필요)';
 if((m=/^https:\/\/news\.ycombinator\.com\/item\?id=(\d{1,12})$/.exec(u)))return {lang:'js',run:R,code:"fetch('https://hn.algolia.com/api/v1/items/"+m[1]+"')\n  .then(r => r.json())\n  .then(j => console.log(j.points + '점', j.title));",expect:'이 글의 추천 점수와 제목이 한 줄 나오면 완료',verified:V};
 if((m=GL_REPO_RE.exec(u)))return {lang:'js',run:R,code:"fetch('https://api.github.com/repos/"+m[1]+"')\n  .then(r => r.json())\n  .then(j => console.log('별 ' + j.stargazers_count + '개', j.full_name));",expect:'이 저장소의 별 수와 이름이 한 줄 나오면 완료',verified:V};
 if((m=/^https:\/\/dev\.to\/([A-Za-z0-9_-]{1,40})\/([A-Za-z0-9_-]{3,200})\/?$/.exec(u)))return {lang:'js',run:R,code:"fetch('https://dev.to/api/articles/"+m[1]+"/"+m[2]+"')\n  .then(r => r.json())\n  .then(j => console.log('반응 ' + j.positive_reactions_count + '개', j.title));",expect:'이 글의 반응 수와 제목이 한 줄 나오면 완료',verified:V};
 return null;
}
/* 글 세트가 없는 글을 골랐을 때의 임시 글감 */
function glTempSeed(s){
 var src=s.sourceTitle||s.hookTitle,ko=glKoOf(src),title=ko?glKoCut(ko,200):src,pop=glPopText(s),rf=glReadFacts(s),short=ko?glKoCut(ko,36):s.hookTitle;
 var expl=rf?rf.explain:(ko?'이 글의 제목을 한국어로 옮겼어요: “'+glKoCut(ko,90)+'” 본문은 아직 읽지 못했고 제목과 반응 수치'+(pop?'('+pop+')':'')+'만 확인했어요. 기계 번역이라 어색할 수 있어요.':'아직 본문을 읽지 못해 내용을 풀어 쓰지 않았어요. 제목과 반응 수치'+(pop?'('+pop+')':'')+'만 확인했어요.');
 var __gh=glAutoGithub(s),__code=glAutoCode(s);
 return Object.assign({},s,{hookTitle:short,hookKo:'해외에서 이런 글이 올라왔어요:\n“'+title+'”'+(ko?'\n(기계 번역)':''),factOne:rf?rf.fact:'',factLines:rf&&rf.lines.length?rf.lines:(s.factLines||[]),explain:expl,howTo:__code?'댓글의 코드를 실행해 이 글의 반응 수치를 직접 확인해 보세요. 숫자가 한 줄 나오면 완료.':'원글을 열어 첫 문단을 직접 읽어 보세요. 한 줄로 요약이 되면 완료.',closer:'본문을 읽고 나서\n다시 이야기해요.',practiceShort:'원문을 열어 핵심 한 줄을 직접 적어 본다.',bubble:'제목만 읽고 말하면 안 되겠죠?',scene:'책상에서 안경 쓴 대표가 해외 글 인쇄물의 제목만 보고 고개를 갸웃하고, 작은 AI 로봇이 돋보기를 건네는 장면',prop:'인쇄물과 돋보기',github:__gh,code:__code,tmp:true});
}
/* 근거 글 고르기 목록: 외국어 제목과 설명을 번역해 보여 준다 */
(function(){
 var _gp=glPicker;
 glPicker=function(topic,onChange){
  var card=_gp(topic,onChange),pend=[];
  var byId={};glSeeds().forEach(function(s){byId[s.id]=s;});
  Array.prototype.forEach.call(card.querySelectorAll('label.gl-pick-item'),function(lab){
   var inp=lab.querySelector('input'),s=inp&&byId[inp.value];if(!s||!glForeign(s.hookTitle))return;
   var src=s.sourceTitle||s.hookTitle,ko=glKoOf(src),b=lab.querySelector('b'),p=lab.querySelector('p');
   if(ko){if(b)b.textContent=glKoCut(ko,60);var o=document.createElement('div');o.className='small';o.textContent='원문 제목: '+glKoCut(src,120);if(b&&b.parentNode)b.parentNode.insertBefore(o,b.nextSibling);
    if(p&&s.auto)p.textContent='한국어 번역(기계 번역, 검수 안 됨): '+glKoCut(ko,220)+' 본문은 읽지 않았습니다.';}
   else{pend.push(src);if(b)b.textContent=glKoCut(s.hookTitle,60)+'  (번역 중…)';}
  });
  var cur=glSelSeed();if(cur&&glForeign(cur.hookTitle)){var kc=glKoOf(cur.sourceTitle||cur.hookTitle);var st=card.querySelector('p[role=status]');if(st&&kc)st.textContent='지금 선택: '+glKoCut(kc,60)+' ('+cur.author+')';}
  if(pend.length)glTrKick(pend,glTrRender);
  return card;
 };
})();

/* 사이드바 위쪽에 "HTML 파일 다운로드" 링크: 로컬 앱에서만 보인다(공유 스냅샷에는 없음). 내려받는 파일은 개인정보를 뺀 읽기 전용 스냅샷이다. */
(function(){
 function put(){
  try{
   if(typeof pub==='function'&&pub())return;
   if(document.getElementById('dl-html-link'))return;
   var b=document.querySelector('.brand');if(!b)return;
   var a=document.createElement('a');a.id='dl-html-link';a.href='/api/share.html';a.setAttribute('download','AItutor21_AI_Education_Studio.html');a.textContent='HTML 파일 다운로드';
   a.title='개인정보를 뺀 읽기 전용 스냅샷입니다. 서버 없이 브라우저에서 열 수 있고, 조사 실행·번역·원문 읽기 같은 서버 기능은 동작하지 않습니다.';
   a.style.cssText='display:block;margin:10px 14px 0;padding:8px 10px;border:1px solid #64748b;border-radius:8px;color:#e2e8f0;font-size:13px;text-align:center;text-decoration:none';
   if(b.parentNode)b.parentNode.insertBefore(a,b.nextSibling);
  }catch(e){}
 }
 setInterval(put,1500);put();
})();

