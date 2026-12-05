/* JEV 추가 화면: 공모전 자료팩, 오늘 지시 목록, 예제 버튼, 온톨로지 직접 만들기 */
function jxSec(t,kids){return h('div',{class:'card'},[h('h2',null,t)].concat(kids));}
function jxCopy(label,text,cls){var n=h('span',{class:'small',role:'status'});return h('span',null,[h('button',{class:'btn'+(cls?' '+cls:''),type:'button',on:{click:function(){glCopy(text,n);}}},label),' ',n]);}
function jxTable(head,rows){return h('div',{class:'gl-tw'},h('table',{class:'jc-t'},[h('thead',null,h('tr',null,head.map(function(x){return h('th',null,x);}))),h('tbody',null,rows.map(function(r){return h('tr',null,r.map(function(c){return h('td',null,c);}));}))]));}
function jxLink(t,u){var s=safeUrl(u);return s?h('a',{href:s,target:'_blank',rel:'noopener noreferrer'},t):t;}
function jxTabs(cur){return h('div',{class:'jev-track',role:'group','aria-label':'JEV 공모전 준비 메뉴 이동'},[['jevsec','보안 공부'],['jevcase','보안 사례'],['jevonto','온톨로지 그래프'],['jevpack','공모전 자료팩'],['jevbiz','사업계획서 공부'],['jevai','AI 공부']].map(function(x){var p={class:'btn'+(x[0]===cur?'':' alt'),type:'button',on:{click:function(){if(x[0]!==cur)stGo(x[0]);}}};if(x[0]===cur)p['aria-current']='page';return h('button',p,x[1]);}));}
var jxUI={yt:'all'};
function vJevPack(){
 var D=JEV_PACK,root=h('div',{'data-v':'jev-pack'});
 root.appendChild(h('h1',null,'JEV 공모전 준비 · 공모전 자료팩'));
 root.appendChild(h('p',{class:'sub'},'AI 보안 창업공모전 사업계획서용 자료입니다. '+D.origin));
 root.appendChild(jxTabs('jevpack'));
 root.appendChild(jxSec('무엇을 확인했고 무엇은 못 했나',[jxTable(['항목','상태'],D.verify.map(function(v){return [v[0],h('span',null,[jevChip(v[2]==='ok'?'확인함':'주의',v[2]==='ok'?'ok':'warn'),' '+v[1]])];}))]));
 var rec=D.recruit.title+'\n'+D.recruit.body;
 root.appendChild(jxSec('1. 팀원 모집 문구',[h('pre',{class:'jev-out'},rec),jxCopy('모집 문구 복사',rec),h('p',{class:'small'},'공모전 이름, 마감, 팀 자격이 정해지면 마지막 줄을 바꾸세요. 게시는 하지 않습니다(글 등록 중단 중).')]));
 root.appendChild(jxSec('2. 사업계획서 뼈대',[h('p',null,D.plan.intro),jxTable(D.plan.head,D.plan.rows),jxCopy('뼈대 복사',D.plan.intro+'\n\n'+D.plan.head.join(' | ')+'\n'+D.plan.rows.map(function(r){return r.join(' | ');}).join('\n'))]));
 function bench(arr){return jxTable(['이름','설명','출처 수준·주의'],arr.map(function(b){return [b[0],b[1],b[2]?jevChip(b[2],'warn'):'-'];}));}
 root.appendChild(jxSec('3. 해외·국내 솔루션 벤치마킹',[h('h3',null,'해외'),bench(D.bench.overseas),h('h3',null,'국내'),bench(D.bench.domestic),h('p',{class:'small'},'회사 수치는 모두 자사 주장입니다. 가장 가까운 경쟁자(젠아이랩스 GuardTrail)와의 차별점은 따로 정리해야 합니다.')]));
 var ov=D.papers.overseas;
 root.appendChild(jxSec('4. 논문',[h('h3',null,'해외 (arXiv, 제목·제출일 확인함)'),jxTable(['번호','제목','주제','제출일','메모(초록 기준)'],ov.map(function(p){return [jxLink(p.id,p.url),p.title,p.topic,p.published,p.note||'-'];})),h('h3',null,'국내 (검색 결과 기준, 링크 미확인)'),h('ul',null,D.papers.domestic.map(function(p){return h('li',null,jxLink(p[0],p[1]));})),h('p',{class:'small'},D.papers.note),jxCopy('논문 목록 복사',ov.map(function(p){return 'arXiv '+p.id+' '+p.title+' ('+p.published+')\n'+p.url;}).join('\n'))]));
 var groups=[];D.youtube.forEach(function(v){if(groups.indexOf(v.g)<0)groups.push(v.g);});
 var ytBox=h('div');
 function paintYt(){ytBox.textContent='';groups.filter(function(g){return jxUI.yt==='all'||jxUI.yt===g;}).forEach(function(g){ytBox.appendChild(h('h3',null,g));ytBox.appendChild(h('ul',null,D.youtube.filter(function(v){return v.g===g;}).map(function(v){return h('li',null,[jxLink(v.t,v.u),h('div',{class:'small'},'채널: '+v.ch+' · 영상 페이지 제목: '+v.rt)]);})));});}
 var sel=h('select',{'aria-label':'유튜브 묶음'},[h('option',{value:'all'},'전체 '+D.youtube.length+'개')].concat(groups.map(function(g){var o=h('option',{value:g},g);if(jxUI.yt===g)o.selected=true;return o;})));
 sel.addEventListener('change',function(){jxUI.yt=sel.value;paintYt();});paintYt();
 root.appendChild(jxSec('5. 유튜브 링크 '+D.youtube.length+'개',[h('p',{class:'small'},'모두 실제로 존재하는 영상임을 확인했습니다. 영상 내용은 보지 않았으므로 인용 전에 직접 보세요.'),h('label',{class:'small'},['묶음 ',sel]),ytBox,jxCopy('유튜브 목록 복사',D.youtube.map(function(v){return '['+v.g+'] '+v.t+' '+v.u;}).join('\n'))]));
 root.appendChild(jxSec('6. AI 보안 교육 모듈(구성안)',[jxTable(['회차','내용','실습','확인 기준','오픈소스'],D.edu.rows),h('p',{class:'small'},D.edu.note)]));
 return root;
}
/* ---------- 오늘 지시 목록 ---------- */
var JX_TODAY={date:'2026-11-14 ~ 2026-11-15',basis:'세션 기록(요약 메모와 일자별 기억)에서 확인되는 지시만 적었습니다. 횟수는 "기록에서 확인되는 최소 횟수"이며, 압축되기 전 대화에서는 더 많이 말씀하셨을 수 있습니다.',
 items:[
 ['글 제목 첫 줄에 (by 메타) 표기',2,'15:42~15:54','완료','3단계 초안 제목 끝 표기. 그림에는 넣지 않음'],
 ['글마다 GitHub 오픈소스 링크와 짧은 실습 포함',2,'~20:42','완료','글 세트 필수 항목, 실습 코드는 Node 실행 확인 후 기록'],
 ['글 본문에 지시문이 복붙되지 않게, "쉽게 말하면"·"해보기" 문단',1,'20:53','완료','초안 자동 점검 항목'],
 ['그림 요청문은 방금 쓴 글 본문에서 만들기, 고정 장면 재사용 금지',2,'19:21, 21:21','완료','글감별 scene·bubble·prop'],
 ['그림은 글과 동시에 시작하고, 기다리는 동안 글·댓글을 바로 복사',1,'22:44','완료','3단계 맨 위 복사 줄'],
 ['해외 인기글 조사를 게시판으로 쌓고 수치 변화를 이력으로 표시',1,'21:40','완료','1단계 게시판, 갱신 기록'],
 ['메뉴를 1 해외 인기글 → 2 내 스레드 글 → 3 글 자동화 순서로',1,'21:40','완료','"3단계 작업" 그룹'],
 ['버튼을 누르면 대기시키지 말고 바로 실행하고 진행을 계속 보여 주기',2,'21:57, 22:44','완료','서버 작업 실행기, 진행 막대·로그'],
 ['조사 실행은 새 글 최소 1건과 가장 인기 있을 글 1건을 추가',2,'23:49, 00:31','완료(시험 통과)','모든 출처 조사 후 출처별 최고 1건 추가. 운영 앱에서 반복 실행 확인은 일부'],
 ['1단계 새 글로 3단계를 바로 시작, 1·2단계 결과를 스레드 글로',2,'00:04, 이후','완료','"이 결과로 3단계 글 만들기", 조사 게시판 전체 글'],
 ['3단계 추천이 1·2단계 결과를 반영하고 초안 문장이 실제로 바뀌게',3,'01:10, 01:32, 이후','완료','"1·2단계 결과 적용 과정" 카드, 바뀐 점 표시'],
 ['2단계에서 인기 글을 분석하고 원인을 파악',2,'이전, 01:48','완료(원인은 후보만)','원인 후보 분석 카드. 확정 불가를 명시'],
 ['근거 글 고르기에서 최근 조사 글이 위, 새 글도 고를 수 있게',1,'01:48','완료','신규 칩, 임시 초안'],
 ['글을 고르면 3단계 자동 만들기 바로 실행, 올릴 글을 만들어 주기',2,'02:01, 02:3x','완료','선택 즉시 시작. 자동 수집 글 6건에 글 세트 작성, 나머지는 원문 읽기'],
 ['글 등록(게시) 중단',1,'00:40','유지 중','게시 승인 요청은 서버가 거절'],
 ['전송 실패 시 다시 보내지 않고 재전송 전에 확인',2,'00:40','유지 중','에이전트 규칙에 기록'],
 ['JEV 보안 사례(Binance·PHP·Node.js)와 온톨로지 그래프',3,'23:16, 23:49, 00:46','완료','보안 사례 6건, 지식그래프·컨텍스트그래프, 판단 기록'],
 ['JEV 예제 버튼 자동 입력, 직접 만드는 예제 도구',3,'23:49, 00:46, 이번 턴','완료(이번 턴)','공모전 정보·도구 3종 예제 버튼, "내 그래프 만들기" 도구'],
 ['AI 보안 창업공모전 자료팩(팀원 모집, 사업계획서, 벤치마킹, 논문, 유튜브)',2,'23:58, 이번 턴','완료(이번 턴)','"공모전 자료팩" 메뉴'],
 ['오늘 지시 목록과 반복 횟수·완료 여부 화면',1,'00:46','완료(이번 턴)','이 화면'],
 ['3단계는 글 3개가 아니라 유머스러운 인기 글 1개만 만들기',1,'11/15 밤','완료(이번 턴)','올릴 글 1개, 인기 있을 만한 글 추천 버튼'],
 ['링크드인 성과 분석(게시량·검수·수치·주제)을 앱에 모두 반영',1,'11/15 밤','완료(이번 턴)','"링크드인 성과 분석" 메뉴, 발행 전 검수, 하루 게시 건수 표시'],
 ['앱 이름 AItutor21 AI교육 스튜디오',1,'17:45','완료',''],
 ['공유 주소를 개인정보 없는 최신 버전으로 유지',2,'18:04 외','막힘','Netlify 팀 크레딧 문제로 프로덕션 배포 중지. 마지막 반영은 21:46 버전']
 ]};
/* 2026-11-16 세션의 지시 목록. [지시, 최소 반복 횟수, 상태, 자기평가 점수(100점 만점), 반영한 것과 남은 것, 이번에 반영했는지]
 * 횟수는 세션 기록에서 확인되는 최소 횟수다. 점수는 작업자(Claude)의 자기평가이며 사용자의 평가가 아니다. */
var JX_SESSION={date:'2026-11-16',basis:'이번 작업 세션의 대화 기록에서 확인되는 지시만 적었습니다. 횟수는 기록에서 확인되는 최소 횟수이고, 점수는 작업자의 자기평가입니다(낮을수록 덜 끝난 일).',
 items:[
 ['프롬프트를 보여 주고, 입력하고, 글에 반영되게',6,'부분 완료(키 필요)',70,'1~5 화면 프롬프트 칸과 저장, 4번에서 글을 고르면 프롬프트에 들어가고, 버튼을 누르면 프롬프트와 참고할 글을 글쓰기 AI에 보내 새 글을 받도록 연결. 남은 것: OpenRouter 키가 만료돼 실제 AI 호출은 거절됨. 새 키를 저장해야 동작(그 전에는 규칙으로 조립한 초안이 나옴)',true],
 ['모든 화면 맨 위에 결론, 시사점(so what), 할 일',4,'완료',80,'핵심 5개 화면 맨 위에 질문·결론·그래서·지금 할 일. 남은 것: 나머지 화면은 예전 결론·추천 형식, 첨부 안쪽 글이 여전히 김',false],
 ['조회가 아니라 팔로워 중심으로 앱을 바꾸기',4,'완료(효과 미검증)',75,'3번 화면, 1만 회당 팔로우 계산, 운영 방침 10건, 지침 자동 첨부. 남은 것: 실제 팔로워가 느는지는 글을 올리고 24·72시간 값을 넣어야 확인됨',false],
 ['버튼을 누르면 실제로 글이 만들어지게, 새 글 만들기',6,'부분 완료(키 필요)',70,'4번 글 자동화 버튼, 원문 기사 읽기, 실습 2탄 글. 남은 것: 규칙 조립이라 문장이 어색할 수 있고, 실습 2탄은 주제 하나에 고정된 글',true],
 ['분석 결과를 게시판처럼 계속 저장',3,'완료',85,'메뉴별 분석 게시판(1~5), 붙여 주신 분석 4건 저장. 남은 것: 저장 버튼을 화면에서 눌러 보는 확인은 안 함',false],
 ['메뉴를 핵심에 맞게 정리, 순서 바꾸기',3,'완료',85,'1 조사, 2 내 글, 3 팔로워, 4 자동화, 5 판매. 4번 카드는 글 고르기가 먼저. 남은 것: 첨부 안쪽 문구에 옛 단계 번호가 남음',false],
 ['데이터 저장 위치, DB',3,'답변만 함',60,'JSON 파일 저장이라고 답함. DB는 아직 적용하지 않음(방법은 답변에 있음)',false],
 ['앱 실행',3,'완료',95,'서버 실행 중 http://127.0.0.1:18767/',false],
 ['GitHub 연결, 첫 화면에 그림과 작업 안내',3,'완료(이후 변경 미커밋)',75,'저장소 연결, README 그림·구성도. 남은 것: 이번 세션의 변경은 아직 커밋하지 않음, Mermaid 그림 표시는 확인 못 함',false],
 ['다른 사람 초대 방법',2,'답변함',90,'GitHub 협업자 초대 방법 안내',false],
 ['유료 강의 판매 목표, 5번 화면 결론',2,'완료(수요는 가설)',70,'5번 화면에 강의 주제 후보와 쓰는 방법. 남은 것: 강의 미등록, 문의·판매 기록 없음',false],
 ['분석 결과 한눈에를 1,000회당 팔로우 순으로',1,'완료',90,'분석 결과 한눈에 화면',false],
 ['해외 글 원문을 왜 못 읽는지 고치기',1,'완료',85,'연결된 기사 본문 읽기. 남은 것: X, Threads, 자동 읽기를 막는 사이트는 못 읽음',false],
 ['첨부를 기본으로 펼치기',1,'완료',90,'핵심 5개 화면',false],
 ['팔로워 1,000 목표 적용',1,'부분 완료',70,'3번 화면 목표 카드. 남은 것: 목표 숫자가 아직 가정(현재 값에서 1,000명 순증)이라 저장이 필요',false],
 ['Claude에서 배포해 다른 사람이 보게',1,'완료(예전 버전)',60,'공유 페이지 게시. 남은 것: 메뉴 정리 전 버전이라 다시 올려야 최신',false],
 ['글에 실습 코드 링크 넣기',1,'부분 완료',70,'실습 코드는 댓글에 넣고 실행 확인, GitHub 저장소 주소 6곳 확인. 남은 것: 코드만 따로 여는 링크는 공개 장소에 올려야 해서 안 함',false],
 ['지시 목록을 반복 횟수 순으로, 자기평가 점수와 함께',1,'완료',85,'이 화면',true],
 ['게시·댓글·팔로우·프로필 수정 금지, 분석 자동 추가는 기본 꺼짐',1,'유지 중',100,'게시 중단 유지, 자동 추가 꺼짐',false]
 ]};
function jxCls(s){return /^완료/.test(s)?'ok':/유지/.test(s)?'mid':'warn';}
function vJevToday(){
 var T=JX_TODAY,root=h('div',{'data-v':'jev-today'}),done=T.items.filter(function(i){return /^완료/.test(i[3]);}).length,rep=T.items.filter(function(i){return i[1]>=2;}).length,tot=T.items.reduce(function(a,i){return a+i[1];},0);
 root.appendChild(h('h1',null,'지시 목록, 반복 횟수, 자기평가'));
 /* 이번 세션(가장 최근) 지시: 많이 반복한 순, 100점 만점 자기평가 */
 var SS=JX_SESSION,avg=Math.round(SS.items.reduce(function(a,i){return a+i[3];},0)/SS.items.length),low=SS.items.slice().sort(function(a,b){return a[3]-b[3];})[0],most=SS.items.slice().sort(function(a,b){return b[1]-a[1];})[0];
 root.appendChild(h('div',{class:'st-basis','data-keep':'1'},[h('b',null,SS.date+' 지시 요약'),h('p',null,'지시 '+SS.items.length+'개, 자기평가 평균 '+avg+'점. 가장 많이 반복하신 지시는 "'+most[0]+'"('+most[1]+'회)이고, 점수가 가장 낮은 것은 "'+low[0]+'"('+low[3]+'점)입니다.'),h('p',{class:'small'},SS.basis)]));
 var srows=SS.items.slice().sort(function(a,b){return b[1]-a[1]||a[3]-b[3];}).map(function(i,n){return [String(n+1),i[0],h('b',null,i[1]+'회'),jevChip(i[2],jxCls(i[2])),h('b',{style:'color:'+(i[3]>=85?'#166534':i[3]>=70?'#92400e':'#b91c1c')},i[3]+'점'),i[5]?jevChip('이번에 반영','ok'):h('span',{class:'small'},'이전'),h('span',{class:'small'},i[4])];});
 root.appendChild(jxSec(SS.date+' 지시(많이 반복한 순)',[jxTable(['#','지시','최소 반복','상태','자기평가','이번 반영','반영한 것과 남은 것'],srows),jxCopy('목록 복사',SS.items.map(function(i){return i[0]+' | '+i[1]+'회 | '+i[2]+' | '+i[3]+'점';}).join('\n'))]));
 root.appendChild(h('p',{class:'sub'},'아래는 이전 기록입니다. '+T.date+' · '+T.basis));
 root.appendChild(h('div',{class:'st-basis'},[h('b',null,'요약'),h('p',null,'지시 '+T.items.length+'개 중 완료 '+done+'개, 유지 중 '+T.items.filter(function(i){return /유지/.test(i[3]);}).length+'개, 막힘 '+T.items.filter(function(i){return i[3]==='막힘';}).length+'개. 같은 지시를 2번 이상 반복하신 것이 '+rep+'개이고, 기록에서 확인되는 말씀 횟수는 합계 최소 '+tot+'회입니다.'),h('p',{class:'small'},'반복 횟수가 많은 지시는 한 번에 끝내지 못했다는 뜻이므로 먼저 확인합니다.')]));
 var rows=T.items.slice().sort(function(a,b){return b[1]-a[1];}).map(function(i,n){return [String(n+1),i[0],h('b',null,i[1]+'회'),i[2],jevChip(i[3],jxCls(i[3])),h('span',{class:'small'},i[4])];});
 root.appendChild(jxSec('지시별 반복 횟수와 완료 여부(많이 반복한 순)',[jxTable(['#','지시','최소 반복','말씀하신 때','상태','앱에서 확인할 곳'],rows),jxCopy('목록 복사',T.items.map(function(i){return i[0]+' | '+i[1]+'회 | '+i[3];}).join('\n'))]));
 return root;
}
/* ---------- 예제 버튼 ---------- */
var JX_CONTEST_EX={name:'예제: AI 보안 창업공모전(실제 공고 아님)',url:'',deadline:'예제: 2026-12-31 18:00 (공고로 확인할 것)',team:'예제: 2~5인, 학생·직장인 혼성 가능 여부 확인 필요',reuse:'예제: 기존 작품 재사용 가능 여부 확인 필요',deliver:'예제: 사업계획서 PDF, 데모 영상 3분, 발표 자료',criteria:'예제: 문제 정의 20, 기술성 30, 시장성 30, 팀 역량 20(배점은 공고로 확인)',format:'예제: 서류 심사 후 본선 발표 10분',tech:'예제: 특정 모델 필수 여부는 공고로 확인'};
function jxExBar(label,items,note){return h('div',{class:'jev-bar'},[h('b',{class:'small'},label+' ')].concat(items.map(function(x){return h('button',{class:'btn alt',type:'button',on:{click:x[1]}},x[0]);}),[note?h('span',{class:'small'},note):null].filter(Boolean)));}
(function(){
 var _c=jevContestCard;jevContestCard=function(){var card=_c();card.insertBefore(jxExBar('예제',[['예제 채우기',function(){var cur=jevContest();if(Object.keys(cur).some(function(k){return cur[k];}))jevSave('jev.contest.backup.v1',cur);jevSave(JEV_CK,JX_CONTEST_EX);jevRefresh();}],['직접 입력 되돌리기',function(){var b=jevLoad('jev.contest.backup.v1',null);jevSave(JEV_CK,b||{});jevRefresh();}],['모두 지우기',function(){jevSave(JEV_CK,{});jevRefresh();}]],'예제는 실제 공고가 아니라 입력 방법을 보여 주는 값입니다. 채우기 전 값은 "직접 입력 되돌리기"로 복구됩니다.'),card.children[3]||null);return card;};
 var _t=jevTriageTool;jevTriageTool=function(){var c=_t();var pre=[['의심스러운 로그인',{unauthorized:0.9,explained:0.1,evidence:0.8,asset:'critical',approved:false}],['정기 점검(정상)',{unauthorized:0.05,explained:0.95,evidence:0.1,asset:'normal',approved:false}],['애매한 경우',{unauthorized:0.5,explained:0.4,evidence:0.4,asset:'critical',approved:false}]];c.insertBefore(jxExBar('예제',pre.map(function(p){return [p[0],function(){jevUI.triage.a=Object.assign({},p[1]);jevRefresh();}];}),'누르면 아래 슬라이더 값이 바뀝니다.'),c.children[2]||null);return c;};
 var _e=jevEconTool;jevEconTool=function(){var c=_e();var pre=[['소규모 고객',{n:2000,tokens:1200,reviewPct:20,minutes:4,fee:1500000}],['기본 예시',{n:10000,tokens:1500,reviewPct:10,minutes:3,fee:3000000}],['대규모 고객',{n:100000,tokens:2000,reviewPct:5,minutes:3,fee:30000000}]];c.insertBefore(jxExBar('예제(모두 가정)',pre.map(function(p){return [p[0],function(){jevUI.econ=Object.assign({},jevUI.econ||{n:10000,tokens:1500,price:0.042,fx:1400,reviewPct:10,minutes:3,wage:15000,fee:3000000},p[1]);jevRefresh();}];}),'숫자는 사실이 아니라 가정입니다.'),c.children[2]||null);return c;};
 var _r=jevRequestTool;jevRequestTool=function(){var c=_r();var pre=[['보안 알림 분류',{state:'A login to the finance admin console succeeded from a new country at 03:12, right after 14 failed attempts. No travel notice exists for this user.',qs:[{id:'unauthorized',type:'noul',instructions:'The activity appears unauthorized',criteria:''},{id:'severity',type:'score',instructions:'How severe the risk is',criteria:'Informational\nSuspicious\nLikely compromise'},{id:'next_step',type:'choice',instructions:'What the analyst should do',criteria:'close: Benign, no action\nqueue: Needs human review\nact: Contain now'}]}],['송장 합계 검증',{state:'Invoice INV-204: line items total 1,240.00 but the stated total is 1,420.00. Vendor name matches an existing supplier.',qs:[{id:'total_mismatch',type:'noul',instructions:'The stated total does not match the line items',criteria:''},{id:'route',type:'choice',instructions:'Where the invoice should go',criteria:'approve: Totals are consistent\nreview: Needs a human check\nreject: Clearly invalid'}]}]];c.insertBefore(jxExBar('예제',pre.map(function(p){return [p[0],function(){jevUI.req={state:p[1].state,qs:JSON.parse(JSON.stringify(p[1].qs))};jevRefresh();}];}),'누르면 State와 질문이 채워집니다.'),c.children[2]||null);return c;};
})();
/* ---------- 온톨로지: 내 그래프 만들기 ---------- */
var JX_B_KEY='jev.build.v1',JX_TYPES=[['actor','행위자'],['asset','대상·자산'],['technique','수단·기법'],['control','통제·방어'],['outcome','결과'],['claim','주장(미확인)']];
var JX_LV=[['공식 문서','높음'],['논문(초록)','높음'],['보도','중간'],['제3자 정리','중간'],['회사 주장','낮음'],['내 해석','낮음']];
var JX_EX={nodes:[['n1','AI 에이전트','actor','내 해석'],['n2','송장 처리 업무','asset','내 해석'],['n3','합계 검증','control','논문(초록)'],['n4','사람 확인 분기','control','내 해석'],['n5','금액 불일치','outcome','논문(초록)'],['n6','"AI가 97% 자동화"','claim','회사 주장']],edges:[['n1','n2','수행한다','내 해석','2026-11-15','기획자','4개 워크플로우 정리'],['n3','n5','잡아낸다','논문(초록)','2026-11-15','개발자','MADP 초록 기준'],['n5','n4','넘긴다','내 해석','2026-11-15','기획자','검토 규칙 설계안'],['n6','n3','주장한다','회사 주장','2026-11-15','기획자','자사 수치, 검증 안 됨']]};
var jxB=jevLoad('jev.build.v1',{nodes:[],edges:[]});
function jxBSave(){jevSave(JX_B_KEY,jxB);}
function jxGrade(l){var m=JX_LV.filter(function(x){return x[0]===l;})[0];return m?m[1]:'낮음';}
function jxBSvg(){
 var N=jxB.nodes,W=210,H=54,GX=250,GY=96,cols=Math.min(3,Math.max(1,N.length)),pos={};N.forEach(function(n,i){pos[n[0]]={x:20+(i%cols)*GX,y:20+Math.floor(i/cols)*GY};});
 var rows=Math.ceil(N.length/cols)||1,svg=jcS('svg',{viewBox:'0 0 '+(40+cols*GX)+' '+(40+rows*GY),role:'group','aria-label':'내가 만든 지식그래프',style:'width:100%;height:auto;min-width:560px;display:block'});
 svg.appendChild(jcS('defs',{},[jcS('marker',{id:'jx-ar',viewBox:'0 0 10 10',refX:'9',refY:'5',markerWidth:'7',markerHeight:'7',orient:'auto-start-reverse'},[jcS('path',{d:'M0 0L10 5L0 10z',fill:'#475569'})])]));
 jxB.edges.forEach(function(e){var a=pos[e[0]],b=pos[e[1]];if(!a||!b)return;var ca={x:a.x+W/2,y:a.y+H/2},cb={x:b.x+W/2,y:b.y+H/2},p1=jcClip({x:a.x,y:a.y,w:W,h:H},cb),p2=jcClip({x:b.x,y:b.y,w:W,h:H},ca);svg.appendChild(jcS('line',{x1:p1.x,y1:p1.y,x2:p2.x,y2:p2.y,stroke:'#475569','stroke-width':'1.5','stroke-dasharray':jxGrade(e[3])==='높음'?'':'5 4','marker-end':'url(#jx-ar)'}));var t=jcS('text',{x:(p1.x+p2.x)/2,y:(p1.y+p2.y)/2-3,'text-anchor':'middle','font-size':'11',fill:'#334155',stroke:'#fff','stroke-width':'3','paint-order':'stroke'});t.textContent=e[2];svg.appendChild(t);});
 N.forEach(function(n){var p=pos[n[0]],col=JC_COL[n[2]]||JC_COL.claim,g=jcS('g',{});g.appendChild(jcS('rect',{x:p.x,y:p.y,width:W,height:H,rx:'8',fill:col[0],stroke:col[1],'stroke-width':'1.5','stroke-dasharray':n[2]==='claim'?'5 3':''}));var t=jcS('text',{x:p.x+W/2,y:p.y+22,'text-anchor':'middle','font-size':'13',fill:'#0f172a'});t.textContent=n[1].slice(0,16);g.appendChild(t);var s=jcS('text',{x:p.x+W/2,y:p.y+40,'text-anchor':'middle','font-size':'10.5',fill:col[1]});s.textContent=n[3]+' · '+jxGrade(n[3]);g.appendChild(s);svg.appendChild(g);});
 return svg;
}
function jcBuilderCard(){
 var box=h('div'),msg=h('span',{class:'small',role:'status'});
 function nm(id){var x=jxB.nodes.filter(function(n){return n[0]===id;})[0];return x?x[1]:id;}
 function paint(){box.textContent='';
  if(!jxB.nodes.length){box.appendChild(h('p',{class:'small'},'아직 노드가 없습니다. "예제 채우기"를 누르면 송장 검증 예제가 들어갑니다.'));return;}
  box.appendChild(h('div',{class:'jc-svgwrap'},jxBSvg()));
  box.appendChild(h('p',{class:'small'},'실선은 출처 등급이 높은 관계, 점선은 중간·낮은 관계입니다. 점선 상자는 확인되지 않은 주장입니다.'));
  box.appendChild(h('h3',null,'컨텍스트(판단 기록)'));
  var warn=[];box.appendChild(jxTable(['주장','출처 수준','등급','시점','담당','근거',''],jxB.edges.map(function(e,i){var g=jxGrade(e[3]);if(!e[4])warn.push(nm(e[0])+' → '+nm(e[1])+': 시점이 비어 있음');if(!e[6])warn.push(nm(e[0])+' → '+nm(e[1])+': 근거가 비어 있음');return [nm(e[0])+' '+e[2]+' '+nm(e[1]),e[3],jevChip(g,g==='높음'?'ok':g==='중간'?'mid':'warn'),e[4]||'-',e[5]||'-',e[6]||'-',h('button',{class:'btn alt',type:'button',on:{click:function(){jxB.edges.splice(i,1);jxBSave();paint();}}},'삭제')];})));
  if(warn.length)box.appendChild(h('div',{class:'err',role:'alert'},'채워야 할 곳: '+warn.join(' / ')));
  var low=jxB.edges.filter(function(e){return jxGrade(e[3])!=='높음';});
  var req=jevBuildRequest('Graph review: '+jxB.edges.map(function(e){return nm(e[0])+' '+e[2]+' '+nm(e[1])+' ['+e[3]+']';}).join('; '),low.slice(0,8).map(function(e,i){return {id:'edge_'+(i+1),type:'noul',instructions:'The claim "'+nm(e[0])+' '+e[2]+' '+nm(e[1])+'" is supported by enough evidence',criteria:''};}));
  var json=JSON.stringify(jxB,null,1),n2=h('span',{class:'small',role:'status'}),n3=h('span',{class:'small',role:'status'});
  box.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){glCopy(json,n2);}}},'그래프 JSON 복사'),n2,req.errors.length?h('span',{class:'small'},'Jev 질문: 높음이 아닌 관계가 없어 만들 질문이 없습니다.'):h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(req.json,n3);}}},'등급이 낮은 관계를 Jev 질문 JSON으로 복사'),n3]));
 }
 var a1=h('input',{type:'text','aria-label':'노드 이름',placeholder:'예: 합계 검증'}),a2=h('select',{'aria-label':'노드 유형'},JX_TYPES.map(function(t){return h('option',{value:t[0]},t[1]);})),a3=h('select',{'aria-label':'노드 출처 수준'},JX_LV.map(function(t){return h('option',{value:t[0]},t[0]);}));
 var e1=h('select',{'aria-label':'관계 출발'}),e2=h('input',{type:'text','aria-label':'관계 이름',placeholder:'예: 잡아낸다'}),e3=h('select',{'aria-label':'관계 도착'}),e4=h('select',{'aria-label':'관계 출처 수준'},JX_LV.map(function(t){return h('option',{value:t[0]},t[0]);})),e5=h('input',{type:'date','aria-label':'관측 시점'}),e6=h('input',{type:'text','aria-label':'담당 역할',placeholder:'예: 개발자'}),e7=h('input',{type:'text','aria-label':'근거',placeholder:'예: MADP 초록'});
 function rebuildSel(){[e1,e3].forEach(function(s){var v=s.value;s.textContent='';jxB.nodes.forEach(function(n){s.appendChild(h('option',{value:n[0]},n[1]));});if(v)s.value=v;});}
 var addN=h('button',{class:'btn',type:'button',on:{click:function(){var t=a1.value.trim();if(!t){msg.textContent='노드 이름을 입력하세요.';return;}if(jxB.nodes.length>=12){msg.textContent='노드는 12개까지입니다.';return;}var id='n'+(Date.now()%100000)+jxB.nodes.length;jxB.nodes.push([id,t,a2.value,a3.value]);a1.value='';jxBSave();msg.textContent='노드를 추가했습니다.';rebuildSel();paint();}}},'노드 추가');
 var addE=h('button',{class:'btn',type:'button',on:{click:function(){if(!e1.value||!e3.value||e1.value===e3.value){msg.textContent='서로 다른 두 노드를 고르세요.';return;}if(!e2.value.trim()){msg.textContent='관계 이름을 입력하세요.';return;}jxB.edges.push([e1.value,e3.value,e2.value.trim(),e4.value,e5.value,e6.value.trim(),e7.value.trim()]);e2.value='';jxBSave();msg.textContent='관계를 추가했습니다.';paint();}}},'관계 추가');
 var ex=h('button',{class:'btn alt',type:'button',on:{click:function(){jxB=JSON.parse(JSON.stringify(JX_EX));jxBSave();msg.textContent='송장 검증 예제를 넣었습니다.';rebuildSel();paint();}}},'예제 채우기'),clr=h('button',{class:'btn alt',type:'button',on:{click:function(){jxB={nodes:[],edges:[]};jxBSave();msg.textContent='모두 지웠습니다.';rebuildSel();paint();}}},'모두 지우기');
 rebuildSel();paint();
 return h('div',{class:'card jev-tool'},[h('h2',null,'내 그래프 만들기(예제 도구)'),h('p',{class:'small'},'노드(대상)와 관계를 직접 넣어 지식그래프를 만들고, 관계마다 출처 수준·시점·담당·근거를 적어 컨텍스트 기록을 만듭니다. 출처 수준이 회사 주장·내 해석이면 등급이 낮음으로 표시됩니다. 입력은 이 브라우저에만 저장됩니다.'),h('div',{class:'gl-row'},[ex,clr,msg]),h('h3',null,'1. 노드'),h('div',{class:'jev-grid'},[h('label',null,['이름 ',a1]),h('label',null,['유형 ',a2]),h('label',null,['출처 수준 ',a3])]),h('div',{class:'gl-row'},[addN]),h('h3',null,'2. 관계'),h('div',{class:'jev-grid'},[h('label',null,['출발 ',e1]),h('label',null,['관계 ',e2]),h('label',null,['도착 ',e3]),h('label',null,['출처 수준 ',e4]),h('label',null,['관측 시점 ',e5]),h('label',null,['담당 ',e6]),h('label',null,['근거 ',e7])]),h('div',{class:'gl-row'},[addE]),box]);
}
