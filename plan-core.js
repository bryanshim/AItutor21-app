/* 3단계 글 계획: 1단계 글감과 2단계 내 글 기록을 받아 "어떤 글감으로 쓸지"를 정하는 순수 함수.
 * 화면(DOM)과 서버를 쓰지 않는다. 점수는 설명 가능한 규칙의 합이며 성과 예측이 아니다. */
function plNorm(t){return String(t||'').replace(/\(by 메타\)/g,'').replace(/[\s'"“”‘’`.,!?…~·:;()\-]/g,'').toLowerCase();}
function plDup(title,posts){
 var a=plNorm(title);if(a.length<4)return null;var hit=null;
 (posts||[]).forEach(function(p){if(hit)return;var b=plNorm(p.title);if(b.length<4)return;if(a===b||(Math.min(a.length,b.length)>=8&&(a.indexOf(b)>=0||b.indexOf(a)>=0)))hit=p;});return hit;
}
function plLastObs(p){var ms=((p&&p.metrics)||[]).filter(function(m){return m&&m.observedAt;}).slice().sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);});return ms[0]||null;}
function plDue(p,now){
 if(!p||!p.publishedAt)return [];var t=Date.parse(p.publishedAt);if(Number.isNaN(t))return [];var out=[],ms=((p.metrics)||[]).filter(function(m){return m&&m.observedAt;});
 [24,72].forEach(function(hh){var at=t+hh*3600000;if(now>=at&&!ms.some(function(m){return Date.parse(m.observedAt)>=at;}))out.push(hh);});return out;
}
function plVerOk(s){var st=String((s.verification||{}).status||'');return st.indexOf('확인됨')===0||st.indexOf('글 내용 확인')===0;}
function plTopicHits(s,topic){var t=String(topic||'').toLowerCase(),n=0;(s.tags||[]).forEach(function(k){if(k&&t.indexOf(String(k).toLowerCase())>=0)n++;});return n;}
/* 2단계 신호: 마지막 게시 시각, 간격 보호, 재측정 대기, 관측 상위 */
function plSignals(posts,now,guardHours){
 guardHours=guardHours||6;var pub=(posts||[]).filter(function(p){return p.publishedAt&&!Number.isNaN(Date.parse(p.publishedAt));}).sort(function(a,b){return Date.parse(b.publishedAt)-Date.parse(a.publishedAt);});
 var last=pub[0]||null,hoursAgo=last?(now-Date.parse(last.publishedAt))/3600000:null;
 var due=[];(posts||[]).forEach(function(p){plDue(p,now).forEach(function(h){due.push({title:p.title,hours:h});});});
 var obs=(posts||[]).map(function(p){var m=plLastObs(p);return {title:p.title,views:m&&m.views!=null?m.views:null,at:m?m.observedAt:null,publishedAt:p.publishedAt||null};}).filter(function(x){return x.views!=null;}).sort(function(a,b){return b.views-a.views;});
 return {count:(posts||[]).length,last:last?{title:last.title,publishedAt:last.publishedAt}:null,hoursAgo:hoursAgo,guardHours:guardHours,guardOk:hoursAgo==null?true:hoursAgo>=guardHours,waitHours:hoursAgo==null||hoursAgo>=guardHours?0:Math.ceil((guardHours-hoursAgo)*10)/10,due:due,top:obs.slice(0,2),observedCount:obs.length};
}
/* 신규 글감이 들어온 가장 최근 조사 실행의 ID. 이후 글 세트 보강 같은 갱신이 있어도 신규 표시가 사라지지 않는다 */
function plNewRunId(updates){for(var i=0;i<(updates||[]).length;i++){var u=updates[i];if((u.added&&u.added.length)||(u.autoAdded&&u.autoAdded.length))return u.id;}return null;}
/* 1단계 글감 순위. 규칙: 글 세트가 있어야 글을 만들 수 있다. 신규, 확인 상태, 주제 일치는 가산, 내 글과 제목이 겹치면 감산 */
function plPlan(o){
 var seeds=o.seeds||[],posts=o.posts||[],now=o.now||Date.now(),luId=plNewRunId(o.updates);
 var an=o.analysis&&o.analysis.ok?o.analysis:null;
 var rows=seeds.map(function(s){
  var ready=!s.auto,reasons=[],score=0,isNew=!!(luId&&s.addedRun===luId),dup=plDup(s.hookTitle,posts),hits=plTopicHits(s,o.topic),ver=plVerOk(s);
  if(!ready){reasons.push('글 세트 없음(한국어 훅, 설명, GitHub, 실습 코드가 아직 없음)');}else{score+=100;}
  if(isNew){score+=30;reasons.push('이번 조사에서 새로 추가된 글감');}
  if(ver){score+=15;reasons.push('확인 상태가 양호함');}else if(ready){reasons.push('확인 상태가 완전하지 않아 사실로 단정하지 않음');}
  if(hits>0){score+=Math.min(hits,3)*5;reasons.push('주제와 맞는 태그 '+hits+'개');}
  if(dup){score-=40;reasons.push('내 기존 글과 제목이 겹침: '+dup.title);}else if(posts.length){reasons.push('내 기존 글 '+posts.length+'건과 제목 겹침 없음');}
  if(an&&typeof maSeedBonus==='function'){var mb=maSeedBonus(s,an);if(mb.bonus>0){score+=mb.bonus;reasons.push('내 인기 글과 겹치는 주제어: '+mb.hits.join(', ')+' (+'+mb.bonus+')');}}
  /* 팔로워 성장 지침(1단계): 실습과 GitHub 소스가 함께 있는 글감을 조금 우선한다. 해외 글의 팔로우 데이터가 아니라 "설명과 실습으로 이어질 수 있는가"만 본다. */
  if(o.follower&&ready&&s.github&&s.github.url&&(s.practiceShort||s.howTo)){score+=5;reasons.push('팔로워 성장 지침: 실습과 GitHub 소스가 함께 있는 글감 (+5)');}
  var interest=(s.metrics&&s.metrics.views)||(s.hn&&s.hn.points)||0;if(interest>0)score+=Math.min(10,Math.log10(interest+1)*2);
  return {seed:s,ready:ready,isNew:isNew,dup:dup,ver:ver,score:Math.round(score*10)/10,reasons:reasons};
 });
 rows.sort(function(a,b){return b.score-a.score;});
 var rec=rows.filter(function(r){return r.ready&&!r.dup;})[0]||rows.filter(function(r){return r.ready;})[0]||null;
 return {rows:rows,analysis:an,recommended:rec?rec.seed.id:null,signals:plSignals(posts,now,o.guardHours),latestUpdateId:luId||null};
}
/* 조사에서 새로 찾은 글과 그중 4번으로 넘길 1순위. runId를 주면 그 조사 실행만, 없으면 새 글이 들어온 가장 최근 실행을 본다.
 * 순서: 원문과 반응 수치를 다시 읽을 수 있는 출처(Hacker News, dev.to, GitHub) 먼저, 그 안에서는 출처별 기준값 대비 관심도(조회수가 아님)가 큰 순. */
var PL_REF={'Hacker News':300,Telegram:3000,'dev.to':150,GitHub:1500};
function plInterest(s){var p=(s&&s.hn&&s.hn.points)||0;return p/(PL_REF[s&&s.platform]||300);}
function plFresh(seeds,updates,runId){
 var id=runId||plNewRunId(updates);if(!id)return {runId:null,list:[],top:null};
 var rank=function(s){return s.platform==='Telegram'?2:(s.platform==='Hacker News'||s.platform==='dev.to'||s.platform==='GitHub')?0:1;};
 var list=(seeds||[]).filter(function(s){return s.addedRun===id;}).sort(function(a,b){return rank(a)-rank(b)||plInterest(b)-plInterest(a);});
 return {runId:id,list:list,top:list[0]||null};
}
function plHoursText(h){if(h==null)return '기록 없음';if(h<1)return Math.max(1,Math.round(h*60))+'분 전';if(h<48)return (Math.round(h*10)/10)+'시간 전';return Math.round(h/24*10)/10+'일 전';}
