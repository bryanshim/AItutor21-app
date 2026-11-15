/* 내 스레드 인기 글 분석(규칙 기반). 화면과 서버가 같이 쓴다. 상관관계만 보며 인과를 말하지 않는다. */
var MA_FEATURES=[
 {key:'tool',label:'GitHub·오픈소스·도구 언급',re:/(github|깃허브|오픈\s?소스|\bstars?\b|스타\b|클론|repo|에이전트\s?\d)/i},
 {key:'list',label:'번호·숫자 목록형',re:/^\s*(\d+[.)]|#+\s|[①-⑩])|\d+\s*(개|가지|단계|일|%)|TOP\s?\d+/i},
 {key:'hook',label:'강한 말투 후크(미쳤다, 결론부터 등)',re:/(미쳤|진짜|충격|결론부터|이거야|ㅋㅋ|대박|\bf\*?cking\b|can't believe)/i},
 {key:'question',label:'질문형',re:/\?|까\s*$/},
 {key:'meta',label:'(by 메타) 표기',re:/\(by 메타\)/},
 {key:'company',label:'유명 회사·인물 이름',re:/(팔란티어|palantir|y combinator|구글|google|openai|anthropic|엔비디아|nvidia|테슬라|garry)/i},
 {key:'security',label:'보안·해킹',re:/(보안|해킹|해커|red team|공격|방어|침투)/i},
 {key:'ontology',label:'온톨로지·그래프',re:/(온톨로지|지식\s?그래프|컨텍스트\s?그래프|ontology)/i}
];
var MA_STOP={'그냥':1,'이거':1,'the':1,'and':1,'for':1,'this':1,'that':1,'with':1,'메타':1,'오늘':1,'있는':1,'하는':1};
function maLastViews(p){var ms=((p&&p.metrics)||[]).filter(function(m){return m&&m.observedAt&&m.views!=null;}).slice().sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);});return ms[0]?{views:ms[0].views,at:ms[0].observedAt}:null;}
function maTokens(t){var out={};String(t||'').toLowerCase().replace(/[가-힣]{2,}|[a-z]{3,}/g,function(w){if(!MA_STOP[w])out[w]=1;return w;});return Object.keys(out);}
function maAnalyze(posts){
 var obs=(posts||[]).map(function(p){var v=maLastViews(p);return v?{p:p,title:String(p.title||''),views:v.views,at:v.at}:null;}).filter(Boolean).sort(function(a,b){return b.views-a.views;});
 var n=obs.length;if(n<6)return {ok:false,n:n,reason:'조회 관측이 있는 글이 '+n+'건뿐이라 비교할 수 없습니다(최소 6건).'};
 var k=Math.max(3,Math.min(10,Math.round(n/4))),top=obs.slice(0,k),rest=obs.slice(k);
 var feats=MA_FEATURES.map(function(f){var tc=top.filter(function(x){return f.re.test(x.title);}).length,rc=rest.filter(function(x){return f.re.test(x.title);}).length,tr=tc/top.length,rr=rest.length?rc/rest.length:0,d=tr-rr;
  return {key:f.key,label:f.label,topCount:tc,topRate:tr,restCount:rc,restRate:rr,diff:d,flag:d>=0.25&&tc>=2?'top':d<=-0.25&&rc>=2?'rest':null};});
 var w={};top.forEach(function(x){var wt=Math.log10(x.views+10);maTokens(x.title).forEach(function(t){w[t]=(w[t]||0)+wt;});});
 var restTok={};rest.forEach(function(x){maTokens(x.title).forEach(function(t){restTok[t]=(restTok[t]||0)+1;});});
 var words=Object.keys(w).filter(function(t){return (restTok[t]||0)<=1;}).sort(function(a,b){return w[b]-w[a];}).slice(0,24);
 var take=[];feats.filter(function(f){return f.flag;}).sort(function(a,b){return Math.abs(b.diff)-Math.abs(a.diff);}).forEach(function(f){take.push(f.flag==='top'?'상위 '+top.length+'건 중 '+f.topCount+'건('+Math.round(f.topRate*100)+'%)이 "'+f.label+'"를 담았고, 나머지 '+rest.length+'건에서는 '+Math.round(f.restRate*100)+'%입니다.':'"'+f.label+'"는 나머지 글에 더 많습니다(상위 '+Math.round(f.topRate*100)+'%, 나머지 '+Math.round(f.restRate*100)+'%).');});
 var fl=function(key){var f=feats.filter(function(x){return x.key===key;})[0];return f&&f.flag==='top';};
 var angle,why;
 if(fl('tool')||fl('list')||fl('security')||fl('ontology')){angle='challenge';why='조회가 높은 글이 도구·목록·보안 주제의 정보형이라, 바로 해볼 수 있는 "10분 실습 챌린지형"을 먼저 권합니다.';}
 else if(fl('company')||fl('hook')){angle='adapt';why='유명 회사·인물과 강한 후크가 상위 글에 많아, 해외 글을 각색하는 "해외 글 각색형"을 먼저 권합니다.';}
 else if(fl('question')||fl('meta')){angle='joke';why='질문형·짧은 글이 상위에 많아 "일상 공감 개그형"을 먼저 권합니다.';}
 else{angle='adapt';why='뚜렷한 패턴이 없어 기본값 "해외 글 각색형"을 권합니다.';}
 var metaTop=feats.filter(function(x){return x.key==='meta';})[0];
 return {ok:true,n:n,k:top.length,top:top.map(function(x){return {id:x.p.id,title:x.title,views:x.views,at:x.at,permalink:x.p.permalink||null};}),restCount:rest.length,features:feats,words:words,wordWeights:w,takeaways:take,angle:angle,angleWhy:why,
  caveat:'게시 후 경과 시간이 글마다 다르고 조회수는 관측 시점의 누적값이라 이 결과는 상관관계일 뿐 원인이 아닙니다. 일부 값은 인사이트의 축약 표기(1.8만, 9.3천)를 환산한 근사값입니다. 조회 관측이 있는 글 '+n+'건 기준입니다.',
  metaNote:metaTop&&metaTop.topCount===0?'상위 '+top.length+'건에는 "(by 메타)" 표기 글이 한 건도 없습니다(서명 때문이 아니라 글 유형 차이일 수 있음).':null};
}
function maSeedBonus(seed,an){
 if(!an||!an.ok)return {bonus:0,hits:[]};var txt=[seed.hookTitle,seed.sourceTitle,(seed.tags||[]).join(' ')].join(' '),toks=maTokens(txt),hits=toks.filter(function(t){return an.words.some(function(w){return t===w||(w.length>=3&&t.length>=2&&(w.indexOf(t)===0||t.indexOf(w)===0));});});
 return {bonus:Math.min(20,hits.length*5),hits:hits.slice(0,5)};
}

/* 1단계 해외 인기글 분석: 해외 글감 중 반응이 큰 글의 제목 특징을 찾는다. 플랫폼마다 단위가 달라 기준값 대비 배율로 비교한다. */
var GA_REF={'Hacker News':300,Telegram:3000,'dev.to':150,GitHub:1500,X:100000,Threads:20000};
var GA_FEATURES=[
 {key:'number',label:'제목에 숫자',re:/\d/},
 {key:'question',label:'제목이 질문형',re:/\?|까\s*$/},
 {key:'company',label:'유명 회사·기관 이름',re:/(구글|google|openai|anthropic|엔비디아|nvidia|세계은행|world bank|버클리|berkeley|하버드|스탠퍼드|mit\b|뉴욕타임스|microsoft|meta\b)/i},
 {key:'contrast',label:'경고·반전 표현',re:/(말고|아니라|꺼진다|숨겨|부숴|티는 내지|틀렸다면|막은|의미 없다|못 쓴다|함정)/},
 {key:'tool',label:'GitHub·오픈소스·도구',re:/(github|깃허브|오픈\s?소스|스킬|툴|도구)/i}
];
function gaPop(s){var m=s.metrics||{},v=m.views!=null?m.views:(s.hn&&s.hn.points!=null?s.hn.points:null);return v;}
function gaAnalyze(seeds){
 var arr=(seeds||[]).map(function(s){var v=gaPop(s);if(v==null)return null;var ref=GA_REF[s.platform]||300;return {s:s,title:String(s.hookTitle||s.sourceTitle||''),idx:v/ref,v:v};}).filter(Boolean).sort(function(a,b){return b.idx-a.idx;});
 var n=arr.length;if(n<6)return {ok:false,n:n,reason:'반응 수치가 있는 해외 글이 '+n+'건뿐이라 비교할 수 없습니다(최소 6건).'};
 var k=Math.max(3,Math.min(6,Math.round(n/3))),top=arr.slice(0,k),rest=arr.slice(k);
 var feats=GA_FEATURES.map(function(f){var tc=top.filter(function(x){return f.re.test(x.title);}).length,rc=rest.filter(function(x){return f.re.test(x.title);}).length,tr=tc/top.length,rr=rest.length?rc/rest.length:0,d=tr-rr;return {key:f.key,label:f.label,topCount:tc,topRate:tr,restCount:rc,restRate:rr,diff:d,flag:d>=0.15&&tc>=1?'top':d<=-0.15&&rc>=2?'rest':null};});
 var take=feats.filter(function(f){return f.flag==='top';}).sort(function(a,b){return b.diff-a.diff;}).map(function(f){return '해외 반응 상위 '+top.length+'건 중 '+f.topCount+'건('+Math.round(f.topRate*100)+'%)의 제목이 "'+f.label+'"를 담았고, 나머지 '+rest.length+'건은 '+Math.round(f.restRate*100)+'%입니다.';});
 return {ok:true,n:n,k:top.length,top:top.map(function(x){return {id:x.s.id,title:x.title,platform:x.s.platform,value:x.v,idx:Math.round(x.idx*100)/100};}),features:feats,takeaways:take,weak:n<20,caveat:(n<20?'표본이 작아 약한 신호입니다. ':'')+'플랫폼마다 단위(조회, 추천, 반응)가 달라 기준값 대비 배율로 비교한 것이고, 글이 올라온 시점도 달라 상관관계일 뿐 원인이 아닙니다. 해외 글 '+n+'건 기준입니다.'};
}


/* 2단계 조회 상위 글의 원인 후보 분석. 본문 전체(detail.text)와 게시 시각, 반응 수치를 쓴다.
 * 나이 통제: 상위 글과 24시간 안에 올라왔는데 조회가 5분의 1 이하인 글을 "같은 시기 낮은 글"로 따로 비교한다.
 * 관찰 자료라 원인을 확정하지 못하고, 강도는 "근거가 얼마나 일관되게 겹치는가"만 뜻한다. */
var MC_FEATS=[
 {key:'entity',label:'유명 회사·인물·제품 이름',re:/(팔란티어|palantir|y combinator|구글|google|antigravity|openai|anthropic|엔비디아|nvidia|garry|karpathy|gbrain|claude|chatgpt|테슬라|오픈클로)/i,why:'독자가 이미 아는 이름이 있으면 소재를 바로 알아보고 눌러 볼 이유가 생깁니다.'},
 {key:'tool',label:'GitHub·오픈소스·도구',re:/(github|깃허브|오픈\s?소스|\bstars?\b|스타\b|클론|repo|에이전트)/i,why:'바로 써 볼 수 있는 대상이라 저장·공유로 이어지기 쉽습니다.'},
 {key:'list',label:'번호·목록·TOP N 구조',re:/(^|\n)\s*(\d+[.)]|#+\s|[①-⑩]|\*\*\d+\.)|TOP\s?\d+|\d+\s*(개|가지|단계|일)\b/i,why:'훑어보기 쉽고 일부만 읽어도 얻는 것이 보여 끝까지 읽거나 저장하기 쉽습니다.'},
 {key:'offer',label:'무료·신청·혜택',re:/(무료|공짜|\bfree\b|신청|혜택|지원)/i,why:'행동할 이유가 분명한 소재입니다.'},
 {key:'hook',label:'강한 첫 줄(미쳤다, 이거야, I can\'t believe 등)',re:/(미쳤|충격|이거야|대박|ㅋㅋ|f\*?cking|can't believe)/i,first:true,why:'첫 줄에서 감정이나 놀람을 먼저 주어 멈춰 읽게 합니다.'},
 {key:'meta',label:'(by 메타) 서명',re:/\(by 메타\)/,why:'서명은 상위에 없고 나머지에만 많습니다. 서명이 조회를 낮춘다기보다, 서명 글이 직접 쓴 개그·정리형이라는 글 유형 차이로 보입니다.'}
];
function mcMed(a){a=a.filter(function(x){return x!=null&&isFinite(x);}).sort(function(x,y){return x-y;});if(!a.length)return null;var m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;}
function mcText(p){return String((p.detail&&p.detail.text)||p.title||'');}
function mcRate(list,fn){return list.length?list.filter(fn).length/list.length:0;}
function mcPct(x){return Math.round(x*100)+'%';}
function mcLetters(t){var a=(t.match(/[a-z]/gi)||[]).length,k=(t.match(/[가-힣]/g)||[]).length;return a>k*1.5;}
function maCauses(posts,opts){
 var o=opts||{};
 var rows=(posts||[]).map(function(p){var v=maLastViews(p);if(!v)return null;var pub=Date.parse(p.publishedAt||'');var lm=((p.metrics||[]).filter(function(m){return m&&m.likes!=null;}).slice().sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);})[0])||null;
  return {p:p,id:p.id,title:String(p.title||''),text:mcText(p),views:v.views,obsAt:Date.parse(v.at),pub:isFinite(pub)?pub:null,chars:(p.detail&&p.detail.chars)||null,hasText:!!(p.detail&&p.detail.text),rx:lm?{likes:lm.likes,replies:lm.replies,reposts:lm.reposts,shares:lm.shares,views:lm.views!=null?lm.views:v.views}:null};}).filter(Boolean).sort(function(a,b){return b.views-a.views;});
 var n=rows.length;if(n<6)return {ok:false,n:n,reason:'조회 관측이 있는 글이 '+n+'건뿐이라 원인 후보를 볼 수 없습니다(최소 6건).'};
 var withText=rows.filter(function(r){return r.hasText;}).length;
 if(withText<Math.ceil(n*0.7))return {ok:false,n:n,reason:'본문을 읽은 글이 '+withText+'건뿐입니다. 2단계 "내 글 확인 실행"으로 본문을 읽은 뒤 다시 보세요(제목만으로는 원인 후보를 말할 수 없습니다).'};
 var k=o.k||Math.max(3,Math.min(10,Math.round(n/4))),top=rows.slice(0,k),rest=rows.slice(k);
 var ctrlIds={};top.forEach(function(t){if(t.pub==null)return;rest.forEach(function(r){if(r.pub!=null&&Math.abs(r.pub-t.pub)<=24*3600e3&&r.views<=t.views/5)ctrlIds[r.id]=1;});});
 var ctrl=rest.filter(function(r){return ctrlIds[r.id];});
 var ctrlTops=top.filter(function(t){return t.pub!=null&&ctrl.some(function(r){return Math.abs(r.pub-t.pub)<=24*3600e3;});}).length;
 var kst=function(ms){return new Date(ms+9*3600e3).getUTCHours();};
 var defs=MC_FEATS.map(function(f){return {key:f.key,label:f.label,why:f.why,fn:function(r){var s=f.first?r.text.split('\n')[0]+' '+r.title.slice(0,80):r.text;return f.re.test(s);}};});
 defs.push({key:'english',label:'영어 원문 그대로',why:'해외에서 이미 반응이 큰 글을 원문으로 올린 경우입니다.',fn:function(r){return mcLetters(r.text);}});
 defs.push({key:'long',label:'본문 400자 이상(긴 글)',why:'정보량이 많은 긴 글입니다.',fn:function(r){return (r.chars||r.text.length)>=400;}});
 defs.push({key:'morning',label:'한국 시간 7~11시 게시',why:'출근·등교 시간대 게시입니다. 표본이 작아 약한 단서로만 봅니다.',fn:function(r){return r.pub!=null&&kst(r.pub)>=7&&kst(r.pub)<=11;}});
 var feats=defs.map(function(d){var tr=mcRate(top,d.fn),rr=mcRate(rest,d.fn),cr=ctrl.length>=3?mcRate(ctrl,d.fn):null;var dr=tr-rr,dc=cr==null?null:tr-cr,st=null;
  if(dr>=0.4&&(dc==null||dc>=0.25))st='강';else if(dr>=0.25||(dc!=null&&dc>=0.3))st='중';else if(dr>=0.15)st='약';else if(dr<=-0.25)st='반대';
  if(d.key==='morning'&&st==='강')st='약';
  return {key:d.key,label:d.label,why:d.why,topCount:top.filter(d.fn).length,topRate:tr,restRate:rr,restCount:rest.filter(d.fn).length,ctrlRate:cr,ctrlCount:ctrl.filter(d.fn).length,diff:dr,diffCtrl:dc,strength:st};});
 var tok=function(r){var out={};r.text.toLowerCase().replace(/[가-힣]{2,}|[a-z]{4,}/g,function(w){out[w]=1;return w;});return out;};
 var toks=rows.map(tok),df={};toks.forEach(function(t){Object.keys(t).forEach(function(w){df[w]=(df[w]||0)+1;});});
 var pairs=[],idx={};rows.forEach(function(r,i){idx[r.id]=i;});
 for(var i=0;i<top.length;i++)for(var j=i+1;j<top.length;j++){var a=toks[idx[top[i].id]],b=toks[idx[top[j].id]],sh=Object.keys(a).filter(function(w){return b[w]&&df[w]<=Math.ceil(n*0.2);});if(sh.length>=4)pairs.push({a:top[i].id,b:top[j].id,shared:sh.slice(0,6),aTitle:top[i].title,bTitle:top[j].title,aViews:top[i].views,bViews:top[j].views});}
 var topRx=top.filter(function(r){return r.rx&&r.rx.views>0;}).map(function(r){var v=r.rx.views;return {id:r.id,likeRate:r.rx.likes/v,replyRate:r.rx.replies/v,repostRate:r.rx.reposts/v,shareRate:r.rx.shares!=null?r.rx.shares/v:null};});
 var rx={n:topRx.length,like:mcMed(topRx.map(function(x){return x.likeRate;})),reply:mcMed(topRx.map(function(x){return x.replyRate;})),repost:mcMed(topRx.map(function(x){return x.repostRate;})),share:mcMed(topRx.map(function(x){return x.shareRate;})),shareOverLike:mcMed(topRx.map(function(x){return x.shareRate!=null&&x.likeRate>0?x.shareRate/x.likeRate:null;})),per:topRx};
 var dupT={},dups=0;rows.forEach(function(r){var key=r.title.slice(0,40);dupT[key]=(dupT[key]||0)+1;});Object.keys(dupT).forEach(function(k2){if(dupT[k2]>1)dups+=dupT[k2]-1;});
 var rec=rest.filter(function(r){return r.pub!=null&&r.obsAt-r.pub<24*3600e3;}).length;
 var cards=top.map(function(r){var ageD=r.pub!=null?(r.obsAt-r.pub)/86400e3:null,ft=feats.filter(function(f){var d=defs.filter(function(x){return x.key===f.key;})[0];return d&&d.fn(r);}).map(function(f){return f.label;});var x=rx.per.filter(function(q){return q.id===r.id;})[0]||null;
  return {id:r.id,title:r.title,views:r.views,pub:r.pub,pubKst:r.pub!=null?new Date(r.pub+9*3600e3).toISOString().slice(0,16).replace('T',' '):null,ageDays:ageD,chars:r.chars||r.text.length,tags:ft,likeRate:x?x.likeRate:null,shareRate:x?x.shareRate:null,replyRate:x?x.replyRate:null,permalink:r.p.permalink||null,fullText:r.text};});
 var strong=feats.filter(function(f){return f.strength==='강';}),mid=feats.filter(function(f){return f.strength==='중';});
 return {ok:true,n:n,k:top.length,restN:rest.length,ctrlN:ctrl.length,ctrlTops:ctrlTops,withText:withText,cards:cards,features:feats,pairs:pairs,rx:rx,strong:strong.map(function(f){return f.label;}),mid:mid.map(function(f){return f.label;}),dupCount:dups,recentRest:rec,
  ageNote:'나머지 글 '+rest.length+'건 중 '+rec+'건은 올린 지 24시간이 안 된 글이라 조회가 쌓일 시간이 없었습니다. 같은 시기 비교가 가능한 상위 글은 '+ctrlTops+'/'+top.length+'건뿐이고, 나머지 상위 글은 같은 시기에 올린 비교 글이 없습니다.',
  caveat:'관찰 자료라 원인을 확정하지 못합니다. 강도는 상위 글과 나머지(그리고 같은 시기에 올라온 조회가 5배 이상 낮은 글 '+ctrl.length+'건)에서 같은 방향으로 얼마나 겹치는지만 뜻합니다. 표본은 조회 관측 글 '+n+'건이고, 반응 수치는 상위 '+rx.n+'건만 읽었으며 칸 이름(좋아요·답글·리포스트·공유)은 아이콘 순서로 읽고 답글만 공개 페이지와 대조했습니다. 조회수 일부는 축약 표기를 환산한 근사값입니다.'};
}

if(typeof module!=='undefined'&&module&&module.exports){module.exports={maCauses:maCauses,gaAnalyze:gaAnalyze,maAnalyze:maAnalyze,maSeedBonus:maSeedBonus,maLastViews:maLastViews,MA_FEATURES:MA_FEATURES};}
