/* 팔로워 성장: 관측값 모델, 지표 혼동 방지, 병목 분석, 후속 글 추천의 계산부(화면 없음).
 * 브라우저와 Node(시험, 서버, 마이그레이션)에서 같은 코드를 쓴다.
 * 원칙: 미확인은 null, 확인된 0만 0. 분모가 0이거나 미확인이면 계산하지 않는다.
 * 업계 평균이나 성공 점수는 만들지 않고, 비교는 내 글끼리만 한다. */
var FG_SCOPES=['account_daily','account_period','post_lifetime'];
var FG_STATUS=['확인됨','수동 입력','미확인'];
var FG_METRICS=['views','viewers','profileVisits','follows','netFollowers','totalFollowers','linkClicks'];
var FG_EXTRA=['likes','replies','reposts','quotes','shares','reactions','inquiries','sales'];
var FG_UNIT={inquiries:'건',sales:'건',views:'회',viewers:'명',profileVisits:'회',follows:'명',netFollowers:'명',totalFollowers:'명',linkClicks:'회',likes:'개',replies:'개',reposts:'회',quotes:'회',shares:'회',reactions:'개'};
var FG_LABEL={inquiries:'유효 문의',sales:'강의 판매',views:'조회',viewers:'조회한 사람',profileVisits:'프로필 방문',follows:'팔로우',netFollowers:'순 팔로워 증감',totalFollowers:'전체 팔로워',linkClicks:'링크 클릭'};
var FG_RULES=[
 '조회는 "회", 조회한 사람과 팔로우는 "명"입니다. 서로 다른 지표라 더하거나 바꿔 읽지 않습니다.',
 '기간 조회자(고유)는 날짜별 조회자를 더한 값이 아닙니다. 기간 합계와 날짜별 값은 표를 나눠 보여 줍니다.',
 '팔로워 증가만으로 방문자 수를 역산하지 않습니다.',
 '화면마다 팔로워 수가 다르면 관측 시각과 출처별로 따로 보존하고, 섞어서 증가분을 계산하지 않습니다.',
 '공유 아이콘 숫자를 저장·북마크 수로 추정하지 않습니다.',
 '팔로우는 피드에서도 할 수 있어 "팔로우 나누기 프로필 방문"을 전환율로 쓰지 않습니다.',
 '이전 관측은 관측 시각과 함께 보여 주고 현재 수치로 표시하지 않습니다.'
];

function fgIsIso(v){return typeof v==='string'&&!isNaN(Date.parse(v));}
function fgNum(n){return Number(n).toLocaleString('ko-KR');}
/* 값과 단위. 미확인(null)은 0으로 바꾸지 않는다. netFollowers는 부호를 붙인다. */
function fgFmt(key,v){
 if(v==null)return '미확인';
 var u=FG_UNIT[key]||'';
 if(key==='netFollowers')return (v>0?'+':'')+fgNum(v)+u;
 return fgNum(v)+u;
}
/* 조회 1만 회당 값. 분모가 0이거나 어느 한쪽이 미확인이면 계산하지 않는다. */
function fgPer10k(part,views){
 if(part==null||views==null||!(views>0))return null;
 return part/views*10000;
}
function fgPer10kText(x){return x==null?'계산 안 함':(x>=100?x.toFixed(0):x.toFixed(1));}

function fgValidateObs(o,nowIso){
 var e=[];if(!o||typeof o!=='object')return ['관측값이 객체가 아님'];
 if(FG_SCOPES.indexOf(o.scope)<0)e.push('scope는 '+FG_SCOPES.join(', ')+' 중 하나');
 if(FG_STATUS.indexOf(o.status)<0)e.push('status는 '+FG_STATUS.join(', ')+' 중 하나');
 if(typeof o.accountId!=='string'||!o.accountId.trim()||o.accountId.length>80)e.push('accountId 필요');
 if(o.observedAt!=null&&!fgIsIso(o.observedAt))e.push('observedAt은 ISO 시각 또는 null');
 if(o.observedAt==null&&o.status==='확인됨')e.push('관측 시각이 없으면 확인됨으로 저장할 수 없음');
 if(o.observedAt!=null&&nowIso&&Date.parse(o.observedAt)-Date.parse(nowIso)>300000)e.push('observedAt이 미래 시각');
 if(o.publishedAt!=null&&!fgIsIso(o.publishedAt))e.push('publishedAt은 ISO 시각 또는 null');
 if(typeof o.source!=='string'||o.source.trim().length<2||o.source.length>300)e.push('source(출처) 2~300자');
 if(typeof o.timezone!=='string'||!o.timezone)e.push('timezone 필요(예: Asia/Seoul)');
 if(o.scope==='post_lifetime'){if(!/^[A-Za-z0-9_-]{6,24}$/.test(String(o.postId||'')))e.push('post_lifetime은 postId 필요');}
 else{
  if(o.postId!=null)e.push('계정 지표에는 postId를 넣지 않음');
  var re=/^\d{4}-\d{2}-\d{2}$/;
  if(!re.test(String(o.periodStart||''))||!re.test(String(o.periodEnd||'')))e.push('계정 지표는 periodStart, periodEnd(YYYY-MM-DD) 필요');
  else if(o.periodStart>o.periodEnd)e.push('periodStart가 periodEnd보다 늦음');
  else if(o.scope==='account_daily'&&o.periodStart!==o.periodEnd)e.push('account_daily는 하루(periodStart와 periodEnd가 같음)');
 }
 var m=o.metrics;
 if(!m||typeof m!=='object'||Array.isArray(m))e.push('metrics 필요');
 else{
  var keys=Object.keys(m),known=0;
  keys.forEach(function(k){
   if(FG_METRICS.indexOf(k)<0&&FG_EXTRA.indexOf(k)<0){e.push('허용되지 않은 지표: '+k);return;}
   var v=m[k];if(v===null)return;
   if(typeof v!=='number'||!isFinite(v)||Math.floor(v)!==v){e.push(k+'는 정수 또는 null');return;}
   if(v<0&&k!=='netFollowers'){e.push(k+'는 음수일 수 없음(음수는 netFollowers만 허용)');return;}
   known++;
  });
  if(!known)e.push('확인된 수치가 하나도 없음');
 }
 return e;
}
function fgObsId(o){
 return [o.scope,o.postId||o.accountId,o.periodStart||'',o.periodEnd||'',o.observedAt||'no-time',String(o.source||'').slice(0,24)].join('|').replace(/\s+/g,'_');
}

/* 마이그레이션: 기존 state.json의 스냅샷, 날짜별 조회, 글별 수치를 새 관측값 모델로 옮긴다.
 * state.json은 읽기만 한다. 같은 입력이면 같은 id가 나와 여러 번 돌려도 중복되지 않는다. */
function fgFromState(st){
 var out=[];if(!st)return out;
 var acc=(st.account&&st.account.handle)||'unknown-account',tz='Asia/Seoul';
 (st.snapshots||[]).forEach(function(s){
  if(!s||!s.metrics||!/^account_/.test(String(s.scope||'')))return;
  var m=s.metrics,mm={};
  ['views','viewers','netFollowers','reactions'].forEach(function(k){if(m[k]!==undefined)mm[k]=m[k];});
  if(m.profileClicks!==undefined)mm.linkClicks=m.profileClicks;
  var o={accountId:acc,postId:null,observedAt:fgIsIso(s.observedAt)?s.observedAt:null,publishedAt:null,scope:'account_period',periodStart:s.periodStart||null,periodEnd:s.periodEnd||null,timezone:tz,source:String(s.source||'기존 스냅샷').slice(0,300),evidenceRef:'state.snapshots/'+s.id,status:fgIsIso(s.observedAt)?'확인됨':'수동 입력',metrics:mm,note:String(s.note||'').slice(0,400)};
  o.id='st-'+fgObsId(o);out.push(o);
 });
 (st.daily||[]).forEach(function(d){
  if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(String(d.date||''))||typeof d.views!=='number')return;
  var o={accountId:acc,postId:null,observedAt:null,publishedAt:null,scope:'account_daily',periodStart:d.date,periodEnd:d.date,timezone:tz,source:String(d.source||'기존 날짜별 기록').slice(0,300),evidenceRef:'state.daily/'+d.date,status:'수동 입력',metrics:{views:d.views},note:'기존 날짜별 조회 기록. 관측 시각이 저장돼 있지 않습니다.'};
  o.id='st-'+fgObsId(o);out.push(o);
 });
 (st.posts||[]).forEach(function(p){
  (p.metrics||[]).forEach(function(x){
   if(!x||!fgIsIso(x.observedAt))return;
   var mm={};FG_METRICS.concat(FG_EXTRA).forEach(function(k){if(x[k]!==undefined&&x[k]!==null)mm[k]=x[k];});
   if(!Object.keys(mm).length)return;
   var o={accountId:acc,postId:p.id,observedAt:x.observedAt,publishedAt:fgIsIso(p.publishedAt)?p.publishedAt:null,scope:'post_lifetime',periodStart:null,periodEnd:null,timezone:tz,source:'기존 글별 관측 기록(state.posts.metrics)',evidenceRef:'state.posts/'+p.id,status:'확인됨',metrics:mm,note:''};
   o.id='st-'+fgObsId(o)+'|'+Object.keys(mm).length;out.push(o);
  });
 });
 return out;
}
/* 저장된 관측값이 우선이고, state에서 바로 읽은 값은 같은 id가 없을 때만 더한다. */
function fgMerge(stored,derived){
 var seen={},out=[];
 (stored||[]).concat(derived||[]).forEach(function(o){if(!o||!o.id||seen[o.id])return;seen[o.id]=1;out.push(o);});
 return out;
}
function fgT(o){return o&&o.observedAt?Date.parse(o.observedAt):-Infinity;}
function fgAgeText(observedAt,nowIso){
 if(!observedAt)return '관측 시각 미확인';
 var hrs=(Date.parse(nowIso)-Date.parse(observedAt))/3600000;
 if(!(hrs>=0))return '관측 시각 확인 필요';
 if(hrs<1)return '방금 관측';
 if(hrs<24)return Math.round(hrs)+'시간 전 관측';
 return (hrs/24).toFixed(1)+'일 전 관측(이전 관측, 현재 수치 아님)';
}

/* 게시물별 최신 관측. 서로 다른 시각의 관측을 섞지 않는다:
 * 프로필 방문이나 팔로우가 들어 있는 가장 최근 관측 하나에서만 조회와 함께 읽는다. */
function fgPostRows(obs,posts){
 var byPost={},titles={};
 (posts||[]).forEach(function(p){titles[p.id]=p;});
 (obs||[]).forEach(function(o){if(o.scope!=='post_lifetime'||!o.postId||!o.observedAt)return;(byPost[o.postId]=byPost[o.postId]||[]).push(o);});
 var rows=[];
 Object.keys(byPost).forEach(function(id){
  var list=byPost[id].slice().sort(function(a,b){return fgT(a)-fgT(b);});
  var conv=null,last=null;
  list.forEach(function(o){var m=o.metrics||{};if(m.views!=null)last=o;if(m.profileVisits!=null||m.follows!=null)conv=o;});
  var o=conv||last;if(!o)return;
  var m=o.metrics||{},p=titles[id]||{};
  rows.push({postId:id,title:String(p.title||id).replace(/\s+/g,' ').trim(),permalink:p.permalink||null,publishedAt:o.publishedAt||(fgIsIso(p.publishedAt)?p.publishedAt:null),observedAt:o.observedAt,status:o.status,source:o.source,evidenceRef:o.evidenceRef||null,
   views:m.views==null?null:m.views,viewers:m.viewers==null?null:m.viewers,visits:m.profileVisits==null?null:m.profileVisits,follows:m.follows==null?null:m.follows,linkClicks:m.linkClicks==null?null:m.linkClicks,
   visitsPer10k:fgPer10k(m.profileVisits,m.views),followsPer10k:fgPer10k(m.follows,m.views),count:list.length,hasConv:!!conv});
 });
 rows.sort(function(a,b){var x=a.followsPer10k,y=b.followsPer10k;if(x==null&&y==null)return (b.views||0)-(a.views||0);if(x==null)return 1;if(y==null)return -1;return y-x;});
 return rows;
}
function fgAccount(obs){
 var period=[],daily=[],followers=[];
 (obs||[]).forEach(function(o){
  if(o.scope==='account_period')period.push(o);
  else if(o.scope==='account_daily')daily.push(o);
  if(o.scope!=='post_lifetime'&&o.metrics&&o.metrics.totalFollowers!=null)followers.push({value:o.metrics.totalFollowers,observedAt:o.observedAt,source:o.source,status:o.status});
 });
 period.sort(function(a,b){return fgT(b)-fgT(a);});
 daily.sort(function(a,b){return String(b.periodStart).localeCompare(String(a.periodStart))||fgT(b)-fgT(a);});
 followers.sort(function(a,b){return (b.observedAt?Date.parse(b.observedAt):0)-(a.observedAt?Date.parse(a.observedAt):0);});
 /* 전체 팔로워만 적은 관측은 기간 합계 표에 넣지 않는다(팔로워 표에서 따로 보여 준다). */
 var hasFlow=function(o){var m=o.metrics||{};return m.views!=null||m.viewers!=null||m.netFollowers!=null||m.linkClicks!=null;};
 period=period.filter(hasFlow);daily=daily.filter(hasFlow);
 return {period:period,daily:daily,followers:followers,latest:period[0]||null};
}
/* 혼동하기 쉬운 값이 함께 있으면 경고를 만든다. */
function fgWarnings(obs){
 var a=fgAccount(obs),w=[];
 var p=a.latest,pv=p&&p.metrics?p.metrics.viewers:null;
 a.daily.slice(0,14).forEach(function(d){
  var dv=d.metrics&&d.metrics.views;
  if(dv!=null&&pv!=null&&pv>0&&dv/pv>=0.5&&dv/pv<=2)w.push({kind:'daily-vs-period',text:d.periodStart+' 하루 조회 '+fgFmt('views',dv)+'와 '+p.periodStart+'~'+p.periodEnd+' 기간 조회한 사람 '+fgFmt('viewers',pv)+'은 숫자가 비슷하지만 다른 지표입니다. 앞은 하루 동안의 조회 횟수(반복 조회 포함)이고 뒤는 기간 누적 고유 조회자입니다.'});
 });
 var f=a.followers;
 for(var i=0;i<f.length;i++)for(var j=i+1;j<f.length;j++){
  var x=f[i],y=f[j];
  if(x.value!==y.value&&x.source!==y.source&&x.observedAt&&y.observedAt&&Math.abs(Date.parse(x.observedAt)-Date.parse(y.observedAt))<=86400000){
   w.push({kind:'follower-mismatch',text:'전체 팔로워가 화면마다 다릅니다: '+fgFmt('totalFollowers',x.value)+'('+x.source+') 와 '+fgFmt('totalFollowers',y.value)+'('+y.source+'). 두 값을 섞어 증가분을 계산하지 않고 출처별로 보존합니다.'});
   i=f.length;break;
  }
 }
 if(p&&p.metrics&&p.metrics.netFollowers!=null&&p.metrics.viewers!=null)w.push({kind:'no-backcalc',text:'기간 순 팔로워 증감 '+fgFmt('netFollowers',p.metrics.netFollowers)+'에서 방문자 수를 역산하지 않습니다. 조회한 사람은 인사이트에서 읽은 '+fgFmt('viewers',p.metrics.viewers)+'만 씁니다.'});
 return w;
}
function fgMedian(a){var s=a.filter(function(x){return x!=null;}).sort(function(x,y){return x-y;});if(!s.length)return null;var n=s.length;return n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2;}

/* 병목 분석: 관측 사실 / 해석 가설 / 부족한 근거 / 다음 실험을 나눈다. 비교 기준은 내 다른 글의 중앙값이다. */
function fgBottleneck(row,rows){
 var facts=[],hyp=[],missing=[],next=[];
 if(!row)return {facts:facts,hypotheses:hyp,missing:['선택한 글이 없습니다.'],next:next,stage:null};
 var others=(rows||[]).filter(function(r){return r.postId!==row.postId&&r.views!=null&&r.views>0;});
 var medV=fgMedian(others.map(function(r){return r.visitsPer10k;})),medF=fgMedian(others.map(function(r){return r.followsPer10k;}));
 var nV=others.filter(function(r){return r.visitsPer10k!=null;}).length,nF=others.filter(function(r){return r.followsPer10k!=null;}).length;
 facts.push('1. 노출: 조회 '+fgFmt('views',row.views)+(row.viewers!=null?', 조회한 사람 '+fgFmt('viewers',row.viewers):'')+' (글 누적, 관측 '+row.observedAt+', '+row.status+')');
 facts.push('2. 계정 관심: 프로필 방문 '+fgFmt('profileVisits',row.visits)+', 조회 1만 회당 '+fgPer10kText(row.visitsPer10k)+'회');
 facts.push('3. 팔로우: '+fgFmt('follows',row.follows)+', 조회 1만 회당 '+fgPer10kText(row.followsPer10k)+'명');
 facts.push('5. 링크 클릭: '+fgFmt('linkClicks',row.linkClicks));
 var stage=null;
 if(row.views==null)missing.push('조회가 미확인이라 노출 단계부터 판단할 수 없습니다.');
 if(row.visits==null)missing.push('프로필 방문이 미확인입니다. 인사이트에서 이 글의 프로필 방문을 읽어 입력하세요.');
 if(row.follows==null)missing.push('팔로우가 미확인입니다. 인사이트에서 이 글의 팔로우를 읽어 입력하세요.');
 if(row.linkClicks==null)missing.push('이 글에서 나온 자료 링크 클릭은 확인된 값이 없습니다.');
 missing.push('4. 재참여(반복 실습 참여, 재질문, 다음 글 재방문)는 이 앱에 기록이 없습니다.');
 missing.push('5. 문의·교육 수요는 링크 클릭만으로 확인할 수 없습니다. 유효 문의 건수를 따로 기록해야 합니다.');
 if(row.visitsPer10k!=null&&medV!=null&&nV>=3){
  if(row.visitsPer10k<medV){stage=2;hyp.push('노출은 됐지만 계정에 대한 관심으로 덜 이어졌을 수 있습니다. 조회 1만 회당 프로필 방문이 '+fgPer10kText(row.visitsPer10k)+'회로, 내 다른 글 '+nV+'건의 중앙값 '+fgPer10kText(medV)+'회보다 낮습니다.');}
  else hyp.push('조회 1만 회당 프로필 방문('+fgPer10kText(row.visitsPer10k)+'회)이 내 다른 글 '+nV+'건의 중앙값('+fgPer10kText(medV)+'회) 이상입니다. 글이 계정에 대한 관심을 만든 쪽으로 보입니다.');
 }else if(row.visitsPer10k!=null)missing.push('프로필 방문을 비교할 내 다른 글이 '+nV+'건뿐이라(3건 이상 필요) 높고 낮음을 말하지 않습니다.');
 if(row.followsPer10k!=null&&medF!=null&&nF>=3){
  if(row.followsPer10k<medF){if(stage==null)stage=3;hyp.push('팔로우할 이유가 약했을 수 있습니다. 조회 1만 회당 팔로우가 '+fgPer10kText(row.followsPer10k)+'명으로, 내 다른 글 '+nF+'건의 중앙값 '+fgPer10kText(medF)+'명보다 낮습니다.');}
  else hyp.push('조회 1만 회당 팔로우('+fgPer10kText(row.followsPer10k)+'명)가 내 다른 글 '+nF+'건의 중앙값('+fgPer10kText(medF)+'명) 이상입니다.');
 }else if(row.followsPer10k!=null)missing.push('팔로우를 비교할 내 다른 글이 '+nF+'건뿐이라(3건 이상 필요) 높고 낮음을 말하지 않습니다.');
 if(hyp.length)hyp.push('위 해석은 가설입니다. 글마다 게시일, 주제, 유입 경로가 달라 원인으로 확정할 수 없고, 프로필 방문자와 팔로우한 사람이 같은 사람인지도 추적하지 않았습니다.');
 if(stage===2)next.push('같은 소재로 후속 글을 쓰되, 유머 뒤에 그 문제를 푸는 설명 한 단락과 짧은 실습을 붙여 올리고 24시간, 72시간 뒤 조회 1만 회당 프로필 방문을 이 글과 비교합니다.');
 if(stage===3)next.push('글 끝에 "다음 글에서 얻을 구체적인 것" 한 줄을 넣은 후속 글을 올리고 24시간, 72시간 뒤 조회 1만 회당 팔로우를 비교합니다.');
 next.push('프로필 소개와 고정글을 "이 계정에서 얻는 결과" 중심으로 바꾸기 전과 후의 값을 같은 기간 길이로 기록합니다. 효과는 측정 전에는 가정입니다.');
 next.push('이 글의 24시간, 72시간 값(조회, 프로필 방문, 팔로우, 링크 클릭)을 같은 화면에서 읽어 입력합니다.');
 return {facts:facts,hypotheses:hyp,missing:missing,next:next,stage:stage,medians:{visitsPer10k:medV,followsPer10k:medF,nVisits:nV,nFollows:nF}};
}

function fgTopic(title){
 var t=String(title||'').replace(/\(by 메타\)\s*$/,'').replace(/["'“”‘’]/g,'').replace(/\s+/g,' ').trim();
 return t.length>26?t.slice(0,26).trim()+'...':t;
}
function fgObsText(row){
 return '조회 '+fgFmt('views',row.views)+', 프로필 방문 '+fgFmt('profileVisits',row.visits)+', 팔로우 '+fgFmt('follows',row.follows)+' (관측 '+row.observedAt+', '+row.status+')';
}
/* 기준 글 하나에서 후속 글 후보 3개(유입형, 전문성형, 연재형)를 만든다.
 * 조회만 높은 글을 복제하지 않도록 후보마다 "기존 글과 다른 점"과 "팔로우할 이유"를 반드시 채운다.
 * 내용은 규칙으로 만든 틀이며 기대 효과는 모두 가설이다. */
function fgRecommend(row,rows){
 if(!row)return [];
 var topic=fgTopic(row.title),basis={postId:row.postId,title:row.title,observed:fgObsText(row)};
 var b=fgBottleneck(row,rows);
 var gap=b.stage===2?'조회에 비해 프로필 방문이 내 다른 글보다 낮았습니다(가설).':b.stage===3?'조회에 비해 팔로우가 내 다른 글보다 낮았습니다(가설).':'이 글의 방문·팔로우 수준을 내 다른 글과 비교할 근거가 아직 부족합니다.';
 var rules=['제목 첫 줄 끝에 (by 메타)','본문은 제목 제외 500자 이내','첫 두 줄은 장면·대화·반전','창작 상황극을 실제 사건처럼 쓰지 않음','짧은 실습과 확인 가능한 완료 기준','실습은 실행 확인 또는 미검증 표시','GitHub·코드·출처는 댓글에 분리'];
 return [
  {type:'유입형',goal:'넓게 읽히게 하되 계정까지 오게 만든다',basis:basis,why:gap,
   reader:'"'+topic+'" 상황을 겪어 본 일반 독자',problem:'웃고 지나가지만 그 상황을 어떻게 풀지는 모른다',
   newContent:'같은 소재의 다른 장면(다른 인물이나 다른 순간)으로 시작하고, 웃음 뒤에 "그래서 이렇게 하면 된다" 한 단락을 붙입니다. 기존 글의 제목과 첫 줄은 다시 쓰지 않습니다.',
   followReason:'이 계정이 웃긴 장면 뒤에 항상 바로 써먹을 해결 한 가지를 준다는 것을 보여 줍니다.',
   nextAction:'본문의 1분 실습을 해 보고 결과를 답글로 남기기',
   opening:'첫 두 줄: 누구나 겪는 장면 한 컷과 반전 대사 한 줄',practice:'실습: 지금 쓰는 AI에게 본문의 질문 한 줄을 그대로 넣어 보기. 완료 기준: 답이 본문 예시와 같은 형식으로 나오면 완료.',
   title:topic+' 다음 장면 (by 메타)',hypothesis:'유머로 들어온 독자가 해결 단락을 보고 프로필을 열 수 있다는 가설입니다. 측정 전에는 효과를 말할 수 없습니다.',rules:rules},
  {type:'전문성형',goal:'독자의 실제 문제를 구체적으로 풀어 팔로우할 이유를 만든다',basis:basis,why:gap,
   reader:'"'+topic+'" 때문에 실제로 일이 막힌 실무자나 학습자',problem:'개념은 들었지만 내 일에 어떻게 적용하는지 모른다',
   newContent:'기존 글이 다루지 않은 "적용 순서 3단계"와 흔한 실수 1가지를 씁니다. 용어 설명보다 독자의 일에서 무엇이 달라지는지를 먼저 씁니다.',
   followReason:'이 계정을 팔로우하면 같은 주제의 적용 사례와 실습을 이어서 받을 수 있다는 것을 구체적 예고 한 줄로 보여 줍니다.',
   nextAction:'댓글의 실습 자료를 열어 1단계만 해 보기',
   opening:'첫 두 줄: 독자가 막히는 순간의 짧은 대화와 반전',practice:'실습: 내 업무 하나를 골라 3단계 표에 채워 보기. 완료 기준: 세 칸이 모두 한 줄씩 채워지면 완료.',
   title:topic+' 실제로 쓰는 순서 (by 메타)',hypothesis:'설명형 글이 조회는 작아도 프로필 방문과 팔로우가 컸던 내 과거 관측과 같은 방향일 수 있다는 가설입니다. 글마다 조건이 달라 보장하지 않습니다.',rules:rules},
  {type:'연재형',goal:'앞 글을 읽은 독자가 다시 오게 만든다',basis:basis,why:gap,
   reader:'기준 글을 이미 읽은 독자',problem:'앞 글을 읽고 생긴 다음 질문("그래서 그다음은?")이 풀리지 않았다',
   newContent:'기준 글의 다음 질문 하나만 다룹니다. 앞 글을 한 줄로만 요약하고 나머지는 새 내용으로 채웁니다.',
   followReason:'다음 편에서 다룰 질문을 글 끝에 한 줄로 예고해, 팔로우하면 이어지는 답을 놓치지 않는다는 것을 보여 줍니다.',
   nextAction:'다음 편에서 다뤘으면 하는 질문을 답글로 남기기',
   opening:'첫 두 줄: 앞 글을 본 사람이 던질 법한 질문 한 줄과 예상 밖의 답',practice:'실습: 앞 글의 실습 결과에 한 단계만 더하기. 완료 기준: 이전 결과와 달라진 점을 한 문장으로 적으면 완료.',
   title:topic+' 그다음 질문 (by 메타)',hypothesis:'연재가 재방문과 재질문을 늘린다는 것은 가설입니다. 재참여는 답글·재질문 수를 따로 기록해야 확인됩니다.',rules:rules}
 ];
}

/* 제작 메모가 글에 그대로 남았는지 찾는다(예: "대중적인 공감과 바이럴을 노리는 글"). */
var FG_MEMO=[/바이럴을?\s*(노리|유도|겨냥|위한)/,/대중적인?\s*공감/,/조회\s*수?를?\s*(노리|올리기\s*위)/,/(제작|작성|기획)\s*메모/,/(노리는|겨냥한)\s*글(입니다|임|이다)?\s*[.。]?\s*$/m,/후킹\s*(포인트|문구|문장)/,/타깃\s*독자\s*[:：]/,/프롬프트\s*[:：]/,/요청하신\s*(대로|글|내용)/];
function fgMemoLeak(text){
 var s=String(text||''),hits=[];
 FG_MEMO.forEach(function(re){var m=re.exec(s);if(m){var line=s.slice(0,m.index).split('\n').length-1;hits.push(s.split('\n')[line].trim().slice(0,60));}});
 return hits.filter(function(x,i){return hits.indexOf(x)===i;});
}
/* 후속 글 작성 규칙 점검. ok가 false이고 warn이 없으면 고쳐야 하는 항목, warn이면 권고다. */
function fgDraftChecks(title,body,comment){
 var t=String(title||''),b=String(body||''),c=String(comment||''),n=Array.from(b).length,out=[];
 out.push({key:'meta',ok:/\(by 메타\)$/.test(t.split('\n')[0].trim()),t:'제목 첫 줄 끝에 (by 메타)'});
 out.push({key:'len',ok:n<=500,t:'본문 '+n+'/500자(제목 제외)'});
 var leak=fgMemoLeak(t+'\n'+b+'\n'+c);
 out.push({key:'memo',ok:!leak.length,t:leak.length?'제작 메모로 보이는 문구가 글에 남음: "'+leak[0]+'"':'제작 메모 문구(바이럴·공감 노림 등) 없음'});
 var beg=(b.match(/팔로우\s*(하세요|해\s*주세요|부탁|해주세요|하기)/g)||[]).length;
 out.push({key:'beg',ok:beg<=1,warn:beg>1,t:beg>1?'"팔로우하세요" 류 문구가 '+beg+'번 반복됨. 다음에 얻을 구체적인 가치로 바꾸세요':'팔로우 요청 문구 반복 없음'});
 var value=/(다음\s*(글|편|에는|에서)|이어서|이어지는|시리즈|매주|프로필에|고정글)/.test(b);
 out.push({key:'value',ok:value,warn:!value,t:value?'다음에 얻을 것을 알려 주는 문장 있음':'독자가 이 계정을 다시 볼 이유(다음 글에서 얻을 것)가 본문에 없음(권고)'});
 var lines=b.split('\n').filter(function(x){return x.trim();}).slice(0,2).join('\n');
 var scene=/["“”'‘’]|[가-힣A-Za-z]{1,8}\s*[:：]|[?!？！]|ㅋ|…/.test(lines);
 out.push({key:'scene',ok:scene,warn:!scene,t:scene?'첫 두 줄이 장면·대화·반전 형태':'첫 두 줄이 설명문으로 보임. 장면·대화·반전으로 시작하세요(권고)'});
 var practice=/(해보기|실습|따라\s*하기)/.test(b+'\n'+c),done=/(완료\s*기준|되면\s*(완료|성공)|나오면\s*(완료|성공)|확인\s*방법)/.test(b+'\n'+c);
 out.push({key:'practice',ok:practice&&done,warn:!(practice&&done),t:practice?(done?'짧은 실습과 완료 기준 있음':'실습은 있으나 확인 가능한 완료 기준이 없음(권고)'):'짧은 실습이 없음(권고)'});
 var gh=/https?:\/\/github\.com\//.test(b);
 out.push({key:'split',ok:!gh,warn:gh,t:gh?'GitHub 링크가 본문에 있음. 출처와 코드는 댓글로 분리하세요(권고)':'GitHub·출처는 본문과 분리'});
 return out;
}

/* 24시간, 72시간 관측 점검표: 최근에 올린 글 가운데 방문·팔로우 값이 아직 없는 글을 찾는다. */
function fgWatch(posts,obs,nowIso,days){
 var now=Date.parse(nowIso),limit=(days||7)*86400000,by={};
 (obs||[]).forEach(function(o){if(o.scope==='post_lifetime'&&o.postId&&o.observedAt)(by[o.postId]=by[o.postId]||[]).push(o);});
 var out=[];
 (posts||[]).forEach(function(p){
  if(!fgIsIso(p.publishedAt))return;
  var pubT=Date.parse(p.publishedAt),age=now-pubT;if(!(age>=0)||age>limit)return;
  var has=function(h){return (by[p.id]||[]).some(function(o){var m=o.metrics||{};return (m.profileVisits!=null||m.follows!=null)&&Date.parse(o.observedAt)-pubT>=h*3600000;});};
  var h24=has(24),h72=has(72),ageH=age/3600000,need=null;
  if(ageH>=72&&!h72)need='72시간 값 입력 필요';
  else if(ageH>=24&&!h24)need='24시간 값 입력 필요';
  else if(ageH<24)need='24시간이 지나면 입력('+new Date(pubT+86400000).toISOString()+' 이후)';
  else if(!h72)need='72시간이 지나면 입력('+new Date(pubT+259200000).toISOString()+' 이후)';
  out.push({postId:p.id,title:String(p.title||'').replace(/\s+/g,' ').slice(0,60),publishedAt:p.publishedAt,ageHours:Math.round(ageH),has24:h24,has72:h72,need:need,due:ageH>=24&&(!h24||(ageH>=72&&!h72))});
 });
 out.sort(function(a,b){return Date.parse(b.publishedAt)-Date.parse(a.publishedAt);});
 return out;
}

/* 팔로워 목표. 저장된 목표가 없으면 "지금보다 1,000명 순증"을 가정으로 보여 준다(assumed).
 * 현재 값은 기준선과 같은 출처의 가장 최근 관측만 쓴다(화면마다 다른 팔로워 수를 섞지 않는다).
 * 달성 예상일 같은 예측은 만들지 않는다. */
var FG_GOAL_DEFAULT_GAIN=1000;
function fgGoal(saved,obs){
 var f=fgAccount(obs).followers.filter(function(x){return x.value!=null;});
 var pick=function(src){var same=f.filter(function(x){return x.source===src;});return same[0]||null;};
 var prof=f.filter(function(x){return /프로필/.test(String(x.source||''));})[0]||f[0]||null;
 var g=null;
 if(saved&&typeof saved.target==='number'&&saved.target>0){
  g={target:saved.target,baseline:saved.baselineValue==null?null:saved.baselineValue,baselineAt:saved.baselineAt||null,source:saved.baselineSource||null,setAt:saved.setAt||null,assumed:false};
 }else if(prof){
  g={target:prof.value+FG_GOAL_DEFAULT_GAIN,baseline:prof.value,baselineAt:prof.observedAt||null,source:prof.source,setAt:null,assumed:true};
 }else return {ok:false,reason:'전체 팔로워 관측이 없어 목표를 계산할 수 없습니다. "관측값 직접 입력"에서 전체 팔로워를 넣으세요.'};
 var cur=(g.source&&pick(g.source))||prof;
 g.ok=true;g.current=cur?cur.value:null;g.currentAt=cur?cur.observedAt:null;g.currentSource=cur?cur.source:null;g.currentStatus=cur?cur.status:null;
 g.gained=(g.current!=null&&g.baseline!=null)?g.current-g.baseline:null;
 g.remaining=g.current==null?null:Math.max(0,g.target-g.current);
 g.reached=g.current!=null&&g.current>=g.target;
 g.span=(g.baseline!=null)?g.target-g.baseline:null;
 g.pct=(g.gained!=null&&g.span>0)?Math.max(0,Math.min(100,Math.round(g.gained/g.span*100))):null;
 return g;
}
function fgGoalText(g){
 if(!g||!g.ok)return (g&&g.reason)||'목표 없음';
 return '목표 전체 팔로워 '+fgFmt('totalFollowers',g.target)+(g.assumed?'(가정: 기준선 '+fgFmt('totalFollowers',g.baseline)+'에서 1,000명 순증, 아직 확정 전)':'(기준선 '+fgFmt('totalFollowers',g.baseline)+')')+', 현재 '+fgFmt('totalFollowers',g.current)+(g.currentAt?'(관측 '+g.currentAt+', '+g.currentStatus+')':'')+', 남은 수 '+fgFmt('totalFollowers',g.remaining);
}
/* 화면 맨 위에 항상 보여 주는 결론과 시사점. 저장된 관측값에서만 만들고, 예측이나 업계 기준은 쓰지 않는다. */
function fgConclusion(obs,rows,goal,watch){
 var a=fgAccount(obs),p=a.latest,m=p&&p.metrics||{};
 var best=(rows||[]).filter(function(r){return r.followsPer10k!=null;})[0]||null;
 var big=(rows||[]).filter(function(r){return r.views!=null&&r.followsPer10k!=null;}).sort(function(x,y){return y.views-x.views;})[0]||null;
 var due=(watch||[]).filter(function(x){return x.due;}).length,recent=(watch||[]).length;
 var accRate=fgPer10k(m.netFollowers==null?null:m.netFollowers,m.views==null?null:m.views);
 var c=[],imp=[];
 if(big&&best&&big.postId!==best.postId)c.push('노출은 확보됐지만 팔로우로 이어진 글은 따로 있었습니다. 조회가 가장 큰 글은 조회 1만 회당 팔로우 '+fgPer10kText(big.followsPer10k)+'명, 가장 높은 글은 '+fgPer10kText(best.followsPer10k)+'명입니다.');
 else if(best)c.push('팔로우 관측이 있는 글 가운데 조회 1만 회당 팔로우가 가장 높은 값은 '+fgPer10kText(best.followsPer10k)+'명입니다.');
 else c.push('글별 프로필 방문·팔로우 관측이 없어 어떤 글이 팔로워를 만들었는지 아직 말할 수 없습니다.');
 if(goal&&goal.ok)c.push(goal.reached?'팔로워 목표 '+fgFmt('totalFollowers',goal.target)+'에 도달했습니다(현재 '+fgFmt('totalFollowers',goal.current)+').':'팔로워 목표 '+fgFmt('totalFollowers',goal.target)+'까지 '+fgFmt('totalFollowers',goal.remaining)+' 남았습니다(현재 '+fgFmt('totalFollowers',goal.current)+(goal.assumed?', 목표는 가정':'')+').');
 if(p&&m.views!=null&&m.netFollowers!=null)imp.push({text:'조회가 늘어도 팔로워는 그만큼 늘지 않았습니다. '+p.periodStart+'~'+p.periodEnd+' 조회 '+fgFmt('views',m.views)+'에 순 팔로워 '+fgFmt('netFollowers',m.netFollowers)+'로, 조회 1만 회당 순 팔로워는 '+fgPer10kText(accRate)+'명입니다(계정 기간 값의 산술, 전환율 아님).',action:'새 글의 목표를 조회가 아니라 "조회 1만 회당 프로필 방문과 팔로우"로 둡니다.'});
 if(big&&best&&big.postId!==best.postId)imp.push({text:'넓게 퍼진 글("'+big.title.slice(0,18)+'")과 팔로워를 만든 글("'+best.title.slice(0,18)+'")이 다릅니다. 글마다 게시일·주제·유입 경로가 달라 원인으로 단정할 수는 없습니다.',action:'유머로 시작한 글에도 그 문제를 푸는 설명 한 단락, 짧은 실습, 다음에 얻을 것 한 줄을 붙입니다(3단계 초안에 자동 반영).'});
 if(goal&&goal.ok&&!goal.reached)imp.push({text:'목표까지 '+fgFmt('totalFollowers',goal.remaining)+'이 남았고'+(m.netFollowers!=null?', 가장 최근 30일 순증은 '+fgFmt('netFollowers',m.netFollowers)+'입니다':'')+'. 달성 시점은 예측하지 않습니다.',action:'프로필 소개와 고정글을 "이 계정에서 얻는 결과" 중심으로 바꾸고, 바꾸기 전과 후의 값을 같은 기간 길이로 기록합니다(효과는 측정 전에는 가정).'});
 imp.push({text:recent?('최근 7일 글 '+recent+'건 중 24시간·72시간 방문·팔로우 값이 빠진 글이 '+due+'건입니다.'):'최근 7일 안에 게시 시각이 기록된 글이 없습니다.',action:due?'새 글을 더 올리기 전에 빠진 값을 먼저 입력합니다.':'새 글을 올리면 24시간, 72시간 값을 같은 화면에서 읽어 입력합니다.'});
 imp.push({text:'팔로워가 곧 충성 독자는 아닙니다. 재참여(반복 실습 참여, 재질문)와 유효 문의는 이 앱에 기록이 없습니다.',action:'글마다 독자가 할 행동 하나(실습 결과 답글 등)를 넣고 답글·재질문 수를 따로 셉니다.'});
 return {conclusion:c.join(' '),implications:imp,basis:'저장된 관측값 기준이며 수동 입력 값은 앱이 직접 확인하지 않았습니다. 상관일 뿐 인과가 아니고, 예측과 업계 평균은 쓰지 않습니다.'};
}
var FG_WRITE_RULES=['제목 첫 줄 끝에 정확히 (by 메타)를 붙인다.','본문은 제목을 제외하고 500자 이내로 쓴다.','첫 두 줄은 장면·대화·반전으로 시작한다.','설명문보다 자연스럽고 재미있는 문장으로 쓴다.','창작 상황극을 실제 사건처럼 쓰지 않는다.','짧은 실습과 확인 가능한 완료 기준을 넣는다.','실습 미실행과 실행 검증 완료를 구분해 표시한다.','관련 GitHub 링크는 실제 존재와 용도를 확인하고, 공식 구현과 대체 도구를 구분한다.','GitHub·코드·출처 설명은 본문이 아니라 댓글 영역에 둔다.','"팔로우하세요"를 반복하지 말고 다음 글에서 얻을 구체적인 가치를 한 줄로 보여 준다.','"바이럴을 노리는 글" 같은 제작 메모나 지시문을 글에 남기지 않는다.','확인되지 않은 숫자를 사실처럼 쓰지 않는다.'];
/* 글쓰기 AI에 붙여 넣는 프롬프트. 관측 사실과 시사점, 고른 후보를 넣는다. */
function fgWritingPrompt(ctx){
 var c=ctx.conclusion,g=ctx.goal,p=ctx.pick,L=[];
 L.push('너는 Threads 계정 @'+String(ctx.accountId||'').replace(/^@/,'')+'의 글을 쓰는 작가다. 목표는 조회수가 아니라 팔로워 성장과 독자 재참여다.');
 L.push('');L.push('[목표]');L.push(fgGoalText(g));
 L.push('');L.push('[관측에서 나온 결론]');L.push(c.conclusion);
 L.push('');L.push('[시사점]');c.implications.forEach(function(x,i){L.push((i+1)+'. '+x.text+' 할 일: '+x.action);});
 var wd=(ctx.directives||[]).map(function(d){return typeof d==='string'?d:String(d&&d.text||'');}).filter(Boolean);
 if(wd.length){L.push('');L.push('[운영 방침]');wd.forEach(function(d,i){L.push((i+1)+'. '+d);});}
 if(p){L.push('');L.push('[이번 글의 방향: '+p.type+']');L.push('근거가 된 기존 글: '+p.basis.title+' / '+p.basis.observed);L.push('독자와 문제: '+p.reader+' / '+p.problem);L.push('기존 글과 다른 새 내용: '+p.newContent);L.push('팔로우할 이유: '+p.followReason);L.push('독자가 다음에 할 행동 하나: '+p.nextAction);L.push('제목 예시: '+p.title);}
 else{L.push('');L.push('[이번 글의 방향]');L.push('유입형(누구나 아는 상황과 반전), 전문성형(독자의 실제 문제 해결), 연재형(앞 글의 다음 질문) 중 하나를 고르고, 고른 이유를 글 밖에 한 줄로 적어라.');}
 if(ctx.topic){L.push('');L.push('[주제]');L.push(String(ctx.topic));}
 L.push('');L.push('[작성 규칙]');FG_WRITE_RULES.forEach(function(r,i){L.push((i+1)+'. '+r);});
 L.push('');L.push('[출력 형식]');L.push('1) 본문(제목 포함) 2) 댓글 1: GitHub 출처와 용도(공식 구현인지 대체 도구인지) 3) 댓글 2: 실습 코드나 순서, 완료 기준, 실행 확인 여부 4) 이 글이 팔로우로 이어질 이유 한 줄(가설임을 표시)');
 L.push('');L.push('[하지 말 것]');L.push('게시, 댓글 등록, 팔로우, 프로필 수정은 하지 않는다. 글만 쓴다. 기대 효과를 보장하는 표현을 쓰지 않는다.');
 return L.join('\n');
}
/* 3단계의 AI 다듬기 요청에 붙이는 짧은 지시(지시함 글자 수 제한 때문에 짧게). */
function fgPromptBrief(ctx){
 var g=ctx.goal,p=ctx.pick,L=['[팔로워 성장 기준(글에 그대로 쓰지 말고 반영)]','목표는 조회가 아니라 팔로워 성장과 재참여다. '+(g&&g.ok?fgGoalText(g):'')];
 L.push('결론: '+String(ctx.conclusion.conclusion).slice(0,220));
 if(p)L.push('방향('+p.type+'): 팔로우할 이유는 "'+p.followReason.slice(0,90)+'", 독자가 할 행동은 "'+p.nextAction+'"');
 L.push('규칙: 유머 뒤에 문제를 푸는 설명과 짧은 실습(완료 기준 포함), 끝에 다음 글에서 얻을 것 한 줄. "팔로우하세요" 반복 금지. 제작 메모·지시문을 글에 남기지 말 것.');
 return L.join('\n');
}
/* 코딩 에이전트(Claude Code 등)에 붙여 넣는 프롬프트. 현재 구현과 시사점에서 다음 개선 작업을 만든다. */
function fgCodingPrompt(ctx){
 var c=ctx.conclusion,g=ctx.goal,L=[];
 L.push('AItutor21 AI교육 스튜디오(로컬 Node 앱)의 "팔로워 성장" 기능을 개선해줘. 이번 요청은 앱 기능 개발이다. 자동 게시 재개, 실제 게시·댓글·팔로우·프로필 수정 권한은 부여하지 않는다.');
 L.push('');L.push('[먼저 읽을 것]');L.push('CLAUDE.md, README.md, follower-core.js(계산), follower-ui.js(화면), follower-api.mjs(저장·마이그레이션), adapt-write.js와 writing-start.js(3단계 초안), test-follower.mjs');
 L.push('');L.push('[현재 상태(앱의 관측값 기준)]');L.push('목표: '+fgGoalText(g));L.push('결론: '+c.conclusion);
 L.push('');L.push('[시사점]');c.implications.forEach(function(x,i){L.push((i+1)+'. '+x.text);});
 var cd=(ctx.directives||[]).map(function(d){return typeof d==='string'?d:String(d&&d.text||'');}).filter(Boolean);
 if(cd.length){L.push('');L.push('[운영 방침(사용자가 저장한 것)]');cd.forEach(function(d,i){L.push((i+1)+'. '+d);});}
 L.push('');L.push('[이미 구현된 것(다시 만들지 말 것)]');
 ['관측값 모델(scope, 관측 시각, 기간, 출처, 상태)과 state.json 마이그레이션','지표 혼동 경고, 계정·게시물 지표 분리, 조회 1만 회당 방문·팔로우','병목 분석(관측 사실, 해석 가설, 부족한 근거, 다음 실험)','후속 글 3개 추천(유입형, 전문성형, 연재형)과 3단계 초안 반영','분석 게시판(자동 추가 기본 OFF), 24·72시간 관측 점검표, 팔로워 목표 카드','운영 방침 저장과 1·2·3단계 지침 자동 첨부(/api/follower/guidance, node follower-api.mjs guidance --step N)'].forEach(function(x){L.push('- '+x);});
 L.push('');L.push('[다음 개선 작업(우선순위 순)]');
 var tasks=['재참여 기록 추가: 글마다 답글 수, 재질문 수, 실습 결과 답글 수, 유효 문의 건수를 수동 입력하는 관측 항목과 표를 만든다(미확인은 null).','프로필·고정글 실험 기록: 바꾼 날짜와 내용, 바꾸기 전후 같은 기간 길이의 순 팔로워와 프로필 방문을 나란히 보여 준다. 효과를 단정하는 문구는 넣지 않는다.','24·72시간 점검표에서 바로 입력: 점검표의 각 행에 입력 버튼을 달아 해당 글과 관측 시각이 채워진 입력 폼을 연다.','2단계 "상위 글 원인 분석"에 팔로워 기준 보기 추가: 방문·팔로우 관측이 있는 글이 20건 이상일 때만 조회 1만 회당 팔로우 상위 글의 특징을 계산하고, 그 미만이면 표본 부족이라고 표시한다.','1단계 글감 추천에 약한 가산점: 내 글 중 조회 1만 회당 팔로우 상위 글과 같은 태그·소재의 글감을 표시하되 "약한 신호"로 표기한다.'];
 tasks.forEach(function(x,i){L.push((i+1)+'. '+x);});
 L.push('');L.push('[지켜야 할 규칙]');
 ['index.html은 직접 고치지 않는다. 화면 모듈을 고친 뒤 node sync-interactions.mjs를 실행한다.','state.json의 posts, snapshots, mineUpdates, globalTopic은 apply-mine.mjs, apply-research.mjs로만 바꾼다. 팔로워 성장 데이터는 follower-growth.json에 추가만 한다.','조회는 회, 조회한 사람과 팔로우는 명으로 표시하고 미확인은 null로 둔다. 분모가 0이거나 미확인이면 계산하지 않는다.','"팔로우 나누기 프로필 방문"을 전환율로 쓰지 않는다. 업계 평균, 성공 점수, 달성 예상일을 출처 없이 만들지 않는다.','모든 화면에 결론과 추천(verdict-ui.js의 pgVerdict)이 있어야 하고, 표는 좁은 폭에서 가로 스크롤(.tablewrap)이 돼야 한다.','한국어 UI, 과장 없는 문구, 이모지와 em dash 금지.','시험을 추가하고 node test-follower.mjs, node test-adapt-write.mjs, node validate-state.mjs, node build-share.mjs(privacyAudit: passed)를 통과시킨다.','개인 수치가 든 follower-growth.json, state.json은 git에 넣지 않는다.'].forEach(function(x,i){L.push((i+1)+'. '+x);});
 L.push('');L.push('[완료 보고]');L.push('무엇을 고쳤는지, 시험 결과(통과 수와 실패 내용), 확인하지 못한 것을 구분해서 알려줘.');
 return L.join('\n');
}
/* 1·2·3단계에 항상 붙는 지침. 저장된 운영 방침(사용자가 저장한 문장)과 현재 관측에서 나온 결론·시사점으로 만든다.
 * 앱은 모델을 학습시키지 않는다. "학습"은 이 지침을 저장해 두고 단계를 실행할 때마다 다시 읽어 붙이는 방식이다. */
var FG_STEP_RULES={
 1:['반응 수(추천, 좋아요, 별)만으로 고르지 않는다. 독자의 실제 문제를 풀고 짧은 실습으로 이어질 수 있는 소재를 먼저 표시한다.','GitHub 소스가 실제로 있고 용도가 확인되는 글감을 우선한다(공식 구현과 대체 도구 구분).','해외 글에는 팔로우 데이터가 없으므로 "팔로워를 만든 해외 글"이라고 쓰지 않는다. 내 글 중 조회 1만 회당 팔로우가 높았던 글과 같은 소재는 약한 신호로만 표시한다.','조사 결과에는 관측 시각과 출처 수준을 적고, 확인하지 못한 수치는 미확인으로 둔다.'],
 2:['조회 순이 아니라 조회 1만 회당 프로필 방문과 팔로우 순으로 본다. 조회는 회, 조회한 사람과 팔로우는 명으로 쓴다.','계정 지표(기간 합계, 날짜별)와 게시물 지표를 섞지 않는다. 하루 조회수를 방문자 수로 읽지 않는다.','글마다 24시간, 72시간에 조회, 프로필 방문, 팔로우, 링크 클릭을 같은 화면에서 읽어 기록한다. 한두 건을 골라 끝까지 추적하는 것부터 한다.','유입 출처(예: Instagram 비중)는 그 글 한 편의 조회 출처이며 계정 전체 방문자나 내 Instagram 팔로워를 뜻하지 않는다.','팔로우 나누기 프로필 방문을 전환율로 쓰지 않고, 팔로워 증가로 방문자를 역산하지 않는다.'],
 3:['유머로 시작해도 그 문제를 푸는 설명 한 단락과 짧은 실습(확인 가능한 완료 기준)을 붙인다.','끝에 다음 글에서 얻을 구체적인 것을 한 줄로 보여 준다. "팔로우하세요"를 반복하지 않는다.','제목 첫 줄 끝에 (by 메타), 본문은 제목 제외 500자 이내, 첫 두 줄은 장면·대화·반전으로 쓴다.','GitHub·코드·출처는 댓글에 두고, 실습은 실행 확인 또는 미검증을 표시한다.','제작 메모나 지시문을 글에 남기지 않는다. 게시는 하지 않고 초안과 복사까지만 한다.']
};
var FG_STEP_NAME={1:'1. 해외 인기글 조사',2:'2. 내 글 반응 분석',3:'4. 스레드 자동화'};
/* 지침 번호(1 조사, 2 내 글, 3 글쓰기)와 메뉴 번호(1~5)의 대응, 메뉴별 기본 프롬프트 */
var FG_STEP_MENU={1:1,2:2,3:4};
var FG_MENU_NAME={1:'1. 해외 인기글 조사',2:'2. 내 글 반응 분석',3:'3. 팔로워 늘리기 분석',4:'4. 스레드 자동화',5:'5. 유료 강의 판매'};
var FG_MENU_PROMPT={1:'해외에서 반응이 큰 AI 교육 글을 찾아 줘. 실습과 GitHub 소스가 함께 있는 글을 우선하고, 반응 수치와 관측 시점을 같이 적어 줘.',2:'내 스레드 글의 조회, 프로필 방문, 팔로우를 글별로 비교해 줘. 조회 순이 아니라 조회 1만 회당 팔로우 순으로 보고, 팔로우로 이어진 글의 공통점을 알려 줘.',3:'팔로워 목표까지 남은 수와 병목을 알려 주고, 팔로우할 이유가 있는 실습형 후속 글(2탄) 주제를 3개 제안해 줘.',4:'해외 인기글 참조해서 AI 교육 관련된 인기 끌만한 재미있는 스레드 글 써줘',5:'팔로우가 잘 붙은 글의 주제에서 유료 강의 주제 후보를 뽑고, 판매 전에 수요(문의 건수)를 어떻게 확인할지 알려 줘.'};
/* 1번 프롬프트에서 조사 검색어를 뽑는다. "검색어: a, b, c" 줄이 있으면 그대로 쓰고, 없으면 영어 낱말과 사전에 있는 한국어 낱말을 영어로 바꿔 만든다.
 * Hacker News 등 해외 검색은 영어 검색어가 필요해서다. 프롬프트를 외부 번역 서비스나 AI에 보내지 않는다. 못 뽑으면 빈 목록을 돌려주고 기본 검색어로 조사한다. */
var FG_QUERY_WORDS=[['과외','tutor'],['튜터','tutor'],['교육','education'],['학생','students'],['교사','teachers'],['선생','teachers'],['교수','professor'],['숙제','homework'],['과제','homework'],['수업','classroom'],['강의','course'],['시험','exam'],['대학생','college students'],['대학','university'],['학교','school'],['졸업','graduates'],
 ['신입',['new grads','entry-level']],['취업',['jobs','hiring']],['채용','hiring'],['일자리','jobs'],['구직','job search'],['취준','job seekers'],['실업','unemployment'],['해고','layoffs'],['면접','interview'],['이력서','resume'],['연봉','salary'],['직업','careers'],['경력','career'],['인턴','internship'],['노동','labor market'],['주니어','junior developers'],['개발자','developers'],['프리랜서','freelance'],['생산성','productivity'],
 ['파이썬','python'],['코딩','coding'],['프로그래밍','programming'],['영어','english'],['수학','math'],['에이전트','agent'],['온톨로지','ontology'],['자동화','automation'],['프롬프트','prompt'],['챗GPT','ChatGPT'],['챗지피티','ChatGPT'],['클로드','Claude'],['제미나이','Gemini'],['코덱스','Codex'],['세컨드 브레인','second brain'],['메모','notes'],['기억','memory'],['글쓰기','writing'],['마케팅','marketing'],['창업','startup'],['스타트업','startup'],['보안','security'],['건축','architecture'],['영상','video'],['이미지','image'],['업무','work'],['회사','workplace'],['문서','documents'],['논문','research paper'],['표절','plagiarism'],['탐지','detection'],['어린이','kids'],['유아','kids'],['초등','elementary school'],
 ['디자이너','designers'],['번역','translation'],['의료','healthcare'],['법률','legal'],['금융','finance'],['제조','manufacturing'],['농업','agriculture'],['스마트팜','smart farming'],['게임','games'],['음악','music'],['로봇','robots'],['반도체','chips'],['규제','regulation'],['저작권','copyright'],['윤리','ethics'],['데이터','data'],['오픈소스','open source'],['벤치마크','benchmark'],['비용','cost'],['가격','pricing'],['수익','revenue'],['부업','side project'],['유튜브','YouTube'],['인스타','Instagram'],['팔로워','followers']];
function fgQueriesFromPrompt(p){
 p=String(p||'');var m=p.match(/검색어\s*[:：]\s*([^\n]+)/),out=[];
 var add=function(q){q=String(q||'').replace(/[^A-Za-z0-9가-힣 .+#-]/g,' ').replace(/\s+/g,' ').trim();if(q.length>=2&&q.length<=60&&out.indexOf(q)<0&&out.length<6)out.push(q);};
 if(m){m[1].split(/[,，/]/).forEach(add);return out;}
 var terms=[],low=p.toLowerCase(),has=function(t){return terms.some(function(x){return x.toLowerCase()===String(t).toLowerCase();});};
 FG_QUERY_WORDS.forEach(function(w){if(low.indexOf(w[0].toLowerCase())<0)return;(Array.isArray(w[1])?w[1]:[w[1]]).forEach(function(t){if(!has(t))terms.push(t);});});
 (p.match(/[A-Za-z][A-Za-z0-9.+#-]{2,}/g)||[]).forEach(function(w){if(!/^(ai|the|and|for|github|threads)$/i.test(w)&&!has(w))terms.push(w);});
 terms.slice(0,6).forEach(function(t){add(/^(chatgpt|claude|gemini|codex)$/i.test(t)?t:'AI '+t);});
 return out;
}
function fgGuidance(ctx){
 var dirs=(ctx.directives||[]).map(function(d){return typeof d==='string'?d:String(d&&d.text||'');}).filter(Boolean);
 return {goal:fgGoalText(ctx.goal),conclusion:ctx.conclusion.conclusion,implications:ctx.conclusion.implications,directives:dirs,steps:FG_STEP_RULES,pick:ctx.pick||null,courses:ctx.courses||[],menuPrompts:ctx.menuPrompts||{}};
}
/* 단계 하나에 붙이는 지침 글. 지시함 요청(5,000자 제한)에 넣을 수 있게 짧게 만든다. */
function fgGuidanceText(g,step,max){
 var L=['[팔로워 성장 지침: '+(FG_STEP_NAME[step]||'공통')+'에 반영(글에 그대로 쓰지 말 것)]','목표: 조회가 아니라 팔로워 성장과 독자 재참여, 그리고 실효 수치(프로필 방문, 팔로우, 링크 클릭, 문의)로의 전환. '+g.goal,'결론: '+g.conclusion];
 if(g.directives.length){L.push('운영 방침:');g.directives.forEach(function(d,i){L.push((i+1)+') '+d);});}
 var mp=(g.menuPrompts||{})[FG_STEP_MENU[step]];if(mp&&mp.text)L.push('이 메뉴에 저장된 프롬프트(사용자 입력): '+String(mp.text).slice(0,400));
 L.push('이 단계에서 지킬 것:');(FG_STEP_RULES[step]||[]).forEach(function(r,i){L.push((i+1)+') '+r);});
 if(step===3){var fx=(g.courses||[]).filter(function(c){return c.status==='확정';});L.push(fx.length?'판매 안내: 확정된 강의('+fx.map(function(c){return c.name;}).join(', ')+')만 안내할 수 있다. 본문은 문제 해결 중심으로 쓰고 강의 안내는 댓글이나 프로필 링크에 두며, 수수료를 받는 제휴 판매임을 표시한다.':'판매 안내: 확정된 강의가 없으므로 글에서 강의 판매, 가격, 할인을 언급하지 않는다.');}
 if(step===3&&g.pick)L.push('이번 글의 방향('+g.pick.type+'): 팔로우할 이유는 "'+g.pick.followReason+'", 독자가 할 행동은 "'+g.pick.nextAction+'"');
 var t=L.join('\n'),a=Array.from(t);max=max||2200;
 return a.length>max?a.slice(0,max-1).join('')+'…':t;
}
/* 5. 유료 강의 판매: 노출에서 판매까지의 단계별 관측값. 서로 다른 지표라 단계 사이의 비율은 만들지 않는다
 * (예외: 조회 1만 회당 링크 클릭은 같은 관측 안의 산술값). 가격, 수수료, 매출은 등록된 값만 보여 주고 추정하지 않는다. */
var FG_SALES_CHECK=['판매할 강의(상품명, 제공 회사)가 확정됐는가','가격과 추가 비용이 확정됐는가','수수료 조건(비율 또는 금액, 정산 시점)이 문서로 확정됐는가','결제 링크와 수강 전달 경로가 실제로 동작하는가','환불 규정과 문의 창구가 정해졌는가','글과 프로필에 수수료를 받는 제휴 판매임을 표시하는가(추천·보증 광고의 경제적 이해관계 표시 기준은 직접 확인 필요)','강의 링크 클릭, 유효 문의, 판매 건수를 기록할 방법이 있는가'];
function fgFunnel(obs){
 var a=fgAccount(obs),p=a.latest,m=(p&&p.metrics)||{};
 var biz=(obs||[]).filter(function(o){return o.scope!=='post_lifetime'&&o.metrics&&(o.metrics.inquiries!=null||o.metrics.sales!=null);}).sort(function(x,y){return fgT(y)-fgT(x);})[0]||null,bm=(biz&&biz.metrics)||{};
 var f=a.followers[0]||null,per=p?p.periodStart+'~'+p.periodEnd:'기간 미확인',bper=biz?biz.periodStart+'~'+biz.periodEnd:'기록 없음';
 var st=function(label,key,v,src,scope){return {label:label,key:key,value:v==null?null:v,text:fgFmt(key,v==null?null:v),scope:scope,observedAt:src?src.observedAt:null,status:src?src.status:'미확인'};};
 return {period:p,biz:biz,stages:[st('1. 노출: 조회','views',m.views,p,per),st('1. 노출: 조회한 사람','viewers',m.viewers,p,per),st('2. 팔로워: 기간 순증','netFollowers',m.netFollowers,p,per),st('2. 팔로워: 전체','totalFollowers',f?f.value:null,f,f?'시점 값':'기록 없음'),st('3. 관심: 링크 클릭','linkClicks',m.linkClicks,p,per),st('4. 문의: 유효 문의','inquiries',bm.inquiries,biz,bper),st('5. 판매: 강의 판매','sales',bm.sales,biz,bper)],linkPer10k:fgPer10k(m.linkClicks==null?null:m.linkClicks,m.views==null?null:m.views)};
}
function fgSalesConclusion(funnel,courses,goal){
 var c=[],imp=[],list=courses||[],fixed=list.filter(function(x){return x.status==='확정';});
 var g=function(k){var s=funnel.stages.filter(function(x){return x.key===k;})[0];return s?s.value:null;};
 if(!list.length)c.push('판매할 유료 강의가 아직 등록되지 않았습니다.');
 else if(!fixed.length)c.push('등록된 강의 '+list.length+'건이 모두 미확정입니다. 가격과 수수료 조건이 확정되기 전에는 판매 글을 쓰지 않습니다.');
 else c.push('확정된 강의 '+fixed.length+'건이 등록돼 있습니다.');
 if(g('sales')==null&&g('inquiries')==null)c.push('유효 문의와 판매 기록이 없어, 조회와 팔로워가 매출로 이어지는지는 아직 확인되지 않았습니다.');
 else c.push('기록된 유효 문의 '+fgFmt('inquiries',g('inquiries'))+', 강의 판매 '+fgFmt('sales',g('sales'))+'입니다.');
 if(g('linkClicks')!=null)c.push('가장 최근 기간의 링크 클릭은 '+fgFmt('linkClicks',g('linkClicks'))+'(조회 1만 회당 '+fgPer10kText(funnel.linkPer10k)+'회)이며 구매나 상담이 아닙니다.');
 imp.push({text:'조회와 팔로워 숫자만으로는 매출을 말할 수 없습니다. 실효 수치는 링크 클릭, 유효 문의, 판매입니다.',action:'강의 링크 클릭, 유효 문의, 판매 건수를 "팔로워 늘리기 분석"의 관측값 입력(계정 기간 합계)에 주 단위로 기록합니다.'});
 if(!fixed.length)imp.push({text:'확정된 상품이 없으면 글에서 판매를 안내할 수 없습니다.',action:'제공 회사와 상품, 가격, 수수료 조건, 결제·환불 경로를 확정해 아래 강의 목록에 등록합니다.'});
 imp.push({text:'수수료를 받는 제휴 판매는 독자에게 그 사실을 알려야 신뢰가 유지됩니다.',action:'글과 프로필에 제휴 판매임을 표시하고, 표시 기준은 직접 확인합니다(이 앱은 법률 판단을 하지 않습니다).'});
 imp.push({text:'한두 건만 끝까지 추적해도 어디서 끊기는지 보입니다.',action:'글 한두 건을 골라 조회, 프로필 방문, 팔로우, 링크 클릭, 문의를 24시간과 72시간에 기록합니다.'});
 if(goal&&goal.ok&&!goal.reached)imp.push({text:'팔로워 목표까지 '+fgFmt('totalFollowers',goal.remaining)+'이 남았습니다. 팔로워는 판매의 앞 단계일 뿐 판매 자체가 아닙니다.',action:'팔로워 목표와 별도로 문의·판매 목표를 정하면 이 화면에 함께 기록합니다.'});
 return {conclusion:c.join(' '),implications:imp,basis:'저장된 관측값과 등록된 강의 기준입니다. 가격, 수수료, 매출은 등록된 값만 쓰고 추정하지 않으며, 단계 사이의 전환율은 계산하지 않습니다.'};
}
function fgValidateCourse(x){
 var e=[];if(!x||typeof x!=='object')return ['강의가 객체가 아님'];
 if(typeof x.name!=='string'||x.name.trim().length<2||x.name.length>120)e.push('강의 이름 2~120자');
 if(x.provider!=null&&(typeof x.provider!=='string'||x.provider.length>120))e.push('제공 회사는 120자 이내');
 if(x.url!=null&&x.url!==''&&!/^https:\/\/[^\s]{4,300}$/.test(String(x.url)))e.push('주소는 https로 시작');
 if(x.price!=null&&(typeof x.price!=='number'||!isFinite(x.price)||x.price<0||Math.floor(x.price)!==x.price))e.push('가격은 0 이상의 정수(원) 또는 비움');
 if(x.commission!=null&&(typeof x.commission!=='string'||x.commission.length>120))e.push('수수료 조건은 120자 이내의 글');
 if(['확정','미확정'].indexOf(x.status)<0)e.push('상태는 확정 또는 미확정');
 if(x.status==='확정'&&(x.price==null||!x.commission||!x.url))e.push('확정으로 저장하려면 가격, 수수료 조건, 주소가 모두 필요');
 if(x.userConfirmed!==true)e.push('사용자가 저장을 선택한 경우(userConfirmed)만 저장');
 return e;
}
function fgValidateDirective(x){
 var e=[];if(!x||typeof x!=='object')return ['directive가 객체가 아님'];
 if(typeof x.text!=='string'||x.text.trim().length<5||x.text.length>300)e.push('방침은 5~300자');
 if(x.userConfirmed!==true)e.push('사용자가 저장을 선택한 경우(userConfirmed)만 저장');
 return e;
}
function fgValidateGoal(x,nowIso){
 var e=[];if(!x||typeof x!=='object')return ['goal이 객체가 아님'];
 var int=function(v){return typeof v==='number'&&isFinite(v)&&Math.floor(v)===v;};
 if(!int(x.target)||x.target<1||x.target>100000000)e.push('target은 1 이상의 정수');
 if(x.baselineValue!=null&&(!int(x.baselineValue)||x.baselineValue<0))e.push('baselineValue는 0 이상의 정수 또는 null');
 if(x.baselineAt!=null&&!fgIsIso(x.baselineAt))e.push('baselineAt은 ISO 시각 또는 null');
 if(x.baselineSource!=null&&(typeof x.baselineSource!=='string'||x.baselineSource.length>300))e.push('baselineSource는 300자 이내');
 return e;
}
function fgValidateReport(r){
 var e=[];if(!r||typeof r!=='object')return ['보고서가 객체가 아님'];
 if(typeof r.title!=='string'||!r.title.trim()||r.title.length>200)e.push('제목 1~200자');
 if(typeof r.body!=='string'||!r.body.trim()||r.body.length>30000)e.push('본문 1~30,000자');
 if(r.reportedAt!=null&&!fgIsIso(r.reportedAt))e.push('reportedAt은 ISO 시각 또는 생략');
 return e;
}
function fgEmptyStore(){return {schemaVersion:1,settings:{autoAddReports:false},observations:[],reports:[],courses:[],migrations:[]};}

if(typeof module!=='undefined'&&module&&module.exports){module.exports={FG_SCOPES:FG_SCOPES,FG_STATUS:FG_STATUS,FG_METRICS:FG_METRICS,FG_UNIT:FG_UNIT,FG_LABEL:FG_LABEL,FG_RULES:FG_RULES,fgFmt:fgFmt,fgPer10k:fgPer10k,fgPer10kText:fgPer10kText,fgValidateObs:fgValidateObs,fgObsId:fgObsId,fgFromState:fgFromState,fgMerge:fgMerge,fgAgeText:fgAgeText,fgPostRows:fgPostRows,fgAccount:fgAccount,fgWarnings:fgWarnings,fgBottleneck:fgBottleneck,fgRecommend:fgRecommend,fgMemoLeak:fgMemoLeak,fgDraftChecks:fgDraftChecks,fgWatch:fgWatch,fgValidateReport:fgValidateReport,fgEmptyStore:fgEmptyStore,fgGoal:fgGoal,fgGoalText:fgGoalText,fgConclusion:fgConclusion,fgWritingPrompt:fgWritingPrompt,fgPromptBrief:fgPromptBrief,fgCodingPrompt:fgCodingPrompt,fgValidateGoal:fgValidateGoal,FG_WRITE_RULES:FG_WRITE_RULES,fgGuidance:fgGuidance,fgGuidanceText:fgGuidanceText,fgValidateDirective:fgValidateDirective,FG_STEP_RULES:FG_STEP_RULES,fgFunnel:fgFunnel,fgSalesConclusion:fgSalesConclusion,fgValidateCourse:fgValidateCourse,FG_SALES_CHECK:FG_SALES_CHECK,FG_STEP_MENU:FG_STEP_MENU,FG_MENU_NAME:FG_MENU_NAME,FG_MENU_PROMPT:FG_MENU_PROMPT,fgQueriesFromPrompt:fgQueriesFromPrompt};}
