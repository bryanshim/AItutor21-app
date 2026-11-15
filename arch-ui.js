/* 시스템 구조 메뉴: 소스 구성 설명, 시스템 아키텍처, SW 구성도, HW/NW 구성도, 정보 아키텍처(메뉴 구조·데이터 구조).
 * 그림은 SVG로 직접 그린다(외부 라이브러리 없음). 내용은 이 앱의 실제 파일·경로·메뉴를 기준으로 적었다. */
var AR_C={blue:['#dbeafe','#1d4ed8'],green:['#dcfce7','#15803d'],amber:['#fef3c7','#b45309'],gray:['#f1f5f9','#475569'],violet:['#ede9fe','#6d28d9'],red:['#fee2e2','#b91c1c'],white:['#ffffff','#94a3b8']};
function arS(tag,attrs,kids){var e=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs||{}).forEach(function(k){e.setAttribute(k,attrs[k]);});(kids||[]).forEach(function(k){if(k)e.appendChild(k);});return e;}
function arSvg(w,h,label){var svg=arS('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':label,'font-family':'Malgun Gothic, Apple SD Gothic Neo, Noto Sans KR, sans-serif',style:'width:100%;height:auto;min-width:760px;display:block;background:#fff'});svg.appendChild(arS('rect',{x:0,y:0,width:w,height:h,fill:'#ffffff'}));svg.appendChild(arS('defs',{},[arS('marker',{id:'ar-head',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto-start-reverse'},[arS('path',{d:'M0 0L10 5L0 10z',fill:'#475569'})])]));return svg;}
function arCw(ch,fs){var c=ch.charCodeAt(0);return (c>=0x1100&&c<=0xD7FF||c>=0x3000&&c<=0x9FFF||c>=0xFF00)?fs*1.0:fs*0.56;}
function arWidth(s,fs){var w=0;Array.from(s).forEach(function(ch){w+=arCw(ch,fs);});return w;}
function arWrap(text,maxW,fs){var toks=String(text).split(/(?<= )|(?<=·)/),lines=[],cur='';toks.forEach(function(tk){if(arWidth(cur+tk,fs)<=maxW||!cur){if(arWidth(tk,fs)>maxW&&!cur){var part='';Array.from(tk).forEach(function(ch){if(arWidth(part+ch,fs)>maxW&&part){lines.push(part);part='';}part+=ch;});cur=part;}else cur+=tk;}else{lines.push(cur.trim());cur='';if(arWidth(tk,fs)>maxW){var p2='';Array.from(tk).forEach(function(ch){if(arWidth(p2+ch,fs)>maxW&&p2){lines.push(p2);p2='';}p2+=ch;});cur=p2;}else cur=tk;}});if(cur.trim())lines.push(cur.trim());return lines;}
function arText(svg,x,y,t,o){o=o||{};var e=arS('text',{x:x,y:y,'text-anchor':o.anchor||'middle','font-size':o.fs||11,'font-weight':o.bold?'700':'400',fill:o.fill||'#334155'});if(o.rot)e.setAttribute('transform','rotate('+o.rot+' '+x+' '+y+')');if(o.halo){e.setAttribute('stroke','#fff');e.setAttribute('stroke-width','3');e.setAttribute('paint-order','stroke');}e.textContent=t;svg.appendChild(e);return e;}
function arBox(svg,x,y,w,h,title,lines,c,dash,left){var col=AR_C[c||'gray'];svg.appendChild(arS('rect',{x:x,y:y,width:w,height:h,rx:8,fill:col[0],stroke:col[1],'stroke-width':1.5,'stroke-dasharray':dash?'6 4':''}));
 var ty=y+19;arWrap(title,w-14,13).forEach(function(l,i){arText(svg,left?x+10:x+w/2,ty+i*15,l,{bold:true,fs:13,fill:'#0f172a',anchor:left?'start':'middle'});ty+=i?15:0;});
 ty+=3;var n=0;(lines||[]).forEach(function(t){arWrap(t,w-16,10.5).forEach(function(l){n++;arText(svg,left?x+10:x+w/2,ty+n*14,l,{fs:10.5,anchor:left?'start':'middle'});});});}
function arGroup(svg,x,y,w,h,title,c){var col=AR_C[c||'gray'];svg.appendChild(arS('rect',{x:x,y:y,width:w,height:h,rx:10,fill:'none',stroke:col[1],'stroke-width':1.2,'stroke-dasharray':'7 5'}));arText(svg,x+12,y-6,title,{anchor:'start',bold:true,fs:12,fill:col[1],halo:true});}
function arLine(svg,pts,label,lp,o){o=o||{};var d=pts.map(function(p,i){return (i?'L':'M')+p[0]+' '+p[1];}).join(' ');svg.appendChild(arS('path',{d:d,fill:'none',stroke:o.color||'#475569','stroke-width':o.w||1.6,'stroke-dasharray':o.dash?'6 4':'','marker-end':o.noHead?'':'url(#ar-head)'}));if(label){var m=lp||pts[Math.floor(pts.length/2)];arText(svg,m[0],m[1],label,{fs:10.5,halo:true,fill:o.tc||'#1e293b',anchor:o.anchor||'middle',rot:o.rot});}}
function arDownload(svg,name){var clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.removeAttribute('style');var xml='<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(clone);var blob=new Blob([xml],{type:'image/svg+xml;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(u);},500);}
function arDownloadAll(){var parts=[['ar-sys','1. 시스템 아키텍처'],['ar-sw','2. SW 구성도'],['ar-net','3. HW/NW 구성도'],['ar-menu','4. 정보 아키텍처: 메뉴 구조'],['ar-data','5. 정보 아키텍처: 데이터 구조']],body=parts.map(function(p){var el=document.querySelector('#'+p[0]+' svg');if(!el)return '';var c=el.cloneNode(true);c.removeAttribute('style');c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width','1000');return '<h2>'+p[1]+'</h2>'+new XMLSerializer().serializeToString(c);}).join('\n');
 var html='<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>AItutor21 시스템 구조 그림 5장</title><style>body{font-family:Malgun Gothic,sans-serif;margin:24px;max-width:1100px}h1{font-size:22px}h2{margin-top:36px;font-size:17px}svg{max-width:100%;height:auto;border:1px solid #cbd5e1}</style></head><body><h1>AItutor21 AI교육 스튜디오 시스템 구조</h1><p>시스템 아키텍처, SW 구성도, HW/NW 구성도, 정보 아키텍처(메뉴·데이터) 5장.</p>'+body+'</body></html>';
 var blob=new Blob([html],{type:'text/html;charset=utf-8'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='AItutor21_시스템구조_그림5장.html';document.body.appendChild(a);a.click();setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(u);},500);}
function arFig(id,title,desc,svg,file,notes){var n=h('span',{class:'small',role:'status'});return h('div',{class:'card',id:id},[h('h2',null,title),h('p',{class:'small'},desc),h('div',{class:'jc-svgwrap'},svg),notes?h('ul',{class:'pl-sig'},notes.map(function(t){return h('li',null,t);})):null,h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){arDownload(svg,file);n.textContent='SVG 파일로 내려받았습니다.';}}},'SVG 파일로 저장'),n])]);}

/* ---------- 1. 시스템 아키텍처 ---------- */
function arSystem(){
 var s=arSvg(1090,690,'시스템 아키텍처');
 arBox(s,30,20,170,70,'대표(사용자)',['글을 고르고 결과를 복사','게시는 직접 승인'],'amber');
 arBox(s,225,20,270,70,'브라우저 화면(웹 앱)',['127.0.0.1:18767 접속','입력, 복사, 그림 붙여넣기'],'blue');
 arBox(s,540,20,260,70,'Aside 에이전트(작업 세션·루틴)',['정각 루틴, AI 글쓰기·다듬기','로그인이 필요한 읽기'],'violet');
 arLine(s,[[200,55],[225,55]],'');
 arBox(s,30,125,770,80,'화면 계층: index.html (단일 페이지, 화면 모듈 합본)',['27개 메뉴: 3단계 작업, JEV 공모전, 오피스·분석, 설명 · 1·2단계 분석과 글 만들기 규칙은 브라우저에서 실행(서버 호출 없음)'],'blue');
 arLine(s,[[360,90],[360,125]],'열기',[385,110]);
 arGroup(s,20,250,790,125,'로컬 서버: Node.js server.mjs (127.0.0.1만 수신, 외부 패키지 없음)','green');
 arBox(s,30,262,182,104,'상태·정적 파일 API',['/ , /api/state, /api/health','/api/posting, /api/export','/api/share.html'],'green');
 arBox(s,226,262,182,104,'작업 실행기 jobs.mjs',['조사 · 내 글 확인 · 원문 읽기 · 근거 확인','진행 로그, 중단, 기록 40개'],'green');
 arBox(s,422,262,182,104,'번역 translate.mjs',['/api/translate','기계 번역 + 파일 캐시'],'green');
 arBox(s,618,262,182,104,'요청·회의 API',['/api/inbox, /api/meetings','/api/attachments','/api/generated-image','/api/workbench/*'],'green');
 arLine(s,[[415,205],[415,250]],'fetch(JSON)',[470,232]);
 arGroup(s,20,425,790,120,'파일 저장(데이터베이스 없음)','amber');
 arBox(s,30,437,146,98,'inbox/',['글쓰기·승인 요청 파일'],'amber');
 arBox(s,186,437,146,98,'jobs/',['작업 기록 JSON','최근 40개'],'amber');
 arBox(s,342,437,146,98,'generated/ uploads/ meetings/',['그림, 첨부, 회의'],'amber');
 arBox(s,498,437,146,98,'보조 파일',['posting-paused.json','translate-cache.json','references.json'],'amber');
 arBox(s,654,437,146,98,'state.json',['앱 상태 원본','글감·내 글·지표·결정'],'amber');
 arLine(s,[[415,375],[415,425]],'읽기·쓰기(상태는 검증 후 교체)',[415,402]);
 arLine(s,[[800,55],[835,55],[835,486],[800,486]],'apply-*.mjs로 검증 후 추가만',[848,410],{rot:-90,dash:true});
 arGroup(s,860,150,215,500,'외부 공개 서비스(나가는 연결만)','gray');
 [['Hacker News (Algolia)','글·추천 수·댓글'],['GitHub API','저장소 별·라이선스·설명'],['Telegram t.me/s','공개 채널 글·조회수'],['dev.to API','글·반응 수'],['X syndication','좋아요·답글(조회수 없음)'],['Threads 공개 페이지','글 존재 확인만'],['번역 주소','기계 번역(공개 글만 전송)']].forEach(function(b,i){arBox(s,872,162+i*46,191,40,b[0],[b[1]],'gray');});
 arBox(s,872,490,191,44,'Threads 인사이트(로그인)',['에이전트만 읽음'],'violet',true);
 arBox(s,872,542,191,44,'ChatGPT 그림(로그인)',['사용자 탭에서 그림 생성'],'violet',true);
 arBox(s,872,594,191,44,'GitHub 저장소(비공개)',['소스 보관, 수동 업로드'],'violet',true);
 arLine(s,[[800,305],[860,305]],'HTTPS GET',[816,297]);
 arText(s,420,675,'실선 화살표: 앱이 직접 하는 일 · 점선: 에이전트·사람이 하는 일',{fs:11,fill:'#475569'});
 return s;
}
/* ---------- 2. SW 구성도 ---------- */
function arSw(){
 var s=arSvg(1000,720,'SW 구성도');
 arBox(s,20,20,370,160,'3단계 작업 화면 모듈(브라우저)',['global-ui.js(1단계 게시판·근거 고르기) · steps-ui.js(단계 표시줄·2단계) · writing-start.js(3단계 글 만들기) · plan-core.js·plan-ui.js(글 계획) · adapt-write.js(1·2단계 반영 문장) · mine-analysis.js·mine-cause-ui.js(인기글 분석·원인 후보) · result-posts.js(결과 글) · translate-ui.js(번역 표시)'],'blue',false,true);
 arBox(s,20,195,370,110,'JEV 공모전 화면 모듈',['jev-data.js·jev-core.js·jev-ui.js(보안·사업·AI 공부) · jev-cases-*.js(보안 사례·온톨로지) · jev-pack-data.js·jev-extra-ui.js(자료팩·예제·지시 목록) · arch-ui.js(이 화면)'],'violet',false,true);
 arBox(s,20,320,370,110,'오피스·분석 화면 모듈',['office-v2.js(메뉴·디자인) · decision-engine.cjs·decision-ui.js(결정 워크벤치) · analysis-ui.js · writing-ui.js · quality-ui.js · reference-ui.js'],'gray',false,true);
 arBox(s,20,445,370,120,'서버 모듈(Node.js)',['server.mjs(HTTP 경로) · jobs.mjs(조사·확인·읽기 작업) · translate.mjs(번역) · workbench-api.mjs · meetings.mjs(회의·첨부)'],'green',false,true);
 arBox(s,20,580,370,120,'데이터 반영·검사 도구',['apply-research.mjs · apply-mine.mjs(추가만, 검증 후 교체) · validate-state.mjs · test*.mjs 시험(격리 데이터로 실행)'],'amber',false,true);
 arBox(s,440,60,220,130,'sync-interactions.mjs',['index.html 기본 틀에 화면 모듈을 한 파일로 합치고 메뉴 탭을 등록'],'gray');
 arBox(s,440,330,220,130,'build-share.mjs',['public-approved.json을 개인정보 점검한 뒤 읽기 전용 공유 HTML 생성'],'gray');
 arBox(s,730,40,250,100,'index.html 운영 앱 화면',['화면 모듈이 모두 들어간 합본(약 0.6MB)'],'green');
 arBox(s,730,330,250,110,'공유 HTML(읽기 전용)',['개인정보 제외 스냅샷 · 서버 없이 열림 · 앱의 다운로드 버튼으로 제공'],'gray');
 arBox(s,730,480,250,90,'node server.mjs 실행',['127.0.0.1:18767에서 index.html 제공 + API'],'green');
 arBox(s,730,610,250,80,'state.json 등 데이터',['앱 상태 원본 · 반영 도구만 수정'],'amber');
 arLine(s,[[390,90],[440,95]],'');arLine(s,[[390,240],[415,240],[415,130],[440,130]],'');arLine(s,[[390,375],[425,375],[425,160],[440,160]],'합치기',[418,260],{anchor:'end'});
 arLine(s,[[660,100],[730,90]],'index.html 갱신',[695,70]);
 arLine(s,[[850,140],[850,250],[550,250],[550,330]],'공유본 원본',[700,242]);
 arLine(s,[[660,390],[730,385]],'HTML 생성',[695,372]);
 arLine(s,[[390,505],[730,520]],'서버로 실행',[560,500]);
 arLine(s,[[390,640],[730,650]],'반영·검사',[560,630]);
 arLine(s,[[855,570],[855,610]],'읽기·쓰기',[900,594]);
 arText(s,500,712,'화면 모듈은 import 없이 한 파일로 합쳐 실행되며 전역 함수를 공유합니다. 화면을 고칠 때는 각 *-ui.js를 고친 뒤 sync-interactions.mjs를 다시 실행합니다.',{fs:10.5,fill:'#475569'});
 return s;
}
/* ---------- 3. HW/NW 구성도 ---------- */
function arNet(){
 var s=arSvg(1000,640,'HW/NW 구성도');
 arGroup(s,20,60,610,430,'사용자 PC (Windows)','blue');
 arBox(s,45,100,250,105,'브라우저(Chrome)',['앱 탭: 127.0.0.1:18767','로그인 세션: Threads, GitHub, ChatGPT'],'blue');
 arBox(s,355,100,250,105,'Aside 에이전트(데스크톱)',['작업 세션 · 정각 루틴','브라우저 조작 · 명령 실행'],'violet');
 arBox(s,45,255,250,120,'Node.js 서버 server.mjs',['수신: 127.0.0.1:18767(루프백만)','외부 패키지 없음','자동 재시작 없음(start-server.cmd로 수동 실행)'],'green');
 arBox(s,355,255,250,120,'로컬 디스크(앱 폴더)',['state.json · inbox/ · jobs/ · generated/','소스, 기록 백업, 시험 파일'],'amber');
 arBox(s,45,405,560,50,'Wi-Fi 어댑터(사설 IP) → 공유기',['외부→PC 접속 경로 없음: 서버는 루프백에만 열려 있고 포트 포워딩도 하지 않음'],'gray');
 arLine(s,[[175,205],[175,255]],'HTTP(루프백)',[225,235]);
 arLine(s,[[355,150],[295,150]],'자동 조작',[325,140]);
 arLine(s,[[480,205],[480,255]],'apply-*.mjs 실행',[545,235]);
 arLine(s,[[295,315],[355,315]],'읽기·쓰기',[325,305]);
 arLine(s,[[175,375],[175,405]],'',null,{noHead:true});
 arBox(s,655,190,125,150,'공유기(NAT)',['나가는 연결만 허용','외부→PC 접속 없음'],'gray');
 arLine(s,[[630,265],[655,265]],'',null);
 arText(s,860,40,'인터넷 (HTTPS 443, 나가는 연결)',{fs:12,bold:true,fill:'#334155'});
 var ext=[[60,118,'공개 API 호스트','hn.algolia.com · api.github.com · t.me · dev.to · cdn.syndication.twimg.com · threads.com · translate.googleapis.com','gray'],[192,66,'GitHub(비공개 저장소)','소스 보관, 수동 업로드','gray'],[272,76,'Netlify 공유 사이트','정적 사이트, 서버 없음, 배포 중지 상태','gray'],[362,76,'Aside 클라우드','AI 모델 · 루틴 예약','violet'],[452,80,'ChatGPT·Threads(로그인)','그림 생성, 글 게시·인사이트(에이전트·사용자)','violet']];
 ext.forEach(function(e){arBox(s,820,e[0],165,e[1],e[2],[e[3]],e[4]);});
 arLine(s,[[780,265],[800,265]],'',null,{noHead:true});arLine(s,[[800,119],[800,492]],'',null,{noHead:true});
 [119,225,310,400,492].forEach(function(y){arLine(s,[[800,y],[820,y]],'');});
 arBox(s,20,545,960,80,'포트와 연결 요약',['18767/tcp: 서버(루프백만, 외부 노출 없음) · 나가는 443/tcp: 조사·번역·GitHub 업로드 · 들어오는 연결: 없음 · 외부에서 보려면 개인정보를 뺀 읽기 전용 HTML 파일을 사용(원격 접속 도구는 설치하지 않음)'],'red',false,false);
 return s;
}
/* ---------- 4a. 정보 아키텍처: 메뉴 구조 ---------- */
function arIaMenu(){
 var G=[['3단계 작업','조사 → 분석 → 글 만들기. 앱의 핵심 흐름',['1. 해외 인기글 분석','2. 내 스레드 글 분석','3. 스레드 글 자동화'],'blue'],
  ['JEV 공모전 준비','공모전 준비 교육과 자료',['보안 공부','보안 사례','온톨로지 그래프','공모전 자료팩','사업계획서 공부','AI 공부'],'violet'],
  ['오피스','20개 AI 역할, 회의, 전략 지시',['오피스','임원회의','전략지시'],'gray'],
  ['업무','보고, 결정, 분석·제안 기록',['보고·결정·결과','분석·제안 기록'],'gray'],
  ['성과','계정·글·첨부 성과',['기존 성과 분석','첨부 조회수 분석','게시물','링크드인 성과 분석'],'gray'],
  ['자료','참고 자료와 지식·컨텍스트 그래프',['레퍼런스','운영 원칙','업무플로우','지식그래프','컨텍스트그래프','연결상태'],'gray'],
  ['점검','자기평가와 지시 이행',['점검·자기평가','오늘 지시 목록','시스템 구조(이 화면)'],'green']];
 var y=20,pos=[];G.forEach(function(g){var hh=Math.max(58,34+g[2].length*15);pos.push([y,hh]);y+=hh+12;});
 var H=y+10,s=arSvg(1000,H,'정보 아키텍처: 메뉴 구조');
 arBox(s,20,H/2-40,150,80,'AItutor21 AI교육 스튜디오',['메뉴 27개'],'amber');
 G.forEach(function(g,i){var p=pos[i];arBox(s,230,p[0],170,p[1],g[0],[g[1]],g[3]);arLine(s,[[170,H/2],[200,H/2],[200,p[0]+p[1]/2],[230,p[0]+p[1]/2]],'',null,{noHead:false});
  var box=arS('rect',{x:440,y:p[0],width:330,height:p[1],rx:8,fill:'#fff',stroke:'#94a3b8','stroke-width':1.2});s.appendChild(box);
  g[2].forEach(function(it,k){arText(s,454,p[0]+22+k*15,(g[0]==='3단계 작업'?'':'· ')+it,{anchor:'start',fs:11.5,fill:'#0f172a'});});
  arLine(s,[[400,p[0]+p[1]/2],[440,p[0]+p[1]/2]],'',null);});
 arText(s,880,pos[0][0]+30,'1 → 2 → 3 순서로',{fs:11,bold:true,fill:'#1d4ed8'});arText(s,880,pos[0][0]+46,'눌러 이동(단계 표시줄)',{fs:11,fill:'#1d4ed8'});
 arLine(s,[[770,pos[0][0]+pos[0][1]/2],[800,pos[0][0]+pos[0][1]/2]],'',null,{dash:true});
 return s;
}
/* ---------- 4b. 정보 아키텍처: 데이터 구조 ---------- */
function arIaData(){
 var s=arSvg(1000,560,'정보 아키텍처: 데이터 구조');
 arBox(s,30,50,230,110,'글감 globalTopic.seeds',['출처·반응 수치 이력(history)','확인 상태, GitHub, 실습 코드','자동 수집 / 글 세트 구분'],'amber');
 arBox(s,30,205,230,80,'조사 기록 updates · candidates',['실행마다 추가·변동을 기록'],'amber');
 arBox(s,330,50,230,110,'내 Threads 글 posts',['본문 detail, 게시 시각','조회·좋아요·답글 이력 metrics[]'],'amber');
 arBox(s,330,205,230,80,'내 글 갱신 기록 mineUpdates',['추가·변동 건수와 실패 사유'],'amber');
 arBox(s,330,320,230,70,'계정 30일 지표 snapshots',['조회·고유·팔로워·반응'],'amber');
 arBox(s,640,50,330,100,'분석(저장하지 않고 열 때마다 계산)',['1단계 해외 인기글 분석 · 2단계 인기글·원인 후보 분석','→ 글 계획, 방향 추천, 초안 문장 변화'],'violet',true);
 arBox(s,640,185,330,100,'3단계 초안(브라우저 메모리)',['글 1개(유머형), 댓글, 그림 요청문, 바뀐 점 기록, 발행 전 검수','복사해서 사용'],'blue',true);
 arBox(s,640,320,330,70,'승인 요청 inbox/ 파일',['게시 승인 요청은 현재 서버가 거절(중단 중)'],'red');
 arBox(s,30,430,230,100,'임원회의 산출물',['drafts · decisions · analysisProposals','evidence · tasks · logs'],'gray');
 arBox(s,330,430,230,100,'역할·그래프',['agents 20 · knowledgeGraph · contextGraph','역할 계약과 근거 그래프'],'gray');
 arBox(s,640,430,330,100,'거버넌스·브랜딩·점검',['governance(게시 승인 원칙) · branding(앱 이름)','quality 점수 이력'],'gray');
 arLine(s,[[145,50],[145,22],[805,22],[805,50]],'1단계 입력: 해외 글 반응·제목 특징',[470,16]);
 arLine(s,[[560,100],[640,100]],'2단계 입력',[600,90]);
 arLine(s,[[805,150],[805,185]],'반영',[835,172]);
 arLine(s,[[805,285],[805,320]],'승인 요청(중단 중)',[900,308],{dash:true});
 arLine(s,[[145,205],[145,160]],'seed 추가',[185,185]);
 arLine(s,[[445,205],[445,160]],'글 추가·수치 쌓기',[500,185]);
 arLine(s,[[445,320],[445,285]],'계정 지표',[485,306]);
 arText(s,500,550,'모든 데이터는 state.json 한 파일에 있고, 조사·분석 결과는 반영 도구가 검증한 뒤 추가만 합니다(기존 글과 이력은 삭제하지 않음).',{fs:10.5,fill:'#475569'});
 return s;
}
/* ---------- 설명 ---------- */
var AR_FILES=[['화면 모듈(브라우저)','global-ui.js · steps-ui.js · writing-start.js · plan-core.js · plan-ui.js · adapt-write.js · mine-analysis.js · mine-cause-ui.js · result-posts.js · translate-ui.js','3단계 작업의 조사 게시판, 내 글 분석, 글 만들기, 번역 표시. 규칙 계산은 서버 없이 브라우저에서 합니다.'],
 ['JEV 화면·데이터','jev-core.js · jev-ui.js · jev-data.js · jev-cases-*.js · jev-pack-data.js · jev-extra-ui.js · arch-ui.js','공모전 준비 교육, 보안 사례, 온톨로지 그래프, 자료팩, 예제 도구, 지시 목록, 이 구조 화면.'],
 ['오피스·분석 화면','office-v2.js · decision-engine.cjs · decision-ui.js · analysis-ui.js · writing-ui.js · quality-ui.js · reference-ui.js','메뉴 틀과 디자인, 결정 워크벤치, 성과 분석, 점검·자기평가.'],
 ['서버(Node.js)','server.mjs · jobs.mjs · translate.mjs · workbench-api.mjs · meetings.mjs','127.0.0.1에서 화면과 API를 제공. 조사·확인·원문 읽기는 서버가 허용된 6개 호스트에만 요청.'],
 ['데이터 반영·검사 도구','apply-research.mjs · apply-mine.mjs · validate-state.mjs · merge-seeds.mjs','state.json에 추가만 하고 검증을 통과해야 교체. 실패하면 원본 유지.'],
 ['빌드·공유','sync-interactions.mjs · build-share.mjs · index.html · public-approved.json','모듈을 index.html로 합치고, 개인정보를 뺀 읽기 전용 공유 HTML을 만듭니다.'],
 ['시험','test.mjs · test-jobs.mjs · test-board.mjs · test-plan.mjs · test-adapt-write.mjs · test-mine*.mjs · test-jev*.mjs 등','임시 데이터 폴더와 다른 포트에서 실행해 운영 데이터를 건드리지 않습니다.'],
 ['데이터·기록','state.json · global-seeds.json · inbox/ · jobs/ · generated/ · uploads/ · meetings/ · 각종 *.backup-*','앱 상태와 요청·작업 기록. GitHub에는 개인 데이터를 올리지 않았습니다.']];
function vArch(){
 var root=h('div',{'data-v':'arch'});
 root.appendChild(h('h1',null,'시스템 구조: 소스 구성과 아키텍처'));
 root.appendChild(h('p',{class:'sub'},'AItutor21 AI교육 스튜디오가 어떤 파일로, 어떤 흐름으로 돌아가는지 설명하고 그림 5장(시스템 아키텍처, SW 구성도, HW/NW 구성도, 메뉴 구조, 데이터 구조)으로 보여 줍니다. 모든 그림은 실제 파일·경로·메뉴 기준이고 SVG로 저장할 수 있습니다.'));
 var jump=h('div',{class:'jev-track',role:'group','aria-label':'이 화면 안에서 이동'},[['ar-explain','소스 구성 설명'],['ar-sys','시스템 아키텍처'],['ar-sw','SW 구성도'],['ar-net','HW/NW 구성도'],['ar-menu','정보 아키텍처: 메뉴'],['ar-data','정보 아키텍처: 데이터']].map(function(x){return h('button',{class:'btn alt',type:'button',on:{click:function(){var e=document.getElementById(x[0]);if(e)e.scrollIntoView({behavior:'smooth',block:'start'});}}},x[1]);}));
 root.appendChild(jump);
 var allMsg=h('span',{class:'small',role:'status'});
 root.appendChild(h('div',{class:'st-basis'},[h('b',null,'파일로 받기'),h('p',{class:'small'},'그림 5장은 아래에 따로 있고 각각 SVG로 저장할 수 있습니다. 파일 하나로 보고 싶으면 이 버튼을 쓰세요.'),h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){arDownloadAll();allMsg.textContent='HTML 파일 1개로 내려받았습니다. 브라우저에서 열면 5장이 차례로 보입니다.';}}},'5장을 파일 하나로 저장(HTML)'),allMsg])]));
 var ex=h('div',{class:'card',id:'ar-explain'},[h('h2',null,'소스 구성 설명'),
  h('p',null,'한 줄 요약: 브라우저에서 도는 화면(HTML+JS)과 내 PC 안에서만 열리는 작은 Node.js 서버, 그리고 JSON 파일 하나(state.json)로 이루어진 로컬 앱입니다. 앱은 AI 모델을 직접 부르지 않고, AI가 필요한 일(글 다듬기, 로그인이 필요한 읽기)은 Aside 에이전트가 맡습니다.'),
  h('h3',null,'폴더의 파일 묶음'),
  h('div',{class:'gl-tw'},h('table',{class:'jc-t'},[h('thead',null,h('tr',null,['구분','파일','역할'].map(function(t){return h('th',null,t);}))),h('tbody',null,AR_FILES.map(function(r){return h('tr',null,r.map(function(c,i){return h('td',{class:i===1?'small':''},c);}));}))])),
  h('h3',null,'동작 흐름'),
  h('ol',{class:'pl-sig'},[h('li',null,'1단계 "조사 실행": 서버의 jobs.mjs가 Hacker News, GitHub, Telegram, dev.to, X, Threads(존재 확인)를 읽고 새 글을 게시판(글감)에 추가합니다. 반영 도구가 검증한 뒤 state.json에 추가만 합니다.'),h('li',null,'2단계 "내 글 확인 실행": 내 글의 공개 페이지를 확인하고, 조회수가 있는 글에서 인기 글의 특징과 원인 후보를 계산합니다(상관관계일 뿐 인과가 아님).'),h('li',null,'3단계: 근거 글을 고르고 버튼을 누르면 브라우저가 1·2단계 결과를 반영해 글 3개, 댓글, 그림 요청문을 만듭니다. 글 세트가 없는 글은 서버가 원문 일부를 읽고, 외국어는 번역합니다.'),h('li',null,'게시: 앱은 게시하지 않습니다. 승인 요청은 inbox/에 저장되고, 지금은 서버가 거절하도록 중단되어 있습니다.')]),
  h('h3',null,'설계 원칙'),
  h('ul',{class:'pl-sig'},[h('li',null,'추가만 반영: 기존 글·이력은 지우지 않고, 검증에 실패하면 원본을 바꾸지 않습니다.'),h('li',null,'서버는 127.0.0.1에만 열고, 요청 주소는 허용된 6개 호스트로 제한합니다(사용자 입력이 주소가 되지 않음).'),h('li',null,'확인 수준 표기: 읽은 범위(제목만 / 본문 / 검색 발췌)를 화면에 남기고, 수치는 관측 시점의 누적값으로만 씁니다.'),h('li',null,'공유본 분리: 외부 공유 HTML은 개인정보를 뺀 읽기 전용 스냅샷이며 로컬 앱과 동기화되지 않습니다.')]),
  h('h3',null,'실행과 수정 방법'),
  h('pre',{class:'jev-out'},'서버 실행:   node server.mjs   (http://127.0.0.1:18767/)\n화면 수정:   *-ui.js 수정 후 node sync-interactions.mjs\n시험:        node test.mjs, node test-jobs.mjs ...\n공유 HTML:   node build-share.mjs\n상태 검사:   node validate-state.mjs'),
  h('h3',null,'한계'),
  h('ul',{class:'pl-sig'},[h('li',null,'서버는 자동으로 다시 켜지지 않습니다(꺼지면 start-server.cmd 실행).'),h('li',null,'번역은 공개 번역 주소를 쓰는 기계 번역이며 검수되지 않습니다. 번역할 글 문장이 외부로 전송됩니다.'),h('li',null,'X 조회수와 Threads 인사이트 수치는 로그인이 필요해 앱이 읽지 못합니다.'),h('li',null,'외부 공유 사이트(Netlify)는 배포가 중지된 상태라 새 기능이 반영되지 않았습니다.')])]);
 root.appendChild(ex);
 root.appendChild(arFig('ar-sys','시스템 아키텍처','사람·브라우저·에이전트 → 화면 → 로컬 서버 → 파일 저장, 그리고 서버가 읽는 외부 공개 서비스.',arSystem(),'시스템_아키텍처.svg',['서버가 외부로 나가는 연결은 읽기(GET)뿐이고 게시·쓰기는 하지 않습니다.','로그인이 필요한 일(Threads 인사이트, ChatGPT 그림, 글 게시)은 서버가 아니라 사람 또는 에이전트의 브라우저에서 합니다.']));
 root.appendChild(arFig('ar-sw','SW 구성도','소스 모듈 묶음과 빌드(합치기)·공유·실행 흐름.',arSw(),'SW_구성도.svg',['index.html은 생성물입니다. 직접 고치지 말고 화면 모듈을 고친 뒤 sync-interactions.mjs로 다시 만드세요.']));
 root.appendChild(arFig('ar-net','HW/NW 구성도','내 PC 안의 구성과 네트워크 경계. 인바운드 연결이 없는 구조입니다.',arNet(),'HW_NW_구성도.svg',['PC 한 대에서 모두 돌아갑니다. 별도 서버·DB·클라우드 인프라는 쓰지 않습니다(Aside 클라우드는 에이전트용).','PC를 끄거나 재부팅하면 서버도 꺼집니다.']));
 root.appendChild(arFig('ar-menu','정보 아키텍처: 메뉴 구조','왼쪽 메뉴 27개가 7개 묶음으로 나뉜 구조.',arIaMenu(),'정보아키텍처_메뉴.svg'));
 root.appendChild(arFig('ar-data','정보 아키텍처: 데이터 구조','state.json의 주요 정보 덩어리와 1→2→3단계로 흐르는 정보.',arIaData(),'정보아키텍처_데이터.svg',['초안은 저장하지 않고 열 때마다 1·2단계 결과로 다시 만듭니다. 저장되는 것은 조사·분석 결과와 승인 요청 파일입니다.']));
 return root;
}
