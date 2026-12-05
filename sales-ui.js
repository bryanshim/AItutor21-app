/* "5. 유료 강의 판매" 화면. 노출에서 판매까지의 관측값, 등록한 강의, 준비 점검표를 보여 준다.
 * 가격, 수수료, 매출은 등록된 값만 쓰고 추정하지 않는다. 결제나 판매 글 게시 기능은 없다. */
var slUI={f:{name:'',provider:'',url:'',price:'',commission:'',status:'미확정',note:''},msg:''};
function slCourses(){return ((fgUI.store&&fgUI.store.courses)||[]).filter(function(c){return !c.replacedBy;});}
function vSales(){
 var root=h('div',{'data-v':'sales'}),ctx=fgCtx(),fun=fgFunnel(ctx.obs),courses=slCourses(),sc=fgSalesConclusion(fun,courses,ctx.goal);
 root.appendChild(h('h1',null,'5. 유료 강의 판매'));
 root.appendChild(h('p',{class:'sub'},'조회와 팔로워가 실제 문의와 강의 판매로 이어지는지 기록하는 화면입니다. 앞 단계(1 해외 인기글 조사, 2 내 글 반응 분석, 3 팔로워 늘리기 분석, 4 스레드 자동화)의 끝에 해당합니다.'));
 /* 결론과 시사점 */
 root.appendChild(fgSummaryCard({conclusion:sc},{id:'sl-summary',title:'결론과 시사점(유료 강의 판매 기준)'}));
 /* 단계별 관측값 */
 var kids=[h('h2',null,'노출에서 판매까지: 단계별 관측값'),h('p',{class:'small'},'단계마다 지표가 달라 단계 사이의 전환율은 계산하지 않습니다. 미확인은 0이 아니라 아직 기록이 없다는 뜻입니다.')];
 kids.push(fgTable(['단계','값','기간 또는 시점','관측','상태'],fun.stages.map(function(s){return h('tr',null,[h('td',null,s.label),h('td',null,h('b',null,s.text)),h('td',{class:'small',style:'white-space:nowrap'},s.scope),h('td',{class:'small'},s.observedAt?dt(s.observedAt)+' · '+fgAgeText(s.observedAt,ctx.nowIso):'관측 시각 미확인'),h('td',null,fgStatusPill(s.status))]);})));
 kids.push(h('p',{class:'small'},'조회 1만 회당 링크 클릭: '+fgPer10kText(fun.linkPer10k)+'회(같은 기간 관측 안의 산술값). 링크 클릭은 구매나 상담이 아닙니다.'));
 kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fgUI.obs.scope='account_period';fgGo('follow');setTimeout(function(){var e=document.getElementById('fg-input');if(e)e.scrollIntoView({block:'start'});},400);}}},'유효 문의·판매 건수 입력하러 가기')]));
 root.appendChild(h('div',{class:'card',id:'sl-funnel'},kids));
 /* 강의 목록 */
 var ck=[h('h2',null,'판매할 강의'),h('p',{class:'small'},'확정된 강의만 글에서 안내할 수 있습니다. 등록한 내용은 지우지 않고, 같은 이름으로 다시 저장하면 새 내용이 현재 값이 됩니다. 이 PC에만 저장됩니다.')];
 if(courses.length)ck.push(fgTable(['강의','제공 회사','가격','수수료 조건','상태','주소','저장 시각'],courses.map(function(c){var u=c.url?safeUrl(c.url):null;return h('tr',null,[h('td',null,[c.name,c.note?h('div',{class:'small'},c.note):null]),h('td',null,c.provider||'미확인'),h('td',{style:'white-space:nowrap'},c.price==null?'미확정':Number(c.price).toLocaleString('ko-KR')+'원'),h('td',null,c.commission||'미확정'),h('td',null,h('span',{style:'color:'+(c.status==='확정'?'#166534':'#92400e')},c.status)),h('td',null,u?h('a',{href:u,target:'_blank',rel:'noopener noreferrer'},'열기'):'없음'),h('td',{class:'small',style:'white-space:nowrap'},dt(c.savedAt))]);})));
 else ck.push(h('p',null,'등록된 강의가 없습니다. 상품, 가격, 수수료 조건이 정해지면 아래에 등록하세요. 정해지지 않은 값은 비워 두면 "미확정"으로 저장됩니다.'));
 if(!pub()){
  var f=slUI.f,inp=function(label,key,attrs){var e=h('input',attrs);e.value=f[key];e.addEventListener('input',function(){f[key]=e.value;});return h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},[label,e]);};
  var st=h('select',{'aria-label':'상태'},['미확정','확정'].map(function(s){var o=h('option',{value:s},s);if(f.status===s)o.selected=true;return o;}));st.addEventListener('change',function(){f.status=st.value;});
  ck.push(h('h3',null,'강의 등록'));
  ck.push(h('div',null,[inp('강의 이름',  'name',{type:'text',style:'min-width:240px'}),inp('제공 회사','provider',{type:'text'}),inp('가격(원, 숫자만)','price',{type:'number',step:'1',min:'0',style:'width:140px',placeholder:'미확정'}),inp('수수료 조건','commission',{type:'text',placeholder:'예: 판매가의 몇 %, 미확정이면 비움'}),inp('강의 주소(https)','url',{type:'url',style:'min-width:240px'}),h('label',{class:'small',style:'display:inline-flex;flex-direction:column;gap:2px;margin:0 8px 8px 0'},['상태',st]),inp('메모','note',{type:'text',style:'min-width:240px'})]));
  ck.push(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){
   var body={name:f.name,provider:f.provider||null,url:f.url||null,price:String(f.price).trim()===''?null:Number(f.price),commission:f.commission||null,status:f.status,note:f.note,userConfirmed:true};
   fgPost('course',body,function(e){slUI.msg=e?'저장하지 못했습니다: '+e:'강의를 저장했습니다.';if(!e)slUI.f={name:'',provider:'',url:'',price:'',commission:'',status:'미확정',note:''};fgRefresh();});}}},'강의 저장')]));
  if(slUI.msg)ck.push(h('p',{class:/못했습니다/.test(slUI.msg)?'err':'ok',role:'status'},slUI.msg));
 }else ck.push(h('p',{class:'small'},'공유용 화면에서는 강의를 등록할 수 없습니다.'));
 root.appendChild(h('div',{class:'card',id:'sl-courses'},ck));
 /* 준비 점검표 */
 root.appendChild(h('div',{class:'card',id:'sl-check'},[h('h2',null,'판매 전에 확인할 것'),h('p',{class:'small'},'앱이 자동으로 판정하지 않습니다. 직접 확인하는 목록입니다.'),h('ol',{class:'pl-sig'},FG_SALES_CHECK.map(function(t){return h('li',null,t);})),h('p',{class:'small'},'이 화면에는 결제, 판매 글 게시, 가격 변경 기능이 없습니다. 게시는 중단 상태이며 3단계에서 만든 글도 복사까지만 됩니다.')]));
 /* 운영 방침 */
 root.appendChild(fgDirectiveCard(ctx));
 return root;
}
