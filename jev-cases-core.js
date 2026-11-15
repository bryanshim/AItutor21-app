/* JEV 보안 사례·온톨로지 메뉴의 순수 로직. 화면(DOM)과 서버를 쓰지 않는다. 데이터는 JEV_CASES. */
function jcCase(id){return (JEV_CASES.cases||[]).filter(function(c){return c.id===id;})[0]||null;}
function jcNorm(s){return String(s==null?'':s).toLowerCase().replace(/[\s\-_.·,]/g,'');}
var JC_LVL_NOTE={'공식':'출처가 직접 밝힌 내용(회사 주장도 여기에 속하므로 외부 검증과는 별개)','보도':'언론 보도를 통한 간접 전달','제3자':'제3자 분석','내 해석':'이 앱이 교육용으로 붙인 해석'};
var JC_TYPE_LABEL={actor:'행위자',technique:'수법',asset:'자산·시스템',credential:'자격·키',outcome:'결과',control:'통제',claim:'주장',weakness:'약점',vuln:'취약점'};
/* 엔티티 정렬: 자동 병합하지 않고 판정 문구만 돌려준다 */
function jcAlign(a,b,align){
 var na=jcNorm(a),nb=jcNorm(b);
 if(!na||!nb)return{kind:'empty',text:'두 이름을 모두 입력하세요'};
 var groups=(align&&align.groups)||[];
 function find(n){for(var i=0;i<groups.length;i++){for(var j=0;j<groups[i].names.length;j++){if(jcNorm(groups[i].names[j])===n)return groups[i];}}return null;}
 var ga=find(na),gb=find(nb);
 if(na===nb)return{kind:'same-surface',text:'같은 표기입니다. 합쳐도 되지만 큐레이터 승인 후 합칩니다.'};
 if(ga&&gb&&ga===gb)return{kind:'alias',text:'같은 대상의 다른 표기 후보: '+ga.verdict+'. 큐레이터 승인 전에는 합치지 않습니다.'};
 if(ga&&gb){
  var rel=ga.relatesTo===gb.key?ga:gb.relatesTo===ga.key?gb:null;
  if(rel)return{kind:'related',text:'합치지 않습니다. '+rel.verdict};
  return{kind:'different',text:'다른 엔티티로 유지합니다.'};
 }
 if(ga||gb)return{kind:'unknown',text:'한쪽만 알려진 이름입니다. 같은 대상인지 근거(출처)가 없으면 합치지 않고 큐레이터에게 올립니다.'};
 return{kind:'unknown',text:'둘 다 목록에 없습니다. 근거가 생기기 전에는 별개 엔티티로 둡니다.'};
}
/* 지식그래프 배치: 열과 행 값으로 좌표를 정한다(고정 좌표) */
var JC_W=168,JC_H=60,JC_GX=204,JC_GY=92,JC_PAD=20;
function jcLayout(c){
 var pos={},maxc=0,maxr=0;
 c.graph.nodes.forEach(function(n){var col=n[3],row=n[4];if(col>maxc)maxc=col;if(row>maxr)maxr=row;pos[n[0]]={x:JC_PAD+col*JC_GX,y:JC_PAD+row*JC_GY,w:JC_W,h:JC_H};});
 return{pos:pos,width:JC_PAD*2+maxc*JC_GX+JC_W,height:JC_PAD*2+maxr*JC_GY+JC_H};
}
function jcClip(p,toward){
 var cx=p.x+p.w/2,cy=p.y+p.h/2,dx=toward.x-cx,dy=toward.y-cy;if(dx===0&&dy===0)return{x:cx,y:cy};
 var sx=dx!==0?(p.w/2)/Math.abs(dx):Infinity,sy=dy!==0?(p.h/2)/Math.abs(dy):Infinity,s=Math.min(sx,sy);return{x:cx+dx*s,y:cy+dy*s};
}
function jcEdgeLine(lay,e){
 var a=lay.pos[e[0]],b=lay.pos[e[1]];if(!a||!b)return null;
 var ca={x:a.x+a.w/2,y:a.y+a.h/2},cb={x:b.x+b.w/2,y:b.y+b.h/2},p1=jcClip(a,cb),p2=jcClip(b,ca);
 return{x1:p1.x,y1:p1.y,x2:p2.x,y2:p2.y,mx:(p1.x+p2.x)/2,my:(p1.y+p2.y)/2};
}
function jcWrap(s,n){var out=[],cur='';String(s).split('').forEach(function(ch){if(cur.length>=n){out.push(cur);cur='';}cur+=ch;});if(cur)out.push(cur);return out.slice(0,3);}
var JC_GRADE_RANK={'높음':3,'중간':2,'낮음':1};
/* 노드별 컨텍스트 요약: 연결된 판단 기록 중 가장 낮은 등급을 보수적으로 보여 준다 */
function jcNodeContext(c,nodeId){
 var recs=(c.ctx||[]).filter(function(r){return r.nodes.indexOf(nodeId)>=0;});
 if(!recs.length)return{recs:recs,grade:null};
 var min=recs.reduce(function(m,r){var g=JC_GRADE_RANK[r.grade]||0;return m===null||g<m?g:m;},null);
 return{recs:recs,grade:min===3?'높음':min===2?'중간':'낮음'};
}
function jcSrcLine(id){var s=JEV_CASES.sources[id];return s?s.t+' ['+s.st+'] '+s.u:id;}
/* 판단 기록을 Jev 요청으로: 승인된 기록은 state에, 확인이 필요한 기록은 질문으로 만든다 */
function jcRequest(c,approved){
 approved=approved||{};
 var lines=['사례: '+c.title,'요약: '+c.summary,'','판단 기록:'];
 (c.ctx||[]).forEach(function(r){lines.push('- ['+(approved[r.id]?'큐레이터 승인':'미승인')+'] '+r.claim+' (출처 수준: '+r.lvl+', 등급: '+r.grade+', 시점: '+r.when+', 이유: '+r.why+')');});
 var qs=[];
 (c.ctx||[]).forEach(function(r){if(r.grade==='높음'&&approved[r.id])return;qs.push({id:'claim_'+r.id,type:'noul',instructions:'위 자료만으로 다음 주장이 뒷받침되는가: '+r.claim,criteria:''});});
 qs.push({id:'priority',type:'choice',instructions:'이 사례에서 먼저 보강할 방어 범주는 무엇인가',criteria:'harden: 약한 구성과 권한을 줄인다\ndetect: 이상 행동을 더 빨리 발견한다\nisolate: 실행 환경과 권한을 분리한다\nevict: 침입 후 제거와 복구를 빠르게 한다'});
 qs.push({id:'evidence',type:'score',instructions:'위 자료의 근거 수준은 어느 정도인가',criteria:'1: 근거가 거의 없고 주장뿐이다\n2: 한 출처에 의존한다\n3: 복수 출처가 일치한다\n4: 공식 출처와 복수 독립 출처가 일치한다'});
 return{state:lines.join('\n'),qs:qs.slice(0,8)};
}
/* 강의 자료(마크다운) */
function jcDoc(c){
 var L=[];L.push('# '+c.title);L.push('');L.push('종류: '+c.kind+' | 날짜: '+c.date+' | 스택: '+c.stack);L.push('');L.push(c.summary);L.push('');
 L.push('## 확인된 사실과 출처 수준');(c.facts||[]).forEach(function(f){L.push('- '+f[0]+' ['+f[2]+'] ('+(JEV_CASES.sources[f[1]]?JEV_CASES.sources[f[1]].t:f[1])+')');});L.push('');
 if(c.timeline&&c.timeline.length){L.push('## 시간순');c.timeline.forEach(function(t){L.push('- '+t[0]+': '+t[1]);});L.push('');}
 if(c.conflicts){L.push('## '+c.conflicts.title);c.conflicts.rows.forEach(function(r){L.push('- '+r[0]+': '+r[1]+' (시점 '+r[2]+'). '+r[3]);});L.push('');}
 L.push('## 분류(교육용)');(c.attack||[]).forEach(function(a){L.push('- ATT&CK '+a[0]+' '+a[1]+': '+a[2]);});(c.cwe||[]).forEach(function(w){L.push('- '+w[0]+' '+w[1]);});if(c.attackNote)L.push('- 주의: '+c.attackNote);L.push('');
 L.push('## 방어 통제');(c.controls||[]).forEach(function(k){L.push('- '+k[0]+': '+k[1]);});L.push('');
 L.push('## JEV 연결');(c.jev||[]).forEach(function(j){L.push('- '+(typeof jevWfName==='function'?jevWfName(j[0]):j[0])+': '+j[1]);});L.push('- 기획 관점: '+c.biz);L.push('');
 L.push('## 주의');(c.caveats||[]).forEach(function(x){L.push('- '+x);});L.push('');
 var p=c.practice;if(p){L.push('## 실습: '+p.title+' ('+p.min+'분)');p.steps.forEach(function(s,i){L.push((i+1)+'. '+s);});if(p.code){L.push('');L.push('실행: '+p.code.run);L.push('```'+(p.code.lang||''));L.push(p.code.code);L.push('```');L.push('기대 결과:');L.push('```');L.push(p.code.expect);L.push('```');L.push('검증 상태: '+p.code.verified);}L.push('');}
 L.push('## 출처');var ids={};(c.facts||[]).forEach(function(f){ids[f[1]]=1;});(c.attack||[]).forEach(function(a){ids[a[3]]=1;});(c.cwe||[]).forEach(function(w){ids[w[2]]=1;});Object.keys(ids).forEach(function(i){L.push('- '+jcSrcLine(i));});
 return L.join('\n');
}
function jcCodeStatus(c){var k=c.practice&&c.practice.code;return !k?'코드 없음':/^Node로 실행/.test(k.verified)?'실행 확인':/^미검증/.test(k.verified)?'미검증':'확인 상태 불명';}
