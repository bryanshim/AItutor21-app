/* 핵심 5단계 연결 실행: 각 화면 맨 위 버튼 하나로 그 단계를 실행하고, 결과를 다음 단계에 넘긴 뒤 다음 화면으로 이동한다.
 * 1 조사 실행 → 1순위 글감을 4번 글감으로 고정 → 2번
 * 2 내 글 확인 실행 → 3번
 * 3 팔로워 기록 갱신 → 팔로우가 가장 잘 붙은 글로 후속 글 후보(전문성형) 선택 → 4번 프롬프트로 → 4번
 * 4 원문 읽기 + 글쓰기 AI 호출(OpenRouter, 요금 발생) → 5번
 * 5 4번 글과 등록된 강의로 판매 연결 문구를 만든다(게시하지 않음, 확정 강의가 없으면 판매를 언급하지 않음)
 * 실행 기록은 이 브라우저의 localStorage(pipe.v1)에만 둔다. 실패하면 다음으로 넘어가지 않고 자동으로 다시 보내지 않는다. */
var PF_KEY='pipe.v1',PF_ORDER=['global','mine','follow','writing','sales'];
var PF_NAME={global:'1 해외 인기글 조사',mine:'2 내 글 반응 분석',follow:'3 팔로워 늘리기 분석',writing:'4 스레드 자동화',sales:'5 유료 강의 판매'};
var PF_BTN={global:'1단계 실행: 새 글 조사 → 1순위 글감을 넘기고 2번으로',mine:'2단계 실행: 내 글 확인 → 3번으로',follow:'3단계 실행: 기록 갱신·후속 글 후보 선택 → 4번으로',writing:'4단계 실행: 글 자동화(AI) → 5번으로',sales:'5단계 실행: 4번 글로 판매 연결 문구 만들기'};
var PF={busy:null,msg:{},sales:null};
function pfLoad(){var v=jevLoad(PF_KEY,{});return v&&typeof v==='object'?v:{};}
function pfMark(tab,ok,text){var a=pfLoad();a[tab]={at:new Date().toISOString(),ok:!!ok,text:String(text||'').slice(0,240)};jevSave(PF_KEY,a);}
function pfNext(tab){var i=PF_ORDER.indexOf(tab);return i>=0&&i<PF_ORDER.length-1?PF_ORDER[i+1]:null;}
function pfGo(tab){if(typeof stGo==='function')stGo(tab);else{var b=document.querySelector('[data-t="'+tab+'"]');if(b)b.click();}}
function pfRepaint(){try{forceView=true;viewSig=null;render();}catch(e){}}
function pfDone(tab,ok,text){PF.busy=null;pfMark(tab,ok,text);PF.msg[tab]={ok:ok,text:text};var nx=pfNext(tab);
 if(ok&&nx){PF.msg[nx]={ok:true,text:'이전 단계('+PF_NAME[tab]+') 결과: '+text};pfGo(nx);}else pfRepaint();}
function pfFail(tab,text){pfDone(tab,false,text+' 다음 단계로 넘어가지 않았습니다. 확인 후 버튼을 다시 눌러 주세요.');}
/* 조건이 될 때까지 기다린다(최대 ms) */
function pfWait(test,ms,done){var t0=Date.now();(function tick(){var r=null;try{r=test();}catch(e){r=null;}if(r)return done(r);if(Date.now()-t0>ms)return done(null);setTimeout(tick,400);})();}

/* 서버 작업(jobs.mjs)을 시작하고, 이미 실행 중이거나 시작에 실패하면 멈춘다 */
function pfJob(kind,tab,label,after){
 var s=jb(kind);if(s.busy||(s.job&&s.job.status==='running')){PF.busy=null;PF.msg[tab]={ok:false,text:label+'이(가) 이미 실행 중입니다. 끝난 뒤 다시 눌러 주세요.'};return pfRepaint();}
 jobStart(kind,{},function(job){
  if(!job||job.status!=='done'||(job.result&&job.result.ok===false))return pfFail(tab,label+'이(가) 끝나지 않았습니다('+((job&&job.result&&job.result.text)||(job&&job.status)||'상태 미상')+').');
  load().then(function(){after(job);});
 });
 pfWait(function(){return s.busy?null:{e:s.err};},15000,function(r){if(r&&r.e)pfFail(tab,label+' 시작 실패: '+r.e+'.');});
}
function pfRun(tab){
 if(PF.busy||pub())return;PF.busy=tab;PF.msg[tab]={ok:true,text:'실행 중입니다…'};pfRepaint();
 if(tab==='global'){
  pfJob('research',tab,'조사',function(job){
   (function(){var pr=null;try{pr=plRun();}catch(e){}var s=pr&&pr.recommended?glSeeds().filter(function(x){return x.id===pr.recommended;})[0]:null;
    if(s){glSel=s.id;glAutoPick=false;if(typeof wsUI!=='undefined'){wsUI.run=null;wsUI.ai=null;wsUI.aiState=null;}}
    pfDone(tab,true,'조사 완료. '+((job.result&&job.result.text)||'')+(s?' 4번 글감으로 "'+pgCut(typeof wsSelTitle==='function'?wsSelTitle(s):s.hookTitle,40)+'"을 골랐습니다.':' 추천할 글감이 없어 4번 글감은 그대로 둡니다.'));})();
  });
  return;
 }
 if(tab==='mine'){
  pfJob('mine',tab,'내 글 확인',function(job){pfDone(tab,true,'내 글 확인 완료. '+((job.result&&job.result.text)||''));});
  return;
 }
 if(tab==='follow'){
  if(!(fgUI.sync&&fgUI.sync.s==='running')){fgUI.sync=null;fgSync();}
  pfWait(function(){return fgUI.sync&&fgUI.sync.s!=='running'?fgUI.sync:null;},60000,function(sy){
   if(!sy)return pfFail(tab,'기록 갱신이 60초 안에 끝나지 않았습니다.');
   if(sy.s!=='done')return pfFail(tab,'기록 갱신 실패: '+(sy.err||'원인 미상')+'.');
   var rows=fgRows().filter(function(r){return r.followsPer10k!=null;}).sort(function(a,b){return b.followsPer10k-a.followsPer10k;}),best=rows[0]||null,c=null;
   if(best){var cs=fgRecommend(best,fgRows());c=cs.filter(function(x){return x.type==='전문성형';})[0]||cs[0]||null;}
   var txt='기록 갱신 완료(새 관측 '+(sy.added||0)+'건).';
   if(best&&c){fgUI.sel=best.postId;fgUI.pick=c;if(typeof wsUI!=='undefined'){wsUI.prompt='해외 인기글 참조해서 AI 교육 관련 글 써줘\n주제: '+c.title.replace(/ \(by 메타\)$/,'');wsUI.run=null;wsUI.ai=null;wsUI.aiState=null;}
    txt+=' 팔로우가 가장 잘 붙은 글 "'+pgCut(best.title,24)+'"(조회 1만 회당 '+fgPer10kText(best.followsPer10k)+'명)을 기준으로 '+c.type+' 후보 "'+pgCut(c.title,36)+'"을 4번 프롬프트에 넣었습니다(규칙 선택, 효과는 가설).';}
   else txt+=' 글별 팔로우 관측이 없어 후속 글 후보를 고르지 못했고, 4번 프롬프트는 그대로 둡니다.';
   pfDone(tab,true,txt);
  });
  return;
 }
 if(tab==='writing'){
  if(!glSelSeed())return pfFail(tab,'고른 글감이 없습니다. 1단계를 먼저 실행하거나 아래에서 글감을 고르세요.');
  wsUI.aiState=null;wsMake();
  pfWait(function(){var a=wsUI.aiState;return a&&(a.s==='done'||a.s==='failed')?a:null;},180000,function(a){
   if(!a)return pfFail(tab,'AI 글쓰기가 3분 안에 끝나지 않았습니다.');
   if(a.s==='failed')return pfFail(tab,'AI 글쓰기 실패: '+(a.err||'원인 미상')+'. 아래에는 규칙으로 조립한 초안이 남아 있습니다.');
   pfDone(tab,true,'글을 만들었습니다: "'+pgCut(wsUI.ai&&wsUI.ai.title||'',48)+'". 사실과 숫자는 원글과 대조해 확인하세요.');
  });
  return;
 }
 if(tab==='sales'){PF.sales=pfSalesBuild();pfDone(tab,PF.sales.ok,PF.sales.summary);return;}
 PF.busy=null;
}
/* 5단계: 4번 글 + 등록된 강의 → 판매 연결 문구. 등록된 값만 쓰고 추정하지 않는다. */
function pfSalesBuild(){
 var d=(typeof wsUI!=='undefined'&&wsUI.ai)?{title:wsUI.ai.title,body:wsUI.ai.body}:null;
 if(!d&&typeof wsUI!=='undefined'&&wsUI.run&&wsUI.run.drafts&&wsUI.run.drafts[0]){var x=wsUI.run.drafts[0];d={title:x.title||(x.angle&&x.angle.label)||'',body:x.body||''};}
 if(!d)return {ok:false,summary:'4번에서 만든 글이 없습니다(새로고침하면 4번 결과가 사라집니다). 4단계를 먼저 실행하세요.',text:''};
 var fixed=(typeof slCourses==='function'?slCourses():[]).filter(function(c){return c.status==='확정';}),c=fixed[0]||null,lines=[];
 if(c){
  lines.push('더 깊게 배우고 싶은 분께: '+c.name+(c.provider?' ('+c.provider+')':''));
  if(c.price!=null)lines.push('가격: '+Number(c.price).toLocaleString('ko-KR')+'원');
  if(c.url)lines.push(c.url);
  if(c.commission)lines.push('제휴 판매 링크입니다. 이 링크로 구매하면 제가 수수료를 받습니다.');
  return {ok:true,title:d.title,summary:'확정 강의 "'+c.name+'"로 댓글용 안내 문구를 만들었습니다. 본문에는 넣지 말고 댓글이나 프로필 링크에 두세요. 게시는 중단 상태라 앱이 올리지 않습니다.',text:lines.join('\n'),
   todo:['글을 올린 뒤 링크 클릭, 유효 문의, 판매 건수를 주 단위로 3번 화면에 입력하기','제휴 표시 기준은 직접 확인하기']};
 }
 lines.push('이 주제를 실습 위주로 더 깊게 다뤄 볼까 합니다. 관심 있으면 답글로 "관심"이라고 남겨 주세요.');
 return {ok:true,title:d.title,summary:'확정된 강의가 없어 판매는 언급하지 않고, 수요를 확인하는 마무리 한 줄을 만들었습니다. 4번 글 끝에 붙여 쓰세요. 게시는 중단 상태라 앱이 올리지 않습니다.',text:lines.join('\n'),
  todo:['글을 올리고 24시간·72시간 뒤 "관심" 답글 수를 유효 문의로 3번 화면에 입력하기','문의가 쌓이면 강의(상품, 가격, 수수료)를 정해 아래 "강의 등록"에 저장하기']};
}
function pfStrip(cur){
 var a=pfLoad();
 return h('div',{class:'gl-row',style:'gap:6px;margin:6px 0','aria-label':'5단계 진행 상태'},PF_ORDER.map(function(t,i){var r=a[t],on=t===cur;
  var st=r?(r.ok?'#dcfce7;border-color:#15803d':'#fee2e2;border-color:#b91c1c'):'#f8fafc;border-color:#cbd5e1';
  return h('button',{type:'button',class:'gl-chip',title:r?(dt(r.at)+' · '+r.text):'아직 실행 기록 없음',style:'background:'+st+(on?';font-weight:700;outline:2px solid #2563eb':''),on:{click:function(){if(!on)pfGo(t);}}},(r?(r.ok?'✓ ':'✕ '):'')+PF_NAME[t]+(i<PF_ORDER.length-1?' →':''));}));
}
function pfCard(tab){
 var busy=PF.busy===tab,other=PF.busy&&PF.busy!==tab,m=PF.msg[tab],kids=[];
 var btn=h('button',{class:'btn',type:'button',style:'font-size:15px;padding:10px 18px',on:{click:function(){pfRun(tab);}}},busy?'실행 중…':PF_BTN[tab]);if(busy||other)btn.disabled=true;
 kids.push(h('div',{class:'gl-row'},[btn]));
 if(tab==='writing')kids.push(h('p',{class:'small'},'누르면 고른 글감의 원문을 읽고 프롬프트와 1·2·3번 조사 결과를 글쓰기 AI(OpenRouter)에 보냅니다. 요금은 OpenRouter 계정에 청구됩니다.'));
 if(other)kids.push(h('p',{class:'small'},PF_NAME[PF.busy]+' 단계가 실행 중입니다. 끝나면 자동으로 다음 화면으로 넘어갑니다.'));
 if(m)kids.push(h('p',{class:m.ok?'small ok':'err',role:'status'},m.text));
 if(tab==='sales'&&PF.sales&&PF.sales.text){var ta=h('textarea',{readonly:'readonly',rows:String(Math.max(3,PF.sales.text.split('\n').length+1)),'aria-label':'판매 연결 문구',style:'width:100%'});ta.value=PF.sales.text;var note=h('span',{class:'small'});
  kids.push(h('div',{class:'st-basis'},[h('b',null,'4번 글 "'+pgCut(PF.sales.title,40)+'"에 붙일 문구'),ta,h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(PF.sales.text,note);}}},'문구 복사'),note]),h('ul',{class:'pl-sig'},(PF.sales.todo||[]).map(function(t){return h('li',null,t);}))]));}
 kids.push(pfStrip(tab));
 return h('div',{id:'pf-run',style:'margin:0 0 10px;padding-bottom:8px;border-bottom:1px solid #e2e8f0'},kids);
}
/* 핵심 5개 화면의 결론 카드 맨 위에 실행 버튼을 붙인다 */
(function(){if(typeof pgVerdictCard!=='function')return;var _p=pgVerdictCard;pgVerdictCard=function(tab){var c=_p(tab);if(!c||PF_ORDER.indexOf(tab)<0||pub())return c;try{c.insertBefore(pfCard(tab),c.firstChild);}catch(e){}return c;};})();
