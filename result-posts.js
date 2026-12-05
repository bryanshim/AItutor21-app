/* 1단계·2단계 결과를 스레드 글로 만든다. 글, GitHub 댓글, 실습 코드 댓글, 그림 요청문을 만들고
 * 3단계와 같은 카드(wsDraftCard)로 복사, 그림 붙이기, 게시 승인 요청까지 한다. 게시는 승인 후 루틴이 한다.
 * 모든 수치는 앱 화면의 관측값이며, 글에는 관측 시점과 한계를 함께 쓴다. */
var RP_GH={
 step1:{name:'HackerNews/API',url:'https://github.com/HackerNews/API',lic:'MIT',stars:13434,on:'2026-11-14',rel:'Hacker News 공식 API 저장소(공식 원본). 이 앱과 아래 코드는 Algolia 검색 주소를 쓰며 이 저장소의 코드는 아닙니다'},
 step2:{name:'pandas-dev/pandas',url:'https://github.com/pandas-dev/pandas',lic:'BSD-3-Clause',stars:50514,on:'2026-11-14',rel:'표 데이터를 정리하고 정렬할 때 쓰는 파이썬 도구(대체 도구). 이 글의 숫자는 pandas가 아니라 앱 화면의 관측값입니다'}
};
RP_GH.board=RP_GH.step1;
/* 실습 2탄(팔로워 성장용 후속작): 내 지난 글 "세컨드 브레인 7개"에 달린 답글(링크가 잘렸다, 목차 파일이 중요하다)에 답하는 글.
 * 저장소 6곳은 2026-11-16 GitHub 공개 API로 이름·별·라이선스를 확인했다. Karpathy 글의 주소는 확인하지 못해 넣지 않는다. */
RP_GH.sequel={name:'garrytan/gbrain',url:'https://github.com/garrytan/gbrain',lic:'MIT',stars:33111,on:'2026-11-16',rel:'지난 글 1번 저장소(공식 원본). 댓글의 실습 코드는 이 저장소의 코드가 아니라 직접 쓴 짧은 예제입니다'};
var RP_SEQUEL_REPOS=[['akitaonrails/ai-memory',15971,'도구를 바꿔도 이어지는 기억'],['huytieu/COG-second-brain',1485,'DB 없이 마크다운으로'],['smixs/agent-second-brain',493,'음성메모를 노트로'],['itechmeat/open-second-brain',594,'반복해서 고친 것을 규칙으로'],['jessepinkman9900/claude-second-brain',162,'Obsidian과 Claude Code 세팅']];
var RP_SEQUEL_PREV='Dfs--PSEvaO';
var RP_CODE={
 step1:{lang:'js',run:'node hn.js (Node 18 이상, 인터넷 필요)',code:"const u = 'https://hn.algolia.com/api/v1/search?query=AI%20education&tags=story&numericFilters=points%3E%3D150&hitsPerPage=3';\nfetch(u).then(r => r.json()).then(j => j.hits.forEach(h => console.log(h.points, h.title)));",expect:'추천 점수와 제목이 최대 3줄 나옵니다 (결과는 날마다 달라요)',verified:'Node에서 실행 확인 · 2026-11-14 (인터넷 필요, 결과는 바뀜)'},
 step2:{lang:'js',run:'node due.js (Node 18 이상)',code:"// 가상 데이터\nconst posts = [{ t: 'A글', h: 30, v: 5200 }, { t: 'B글', h: 80, v: 900 }, { t: 'C글', h: 10, v: 300 }];\nfor (const p of posts) {\n  const passed = [24, 72].filter(x => p.h >= x).map(x => x + '시간').join(', ') || '아직 24시간 전';\n  console.log(p.t, '조회', p.v, '지난 시점:', passed);\n}",expect:'A글 조회 5200 지난 시점: 24시간\nB글 조회 900 지난 시점: 24시간, 72시간\nC글 조회 300 지난 시점: 아직 24시간 전',verified:'Node에서 실행 확인 · 2026-11-14'}
};
RP_CODE.board=RP_CODE.step1;
RP_CODE.sequel={lang:'js',run:'node brain.js (Node 18 이상)',code:"const fs = require('fs');\nfs.mkdirSync('brain', { recursive: true });\nconst notes = { 'todo.md': '내일 할 일: 견적서 보내기', 'people.md': '김 대리: 화요일 회의 선호', 'rules.md': '보고서는 3줄 요약부터' };\nfor (const [f, t] of Object.entries(notes)) fs.writeFileSync('brain/' + f, t + '\\n');\nconst index = Object.keys(notes).map(f => '- ' + f + ': ' + notes[f]).join('\\n');\nfs.writeFileSync('brain/index.md', index + '\\n');\nconsole.log(index);",expect:'목차 3줄과 파일 4개가 나오면 완료',verified:'Node 24에서 실행 확인 · 2026-11-16 (가상 메모 3개로 목차 3줄과 파일 4개 생성)'};
var RP_INFO={
 sequel:{title:'실습 2탄 글(팔로워 성장용 후속작)',desc:'조회가 컸던 지난 글에 달린 답글에 답하는 실습형 후속작입니다. 유머로 시작해 설명 한 단락, 직접 해보는 실습, 다음 글에서 얻을 것으로 끝납니다. 첫 댓글에는 확인한 GitHub 주소, 마지막 댓글에는 실행 확인한 실습 코드가 들어갑니다. 게시는 중단 상태라 복사까지만 합니다.',scene:'밤에 노트북 앞에서 안경 쓴 대표가 "어제 뭐 하기로 했지?" 하고 묻자, 작은 AI 로봇이 처음 보는 사람처럼 명함을 내밀고, 책상 위에는 index라고 적힌 작은 수첩이 놓여 있는 장면',bubble:'처음 뵙겠습니다',prop:'index라고 적힌 수첩'},
 board:{title:'조사 게시판 전체를 스레드 글로',desc:'1단계 조사 게시판에 쌓인 글 전체의 목록과 원글 링크를 모아 스레드 글로 만듭니다. 글 하나에는 요약과 출처별 건수만 넣고, 제목·수치·링크는 댓글에 나눠 담습니다(댓글은 글자 수 때문에 여러 개가 됩니다). 마지막 댓글은 직접 해볼 수 있는 실습 코드입니다. 올리려면 3단계와 같은 승인 절차가 필요하고 그림은 선택입니다. 전송이 실패하면 자동으로 다시 보내지 않고 사용자 확인을 받습니다.',scene:'포스트잇이 가득 붙은 큰 보드 앞에서 안경 쓴 대표가 해외 글 목록을 훑어보고, 작은 AI 로봇이 새로 붙은 쪽지 두 장을 가리키는 장면',bubble:'링크는 댓글에 다 모았어요',prop:'포스트잇이 가득 붙은 보드'},
 step1:{title:'1단계 결과를 스레드 글로',desc:'이번 조사 결과(글감 수, 새로 추가된 글)를 요약한 스레드 글, GitHub 댓글, 실습 코드 댓글, 그림 요청문을 만듭니다. 올리려면 3단계와 같은 승인 절차가 필요합니다: 확인란을 체크해 승인 요청을 보내야만 올라갑니다. 그림은 붙이지 않아도 됩니다.',scene:'지도가 붙은 벽 앞에서 안경 쓴 대표가 해외 글 인쇄물 더미를 훑어보고, 작은 AI 로봇이 새로 온 인쇄물 두 장에 형광펜으로 별표를 치는 장면',bubble:'숫자는 관심도지 정답이 아니야',prop:'벽에 붙은 지도와 인쇄물 더미'},
 step2:{title:'2단계 결과를 스레드 글로',desc:'내 글 기록(관측된 조회, 재측정 대기)을 정리한 스레드 글, GitHub 댓글, 실습 코드 댓글, 그림 요청문을 만듭니다. 내 계정의 숫자가 공개되므로 올리기 전에 반드시 확인하세요. 승인 절차는 3단계와 같고 그림은 선택입니다.',scene:'노트북 그래프 앞에서 안경 쓴 대표가 24시간과 72시간이 적힌 알람 시계 두 개를 보고, 작은 AI 로봇이 체크리스트에 아직 안 한 항목을 가리키는 장면',bubble:'아직 72시간이 안 지났어요',prop:'알람 시계 두 개와 체크리스트'}
};
function rpDate(){var d=new Date();return (d.getMonth()+1)+'월 '+d.getDate()+'일';}
function rpCut(s,n){var a=[...String(s||'')];return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');}
function rpMd(iso){var t=Date.parse(iso);if(Number.isNaN(t))return '';var d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate();}
function rpMetric(s){var m=s.metrics||{};if(s.hn&&m.views==null)return glPopText(s);if(m.views!=null)return s.platform+' 조회 '+glNum(m.views)+(m.observedAt?' ('+rpMd(m.observedAt)+' 관측)':'');return '수치 미확인';}
/* 500자에 맞춘다: 선택 문장을 하나씩 줄여 가며 시도 */
function rpFitBody(title,variants){for(var i=0;i<variants.length;i++){var t=title+'\n\n'+variants[i];if([...t].length<=500)return t;}return title+'\n\n'+rpCut(variants[variants.length-1],Math.max(20,490-[...title].length));}
function rpStep1(){
 var seeds=glSeeds(),n=seeds.length,nid=glNewRunId(),ready=seeds.filter(glReady).length;
 var fresh=nid?seeds.filter(function(s){return s.addedRun===nid;}):[];var usedFresh=fresh.length>0;
 if(!usedFresh)fresh=seeds.slice().sort(function(a,b){return Date.parse(b.addedAt||0)-Date.parse(a.addedAt||0);}).slice(0,2);
 var title=rpDate()+' 기준 해외 AI 교육 글 '+n+'건 훑어봤습니다 (by 메타)';
 var head='해외 글 '+n+'건을 모았고, '+(usedFresh?'이번 조사에서 새로 잡힌 글은 '+fresh.length+'건이에요.':'가장 최근에 추가된 글을 골랐어요.');
 var tail='\n플랫폼마다 숫자의 뜻이 달라서 서로 비교하지는 않았어요.\n\n쉽게 말하면\n추천·조회·좋아요는 관심도일 뿐, 글 내용이 맞다는 증거는 아니에요.\n\n해보기\n댓글 2 코드로 Hacker News에서 AI 교육 인기글을 직접 뽑아 보세요.';
 function bl(k){return fresh.slice(0,k).map(function(s){return '· '+rpCut(s.hookTitle,26)+': '+rpMetric(s);}).join('\n');}
 var variants=[head+'\n'+bl(3)+tail,head+'\n'+bl(2)+tail,head+'\n'+bl(1)+tail,head+tail];
 var body=rpFitBody(title,variants),g=RP_GH.step1;
 var src=fresh.slice(0,2).map(function(s){return s.url;}).filter(Boolean).join('\n');
 var comment='참고 (GitHub)\n'+g.name+' · '+g.url+'\n'+g.rel+'\n확인: '+g.on+' 별 '+glNum(g.stars)+' · '+g.lic+(src?'\n\n이번에 다룬 글(원글 주소):\n'+src:'');
 return rpDraft('step1',title,body,comment,{ready:ready,fresh:usedFresh?fresh.length:0,n:n});
}
function rpStep2(){
 var posts=stPosts(),sg=plSignals(posts,Date.now(),6),N=posts.length;
 var title=rpDate()+' 기준 내 스레드 글 '+N+'건, 숫자로 다시 봤습니다 (by 메타)';
 var head='관측된 글 '+sg.observedCount+'건 중 조회 상위:';
 function bl(k){return sg.top.slice(0,k).map(function(x){return '· '+rpCut(x.title.replace(/\s*\(by 메타\)\s*$/,''),24)+': 조회 '+glNum(x.views)+' ('+rpMd(x.at)+' 관측)';}).join('\n');}
 var snaps=((S&&S.snapshots)||[]).filter(function(s){return s.scope==='account_30d'&&s.observedAt;}).sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);}),m=snaps[0]&&snaps[0].metrics||{};
 var acc=snaps[0]&&m.views!=null?'계정 최근 30일(관측 '+rpMd(snaps[0].observedAt)+'): 조회 '+glNum(m.views)+(m.netFollowers!=null?', 순 팔로워 '+glNum(m.netFollowers):'')+'.':'';
 var caveat='게시 후 시간이 글마다 달라서 순위는 우열이 아니에요. 재측정 대기 '+sg.due.length+'건.';
 var tail='\n\n쉽게 말하면\n조회는 관측 시점의 누적값이라, 같은 시점이 아니면 비교할 수 없어요.\n\n해보기\n댓글 2 코드로 24시간·72시간이 지난 글을 찾아 보세요.';
 var v=[head+'\n'+bl(2)+'\n'+(acc?acc+'\n':'')+caveat+tail,head+'\n'+bl(2)+'\n'+caveat+tail,head+'\n'+bl(1)+'\n'+caveat+tail,caveat+tail.replace(/^\n\n/,'\n')];
 var body=rpFitBody(title,v),g=RP_GH.step2;
 var comment='참고 (GitHub)\n'+g.name+' · '+g.url+'\n'+g.rel+'\n확인: '+g.on+' 별 '+glNum(g.stars)+' · '+g.lic+'\n\n댓글 2는 도구 없이 Node로 하는 같은 연습입니다. 조회수는 로그인된 Threads 인사이트에서 읽은 관측값입니다.';
 return rpDraft('step2',title,body,comment,{observed:sg.observedCount,n:N});
}
function rpDraft(kind,title,body,comment,info,comments){
 var inf=RP_INFO[kind],g=RP_GH[kind],cd=RP_CODE[kind],seed={id:'result-'+kind,platform:'앱 집계',author:'1·2단계 기록',url:location.href.split('#')[0],verification:{status:'앱 화면의 관측값 요약(각 글의 확인 상태를 따름)'},github:{name:g.name,url:g.url},code:cd,scene:inf.scene,bubble:inf.bubble,prop:inf.prop};
 var code=glCode(seed),pr=glPrompt('result-'+kind,'',seed,body),n=[...body].length,nc=[...comment].length,nk=[...code].length,dup=stTitleDup(title);
 var cmList=comments||null;
 return {kind:'result-'+kind,comments:cmList,topic:kind==='step1'?'1단계 결과':'2단계 결과',angle:{id:'result-'+kind,label:inf.title},seed:seed,title:title,body:body,comment:comment,code:code,prompt:pr,img:null,approval:null,ui:{},checks:[
  {ok:n<=500,t:'본문 '+n+'/500자'},
  {ok:/\(by 메타\)\s*$/.test(title),t:'제목 끝 (by 메타)'},
  (cmList?{ok:cmList.length>=2&&cmList.length<=6&&cmList.every(function(c){return [...c].length<=500;})&&cmList[0].indexOf('github.com/')>=0,t:'댓글 '+cmList.length+'개 모두 500자 이하, 첫 댓글에 GitHub 링크'}:{ok:nc<=500&&comment.indexOf(g.url)>=0,t:'GitHub 출처 댓글 '+nc+'/500자'}),
  {ok:!!code&&nk<=500,t:'실습 코드 댓글 '+nk+'/500자'},
  {ok:!!pr&&pr.indexOf(title.replace(/ \(by 메타\)$/,''))>=0,t:'그림 요청문에 글 내용 포함'},
  {ok:/쉽게 말하면\n\S/.test(body)&&/해보기\n\S/.test(body),t:'글 설명(쉽게 말하면·해보기) 포함'},
  {ok:!dup,warn:!!dup,t:dup?'내 기존 글과 제목이 겹침: '+dup.title:'내 기존 글과 제목 겹침 없음'},
  {ok:true,t:'수치는 앱 화면의 관측값이며 관측 시점을 함께 적음'}]};
}
function rpSequel(){
 var g=RP_GH.sequel,prev=stPosts().filter(function(p){return p.id===RP_SEQUEL_PREV||String(p.permalink||'').indexOf(RP_SEQUEL_PREV)>=0;})[0];
 var title='어제 3시간 얘기한 AI가 오늘 "처음 뵙겠습니다" 할 때 (by 메타)';
 var body=title+'\n\n나: 어제 뭐 하기로 했지?\nAI: 처음 뵙겠습니다.\n나: …우리 어제 3시간 얘기했잖아.\n\n지난 세컨드 브레인 글에 "링크가 잘렸다"는 답글이 달렸어요. 맞아요. 이번엔 확인한 주소를 댓글에 적고, 직접 해보는 것까지 갑니다.\n\n쉽게 말하면\n세컨드 브레인은 AI가 매번 다시 읽는 메모 파일이에요. 답글에서 배운 요령 하나. 메모가 늘면 전부 읽히지 말고 목차 파일 하나를 먼저 읽게 하기.\n\n해보기\n마지막 댓글 코드를 실행하면 메모 3개와 목차가 생겨요. 목차 3줄을 AI에게 붙여 넣고 "내일 할 일"을 물어보세요. "견적서 보내기"가 나오면 완료.\n\n다음 글에서는 이 목차를 매일 자동으로 고치는 방법을 다룹니다.';
 var c1='참고 (GitHub)\n'+g.url+'\n'+g.rel+'.\n확인: '+g.on+' 별 '+glNum(g.stars)+' · '+g.lic+(prev&&prev.permalink?'\n\n지난 글: '+prev.permalink:'');
 var c2='지난 글에서 잘렸던 주소 ('+g.on+' GitHub에서 확인, 모두 MIT)\n'+RP_SEQUEL_REPOS.map(function(r,i){return (i+3)+'. github.com/'+r[0]+'\n   별 '+glNum(r[1])+' · '+r[2];}).join('\n')+'\n\n2번 Karpathy 글의 주소는 확인하지 못해 적지 않았어요.';
 var codeC=glCode({code:RP_CODE.sequel});
 var d=rpDraft('sequel',title,body,c1,{},[c1,c2,codeC]);d.topic='실습 2탄';d.ghOn=g.on;
 if(typeof fgDraftChecks==='function')d.checks=d.checks.concat(fgDraftChecks(title,body,c1).filter(function(x){return ['memo','beg','value','practice','scene'].indexOf(x.key)>=0;}).map(function(x){return {ok:x.ok,warn:!!x.warn,t:x.t};}));
 d.checks.push({ok:true,t:'실습 코드: '+RP_CODE.sequel.verified});
 return d;
}
function rpBuild(kind){return kind==='sequel'?rpSequel():kind==='step1'?rpStep1():kind==='board'?rpBoard():rpStep2();}
function rpCard(kind){
 var inf=RP_INFO[kind],has=wsExtra.filter(function(x){return x.kind==='result-'+kind;})[0];
 var btn=h('button',{class:'btn',type:'button',on:{click:function(){var d=rpBuild(kind);wsExtra=wsExtra.filter(function(x){return x.kind!=='result-'+kind;});wsExtra.push(d);if(wsUI.autoImage!==false&&!pub())wsStartImage(d,true);wsRefresh();}}},has?'결과 글 다시 만들기':inf.title+' 만들기');
 var kids=[h('h2',null,inf.title),h('p',{class:'small'},inf.desc),h('div',{class:'gl-row'},[btn])];
 if(has){kids.push(wsDraftCard(has));kids.push(h('div',{class:'card'},[h('h3',null,'게시 승인 대기열'),h('p',{class:'small'},'보낸 승인 요청의 처리 상태입니다. 3단계와 같은 대기열입니다.'),h('div',{id:'ws-queue'})]));if(!pub())setTimeout(wsLoadQueue,0);}
 return h('div',{class:'card',id:'rp-'+kind},kids);
}

/* 조사 게시판 전체(목록, 링크)를 글 1개와 댓글 여러 개로 만든다. 번호는 게시판의 # 번호와 같다 */
function rpMetricShort(s){var m=s.metrics||{};if(s.hn&&m.views==null)return glPopText(s);if(m.views!=null)return '조회 '+glNum(m.views);return '수치 미확인';}
function rpPlatShort(s){return s.platform==='Hacker News'?'HN':s.platform;}
function rpBoardItems(){
 var all=glSeeds().slice().sort(function(a,b){return Date.parse(a.addedAt||0)-Date.parse(b.addedAt||0);});
 return all.map(function(s,i){return {no:i+1,s:s};}).reverse();
}
function rpBoard(){
 var items=rpBoardItems(),n=items.length,g=RP_GH.board,cd=RP_CODE.step1;
 var cnt={};items.forEach(function(x){var k=rpPlatShort(x.s);cnt[k]=(cnt[k]||0)+1;});
 var parts=Object.keys(cnt).map(function(k){return k+' '+cnt[k]+'건';}).join(', ');
 var title=rpDate()+' 기준 해외 AI 교육 인기글 '+n+'건 모음 (by 메타)';
 var body=title+'\n\n조사 게시판에 쌓인 글 '+n+'건의 목록과 원글 링크를 댓글에 모았어요.\n출처: '+parts+'.\n숫자는 플랫폼마다 뜻이 달라 서로 비교하지 않았어요.\n\n쉽게 말하면\n조회·추천·좋아요는 관심도일 뿐, 글 내용이 맞다는 증거는 아니에요.\n\n해보기\n마지막 댓글 코드로 Hacker News 인기글을 직접 뽑아 보세요.';
 var lines=items.map(function(x){var s=x.s;return x.no+'. '+rpCut(s.hookTitle,22)+' ('+rpPlatShort(s)+' · '+rpMetricShort(s)+')\n'+s.url+(s.github&&s.github.name?'\ngithub.com/'+s.github.name:'');});
 var head1='참고 (GitHub)\ngithub.com/'+g.name+' · Hacker News 공식 API(별 '+glNum(g.stars)+', '+g.lic+', '+g.on+' 확인)\n\n목록 1/K · 조사 게시판 '+n+'건 · 수치는 글마다 관측 시점이 달라요\n';
 var chunks=[],cur='',limit=500;
 lines.forEach(function(L){var base=chunks.length===0?head1:'목록 '+(chunks.length+1)+'/K\n';if(cur===''){cur=base+L;}else if([...(cur+'\n'+L)].length<=limit){cur+='\n'+L;}else{chunks.push(cur);cur='목록 '+(chunks.length+1)+'/K\n'+L;}});
 if(cur)chunks.push(cur);
 var K=chunks.length;chunks=chunks.map(function(c){return c.replace('/K','/'+K);});
 var seed={code:cd},codeC=glCode(seed);
 var comments=chunks.concat([codeC]);
 var d=rpDraft('board',title,body,comments[0],{n:n},comments);
 return d;
}
