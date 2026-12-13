/* 링크드인 성과 분석 메뉴 + 발행 전 검수(pk*). 이틀(11/14~15) 링크드인 게시물 성과 표를 분석한 결과를 앱에 옮긴 것이다.
 * 수치는 사용자가 붙여준 표를 합산한 값이며, 화면의 계산 확인 칸에서 다시 계산한다. 365일 전체 추세는 알 수 없다. */
var LKD={period:'2026-11-14 ~ 11-15 (분석 화면 기간은 365일, 목록은 "더 불러오기" 전까지만 붙여 넣음)',
 days:[['11/15',42,5793],['11/14',36,4299]],react:17,comments:0,reposts:3,saves:10,linkVisits:8,profileViews:8,newFollowers:0,top1:1607,top10:6353,low:{n:48,sum:1056},
 reach1:{imp:1607,reach:1165},inNet:[90,97,99],
 top:[['마다가스카르 교수님 썰("35명 중 32명이 그대로 복사")',1607,'텍스트'],['온톨로지 배우려다 서버 관리자로 전직할 뻔',1108,'텍스트'],['세컨드 브레인 링크 수정 글',615,'텍스트'],['연구자 무료 프로그램 신청법',528,'-'],['AI 탐지 오픈소스',494,'-'],['Claude Code + GitLab 협업 세팅',469,'텍스트(저장 2)'],['NVIDIA 에이전트 보안',354,'텍스트'],['JEV 판단 증거 시스템',302,'텍스트']]};
function lkdCalc(){var D=LKD,posts=D.days.reduce(function(a,d){return a+d[1];},0),imp=D.days.reduce(function(a,d){return a+d[2];},0),act=D.react+D.comments+D.reposts+D.saves;return {posts:posts,imp:imp,act:act,rate:act/imp*100,top1:D.top1/imp*100,top10:D.top10/imp*100,lowShare:D.low.sum/imp*100,lowN:D.low.n/posts*100,perPost:imp/posts,rep:(1-D.reach1.reach/D.reach1.imp)*100};}
var LKD_GOOD=[['장면 하나와 숫자 하나로 시작하는 텍스트 글','"35명 중 32명"(1,607회), "온톨로지 배우려다 서버 관리자"(1,108회). 노출 상위 10건 중 6건이 링크 미리보기 없는 텍스트 글입니다.'],['바로 쓸 수 있는 자료가 붙은 글','저장이 붙은 글: GitLab+Claude Code 세팅(2), 마인드맵 실습 3건(합계 4), 연구자 프로그램 신청법(1), 검사기 목록이 달린 마다가스카르 글(2).'],['전문 분야와 맞는 글','온톨로지 글은 1,108회였지만 반응·저장·프로필 조회가 0이라 읽고 지나간 글입니다. 노출이 전환으로 이어지지 않았습니다.']];
var LKD_BAD=[['AI 답변 잔여 문구가 그대로 게시됨','"이대로 복붙하면 돼", "원하면 더 독하게 써줄까?", "아직 게시하지 않았습니다", "(기존에 쓰신 전체 URL 입력)", "옵션 1/2/3", "글 세트를 만들면 코드가 들어가요". "AI 썼으면 티는 내지 마라" 연재와 정면으로 충돌합니다.'],['첫 댓글용 문구를 별도 게시물로 올림','"공식 자료", "새 앱 저장소", "첫 댓글" 글이 3~57회입니다.'],['같은 글 중복','세컨드 브레인 수정 글 2회(615/244), 마인드맵 글 2회(145/175), 로봇 저장소 글 3회, "(by 메타)" 변형 3종(2~15회).'],['자동 수집 글','"내용 미확인", "본문은 아직 읽지 않았고"가 적힌 글이 2~15회입니다. 읽지 않은 글을 소개하는 셈입니다.'],['캡션 없는 이미지와 주제 이탈','11/14 이미지 10건이 10~41회. 보험 홍보(8회), 모의투자(9회), 게임 빌드(155회, 인맥 내 97%).']];
var LKD_RULES=[['게시량 과다, 중복','3단계는 글 1개만 만듭니다. 화면에 오늘 올린 글 수와 권고(하루 1~2건)를 표시하고, 내 기존 글과 제목이 겹치면 경고합니다.'],['AI 답변을 검수 없이 게시','발행 전 검수: 잔여 문구, 미확인 표시, 글 세트 없는 글감이 있으면 복사 전에 막고 이유를 보여 줍니다.'],['근거 없는 수치','글에 있는 숫자가 글감의 근거 문장에 없으면 "출처 없는 수치"로 경고합니다.'],['주제 분산','초안의 주제를 4가지로 분류해 보여 줍니다(권고 비중은 시험 제안이며 근거 수치가 아님).'],['사실과 가상의 혼재','가상 시나리오이면 첫 줄에 "가상"을 적었는지 검수 항목에서 확인하게 합니다.'],['링크를 안 열어 보고 게시','검수 체크: "링크를 직접 열어 확인했다"를 확인해야 경고가 사라집니다.'],['댓글 유도 미작동','"손 들어보셈" 식 유도 문구는 댓글 0건이었습니다. 질문 한 줄은 약한 신호로만 쓰고, 효과를 14일 실험에서 다시 봅니다.']];
var LKD_FACT=[['엔비디아 이사회가 2026-11-12 젠슨 황이 사장·CEO·이사직에서 즉시 물러났다고 발표(임시 CEO 콜렛 크레스)','확인함(SEC 8-K 원문)','https://www.sec.gov/Archives/edgar/data/0001045810/000104581026000082/nvidiaannouncesceotransiti.htm'],['"복귀 첫날" 이야기','가상 시나리오. 게시물 맨 위에 가상이라고 표시해야 함',''],['Anthropic S-1 수정본: 8억 2,500만 주, 예상 공모가 70~78달러, 티커 "ANT"','확인함(보도로 확인, SEC 원문 아님)','https://letsdatascience.com/news/anthropic-sets-ipo-range-and-adds-26-billion-private-placeme-f6c67619'],['매출 74%, 고객 11,900곳 수치','확인 안 됨',''],['Relate는 2026-11-11 공개된 오픈소스 임베디드 DB(Rust, 인메모리·인프로세스)','확인함(Neo4j 보도자료). "실험적 Labs 프로젝트"는 확인 안 됨','https://neo4j.com/?p=435950'],['"상업용 고객 데이터를 기본 학습에 쓰지 않는다"는 정책','원문을 열어 보지 않음',''],['노출수와 회원 도달의 정의(1위 글: 노출 1,607, 도달 1,165, 약 27% 반복 노출)','확인함(LinkedIn 도움말)','https://www.linkedin.com/help/linkedin/answer/a701208'],['"광탈 확률 99%", "탐지기 99%→12%", "실력 2배", "AI가 헛소리 안 한다"','출처 없음. 삭제 대상','']];
var LKD_EXP=['동일 소재 중복 게시 중단(소재별 대표 글 한 편만)','하루 1~2건, 주 5~7건으로 줄이기','게시 24시간·72시간 뒤 성과 기록','발행 전 검수(잔여 문구, 가짜 출처, 출처 없는 수치, 미완성 코드 제거)','링크와 실습은 실제 첫 댓글로 달기','교육·업무 문의(DM, 댓글)를 기록해 상담 건수 세기'];
var LKD_CLEAN=['중복 글과 첫 댓글용 단독 게시물','"확실하지 않음" 링크 7개가 나간 세컨드 브레인 수정 글 2건','젠슨 황 글: 삭제하거나 첫 줄에 "가상 시나리오" 표시','보험 글: 설계사 실명과 상품 링크가 있어 광고 표시 필요 여부 확인'];
function lkdLoad(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function lkdSave(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function lkdBars(){
 var C=lkdCalc(),rows=[['1위 한 건',LKD.top1],['상위 10건',LKD.top10],['60회 미만 '+LKD.low.n+'건(전체 글의 '+Math.round(C.lowN)+'%)',LKD.low.sum]],s=arS('svg',{viewBox:'0 0 760 '+(rows.length*44+16),role:'img','aria-label':'노출이 소수 글에 몰린 정도',style:'width:100%;height:auto;min-width:560px;display:block;background:#fff','font-family':'Malgun Gothic, sans-serif'});
 rows.forEach(function(r,i){var y=10+i*44,pct=r[1]/C.imp*100;arText(s,10,y+16,r[0],{anchor:'start',fs:12,fill:'#0f172a'});s.appendChild(arS('rect',{x:250,y:y,width:460,height:22,rx:4,fill:'#e2e8f0'}));s.appendChild(arS('rect',{x:250,y:y,width:Math.max(3,460*pct/100),height:22,rx:4,fill:i===2?'#94a3b8':'#2563eb'}));arText(s,250+Math.max(3,460*pct/100)+6,y+16,r[1].toLocaleString('ko-KR')+'회 · '+pct.toFixed(1)+'%',{anchor:'start',fs:12,fill:'#0f172a'});});
 return s;
}
function vLkd(){
 var C=lkdCalc(),root=h('div',{'data-v':'lkd'});
 root.appendChild(h('h1',null,'링크드인 성과 분석 (11/14~15)'));
 root.appendChild(h('p',{class:'sub'},'붙여 주신 링크드인 게시물 성과 표와 분석 초안을 대조해 통합한 결과입니다. 기간: '+LKD.period+'. 이틀치뿐이라 그 이전 추세는 알 수 없습니다.'));
 root.appendChild(h('div',{class:'st-basis'},[h('b',null,'판단'),h('p',null,'이틀간 '+C.posts+'건을 올려 노출 '+C.imp.toLocaleString('ko-KR')+'회를 얻었지만 댓글 '+LKD.comments+', 신규 팔로워 '+LKD.newFollowers+'입니다. 소재 발굴은 되고 있고, 약한 곳은 발행 전 검수와 노출 이후의 전환입니다. 게시량이 노출을 낮췄다는 것은 추정이며 이 자료로는 증명되지 않습니다.'),h('p',{class:'small'},'11/15 글은 수치가 아직 쌓이는 중이라 순위가 바뀔 수 있습니다.')]));
 var kpi=[['게시물',C.posts+'건','11/15 42 + 11/14 36'],['노출',C.imp.toLocaleString('ko-KR')+'회','5,793 + 4,299'],['반응·댓글·퍼감·저장',LKD.react+' · '+LKD.comments+' · '+LKD.reposts+' · '+LKD.saves,'합 '+C.act],['링크 방문 · 프로필 조회',LKD.linkVisits+' · '+LKD.profileViews,'신규 팔로워 '+LKD.newFollowers],['참여율',C.rate.toFixed(2)+'%','('+C.act+') ÷ '+C.imp.toLocaleString('ko-KR')],['건당 평균 노출',C.perPost.toFixed(0)+'회','중앙값은 표만으로는 알 수 없음']];
 root.appendChild(jxSec('전체 수치 (표를 직접 합산하고 이 화면에서 다시 계산)',[h('div',{class:'jev-grid'},kpi.map(function(k){return h('div',{class:'st-basis'},[h('div',{class:'small'},k[0]),h('b',{style:'font-size:20px'},k[1]),h('div',{class:'small'},k[2])]);})),h('p',{class:'small'},'인맥 내/밖 비율이 표시된 3건은 인맥 내가 '+LKD.inNet.join('%, ')+'%라 인맥 밖 확산이 거의 없습니다. 1위 글은 노출 '+LKD.reach1.imp+', 도달 '+LKD.reach1.reach+'로 약 '+C.rep.toFixed(1)+'%가 반복 노출입니다.')]));
 root.appendChild(jxSec('노출이 소수 글에 몰려 있습니다',[h('div',{class:'jc-svgwrap'},lkdBars()),h('p',{class:'small'},'상위 1건이 전체의 '+C.top1.toFixed(1)+'%, 상위 10건이 '+C.top10.toFixed(0)+'%입니다. 60회 미만 글이 '+LKD.low.n+'건('+C.lowN.toFixed(0)+'%)인데 노출은 전체의 '+C.lowShare.toFixed(1)+'%뿐입니다.')]));
 root.appendChild(jxSec('노출 상위 글(확인된 것만)',[jxTable(['글','노출','형식'],LKD.top.map(function(t){return [t[0],t[1].toLocaleString('ko-KR')+'회',t[2]];})),h('p',{class:'small'},'상위 10건 중 나머지 2건(AI 시대 직업 영상, 세컨드 브레인 7선)은 합계만 '+(LKD.top10-LKD.top.reduce(function(a,t){return a+t[1];},0)).toLocaleString('ko-KR')+'회로 계산되고 개별 수치는 모릅니다. 상위 6건이 링크 미리보기 없는 텍스트 글입니다.')]));
 root.appendChild(jxSec('잘된 글의 공통점',[jxTable(['특징','근거'],LKD_GOOD)]));
 root.appendChild(jxSec('안된 글의 공통점',[jxTable(['문제','근거'],LKD_BAD)]));
 root.appendChild(jxSec('댓글 유도가 작동하지 않았습니다',[h('p',null,'"손 들어보셈", "댓글로 자수해봐", "점수 인증해봐"를 넣은 글이 10건 이상인데 댓글은 0건입니다. 교육 문의용 DM 유도 글 3건은 195/31/18회, 반응 합 1입니다. DM 수는 표에 없어 전환 여부는 알 수 없습니다.')]));
 root.appendChild(jxSec('앱에 반영한 것: 문제와 앱의 대응',[jxTable(['문제','앱에서 바뀐 점'],LKD_RULES),h('p',{class:'small'},'이 규칙은 링크드인 분석에서 나왔지만, 3단계 초안은 Threads 글에도 같은 기준으로 적용됩니다.')]));
 root.appendChild(jxSec('사실 확인(붙여 주신 통합 분석이 확인한 것과 못 한 것)',[h('p',{class:'small'},'아래 상태는 붙여 주신 분석 문서가 적은 것이며, 이 앱을 만드는 저는 원문을 다시 열어 확인하지 않았습니다. 출처 링크를 눌러 직접 확인하세요.'),jxTable(['주장','상태'],LKD_FACT.map(function(f){return [f[0],f[2]?h('span',null,[f[1]+' ',jxLink('출처',f[2])]):f[1]];}))]));
 root.appendChild(jxSec('먼저 정리할 글',[h('ul',{class:'pl-sig'},LKD_CLEAN.map(function(t){return h('li',null,t);}))]));
 var ck=lkdLoad('lkd.exp.v1',{}),list=h('ul',{style:'list-style:none;padding:0'},LKD_EXP.map(function(t,i){var cb=h('input',{type:'checkbox',id:'lkd-e'+i});cb.checked=!!ck[i];cb.addEventListener('change',function(){var c=lkdLoad('lkd.exp.v1',{});c[i]=cb.checked;lkdSave('lkd.exp.v1',c);cnt.textContent=Object.keys(c).filter(function(k){return c[k];}).length+'/'+LKD_EXP.length+' 완료';});return h('li',null,h('label',{for:'lkd-e'+i},[cb,' '+t]));})),cnt=h('span',{class:'small',role:'status'},Object.keys(ck).filter(function(k){return ck[k];}).length+'/'+LKD_EXP.length+' 완료');
 root.appendChild(jxSec('14일 개선 실험 점검표',[list,cnt,h('p',{class:'small'},'시험 목표(근거 없는 제안값): 중위 노출 30% 향상, 신규 팔로워 10명, 업무 관련 DM 5건, 교육 상담 2건. 달성 가능성을 뒷받침하는 자료는 없습니다.'),lkdLog()]));
 root.appendChild(jxSec('남은 문제와 이 분석의 한계',[h('ul',{class:'pl-sig'},[h('li',null,'365일 전체 추세는 알 수 없습니다. 링크드인 분석 화면의 "내보내기" 파일(XLSX)을 주시면 월별 추세와 형식별 성과를 계산할 수 있습니다.'),h('li',null,'붙여 주신 분석 초안 4개 중 3번과 4번은 같은 문서이고, 첨부 2개도 같은 파일입니다(파일 지문 일치). 표의 수치와 맞지 않는 주장(댓글 유도 성공, 이미지가 잘 먹힘, 시리즈 300~500회)은 제외했습니다.'),h('li',null,'매출·고객 수치, 영상 속 발언 인용, 학습 미사용 정책, Relate의 Labs 지위는 원문 확인이 안 됐습니다.')])]));
 return root;
}
function lkdLog(){
 var K='lkd.log.v1',rows=lkdLoad(K,[]),box=h('div'),f={d:h('input',{type:'date','aria-label':'날짜'}),n:h('input',{type:'number',min:'0','aria-label':'올린 건수',placeholder:'건수'}),m:h('input',{type:'number',min:'0','aria-label':'건당 노출 중앙값',placeholder:'노출 중앙값'}),c:h('input',{type:'number',min:'0','aria-label':'댓글',placeholder:'댓글'}),p:h('input',{type:'number',min:'0','aria-label':'프로필 조회',placeholder:'프로필 조회'}),fo:h('input',{type:'number',min:'0','aria-label':'신규 팔로워',placeholder:'팔로워'}),dm:h('input',{type:'number',min:'0','aria-label':'업무 DM',placeholder:'DM'})};
 function paint(){box.textContent='';var base=['기준(11/14~15)','일 39건','평균 '+lkdCalc().perPost.toFixed(0)+'(중앙값 모름)','0','8 (이틀)','0','알 수 없음'];box.appendChild(jxTable(['날짜','올린 건수','건당 노출(중앙값)','댓글','프로필 조회','신규 팔로워','업무 DM',''],[base.concat(['']) ].concat(rows.map(function(r,i){return [r.d,r.n,r.m,r.c,r.p,r.fo,r.dm,h('button',{class:'btn alt',type:'button',on:{click:function(){rows.splice(i,1);lkdSave(K,rows);paint();}}},'삭제')];}))));}
 paint();
 var add=h('button',{class:'btn',type:'button',on:{click:function(){if(!f.d.value)return;rows.push({d:f.d.value,n:f.n.value,m:f.m.value,c:f.c.value,p:f.p.value,fo:f.fo.value,dm:f.dm.value});rows.sort(function(a,b){return a.d<b.d?-1:1;});lkdSave(K,rows);Object.keys(f).forEach(function(k){f[k].value='';});paint();}}},'기록 추가');
 return h('div',null,[h('h3',null,'일별 기록(이 브라우저에만 저장)'),h('div',{class:'jev-grid'},Object.keys(f).map(function(k){return h('label',null,[f[k].getAttribute('aria-label')+' ',f[k]]);})),h('div',{class:'gl-row'},[add]),box]);
}
/* ---------- 발행 전 검수 ---------- */
var PK_LEFT=[[/이대로\s*복붙|그대로\s*복붙|복붙해/,'AI 답변 흔적: "복붙"'],[/원하면.{0,24}(써줄까|만들어줄까|다듬어줄까)/,'AI 답변 흔적: "원하면 ~줄까?"'],[/아직 게시하지 않았/,'"아직 게시하지 않았습니다"'],[/\(기존에 쓰신/,'"(기존에 쓰신 …)"'],[/옵션\s?[123]\b/,'"옵션 1/2/3"'],[/글 세트를 만들면/,'"글 세트를 만들면…" 안내문'],[/본문은 아직 읽지|아직 본문을 읽지 못해|본문을 읽고 나서/,'"본문은 아직 읽지 않음" 안내문'],[/내용 미확인/,'"내용 미확인" 표시'],[/확실하지 않음|\(추정\)|추정입니다/,'"확실하지 않음·추정" 표시'],[/브라이언 AI 박사과정님 참고/,'"참고" 지시문'],[/이렇게 올리면 터지는/,'작성 지시문'],[/TODO|\[여기에|\bXXX\b/,'빈칸·할 일 표시'],[/제목과 반응 수치.{0,12}만 확인/,'"제목과 수치만 확인" 안내문']];
function pkNums(t){var s=String(t).replace(/\d{1,2}\/\d{1,2}/g,' ').replace(/\d+\s*\/\s*500/g,' '),m=s.match(/\d[\d,.]*\s?(%|배)|\d{2,}(?:,\d{3})*/g)||[];return m.map(function(x){return x.replace(/[,\s]/g,'');});}
function pkSeedText(seed){var parts=[seed.paraphrase,seed.hookTitle,seed.sourceTitle,seed.hookKo,seed.factOne,(seed.factLines||[]).join(' '),seed.closer,seed.bubble,seed.explain,seed.howTo,seed.practiceShort,seed.scene,glPopText?glPopText(seed):'',JSON.stringify(seed.hn||{}),JSON.stringify(seed.metrics||{}),(seed.verification||{}).note,(seed.github&&seed.github.observed?JSON.stringify(seed.github.observed):'')];return parts.join(' ');}
function pkTopic(t){var s=String(t);if(/온톨로지|자동화|FDE|워크플로|지식그래프|업무/.test(s))return ['AI 업무자동화·온톨로지','40%'];if(/보안|해킹|가드레일|인젝션|공격|방어/.test(s))return ['AI 보안·에이전트','30%'];if(/교육|학생|교수|과제|시험|튜터|숙제|공부|학교/.test(s))return ['AI 교육·실습','20%'];if(/모집|정모|공모전|커뮤니티|문의|상담/.test(s))return ['커뮤니티·사업 활동','10%'];return ['기타(주제 이탈 가능)','-'];}
function pkToday(){var kst=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),n=0;(typeof stPosts==='function'?stPosts():[]).forEach(function(p){if(p.publishedAt&&new Date(Date.parse(p.publishedAt)+9*3600e3).toISOString().slice(0,10)===kst)n++;});return n;}
function pkCheck(d,text){
 var t=String(text==null?d.body:text),bl=[],wn=[],ok=[];
 PK_LEFT.forEach(function(r){if(r[0].test(t))bl.push('AI 답변·미완성 문구가 글에 있음: '+r[1]);});
 if(d.seed&&(d.seed.tmp||d.seed.auto)){
  /* 자동 수집 글감: 원문 내용을 읽었으면(기사 본문, 글 앞부분, 저장소 설명) 경고로, 제목·수치·댓글만 읽었으면 막힘으로 둔다. */
  var __r=(typeof glRead!=='undefined'&&glRead)?glRead[d.seed.id]:null,__read=!!(__r&&__r.ok&&(__r.article||__r.text||__r.desc||(__r.paras&&__r.paras.length)));
  if(__read)wn.push('자동 수집 글감: 원문은 앞부분만 읽었고 기계 번역입니다. 올리기 전에 원글을 직접 열어 내용을 확인하세요');
  else bl.push('글 세트가 없는 글감(제목·수치만 읽음): 본문 내용을 확인하지 않은 글은 올리지 않는 것이 좋습니다');
 }
 var allowed={},st=pkSeedText(d.seed||{});pkNums(st).forEach(function(x){allowed[x]=1;});
 var body=t.split('\n').filter(function(l){return !/^해외 반응:|^댓글 \d|^\(참고한 해외 글/.test(l);}).join('\n'),bad=pkNums(body).filter(function(x,i,a){return !allowed[x]&&a.indexOf(x)===i;});
 if(bad.length)wn.push('출처 없는 수치: '+bad.slice(0,4).join(', ')+' (글감의 근거 문장에 없는 숫자입니다. 근거를 확인하거나 지우세요)');else ok.push('글의 수치가 모두 글감 근거에 있음');
 if([...t].length>500)bl.push('본문이 500자를 넘음');
 if(!bl.length)ok.push('AI 답변·미완성 문구 없음'+((d.seed&&(d.seed.tmp||d.seed.auto))?'':', 글 세트 있는 글감'));
 var dup=typeof stTitleDup==='function'?stTitleDup(t.split('\n')[0]):null;if(dup)wn.push('내 기존 글과 제목이 겹침: '+dup.title);
 var today=pkToday();if(today>=2)wn.push('오늘 이미 '+today+'건을 올렸습니다. 권고는 하루 1~2건입니다(게시량이 노출을 낮췄다는 것은 추정이며 시험 대상).');
 if(!(d.ui&&d.ui.linkOk))wn.push('링크를 직접 열어 확인했는지 체크하세요(아래 체크란)');
 if(/시나리오|What If|만약에/i.test(t)&&!/(가상|시나리오)/.test(t.split('\n').slice(0,3).join('\n')))wn.push('가상 시나리오라면 첫 줄에 "가상"이라고 표시하세요');
 return {blockers:bl,warns:wn,ok:ok,topic:pkTopic(t),today:today};
}
function pkBox(d,ta){
 var box=h('div',{class:'st-basis pk-box',role:'status','aria-live':'polite'}),cb=h('input',{type:'checkbox',id:'pk-link-'+Math.random().toString(36).slice(2,7)});cb.checked=!!(d.ui&&d.ui.linkOk);
 function paint(){var r=pkCheck(d,ta.value);d.pk=r;box.textContent='';box.appendChild(h('b',null,'발행 전 검수 '+(r.blockers.length?'· 막힘 '+r.blockers.length+'건':'· 막힌 항목 없음')+(r.warns.length?' · 확인 '+r.warns.length+'건':'')));
  var ul=h('ul',{class:'pl-sig'});r.blockers.forEach(function(x){ul.appendChild(h('li',{class:'err'},'x '+x));});r.warns.forEach(function(x){ul.appendChild(h('li',{class:'warn'},'! '+x));});r.ok.forEach(function(x){ul.appendChild(h('li',{class:'ok'},'✓ '+x));});box.appendChild(ul);
  box.appendChild(h('p',{class:'small'},'주제 분류: '+r.topic[0]+(r.topic[1]!=='-'?' (권고 비중 '+r.topic[1]+'는 시험 제안이며 근거 수치가 아님)':'')+' · 오늘 올린 글 '+r.today+'건(권고 1~2건)'));
  box.appendChild(h('label',{for:cb.id,class:'small'},[cb,' 원글과 글 안의 링크를 직접 열어 확인했습니다']));}
 cb.addEventListener('change',function(){d.ui.linkOk=cb.checked;paint();});
 d.ui.paintPk=paint;paint();var jvp=(typeof jvDraftPanel==='function'&&!(typeof pub==='function'&&pub()))?jvDraftPanel(d,ta):null;return h('div',null,[box,jvp]);
}
/* 복사 보호: 막힌 항목이 있으면 첫 클릭은 이유를 보여 주고, 한 번 더 누르면 복사한다 */
function pkCopy(d,getText,statusEl,label){var armed=false;return function(){var r=pkCheck(d,d.body);if(r.blockers.length&&!armed){armed=true;statusEl.textContent='검수에서 막힌 항목이 있어 복사하지 않았습니다. 그대로 쓰려면 한 번 더 누르세요: '+r.blockers[0];statusEl.className='err';setTimeout(function(){armed=false;},8000);return;}armed=false;statusEl.className='small';glCopy(getText(),statusEl);};}
