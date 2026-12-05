/* 2단계: 조회 상위 글 원인 후보 분석 카드. 계산은 mine-analysis.js의 maCauses가 한다. */
function mcPctTxt(x){return x==null?'-':Math.round(x*100)+'%';}
function mcRateTxt(x){return x==null?'-':(x*100).toFixed(2)+'%';}
function mcCopyBtn(label,text){return h('button',{class:'btn alt',type:'button',on:{click:function(e){var b=e.currentTarget;try{navigator.clipboard.writeText(text).then(function(){b.textContent='복사됨';},function(){b.textContent='복사 실패';});}catch(x){b.textContent='복사 실패';}}}},label);}
function mcAge(d){return d==null?'-':d<1?Math.round(d*24)+'시간':d.toFixed(1)+'일';}
function mcSummaryText(c){
 var L=['내 조회 상위 글 원인 후보 분석 (조회 관측 '+c.n+'건 중 상위 '+c.k+'건, 본문 읽은 글 '+c.withText+'건)',''];
 c.features.filter(function(f){return f.strength;}).forEach(function(f){L.push('- '+f.label+': 상위 '+mcPctTxt(f.topRate)+' / 나머지 '+mcPctTxt(f.restRate)+(f.ctrlRate==null?'':' / 같은 시기 낮은 글 '+mcPctTxt(f.ctrlRate))+' → 근거 '+f.strength);});
 c.pairs.forEach(function(p){L.push('- 같은 소재 둘 다 상위: '+p.aTitle.slice(0,24)+' ('+glNum(p.aViews)+') / '+p.bTitle.slice(0,24)+' ('+glNum(p.bViews)+')');});
 L.push('',c.ageNote,c.caveat);return L.join('\n');
}
function mcTestIdeas(c){
 var ideas=[];
 var ent=c.features.filter(function(f){return f.key==='entity';})[0];
 ideas.push('같은 소재를 두 방식으로 올려 비교: 같은 해외 글 소재를 (A) 직접 쓴 개그형 (by 메타)와 (B) 핵심 정보를 번호로 정리한 긴 글로 같은 시간대에 올리고, 24시간 뒤 조회를 비교합니다. 소재와 시간대를 고정해야 형식 차이만 볼 수 있습니다.');
 if(ent&&ent.strength)ideas.push('이름이 있는 소재와 없는 소재 비교: 3단계에서 유명 회사·인물이 든 글감을 고른 글과 이름이 없는 글감을 번갈아 올립니다.');
 ideas.push('같은 글을 24시간, 72시간에 두 번 재측정해 올라가는 속도를 봅니다. 지금 최근 글은 경과 시간이 짧아 아직 판단할 수 없습니다.');
 return ideas;
}
function maCauseCard(){
 var c=maCauses(stPosts());
 if(!c.ok)return h('div',{class:'card',id:'mc-card'},[h('h2',null,'조회 상위 글 원인 후보 분석'),h('p',null,c.reason),h('p',{class:'small'},'원인 후보는 본문과 게시 시각까지 읽어야 말할 수 있어, 제목만 있는 글로는 계산하지 않습니다.')]);
 var kids=[h('h2',null,'조회 상위 글은 왜 잘 됐나: 원인 후보 분석'),h('p',{class:'small'},'조회 관측 '+c.n+'건 중 상위 '+c.k+'건의 본문 전체, 게시 시각, 반응 수치를 읽어 상위 글과 나머지를 비교했습니다. 아래는 "원인으로 확정"이 아니라 "근거가 겹치는 정도"입니다.')];
 var strongTxt=c.features.filter(function(f){return f.strength==='강';}).map(function(f){return f.label;});
 kids.push(h('div',{class:'st-basis'},[h('b',null,'한 줄 결론'),h('p',null,strongTxt.length?'상위 글에는 '+strongTxt.join(', ')+'가(이) 나머지 글보다 뚜렷하게 많습니다. 같은 소재를 다룬 글 '+c.pairs.length+'쌍이 각각 둘 다 상위에 들었습니다. 소재가 조회에 한몫했을 가능성을 보여 주지만, 글 형식과 소재가 함께 달라서 확정할 수는 없습니다.':'뚜렷하게 갈리는 요인이 없습니다.'),h('p',{class:'small'},c.ageNote)]));
 /* 상위 글 카드 */
 var rows=c.cards.map(function(x,i){var u=safeUrl(x.permalink);return h('tr',null,[h('td',null,String(i+1)),h('td',null,[u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},x.title):x.title,h('div',{class:'small'},x.tags.join(' · ')||'특징 없음')]),h('td',{style:'white-space:nowrap'},glNum(x.views)),h('td',null,(x.pubKst||'-')+' (한국 시간)'),h('td',null,mcAge(x.ageDays)),h('td',null,String(x.chars)+'자'),h('td',null,mcRateTxt(x.likeRate)),h('td',null,mcRateTxt(x.shareRate))]);});
 kids.push(h('h3',null,'상위 '+c.k+'건 한눈에'));
 kids.push(h('div',{class:'gl-tw'},h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['순위','글과 특징','조회','게시 시각','관측 때 경과','글자 수','좋아요/조회','공유/조회'].map(function(t){return h('th',null,t);}))),h('tbody',null,rows)])));
 kids.push(h('p',{class:'small'},'반응 비율은 인사이트 목록에서 읽은 상위 '+c.rx.n+'건 기준입니다. 중앙값은 좋아요 '+mcRateTxt(c.rx.like)+', 답글 '+mcRateTxt(c.rx.reply)+', 리포스트 '+mcRateTxt(c.rx.repost)+', 공유 '+mcRateTxt(c.rx.share)+'이고, 공유가 좋아요와 비슷한 수준(좋아요의 '+(c.rx.shareOverLike==null?'-':c.rx.shareOverLike.toFixed(2)+'배')+')입니다. 보는 것에서 그치지 않고 저장·전달하는 글이었다는 단서입니다. 칸 이름은 아이콘 순서로 읽었고 답글만 공개 페이지와 대조했습니다.'));
 /* 요인 표 */
 var strengthCls={'강':'ok','중':'warn','약':'small','반대':'err'};
 var ft=h('table',{class:'gl-board'},[h('thead',null,h('tr',null,['요인','상위 '+c.k+'건','나머지 '+c.restN+'건','같은 시기 낮은 글 '+c.ctrlN+'건','근거','왜 영향을 줄 수 있나'].map(function(t){return h('th',null,t);}))),h('tbody',null,c.features.map(function(f){return h('tr',null,[h('td',null,f.label),h('td',null,f.topCount+'건 ('+mcPctTxt(f.topRate)+')'),h('td',null,f.restCount+'건 ('+mcPctTxt(f.restRate)+')'),h('td',null,f.ctrlRate==null?'비교 불가':f.ctrlCount+'건 ('+mcPctTxt(f.ctrlRate)+')'),h('td',{class:strengthCls[f.strength]||'small'},f.strength?(f.strength==='반대'?'상위에 적음':f.strength):'차이 작음'),h('td',{class:'small'},f.why)]);}))]);
 kids.push(h('h3',null,'원인 후보별 근거'));kids.push(h('div',{class:'gl-tw'},ft));
 /* 같은 소재 쌍 */
 if(c.pairs.length){kids.push(h('h3',null,'같은 소재를 올린 글이 둘 다 상위에 있습니다'));kids.push(h('ul',{class:'pl-sig'},c.pairs.map(function(p){return h('li',null,'"'+p.aTitle.slice(0,34)+'" ('+glNum(p.aViews)+') 와 "'+p.bTitle.slice(0,34)+'" ('+glNum(p.bViews)+'): 공통 단어 '+p.shared.slice(0,5).join(', '));})));kids.push(h('p',{class:'small'},'같은 소재를 다룬 글끼리 둘 다 상위 '+c.k+'건 안에 들었지만 조회는 2~4배 차이가 납니다. 소재 효과를 가리키는 단서일 뿐이고, 글마다 올린 시기와 글 형식이 달라 소재만의 효과로 읽을 수는 없습니다.'));}
 /* 한계 */
 kids.push(h('div',{class:'st-basis'},[h('b',null,'결론을 조심해야 하는 이유'),h('ul',{class:'pl-sig'},[h('li',null,'나머지 글 '+c.restN+'건 중 '+c.recentRest+'건은 올린 지 하루도 안 된 글이라 아직 조회가 쌓이지 않았습니다. 나이 차이를 완전히 지우지 못했습니다.'),h('li',null,'상위 글은 대부분 정보를 길게 풀어 쓴 글(해외 글 번역, 공식 안내, 번호 정리)이고, 나머지에는 이 앱으로 만든 짧은 (by 메타) 글이 많습니다. "소재"와 "글 형식"이 함께 달라서 둘 중 무엇이 효과를 냈는지 따로 가를 수 없습니다.'),h('li',null,'제목이 같은 글이 '+c.dupCount+'건 더 있어, 같은 글끼리 서로 노출을 나눠 가졌을 가능성이 있습니다.'),h('li',null,c.caveat)])]));
 /* 다음 실험 */
 kids.push(h('h3',null,'원인을 확인하는 다음 실험(제안)'));kids.push(h('ol',{class:'pl-sig'},mcTestIdeas(c).map(function(t){return h('li',null,t);})));
 kids.push(h('div',{class:'gl-row'},[mcCopyBtn('원인 분석 요약 복사',mcSummaryText(c))]));
 return h('div',{class:'card',id:'mc-card'},kids);
}

/* 2단계: 조회 대비 프로필 방문·팔로우 전환 카드. 글별 누적값과 계정 30일 값은 섞지 않는다. */
function mcLastConv(p){var m=(p.metrics||[]).slice().sort(function(a,b){return Date.parse(a.observedAt)-Date.parse(b.observedAt);});for(var i=m.length-1;i>=0;i--){if(m[i].profileVisits!=null||m[i].follows!=null)return m[i];}return null;}
function mcConvData(posts){
 var rows=[];(posts||[]).forEach(function(p){var m=mcLastConv(p);if(!m||!m.views)return;rows.push({id:p.id,title:String(p.title||'').replace(/\s+/g,' '),views:m.views,visits:m.profileVisits==null?null:m.profileVisits,follows:m.follows==null?null:m.follows,at:m.observedAt});});
 rows.sort(function(a,b){return b.views-a.views;});
 rows.forEach(function(r){r.visitRate=r.visits==null?null:r.visits/r.views;r.followPer1k=r.follows==null?null:r.follows/r.views*1000;});
 var groups={};(posts||[]).forEach(function(p){var k=String(p.title||'').replace(/\s+/g,' ').trim();(groups[k]=groups[k]||[]).push(p);});
 var dups=Object.keys(groups).filter(function(k){return groups[k].length>1;}).map(function(k){var g=groups[k];var sum={views:0,visits:0,follows:0};g.forEach(function(p){var m=mcLastConv(p)||(p.metrics||[]).slice(-1)[0]||{};sum.views+=m.views||0;sum.visits+=m.profileVisits||0;sum.follows+=m.follows||0;});return {title:k,n:g.length,sum:sum};});
 var ai=(posts||[]).filter(function(p){return /요청하신|드리겠습니다|영상 스크립트의 핵심|AI 박사과정님/.test(String(p.title||''));}).map(function(p){return {id:p.id,title:String(p.title||'').slice(0,50)};});
 var acc=((typeof S!=='undefined'&&S&&S.snapshots)||[]).filter(function(s){return s.scope==='account_30d'&&s.metrics&&s.metrics.netFollowers!=null&&!isNaN(Date.parse(s.observedAt));}).sort(function(a,b){return Date.parse(b.observedAt)-Date.parse(a.observedAt);})[0]||null;
 return {rows:rows,dups:dups,ai:ai,acc:acc};
}
function mcConvCard(){
 var d=mcConvData(stPosts());if(!d.rows.length&&!d.acc)return null;
 var kids=[h('h2',null,'조회 다음 단계: 프로필 방문과 팔로우'),h('p',{class:'small'},'조회가 많은 글과 팔로우를 만든 글은 다릅니다. 아래는 Threads 인사이트에서 읽은 글별 누적값이고, 읽은 시점이 글마다 달라 서로의 우열을 가리는 용도가 아니라 참고용입니다.')];
 if(d.acc){var m=d.acc.metrics;kids.push(h('div',{class:'st-basis'},[h('b',null,'계정 30일 ('+d.acc.periodStart+' ~ '+d.acc.periodEnd+', 관측 '+new Date(d.acc.observedAt).toLocaleString('ko-KR')+')'),h('ul',{class:'pl-sig'},[h('li',null,'조회 '+glNum(m.views)+(m.viewers!=null?' · 조회한 사람 '+glNum(m.viewers):'')),h('li',null,'순 팔로워 +'+glNum(m.netFollowers)+(m.reactions!=null?' · 반응 '+glNum(m.reactions):'')+(m.profileClicks!=null?' · 홈페이지 링크 클릭 '+glNum(m.profileClicks)+'(구매·상담 아님)':'')),h('li',null,d.acc.note||'')])]));}
 if(d.rows.length){var tb=h('table',{class:'ap-table'},[]);tb.appendChild(h('tr',null,['글','조회','프로필 방문','방문/조회','팔로우','조회 1,000당 팔로우'].map(function(x){return h('th',null,x);})));
  /* 팔로워 성장 지침(2단계): 표는 조회 순이 아니라 조회 1,000당 팔로우가 높은 순서로 보여 준다(값이 없는 글은 아래). */
  d.rows.slice().sort(function(a,b){if(a.followPer1k==null&&b.followPer1k==null)return b.views-a.views;if(a.followPer1k==null)return 1;if(b.followPer1k==null)return -1;return b.followPer1k-a.followPer1k;}).forEach(function(r){tb.appendChild(h('tr',null,[h('td',null,r.title.slice(0,36)),h('td',null,glNum(r.views)),h('td',null,r.visits==null?'-':glNum(r.visits)),h('td',null,r.visitRate==null?'-':(r.visitRate*100).toFixed(1)+'%'),h('td',null,r.follows==null?'-':glNum(r.follows)),h('td',null,r.followPer1k==null?'-':r.followPer1k.toFixed(2))]));});kids.push(tb);}
 kids.push(h('div',{class:'st-basis'},[h('b',null,'읽는 법'),h('ul',{class:'pl-sig'},[h('li',null,'유머 글은 조회가 크고 방문·팔로우가 작은 쪽, 온톨로지처럼 설명이 긴 글은 조회가 작아도 방문·팔로우가 큰 쪽으로 보입니다. 다만 올린 날과 유입 경로가 달라 원인으로 단정하지 않습니다.'),h('li',null,'붙여 주신 링크드인 수치(78건, 신규 팔로워 0)는 다른 플랫폼 값이라 이 표와 섞지 않습니다.'),h('li',null,'조회한 사람의 25~44세가 71%여서 50대 이상 소상공인 타깃은 이 자료로 확인되지 않습니다(가설).'),h('li',null,'다른 작업 세션이 보고한 인스타그램 유입 78%, GitHub 링크 클릭 223, 연구자 안내 글 링크 클릭 394는 이 앱이 직접 확인하지 않았습니다.')])]));
 var warn=[];d.dups.forEach(function(g){warn.push('제목이 같은 글 '+g.n+'건: "'+g.title.slice(0,36)+'" · 합계 조회 '+glNum(g.sum.views)+', 방문 '+glNum(g.sum.visits)+', 팔로우 '+glNum(g.sum.follows)+' (같은 글을 반복 올렸는지 확인)');});
 d.ai.forEach(function(a){warn.push('AI 답변 문구가 그대로 남은 것으로 보이는 글: '+a.id+' "'+a.title+'..." (수정·삭제 여부는 직접 판단)');});
 if(warn.length){kids.push(h('div',{class:'st-basis'},[h('b',null,'먼저 정리할 것'),h('ul',{class:'pl-sig'},warn.map(function(w){return h('li',null,w);}))]));}
 return h('div',{class:'card',id:'mc-conv-card'},kids);
}
(function(){var orig=maCauseCard;maCauseCard=function(){var wrap=h('div',null,[]);var c=null;try{c=mcConvCard();}catch(e){c=null;}if(c)wrap.appendChild(c);wrap.appendChild(orig());return wrap;};})();
