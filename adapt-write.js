/* 3단계 글 변화: 1단계 글감(수치·신규)과 2단계 내 글 분석(인기 글 특징, 내 기존 글)을 가지고 초안 문장을 실제로 바꾼다.
 * 바꾼 이유와 출처 단계를 changes에 남기고, 변화 전 초안(base)도 함께 돌려준다. 근거 없는 문장은 만들지 않는다:
 * 쓰는 재료는 글감의 factOne, hookKo, 수치, GitHub 이름뿐이다. (by 메타) 표기는 사용자 지시라 항상 유지한다. */
var AW_HOOKS=['결론부터 말하면,','먼저 이것부터.','이거 생각보다 큰 얘기다.'];
function awLen(s){return [...s].length;}
function awCut(s,n){var a=[...String(s||'')];return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');}
function awPick(seed){var h=0,s=String((seed&&(seed.id||seed.hookTitle))||'x');for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h%AW_HOOKS.length;}
function awFlag(an,key){if(!an||!an.ok)return null;var f=an.features.filter(function(x){return x.key===key;})[0];return f&&f.flag==='top'?f:null;}
function awProof(seed){var m=seed.metrics||{},t='';if(seed.hn)t=glPopText(seed);else if(m.views!=null)t=seed.platform+' 조회 '+glNum(m.views);else if(m.likes!=null)t=seed.platform+' 좋아요 '+glNum(m.likes);if(!t)return '';var d=m.observedAt?String(m.observedAt).slice(5,10).replace('-','/'):'';return '해외 반응: '+t+(d?' ('+d+' 관측)':'');}
function awCompany(text){var f=MA_FEATURES.filter(function(x){return x.key==='company';})[0];return !!(f&&f.re.test(text));}
function glWriteAdaptive(angle,topic,seed,ctx){
 var ga=ctx&&ctx.ga&&ctx.ga.ok?ctx.ga:null,gf=function(k){var f=ga&&ga.features.filter(function(x){return x.key===k;})[0];return f&&f.flag==='top'?f:null;},gp=function(f){return Math.round(f.topRate*100)+'%';};
 var base=glWrite(angle,topic,seed),an=ctx&&ctx.an&&ctx.an.ok?ctx.an:null,posts=(ctx&&ctx.posts)||[],title=base.title,parts=[],t=glClean(topic);
 var ex=['쉽게 말하면',seed.explain||'','','해보기',seed.howTo||''],proof=awProof(seed);
 var hookF=awFlag(an,'hook'),compF=awFlag(an,'company'),listF=awFlag(an,'list'),toolF=awFlag(an,'tool'),pct=function(f){return Math.round(f.topRate*100)+'%';};
 /* 2단계: 내 기존 글과 제목이 겹치면 해외 글 제목으로 바꾼다 */
 var dupPost=(typeof plDup==='function')?plDup(base.title,posts):null;
 if(dupPost){var nt=seed.hookTitle+' (by 메타)';if(!plDup(nt,posts)){title=nt;parts.push({req:true,lines:[],ch:{src:'2단계',what:'제목을 "'+awCut(seed.hookTitle,30)+'"로 바꿈',why:'내 기존 글 "'+awCut(dupPost.title,28)+'"과 제목이 겹쳤습니다'}});}}
 var lead=[],firstHook=null;
 if(angle==='adapt'){
  if(hookF&&seed.factOne){var hk=AW_HOOKS[awPick(seed)];firstHook=hk+' '+seed.factOne;parts.push({req:true,lines:[firstHook,''],ch:{src:'2단계',what:'첫 줄을 후크로 바꿈: "'+awCut(firstHook,40)+'"',why:'내 상위 글 '+an.k+'건 중 '+hookF.topCount+'건('+pct(hookF)+')이 강한 말투 후크를 썼고 나머지 글은 '+Math.round(hookF.restRate*100)+'%입니다'}});
   if(seed.hookKo)parts.push({opt:3,lines:[seed.hookKo,''],ch:null});
   if(compF&&awCompany(firstHook))parts.push({req:true,lines:[],ch:{src:'2단계',what:'첫 줄에 회사·인물 이름을 넣음',why:'내 상위 글의 '+pct(compF)+'가 유명 회사·인물 이름을 담았습니다(나머지 '+Math.round(compF.restRate*100)+'%)'}});}
  else lead=[seed.hookKo,''];
 }else if(angle==='challenge'){
  if(hookF&&seed.factOne){firstHook=AW_HOOKS[awPick(seed)]+' '+seed.factOne;parts.push({opt:3,lines:[firstHook,''],ch:{src:'2단계',what:'맨 앞에 후크 한 줄을 추가: "'+awCut(firstHook,40)+'"',why:'내 상위 글의 '+pct(hookF)+'가 강한 말투 후크를 썼습니다'}});}
  lead=['오늘 10분 안에 할 일','“'+(seed.hookTitle||'')+'” 글을 보고,',seed.practiceShort||'',''];
 }else{
  lead=[].concat(seed.hookKo?[seed.hookKo,'']:[],['나: '+((seed.bubble&&seed.bubble.length<=40)?seed.bubble:(t+' 알려줘')),'AI: 네, 정답 3페이지 드렸어요.','나: …그래서 뭐였지?',''],(seed.closer&&!seed.tmp)?[seed.closer,'']:[]);
 }
 /* 1단계 해외 인기글 분석: 숫자가 든 사실을 앞세우고(후크가 없을 때), 반응이 큰 해외 글의 질문형 끝맺음을 따른다 */
 var numF=gf('number');
 if(numF&&angle==='adapt'&&!firstHook&&seed.factOne&&/\d/.test(seed.factOne)){parts.push({req:true,first:true,lines:[seed.factOne,''],ch:{src:'1단계',what:'숫자가 든 사실을 첫 줄에 앞세움: "'+awCut(seed.factOne,36)+'"',why:'해외 반응 상위 '+ga.k+'건 중 '+numF.topCount+'건('+gp(numF)+')의 제목이 숫자를 담았습니다(나머지 '+Math.round(numF.restRate*100)+'%)'}});parts.push({opt:3,lines:[seed.hookKo,''],ch:null});lead=[];}
 else if(numF&&firstHook&&/\d/.test(firstHook))parts.push({req:true,lines:[],ch:{src:'1단계',what:'숫자가 든 사실을 첫 줄에 유지',why:'해외 반응 상위 '+ga.k+'건 중 '+numF.topCount+'건('+gp(numF)+')의 제목이 숫자를 담았습니다'}});
 if(lead.length)parts.push({req:true,lines:lead,ch:null,pos:angle==='adapt'?'afterHook':'lead'});
 if(proof)parts.push({opt:2,lines:[proof,''],ch:{src:'1단계',what:'해외 반응 수치 한 줄을 추가: "'+proof+'"',why:'이번 1단계 조사에서 읽은 글감 수치입니다(관측 시점의 누적값이며 사실 확인이 아님)'}});
 if(listF&&seed.factLines&&seed.factLines.length>=2&&angle!=='joke'){parts.push({opt:2,lines:seed.factLines.slice(0,3).map(function(x,i){return (i+1)+'. '+x;}).concat(['']),ch:{src:'2단계',what:'핵심 사실을 번호 목록으로 정리',why:'내 상위 글의 '+pct(listF)+'가 번호·숫자 목록형이었습니다'}});}
 if(toolF&&seed.github&&seed.github.name&&angle!=='joke'){parts.push({opt:2,lines:['도구: GitHub '+seed.github.name,''],ch:{src:'2단계',what:'GitHub 저장소 이름을 본문에 넣음: '+seed.github.name,why:'내 상위 글의 '+pct(toolF)+'가 GitHub·도구를 언급했습니다'}});}
 var qF=gf('question'),tail=angle==='adapt'?['',seed.closer]:angle==='challenge'?['','해보고 결과를 댓글로 알려주세요.']:['','(참고한 해외 글: '+(seed.platform||'')+' '+(seed.author||'')+')'];
 if(qF&&angle!=='joke'){parts.push({opt:1,lines:[],tailQ:true,ch:{src:'1단계',what:'끝에 질문 한 줄을 추가: "여러분 쪽은 어때요?"',why:'해외 반응 상위 '+ga.k+'건 중 '+qF.topCount+'건('+gp(qF)+')의 제목이 질문형이었습니다(표본이 작아 약한 신호)'}});}
 /* 팔로워 성장: 독자가 이 계정을 다시 볼 이유(다음에 얻을 것)를 끝에 한 줄 넣는다. 모든 글 방향에 적용하고, 500자를 넘으면 다른 선택 항목보다 나중에 뺀다. */
 var fg=ctx&&ctx.fg&&ctx.fg.line?ctx.fg:null;
 if(fg)parts.push({opt:1,lines:[],tailF:String(fg.line),ch:{src:'팔로워 성장',what:'끝에 다음에 얻을 것 한 줄을 추가: "'+awCut(fg.line,44)+'"',why:String(fg.why||'')}});
 function hasQ(ps){return ps.some(function(p){return p.tailQ;});}
 function assemble(ps){var order=[],hookP=ps.filter(function(p){return p.lines.length&&p.req&&(p.first||(p.ch&&/후크/.test(p.ch.what)));}),hookKo=ps.filter(function(p){return p.opt===3&&p.lines[0]===seed.hookKo;}),leadP=ps.filter(function(p){return p.pos;}),rest=ps.filter(function(p){return hookP.indexOf(p)<0&&hookKo.indexOf(p)<0&&leadP.indexOf(p)<0&&p.lines.length;});
  var seq=[];if(angle==='challenge'){seq=[].concat(rest.filter(function(p){return p.ch&&/후크/.test(p.ch.what);}),leadP,rest.filter(function(p){return !(p.ch&&/후크/.test(p.ch.what));}));}else if(angle==='adapt'){seq=[].concat(hookP,hookKo,leadP,rest);}else{seq=[].concat(leadP,rest);}
  var lines=[];seq.forEach(function(p){lines=lines.concat(p.lines);});var tl=tail.slice();if(hasQ(ps))tl=tl.concat(['','여러분 쪽은 어때요?']);var fp=ps.filter(function(p){return p.tailF;})[0];if(fp)tl=tl.concat(['',fp.tailF]);return title+'\n\n'+lines.concat(ex,tl).join('\n');}
 var live=parts.slice();while(awLen(assemble(live))>500){var worst=-1,wo=0;live.forEach(function(p,i){if(p.opt&&p.opt>wo){wo=p.opt;worst=i;}});if(worst<0)break;live.splice(worst,1);}
 var changes=live.filter(function(p){return p.ch;}).map(function(p){return p.ch;});
 var dropped=parts.filter(function(p){return p.ch&&live.indexOf(p)<0;}).map(function(p){return p.ch.what;});
 return {title:title,body:assemble(live),changes:changes,dropped:dropped,base:base};
}
