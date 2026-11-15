/* 글쓰기 자동화: 프롬프트를 보내면 시작한다.
 * 글 + GitHub 댓글 + 실습 코드 댓글 + ChatGPT 그림 요청/붙여넣기 + 게시 승인 단계.
 * 이 앱은 게시하지 않는다. 승인 요청은 지시함에 기록만 한다. */
var WS_DEFAULT='해외 인기글 참조해서 AI 교육 관련된 인기 끌만한 재미있는 스레드 글 써줘';
var WS_DEFAULT_TOPIC='AI 교육';
var wsExtra=[];
var wsUI={autoImage:true,autostart:false,verify:null,verifyAt:null,prompt:WS_DEFAULT,msg:'',run:null,booted:false,queue:[],queueErr:''};
(function(){if(document.getElementById('ws-style'))return;var st=document.createElement('style');st.id='ws-style';st.textContent='.app .ws-steps{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}.app .ws-steps li{display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#fff}.app .ws-steps li i{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:#22c55e;color:#fff;font-style:normal;font-size:12px;line-height:20px;text-align:center}.app .ws-steps li.wait i{background:#f59e0b}.app .ws-steps li.off i{background:#94a3b8}.app .ws-chk{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.app .ws-chk span{font-size:12px;border:1px solid #cbd5e1;border-radius:99px;padding:1px 10px;background:#fff}.app .ws-chk span.ok{border-color:#86efac;background:#f0fdf4;color:#166534}.app .ws-chk span.warn{border-color:#fde68a;background:#fffbeb;color:#92400e}.app textarea.ws-prompt{min-height:96px}.app .ws-draft textarea{min-height:240px}.app .ws-sec{border-top:1px solid #e2e8f0;margin-top:14px;padding-top:12px}.app .ws-sec h4{margin:0 0 6px;font-size:14px}.app .ws-zone{border:2px dashed #94a3b8;border-radius:10px;padding:16px;text-align:center;color:#475569;background:#f8fafc;cursor:pointer}.app .ws-zone:focus{outline:2px solid #3b82f6;border-color:#3b82f6;background:#eff6ff}.app .ws-img{display:block;max-width:100%;max-height:360px;border:1px solid #e2e8f0;border-radius:10px;margin-top:8px}.app .ws-appr{border:1px solid #fde68a;background:#fffbeb;border-radius:10px;padding:12px}.app .ws-quick{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:10px;margin:8px 0}.app .ws-imgrow{flex:1 1 100%;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.app .ws-imgstat.wait{color:#92400e;font-weight:600}.app .ws-imgstat.ok{color:#166534;font-weight:600}.app .ws-appr label{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;margin:6px 0}';document.head.appendChild(st);})();
function wsAllDrafts(){return (wsUI.run?wsUI.run.drafts:[]).concat(wsExtra);}
function wsRefresh(){forceView=true;viewSig=null;render();}
var WS_DIR=/(설명|추가|넣어|넣고|넣기|고쳐|바꿔|수정|없어|없네|없음|부족|쉽게|짧게|길게|자세히|간단히|해줘|해라$|하세요$|해$|하게|말고|써$|만들어|그냥|복붙|붙여|좀$|더$|줘$|주세요$)/;
function wsMainText(p){return String(p||'').split('\n').filter(function(l){return !/^\s*주제\s*[:：]/.test(l);}).join(' ');}
function wsDirectives(p){return wsMainText(p).split(/\s+/).filter(function(x){return x&&WS_DIR.test(x)&&!/^(써줘|써|줘|써줘\.)$/.test(x);});}
function wsNoLeak(w,id){var dirs=wsDirectives(wsUI.prompt),phrase=dirs.join(' '),p=String(wsUI.prompt||'').trim();var tl=String(w.title||'');if(dirs.some(function(x){return tl.indexOf(x)>=0;}))return false;if(phrase.length>=4&&w.body.indexOf(phrase)>=0)return false;if(p.length>8&&w.body.indexOf(p)>=0)return false;return true;}
function wsTopic(p){
 var m=String(p||'').match(/주제\s*[:：]\s*([^\n]+)/);
 if(m){var e=glClean(m[1]);if(e)return e;}
 var t=String(p||'').replace(/[“”"'`]/g,' ');
 ['해외 인기글','인기글','해외','참조해서','참고해서','참조','참고','기반으로','관련된','관련','인기 끌만한','끌만한','인기','재미있는','재밌는','웃긴','스레드','Threads','threads','써 줘','써줘','작성해줘','만들어줘','올릴','주제로','주제는','주제','AI 교육','ai 교육','교육','같이','글을','글'].forEach(function(w){t=t.split(w).join(' ');});
 t=t.replace(/[.,!?~;:。]+/g,' ').split(/\s+/).filter(function(x){return x&&!WS_DIR.test(x);}).join(' ');
 t=glClean(t);return t.length>=2?t:WS_DEFAULT_TOPIC;
}
function wsHash(s){var h1=0x811c9dc5;for(var i=0;i<s.length;i++){h1^=s.charCodeAt(i);h1=Math.imul(h1,0x01000193)>>>0;}return ('00000000'+h1.toString(16)).slice(-8);}
function wsSig(){var an=maAnalyze(stPosts()),ga=gaAnalyze(glSeeds());return [glSeeds().map(function(s){return s.id+':'+((s.metrics||{}).views||'')+':'+((s.hn||{}).points||'');}).join(','),stPosts().length,stPosts().reduce(function(a,p){var m=stLastObs(p);return a+((m&&m.views)||0);},0),an.ok?an.angle+an.k:'-',ga.ok?ga.k+ga.features.map(function(f){return f.flag||'';}).join(''):'-'].join('|');}
function wsApplyCard(){
 var run=wsUI.run,ga=gaAnalyze(glSeeds()),an=maAnalyze(stPosts()),kids=[h('h2',null,'1·2단계 결과 적용 과정'),h('p',{class:'small'},'3단계를 열 때마다 1단계 해외 인기글 분석과 2단계 내 스레드 분석을 다시 읽고, 그 결과로 아래 초안 문장을 바꿉니다. 1·2단계 결과가 바뀌면 자동으로 다시 만들고, 직접 고친 글이나 그림이 있으면 지우지 않고 알려 줍니다.')];
 var ol=[];
 ol.push(h('li',null,[h('b',null,'① 1단계 해외 인기글 분석: '),ga.ok?'해외 글 '+ga.n+'건 중 반응 상위 '+ga.k+'건 — '+ga.top.slice(0,3).map(function(x){return x.title.slice(0,24)+' ('+x.platform+')';}).join(' / ')+'. '+(ga.takeaways.length?ga.takeaways.join(' '):'뚜렷한 제목 특징은 없습니다.')+(ga.weak?' (표본이 작아 약한 신호)':''):ga.reason]));
 ol.push(h('li',null,[h('b',null,'② 2단계 내 스레드 분석: '),an.ok?'내 글 '+an.n+'건 중 조회 상위 '+an.k+'건 — '+an.top.slice(0,3).map(function(x){return x.title.slice(0,22)+' ('+glNum(x.views)+')';}).join(' / ')+'. '+(an.takeaways.length?an.takeaways.slice(0,2).join(' '):'뚜렷한 특징은 없습니다.'):an.reason]));
 var tot=0;if(run)run.drafts.forEach(function(d){tot+=(d.changes||[]).length;});
 ol.push(h('li',null,[h('b',null,'③ 초안에 적용: '),run?wsChangeSummary(run):'초안을 아직 만들지 않았습니다.']));
 kids.push(h('ol',{class:'pl-sig'},ol));
 if(wsUI.rebuilt)kids.push(h('p',{class:'small ok'},'1·2단계 결과가 바뀌어 초안을 자동으로 다시 만들었습니다.'));
 if(wsUI.stale)kids.push(h('p',{class:'err',role:'alert'},'1·2단계 결과가 바뀌었지만 직접 고친 글이나 그림이 있어 초안을 그대로 두었습니다. 다시 만들면 그 내용은 사라집니다.'));
 kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn'+(wsUI.stale?'':' alt'),type:'button',on:{click:function(){wsUI.run=wsBuild(wsUI.prompt);wsUI.stale=false;wsUI.rebuilt=false;wsRefresh();}}},'1·2단계 결과로 초안 다시 만들기')]));
 return h('div',{class:'card',id:'ws-apply-card'},kids);
}
function wsCtx(){return {an:(typeof maAnalyze==='function')?maAnalyze(stPosts()):null,ga:(typeof gaAnalyze==='function')?gaAnalyze(glSeeds()):null,posts:stPosts()};}
function wsChangeSummary(run){var s1=0,s2=0,drops=0;run.drafts.forEach(function(d){(d.changes||[]).forEach(function(c){if(c.src==='1단계')s1++;else s2++;});drops+=(d.dropped||[]).length;});return (s1+s2)?'초안 '+run.drafts.length+'개에 1단계 결과 '+s1+'건, 2단계 결과 '+s2+'건을 반영해 문장을 바꿨습니다. 각 카드의 "1·2단계로 바뀐 점"에서 무엇이 왜 바뀌었는지 보고, 변화 전 초안으로 되돌릴 수 있습니다.'+(drops?' (500자를 넘어 빼낸 변화 '+drops+'건)':''):'바꿀 근거가 없어 1·2단계 결과로 바뀐 문장이 없습니다. 2단계에서 "내 글 확인 실행"을 눌러 분석을 쌓으면 바뀝니다.';}
function wsChangeBox(d,ta,upd){
 if(!d.changes)return null;
 var kids=[h('b',null,'1·2단계로 바뀐 점 ('+d.changes.length+'건)')];
 if(!d.changes.length)kids.push(h('p',{class:'small'},'이 초안에는 바꿀 근거가 없었습니다.'));
 else kids.push(h('ul',{class:'pl-sig'},d.changes.map(function(c){return h('li',null,[h('span',{class:'gl-tag '+(c.src==='1단계'?'new':'chg')},c.src+' 반영'),' '+c.what+' — '+c.why]);})));
 if(d.dropped&&d.dropped.length)kids.push(h('p',{class:'small'},'500자를 넘어 이번에는 뺀 변화: '+d.dropped.join(' / ')));
 if(d.baseBody&&d.baseBody!==d.body){kids.push(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){ta.value=d.baseBody;upd();}}},'변화 전 초안으로 되돌리기'),h('button',{class:'btn alt',type:'button',on:{click:function(){ta.value=d.adaptBody;upd();}}},'변화 적용본으로 다시 바꾸기')]));kids.push(h('details',null,[h('summary',null,'변화 전 초안 보기'),h('pre',{class:'gl-pre'},d.baseBody)]));}
 return h('div',{class:'st-basis'},kids);
}
function wsDraft(topic,a){
 var seed=glSeedFor(topic,a.id),w=glWriteAdaptive(a.id,topic,seed,wsCtx()),c=glComment(seed),code=glCode(seed),pr=glPrompt(a.id,topic,seed,w.body),n=[...w.body].length,sv=(seed.verification||{}).status||'',nc=[...c].length,nk=[...code].length;
 return {angle:a,seed:seed,title:w.title,body:w.body,adaptBody:w.body,changes:w.changes,baseBody:w.base.body,dropped:w.dropped,comment:c,code:code,prompt:pr,img:null,approval:null,ui:{},checks:[
  {ok:n<=500,t:'본문 '+n+'/500자'},
  {ok:true,t:'1·2단계 반영 '+w.changes.length+'건'+(w.changes.length?': '+w.changes.map(function(x){return x.src;}).filter(function(v,i,s){return s.indexOf(v)===i;}).join('·'):' (바꿀 근거 없음)')},
  {ok:/\(by 메타\)\s*$/.test(w.title),t:'제목 끝 (by 메타)'},
  {ok:!!(seed.github&&seed.github.url)&&nc<=500,t:'GitHub 출처 댓글 '+nc+'/500자'},
  {ok:!!code&&nk<=500,t:'실습 코드 댓글 '+nk+'/500자'},
  {ok:!!pr&&pr.indexOf(w.title.replace(/ \(by 메타\)$/,''))>=0&&pr.indexOf(glKey(w.body))>=0,t:'그림 요청문에 글 내용 포함'},
  {ok:/쉽게 말하면\n\S/.test(w.body)&&/해보기\n\S/.test(w.body),t:'글 설명(쉽게 말하면·해보기) 포함'},
  {ok:wsNoLeak(w,a.id),t:'프롬프트 지시문이 글에 그대로 들어가지 않음'},
  (function(){var dup=stTitleDup(w.title);return {ok:!dup,warn:!!dup,t:dup?'내 기존 글과 제목이 겹침: '+dup.title:'내 기존 글과 제목 겹침 없음 (2단계 기록 '+stPosts().length+'건과 비교)'};})(),
  {ok:glRank(seed)===1,warn:glRank(seed)!==1,t:'근거 확인 상태: '+(sv||'없음')+(glRank(seed)===1?'':' (사실로 단정하지 말 것)')},
  {ok:glSelSeed()?true:glScore(seed,topic)>0,warn:glSelSeed()?false:glScore(seed,topic)===0,t:glSelSeed()?'직접 고른 근거 글 사용':glScore(seed,topic)>0?'주제와 맞는 근거 글':'주제와 직접 맞는 글 없음, 확인된 글로 대체'}]};
}
function wsBuild(p){var __sig=wsSig();var topic=wsTopic(p),drafts=GL_ANGLES.filter(function(a){return a.id==='joke';}).map(function(a){return wsDraft(topic,a);});var sel=glSelSeed();
 var man=(typeof maAnalyze==='function')?maAnalyze(stPosts()):null;
 if(man&&man.ok){drafts.sort(function(a,b){return (b.angle.id===man.angle?1:0)-(a.angle.id===man.angle?1:0);});var rd=drafts.filter(function(d){return d.angle.id===man.angle;})[0];if(rd)rd.checks.push({ok:true,t:'내 인기 글 분석 반영: 이 방향을 먼저 권합니다 ('+man.angleWhy+')'});}return {at:new Date().toISOString(),topic:topic,prompt:p,seedId:sel?sel.id:null,seedTitle:sel?sel.hookTitle:null,drafts:drafts,queue:{state:'default'},sig:__sig};}
function wsReadSel(){var sel=glSelSeed();if(!sel||!sel.auto||pub())return;var id=sel.id,tt=sel.sourceTitle||sel.hookTitle;var redo=function(){if(glSel===id){wsUI.run=wsBuild(wsUI.prompt);wsUI.msg='원문을 읽고 한국어로 옮겨 초안을 다시 만들었습니다(기계 번역).';wsRefresh();}};
 if(glRead[id]){glTrKick(glReadStrings(glRead[id]).concat([tt]),redo,true);return;}
 jobStart('read',{seedIds:[id]},function(job){var d=job&&job.result&&job.result.data;if(d&&d[id]&&d[id].ok){glRead[id]=d[id];glTrKick(glReadStrings(d[id]).concat([tt]),redo,true);}wsRefresh();});}
function wsStart(){
 var p=String(wsUI.prompt||'').trim();
 if(!p){wsUI.msg='프롬프트를 입력하세요.';wsRefresh();return;}
 if(!glSeeds().length){wsUI.msg='조사한 해외 글이 없어 시작할 수 없습니다.';wsRefresh();return;}
 var now=function(){return (window.performance&&performance.now)?performance.now():Date.now();};var t0=now();var run=wsBuild(p);run.ms=Math.max(1,Math.round(now()-t0));run.queue={state:'ready'};wsUI.msg='';wsUI.run=run;wsUI.verify=null;if(wsUI.autoImage!==false)wsStartImage(run.drafts[0],true);wsRefresh();
 if(!pub())wsVerify(run);
}
function wsSeedIds(run){var o=[];(run||{drafts:[]}).drafts.forEach(function(d){if(o.indexOf(d.seed.id)<0)o.push(d.seed.id);});return o;}
function wsVerify(run){jobStart('verify',{seedIds:wsSeedIds(run)},wsVerifyDone);}
function wsVerifyDone(job){wsUI.verify=(job&&job.result&&job.result.data)||null;wsUI.verifyAt=new Date().toISOString();wsRefresh();}
function wsVerChip(d){
 if(d.kind)return h('div',{class:'ws-chk'},[h('span',{class:'ok'},'수치는 앱 화면의 관측값 · GitHub '+d.seed.github.name+' 존재는 2026-11-14 GitHub API로 확인')]);
 var v=wsUI.verify,g=d.seed.github,cls='',t;
 if(!v)t='근거 확인 전 · 프롬프트를 보내면 자동으로 확인합니다 (위 "근거 실시간 확인" 패널)';
 else{var r=g&&v.repos[g.name],src=v.sources[d.seed.id];var x=r?(r.ok?'GitHub '+g.name+' ★'+glNum(r.stars)+' 확인':'GitHub '+g.name+' 확인 실패: '+r.note):'GitHub 정보 없음',y=src?(src.ok?'원글 주소 응답 확인':'원글 확인 실패: '+src.note):'원글 미확인';cls=(r&&r.ok&&src&&src.ok)?'ok':'warn';t=(cls==='ok'?'✓ ':'! ')+x+' · '+y+(wsUI.verifyAt?' ('+dt(wsUI.verifyAt)+')':'');}
 return h('div',{class:'ws-chk'},[h('span',{class:cls},t)]);
}
function wsQueueAI(){
 var run=wsUI.run;if(!run||pub())return;run.queue={state:'sending'};wsRefresh();
 var p=run.prompt,drafts=run.drafts,topic=run.topic;
 var text='[글쓰기 요청]\n원본 프롬프트: '+p+'\n추출 주제: '+topic+'\n선택한 근거 글: '+(run.seedId?run.seedId+' ('+run.seedTitle+')':'자동 선택')+'\n글쓰기 지시문(글에 그대로 쓰지 말고 반영): '+(wsDirectives(p).join(' ')||'없음')+'\n\n[앱이 만든 규칙 기반 초안: '+drafts[0].angle.label+']\n'+drafts[0].body+'\n\n[그림 요청문]\n'+drafts[0].prompt;
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text.slice(0,4900)})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){run.queue={state:'queued',id:j.id};wsRefresh();wsLoadQueue();}).catch(function(e){run.queue={state:'failed',err:e.message};wsRefresh();});
}
/* ---------- 그림: 붙여넣기, 복사, 다운로드 ---------- */
function wsCopyImg(blob,note){
 var p=Promise.resolve(blob);
 if(blob.type!=='image/png')p=createImageBitmap(blob).then(function(bmp){var c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);return new Promise(function(r){c.toBlob(r,'image/png');});});
 p.then(function(b){return navigator.clipboard.write([new ClipboardItem({'image/png':b})]);}).then(function(){note.textContent='그림을 복사했습니다. Threads 작성 창에서 Ctrl+V로 붙여넣으세요.';}).catch(function(e){note.textContent='복사하지 못했습니다('+(e&&e.message||e)+'). 다운로드해서 첨부하세요.';});
}

/* ---------- 그림부터 시작: 요청문이 채워진 ChatGPT를 새 탭으로 열고, 기다리는 동안 글을 복사한다 ---------- */
function wsMmss(ms){var s=Math.max(0,Math.round(ms/1000));return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2);}
function wsStartImage(d,quiet){
 var url='https://chatgpt.com/?q='+encodeURIComponent(d.prompt),w=null;
 try{w=window.open(url,'_blank');if(w){try{w.opener=null;}catch(e){}}}catch(e){w=null;}
 d.imgJob={startedAt:Date.now(),prompt:d.prompt,opened:!!w};d.imgDoneAt=null;
 if(d.ui&&d.ui.paintStat)d.ui.paintStat();
 if(!w){wsUI.msg='브라우저가 새 탭을 막았습니다. 카드의 "ChatGPT에서 그림 그리기" 링크를 눌러 주세요. (시간은 이미 재고 있습니다)';}
 return !!w;
}
function wsImageStarted(){return wsAllDrafts().some(function(d){return d.imgJob&&!d.img;});}
setInterval(function(){if(typeof wsUI==='undefined'||typeof tab==='undefined'||['writing','global','mine'].indexOf(tab)<0)return;wsAllDrafts().forEach(function(d){if(d.ui&&d.ui.paintStat&&d.imgJob&&!d.img)d.ui.paintStat();});},1000);
document.addEventListener('paste',function(e){
 if(typeof tab==='undefined'||['writing','global','mine'].indexOf(tab)<0)return;var tg=e.target;if(tg&&(tg.tagName==='TEXTAREA'||tg.tagName==='INPUT'))return;
 var cand=wsAllDrafts().filter(function(d){return d.imgJob&&!d.img;}).sort(function(a,b){return b.imgJob.startedAt-a.imgJob.startedAt;})[0];if(!cand||!cand.ui||!cand.ui.imgMsg)return;
 var items=(e.clipboardData&&e.clipboardData.items)||[];for(var i=0;i<items.length;i++){if(items[i].type&&items[i].type.indexOf('image/')===0){e.preventDefault();wsTakeImage(cand,items[i].getAsFile());return;}}
});
function wsTakeImage(d,file){
 var ok=['image/png','image/jpeg','image/webp'];
 if(!file||ok.indexOf(file.type)<0){d.ui.imgMsg('png, jpeg, webp 이미지만 쓸 수 있습니다.',true);return;}
 if(file.size>5*1024*1024){d.ui.imgMsg('5MB 이하 이미지만 쓸 수 있습니다.',true);return;}
 if(d.img&&d.img.url)URL.revokeObjectURL(d.img.url);
 d.img={url:URL.createObjectURL(file),blob:file,id:null,mime:file.type};d.approval=null;if(d.imgJob&&!d.imgDoneAt)d.imgDoneAt=Date.now();d.ui.paintImg();d.ui.paintAppr();if(d.ui.paintStat)d.ui.paintStat();
 if(pub()){d.ui.imgMsg('이 브라우저에서만 미리봅니다(공개 화면은 서버에 저장하지 않음).',false);return;}
 d.ui.imgMsg('서버에 저장하는 중…',false);
 var fr=new FileReader();fr.onload=function(){var b64=String(fr.result).split(',')[1]||'';
  fetch('/api/generated-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mime:file.type,dataBase64:b64})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){d.img.id=j.id;d.ui.imgMsg('서버에 저장했습니다(승인 요청에 연결됨).',false);d.ui.paintAppr();}).catch(function(e){d.ui.imgMsg('저장 실패: '+e.message,true);});};
 fr.readAsDataURL(file);
}
/* ---------- 승인 요청 (지시함에 기록만 함) ---------- */
function wsApprovalPayload(d,body){
 var title=String(body).split('\n')[0];
 var core={v:1,topic:d.topic!=null?d.topic:(wsUI.run?wsUI.run.topic:''),angle:d.angle.id,title:title,body:body,comments:d.comments?d.comments.slice():[d.comment,d.code],imageId:(d.img&&d.img.id)||null,account:'@bryanaiphd_'};
 if(d.kind)core.kind=d.kind;
 core.hash=wsHash(JSON.stringify([core.body].concat(core.comments,[core.imageId])));core.approvedAt=new Date().toISOString();return core;
}
var wsPaused=null;
function wsPausedLoad(){if(pub())return;fetch('/api/posting',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){var p=!!(j&&j.paused);if(p!==wsPaused){wsPaused=p;if(typeof tab!=='undefined'&&['writing','global','mine'].indexOf(tab)>=0)wsAllDrafts().forEach(function(d){if(d.ui&&d.ui.paintAppr)d.ui.paintAppr();});}}).catch(function(){});}
wsPausedLoad();setInterval(wsPausedLoad,5000);
function wsWatcherNote(el){
 if(pub()){el.textContent='';return;}
 fetch('/api/watcher',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){el.textContent=j&&j.active?'게시 대기 세션이 연결돼 있습니다. 승인 요청을 보내면 보통 1~2분 안에 올라갑니다.':'게시 대기 세션이 연결돼 있지 않습니다. 승인 요청은 다음 정각 루틴이 처리합니다(최대 1시간).';el.className='small'+(j&&j.active?' ok':'');}).catch(function(){el.textContent='';});
}
function wsSendApproval(d,body,done){
 var pay=wsApprovalPayload(d,body),text='[게시 승인]\n'+JSON.stringify(pay);
 if(text.length>4900){done(null,'내용이 너무 깁니다.');return;}
 fetch('/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:text})}).then(function(r){return r.json().then(function(j){if(!r.ok||!j||!j.id)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){d.approval={id:j.id,hash:pay.hash,at:pay.approvedAt};done(j.id,null);wsLoadQueue();}).catch(function(e){done(null,e.message);});
}
function wsDraftCard(d){
 var ta=h('textarea',{'aria-label':d.angle.label+' 글. 직접 고칠 수 있습니다'});ta.value=d.body;
 var promptPre=h('pre',{class:'gl-pre'},d.prompt),chatA=h('a',{class:'btn',href:'https://chatgpt.com/?q='+encodeURIComponent(d.prompt),target:'_blank',rel:'noopener noreferrer'},'ChatGPT에서 그림 그리기');
 var cnt=h('span',{class:'small'},''),n1=h('span',{class:'small'}),n2=h('span',{class:'small'}),n3=h('span',{class:'small'}),n4=h('span',{class:'small'});
 function upd(){d.body=ta.value;if(d.ui.paintPk)d.ui.paintPk();var n=[...ta.value].length;cnt.textContent=n+' / 500자';cnt.className=n>500?'err':'small';d.prompt=glPrompt(d.angle.id,wsUI.run?wsUI.run.topic:'',d.seed,ta.value);promptPre.textContent=d.prompt;chatA.href='https://chatgpt.com/?q='+encodeURIComponent(d.prompt);if(d.ui.paintAppr)d.ui.paintAppr();}
 ta.addEventListener('input',upd);
 /* 그림 */
 var imgMsgEl=h('p',{class:'small',role:'status'}),imgBox=h('div'),zone=h('div',{class:'ws-zone',tabindex:'0',role:'button','aria-label':'ChatGPT에서 받은 그림 붙여넣기. 클릭한 뒤 Ctrl+V'},'ChatGPT에서 받은 그림을 여기에 붙여넣으세요 (여기를 클릭한 뒤 Ctrl+V)');
 var file=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp','aria-label':'그림 파일 선택'});
 zone.addEventListener('paste',function(e){var items=(e.clipboardData&&e.clipboardData.items)||[];for(var i=0;i<items.length;i++){if(items[i].type&&items[i].type.indexOf('image/')===0){e.preventDefault();wsTakeImage(d,items[i].getAsFile());return;}}d.ui.imgMsg('클립보드에 이미지가 없습니다. ChatGPT에서 그림을 복사한 뒤 다시 시도하세요.',true);});
 file.addEventListener('change',function(){if(file.files&&file.files[0])wsTakeImage(d,file.files[0]);});
 d.ui.imgMsg=function(t,err){imgMsgEl.textContent=t;imgMsgEl.className=err?'err':'small';};
 d.ui.paintImg=function(){imgBox.textContent='';if(!d.img)return;imgBox.appendChild(h('img',{class:'ws-img',src:d.img.url,alt:d.angle.label+' 글에 붙일 그림'}));var dl=h('a',{class:'btn alt',href:d.img.url,download:'ai-edu-'+d.angle.id+'.'+(d.img.mime==='image/jpeg'?'jpg':d.img.mime==='image/webp'?'webp':'png')},'다운로드');imgBox.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){wsCopyImg(d.img.blob,n4);}}},'그림 복사'),dl,n4]));};
 /* 승인 */
 var apprBox=h('div',{class:'ws-appr'});
 d.ui.paintAppr=function(){
  apprBox.textContent='';
  if(pub()){apprBox.appendChild(h('p',{class:'small'},'공개 화면에는 게시 기능이 없습니다. 글, 댓글 2개, 그림을 복사해 직접 올리세요. 올리기 전에 반드시 내용을 확인하세요.'));return;}
  if(d.approval){apprBox.appendChild(h('p',null,[h('b',null,'승인 요청을 저장했습니다. '),'아직 게시되지 않았습니다. ID '+d.approval.id+' · 내용 코드 '+d.approval.hash]));var wn=h('p',{class:'small'},'');apprBox.appendChild(h('p',{class:'small'},'승인 당시의 내용 그대로만 올립니다. 전송이 실패하면 자동으로 다시 보내지 않고, 다시 보내기 전에 항상 사용자 확인을 받습니다. 진행 상태는 아래 대기열에 나옵니다.'));apprBox.appendChild(wn);wsWatcherNote(wn);return;}
  if(wsPaused){apprBox.appendChild(h('p',null,[h('b',null,'게시 기능이 꺼져 있습니다. '),'글 등록(게시)은 위험하다는 사용자 지시로 중단했습니다. 글, 댓글, 그림 요청문은 복사해서 직접 올릴 수 있고, 승인 요청은 받지 않습니다. 다시 켜려면 "게시 다시 켜"라고 말해 주세요.']));return;}
  var cb=h('input',{type:'checkbox',id:'ws-ok-'+d.angle.id});var btn=h('button',{class:'btn',type:'button'},'게시 승인 요청 보내기'),msg=h('p',{class:'small',role:'status'});
  function ready(){var n=[...ta.value].length;var why=!cb.checked?'확인란을 체크해야 합니다':(d.img&&!d.img.id)?'붙여넣은 그림이 서버에 저장되는 중이거나 저장에 실패했습니다. 잠시 기다리거나 그림을 다시 붙여넣으세요':n>500?'본문이 500자를 넘습니다':!d.code?'실습 코드가 없습니다':'';btn.disabled=!!why;msg.textContent=why?'보내려면: '+why:(d.img&&d.img.id?'보낼 수 있습니다. 누르기 전에는 게시되지 않습니다.':'그림 없이 글과 댓글만 올립니다. 보낼 수 있습니다. 누르기 전에는 게시되지 않습니다.');}
  cb.addEventListener('change',ready);
  btn.addEventListener('click',function(){btn.disabled=true;msg.textContent='저장하는 중…';wsSendApproval(d,ta.value,function(id,err){if(err){msg.textContent='저장 실패: '+err;msg.className='err';btn.disabled=false;return;}d.ui.paintAppr();});});
  apprBox.appendChild(h('p',null,[h('b',null,'게시 전 승인 '),'(승인하기 전에는 절대 게시되지 않습니다)']));
  apprBox.appendChild(h('label',{for:'ws-ok-'+d.angle.id},[cb,'글, 댓글 2개(GitHub·실습 코드)와 그림(붙인 경우)을 모두 확인했고, 이 내용 그대로 게시하는 것을 승인합니다. 그림이 없으면 그림 없이 올라갑니다.']));
  var wn2=h('p',{class:'small'},'');apprBox.appendChild(btn);apprBox.appendChild(msg);apprBox.appendChild(wn2);wsWatcherNote(wn2);ready();
 };
 d.ui.paintImg();d.ui.paintAppr();upd();
 var qn=h('span',{class:'small',role:'status'}),statEl=h('span',{class:'ws-imgstat small',role:'status','aria-live':'polite'});
 d.ui.paintStat=function(){var j=d.imgJob,t,c='';if(d.img&&d.img.url){t='✓ 그림 받음'+(j&&d.imgDoneAt?' (걸린 시간 '+wsMmss(d.imgDoneAt-j.startedAt)+')':'');c='ok';}else if(j){t='… ChatGPT에서 그리는 중 · 경과 '+wsMmss(Date.now()-j.startedAt)+' · 시작 '+new Date(j.startedAt).toLocaleTimeString('ko-KR',{hour12:false})+(j.opened?'':' · 새 탭이 막혔습니다. 링크를 눌러 주세요')+' · 끝나면 그림을 복사한 뒤 이 화면에서 Ctrl+V';c='wait';}else t='그림은 아직 시작 전입니다';statEl.textContent=t;statEl.className='ws-imgstat small '+c;};d.ui.paintStat();
 var quick=h('div',{class:'ws-quick'},[h('b',null,'지금 바로 복사'),h('button',{class:'btn',type:'button',on:{click:pkCopy(d,function(){return ta.value;},qn)}},'글 복사'),].concat(wsQuickCommentBtns(d,qn),[qn,h('div',{class:'ws-imgrow'},[h('button',{class:'btn alt',type:'button',on:{click:function(){wsStartImage(d);}}},d.imgJob&&!d.img?'그림 다시 시작':'이 글로 그림 시작'),statEl])]));
 return h('div',{class:'card ws-draft'},[
  h('h3',null,'올릴 글 1개 · '+d.angle.label),quick,pkBox(d,ta),wsVerChip(d),h('div',{class:'ws-chk'},d.checks.map(function(c){return h('span',{class:c.ok?'ok':c.warn?'warn':''},(c.ok?'✓ ':c.warn?'! ':'x ')+c.t);})),
  wsChangeBox(d,ta,upd),h('div',{class:'ws-sec'},[h('h4',null,'1. 글'),ta,h('div',{class:'gl-row'},[cnt,h('button',{class:'btn',type:'button',on:{click:pkCopy(d,function(){return ta.value;},n1)}},'글 복사'),n1])]),
  ].concat(wsCommentSections(d,n2,n3),[h('div',{class:'ws-sec'},[h('h4',null,'4. 그림 (ChatGPT가 그립니다)'),h('p',{class:'small'},'요청문은 위 글 내용으로 만들어지고, 글을 고치면 같이 바뀝니다. 아래 버튼을 누르면 요청문이 채워진 ChatGPT가 새 탭으로 열립니다. 전송을 눌러 그림이 나오면 복사해서 아래 칸에 붙여넣으세요. 이 앱이 ChatGPT를 대신 호출하지는 않습니다.'),promptPre,h('div',{class:'gl-row'},[chatA,h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(d.prompt,n3);}}},'요청문 복사')]),zone,h('div',{class:'gl-row'},[h('label',{class:'small'},['또는 파일 선택: ',file])]),imgMsgEl,imgBox]),
  h('div',{class:'ws-sec'},[h('h4',null,'5. 게시 승인'),apprBox]),
  h('p',{class:'small'},'근거: '+d.seed.platform+' '+d.seed.author+' · '+((d.seed.verification||{}).status||'')+' · 원글 '+d.seed.url)]));
}
/* ---------- 대기열 ---------- */
function wsParse(item){var t=String(item.text||''),i=t.indexOf('\n');try{return JSON.parse(t.slice(i+1));}catch(e){return null;}}
function wsLoadQueue(){
 if(pub())return;
 fetch('/api/inbox',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).then(function(j){wsUI.queue=((j&&j.items)||[]).filter(function(x){var t=String(x.text||'');return t.indexOf('[글쓰기 요청]')===0||t.indexOf('[게시 승인]')===0;}).slice(0,8);wsUI.queueErr='';wsPaintQueue();}).catch(function(e){wsUI.queueErr=String(e.message||e);wsPaintQueue();});
}
function wsPaintQueue(){
 var box=document.getElementById('ws-queue');if(!box)return;box.textContent='';
 if(wsUI.queueErr){box.appendChild(h('p',{class:'err'},'대기열을 불러오지 못했습니다: '+wsUI.queueErr));return;}
 if(!wsUI.queue.length){box.appendChild(h('p',{class:'small'},'보낸 요청이 아직 없습니다.'));return;}
 wsUI.queue.forEach(function(it){
  if(String(it.text).indexOf('[게시 승인]')===0){
   var p=wsParse(it)||{},posted=it.posted&&it.posted.permalink,st=posted?'게시됨':it.status==='needs-human'?'사람 확인 필요 (게시하지 않음)':'승인됨 · 게시 대기 (매시 정각)';
   var c=h('div',{class:'draft'},[h('b',null,'게시 승인: '+(p.title||'')),h('div',{class:'small'},dt(it.createdAt)+' · '+st+' · 내용 코드 '+(p.hash||''))]);
   if(posted){var u=safeUrl(it.posted.permalink);if(u)c.appendChild(h('a',{class:'tsl',href:u,target:'_blank',rel:'noopener noreferrer'},'게시물 열기'));}
   if(it.reason||it.note&&it.status==='needs-human')c.appendChild(h('p',{class:'small'},'사유: '+(it.reason||it.note)));
   box.appendChild(c);return;}
  var done=it.status==='processed'&&it.result,first=String(it.text||'').split('\n')[1]||'';
  var c2=h('div',{class:'draft'},[h('b',null,'글쓰기 요청: '+first.replace('원본 프롬프트: ','')),h('div',{class:'small'},dt(it.createdAt)+' · '+(done?'AI 처리 완료 '+(it.processedAt?dt(it.processedAt):''):'AI 처리 대기 (매시 정각에 루틴이 읽습니다)'))]);
  if(done){var r=it.result,a1=h('span',{class:'small'}),a2=h('span',{class:'small'}),a3=h('span',{class:'small'}),a4=h('span',{class:'small'});
   c2.appendChild(h('p',null,h('b',null,'AI가 다듬은 글')));c2.appendChild(h('pre',{class:'gl-pre'},r.body||''));c2.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(r.body||'',a1);}}},'글 복사'),a1]));
   if(r.comment){c2.appendChild(h('pre',{class:'gl-pre'},r.comment));c2.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(r.comment,a2);}}},'댓글 1 복사'),a2]));}
   if(r.code){c2.appendChild(h('pre',{class:'gl-pre'},r.code));c2.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(r.code,a3);}}},'코드 댓글 복사'),a3]));}
   if(r.imageId&&/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(r.imageId)){var src='/generated/'+r.imageId;c2.appendChild(h('img',{class:'ws-img',src:src,alt:'ChatGPT가 그린 그림'}));c2.appendChild(h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){fetch(src).then(function(x){return x.blob();}).then(function(b){wsCopyImg(b,a4);});}}},'그림 복사'),h('a',{class:'btn alt',href:src,download:r.imageId},'다운로드'),a4]));}
   else if(r.imageError)c2.appendChild(h('p',{class:'err'},'ChatGPT 그림 실패: '+r.imageError+' (카드의 ChatGPT 버튼으로 직접 그릴 수 있습니다)'));
   else c2.appendChild(h('p',{class:'small'},'그림: 아직 없음. 카드의 ChatGPT 버튼으로 그릴 수 있습니다.'));
   if(r.notes)c2.appendChild(h('p',{class:'small'},'메모: '+r.notes));}
  box.appendChild(c2);
 });
}
function wsSteps(run){
 var ok=run.drafts.reduce(function(s,d){return s+d.checks.filter(function(c){return c.ok;}).length;},0),all=run.drafts.reduce(function(s,d){return s+d.checks.length;},0),q=run.queue||{};
 var rows=[['접수','프롬프트를 받았습니다 · '+dt(run.at)],['주제 추출','주제: '+run.topic+(wsDirectives(run.prompt).length?' · 지시문으로 인식해 글에 넣지 않음: '+wsDirectives(run.prompt).join(' '):'')],['근거 글',run.seedId?'직접 고른 글 1건: '+run.seedTitle+' ('+run.drafts[0].seed.author+'). 초안 3개, 댓글, 그림 요청문이 모두 이 글만 근거로 합니다':'자동 선택: 방향 3개에 쓸 해외 글 '+run.drafts.map(function(d){return d.seed.author;}).filter(function(x,i,a){return a.indexOf(x)===i;}).length+'건을 주제에 맞게 골랐습니다. 아래에서 직접 고를 수 있습니다'],['초안 작성','쉬운 설명이 든 글, GitHub 댓글, 실습 코드 댓글, 그림 요청문을 방향 3개마다 만들었습니다 (규칙 기반, 새 AI 호출 아님) · 걸린 시간 '+(run.ms!=null?run.ms+'ms':'기본 예시')],['자동 점검','점검 항목 '+ok+'/'+all+' 통과 (글자 수, 제목 표기, GitHub, 코드, 그림 요청문, 근거 확인 상태)'],['1·2단계 반영',wsChangeSummary(run)],['그림 대기',wsImageStarted()?'그림 시작됨 (ChatGPT 새 탭). 기다리는 동안 카드 맨 위 "지금 바로 복사"로 글·댓글을 복사하세요. 그림이 끝나면 복사한 뒤 이 화면에서 Ctrl+V':'그림은 ChatGPT에서 그려 카드에 붙여넣어야 합니다 (항상). 카드의 "이 글로 그림 시작"을 누르면 바로 시작합니다'],['게시 승인 대기','게시하지 않았습니다. 카드의 승인 단계를 거쳐야만 올라갑니다']].map(function(r){return {t:r[0],d:r[1],cls:r[0]==='그림 대기'?'wait':''};});
 if(q.state==='queued')rows.push({t:'AI 다듬기 요청',d:'지시함에 저장했습니다 (ID '+q.id+'). 루틴이 읽고 처리하면 아래 대기열에 결과가 나타납니다. 루틴은 ChatGPT로 그림도 그립니다.',cls:'wait'});
 else if(q.state==='sending')rows.push({t:'AI 다듬기 요청',d:'지시함에 저장하는 중입니다',cls:'wait'});
 else if(q.state==='ready')rows.push({t:'AI 다듬기·ChatGPT 그림 (선택)',d:pub()?'공개 화면은 서버가 없어 저장하지 않습니다. 초안은 지금 그대로 복사해 쓸 수 있습니다.':'초안은 이미 사용할 수 있습니다. AI가 더 다듬고 ChatGPT로 그림까지 그리게 하려면 아래 버튼으로 작업 세션에 맡기세요 (최대 1시간).',cls:'off'});
 else if(q.state==='failed')rows.push({t:'AI 다듬기 요청',d:'저장하지 못했습니다: '+q.err,cls:'off'});
 else if(q.state==='default')rows.push({t:'AI 다듬기 요청',d:'기본 예시입니다. 아직 보내지 않았습니다. 프롬프트 보내기를 누르면 '+(pub()?'앱이 새 초안을 만듭니다(공개 화면은 저장하지 않음)':'지시함에 저장합니다')+'.',cls:'off'});
 else rows.push({t:'AI 다듬기 요청',d:'공개 화면은 서버가 없어 저장하지 않습니다. 로컬 앱에서만 사용할 수 있습니다.',cls:'off'});
 return h('ol',{class:'ws-steps'},rows.map(function(r){return h('li',{class:r.cls},[h('i',{'aria-hidden':'true'},r.cls==='off'?'-':r.cls==='wait'?'…':'✓'),h('div',null,[h('b',null,r.t),h('div',{class:'small'},r.d)])]);}));
}
function vWritingPlus(){
 var root=vWriting();
 var h1=root.querySelector('h1');if(h1)h1.textContent='3단계 · 스레드 글 자동화';var sub=root.querySelector('.sub');if(sub)sub.textContent='1단계 해외 글과 2단계 내 글 기록을 근거로 글, 댓글, 그림, 승인까지 만듭니다. 게시는 항상 승인 후에만 됩니다.';
 if(!wsUI.booted){wsUI.booted=true;if(glSeeds().length&&!wsUI.run)wsUI.run=wsBuild(wsUI.prompt);}
 wsUI.rebuilt=false;wsUI.stale=false;
 if(wsUI.run&&wsUI.run.sig&&wsUI.run.sig!==wsSig()){var touched=wsUI.run.drafts.some(function(d){return d.img||d.approval||(d.adaptBody!=null&&d.body!==d.adaptBody);});if(!touched){wsUI.run=wsBuild(wsUI.prompt);wsUI.rebuilt=true;}else wsUI.stale=true;}
 if(wsUI.autostart){wsUI.autostart=false;setTimeout(function(){wsStart();},0);}
 var ta=h('textarea',{class:'ws-prompt',id:'ws-prompt','aria-label':'글쓰기 프롬프트',placeholder:'예: 해외 인기글 참고해서 AI 교육 글 써줘. 주제: 숙제 대신 시키는 AI'});ta.value=wsUI.prompt;ta.addEventListener('input',function(){wsUI.prompt=ta.value;});
 ta.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();wsUI.prompt=ta.value;wsStart();}});
 var CH=[['AI 교육 기본',''],['AI 과외선생','AI 과외선생'],['파이썬 공부','파이썬 공부'],['영어 연습문제','영어 연습문제'],['대학 AI 규정','대학 AI 규정'],['숙제 대신 시키는 AI','숙제 대신 시키는 AI']];
 var chips=h('div',{class:'gl-row','aria-label':'예시 프롬프트'},CH.map(function(c){var txt=c[1]?'해외 인기글 참조해서 AI 교육 관련된 인기 끌만한 재미있는 스레드 글 써줘\n주제: '+c[1]:WS_DEFAULT;return h('button',{class:'gl-chip',type:'button',on:{click:function(){ta.value=txt;wsUI.prompt=txt;ta.focus();}}},c[0]);}));
 var panel=h('div',{class:'card',id:'ws-start'},[h('h2',null,'프롬프트로 시작'),h('p',{class:'small'},'예시 버튼을 누르면 프롬프트가 입력됩니다. 고쳐 쓴 뒤 보내면 앱이 주제를 뽑아 해외 글감으로 올릴 글 1개(유머형)를 만들고 자동 점검까지 합니다. 글마다 GitHub 소스, 바로 해볼 실습 코드, ChatGPT 그림 요청이 함께 나옵니다. 근거로 쓸 해외 글은 아래 "근거 글 고르기"에서 직접 고를 수 있습니다. 게시는 항상 승인 후에만 됩니다.'),ta,h('div',{class:'gl-row'},[h('button',{class:'btn',type:'button',on:{click:function(){wsUI.prompt=ta.value;wsStart();}}},'프롬프트 보내기 (Ctrl+Enter)'),(function(){var cb=h('input',{type:'checkbox',id:'ws-auto-img'});cb.checked=wsUI.autoImage!==false;cb.addEventListener('change',function(){wsUI.autoImage=cb.checked;});return h('label',{class:'small',for:'ws-auto-img'},[cb,' 보내면 그림부터 시작 (첫 번째 글 기준, ChatGPT가 새 탭으로 열립니다. 그림이 오래 걸리니 그동안 글을 복사하세요)']);})()]),chips,wsUI.msg?h('p',{class:'err',role:'alert'},wsUI.msg):null]);
 var __sel=glSelSeed(),__ids=wsUI.run?wsSeedIds(wsUI.run):[],__same=__sel&&__ids.length===1&&__ids[0]===__sel.id,__selTitle=__sel?String(__sel.hookTitle||__sel.sourceTitle||'').slice(0,46):'자동 선택';
 var pickMsg=h('div',{class:'card gl-startrow',style:'position:sticky;bottom:8px;z-index:6;border:2px solid #2563eb;box-shadow:0 6px 20px rgba(15,23,42,.18)'},[h('b',null,'선택한 글: '+__selTitle+(__sel&&__sel.addedAt?'  (조사 '+dt(__sel.addedAt).slice(0,13)+')':'')),h('p',{class:'small'},'가장 최근에 조사한 글이 기본으로 골라져 있습니다. 다른 글을 고른 뒤 아래 버튼을 누르세요. 1단계 해외 인기글 분석과 2단계 내 글 분석 결과를 반영해 유머스러운 글 1개, 댓글, 그림 요청을 만들고 원글을 확인합니다. 오늘 올린 글 '+pkToday()+'건 · 권고 하루 1~2건.'),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){var pr=(typeof plRun==='function')?plRun():null;if(pr&&pr.recommended){glAutoPick=false;glSel=pr.recommended;wsUI.pickStarted=null;wsRefresh();}}}},'인기 있을 만한 글 추천받기'),h('button',{class:'btn',type:'button',on:{click:function(){wsUI.pickStarted=__sel?__sel.hookTitle:null;wsStart();wsReadSel();setTimeout(function(){var d=document.querySelector('.ws-draft');if(d&&d.scrollIntoView)d.scrollIntoView({block:'start',behavior:'smooth'});},150);}}},'선택한 글로 글 만들기')]),wsUI.run&&!__same?h('p',{class:'small warn',role:'status'},'지금 보이는 초안은 다른 글(또는 기본 예시) 기준입니다. 버튼을 누르면 선택한 글로 다시 만듭니다.'):(wsUI.pickStarted?h('p',{class:'small ok',role:'status'},'선택한 글로 만들었습니다: 올릴 글 1개·댓글, 그림 요청 시작, 원글 확인, 1·2단계 반영, 발행 전 검수.'):null)]);
 var parts=[glStepper('writing'),glPicker(wsTopic(wsUI.prompt),function(){wsUI.pickStarted=null;var y=document.scrollingElement?document.scrollingElement.scrollTop:0;wsRefresh();setTimeout(function(){if(document.scrollingElement)document.scrollingElement.scrollTop=y;},0);}),pickMsg,wsApplyCard(),stBasis(),stPlanCard(),panel];
 if(wsUI.run){var qb=null;if(!pub()&&['ready','failed','default'].indexOf((wsUI.run.queue||{}).state)>=0)qb=h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:wsQueueAI}},'작업 세션에 AI 다듬기·ChatGPT 그림 맡기기 (선택)')]);
  parts.push(h('div',{class:'card'},[h('h2',null,'진행 상태'),wsSteps(wsUI.run),qb]));{var __s=glSelSeed();if(__s&&__s.auto&&!pub())parts.push(jobPanel('read',{title:'원문 일부 읽기',desc:'글 세트가 없는 글을 골랐을 때, 서버가 원문의 공개 주소에서 설명·댓글·앞부분을 읽어 초안에 넣습니다(읽기만 하고 게시판 기록은 바꾸지 않음). 번역은 하지 않고 원문을 인용 표시합니다.',startLabel:'원문 읽기 실행',again:'다시 읽기',payload:function(){return {seedIds:[glSel]};},after:function(job){var d=job&&job.result&&job.result.data,id=glSel;if(d&&d[id]&&d[id].ok){glRead[id]=d[id];var __t=(glSelSeed()||{}).sourceTitle;glTrKick(glReadStrings(d[id]).concat([__t||'']),function(){wsUI.run=wsBuild(wsUI.prompt);wsRefresh();},true);wsUI.run=wsBuild(wsUI.prompt);}wsRefresh();}}));}parts.push(jobPanel('verify',{title:'근거 실시간 확인',desc:'글에 쓴 GitHub 저장소와 원글 주소가 지금도 살아 있는지 서버가 직접 확인합니다. 프롬프트를 보내면 자동으로 시작하고, 게시판 기록은 바꾸지 않습니다.',startLabel:'근거 확인 실행',again:'다시 확인',payload:function(){return {seedIds:wsSeedIds(wsUI.run)};},after:wsVerifyDone}));wsUI.run.drafts.forEach(function(d){parts.push(wsDraftCard(d));});}
 if(!pub())parts.push(h('div',{class:'card'},[h('h2',null,'AI 다듬기·게시 승인 대기열'),h('p',{class:'small'},'보낸 글쓰기 요청과 게시 승인 요청의 처리 상태입니다. 8초마다 새로 읽어옵니다.'),h('div',{id:'ws-queue'})]));
 var anchor=root.children[2]||null;parts.filter(Boolean).forEach(function(el){if(anchor)root.insertBefore(el,anchor);else root.appendChild(el);});
 root.appendChild(stNext('writing'));
 if(!pub())setTimeout(wsLoadQueue,0);
 return root;
}
setInterval(function(){if(!pub()&&document.getElementById('ws-queue')&&document.visibilityState==='visible')wsLoadQueue();},8000);
(function(){var x=(location.hash||'').replace('#','');if(x&&TABS.some(function(t){return t[0]===x;}))tab=x;})();

/* 댓글이 2개보다 많은 글(조사 게시판 모음)을 위한 복사 버튼과 댓글 칸. 댓글 2개 글은 원래 코드 그대로다 */
function wsQuickCommentBtns(d,qn){
 if(!d.comments)return [h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(d.comment,qn);}}},'댓글 1 (GitHub) 복사'),h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(d.code,qn);}}},'댓글 2 (코드) 복사'),h('button',{class:'btn alt',type:'button',on:{click:pkCopy(d,function(){return d.body+'\n\n---- 댓글 1 (GitHub) ----\n'+d.comment+'\n\n---- 댓글 2 (실습 코드) ----\n'+d.code;},qn)}},'글+댓글 전체 복사')];
 var out=d.comments.map(function(c,i){return h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(c,qn);}}},'댓글 '+(i+1)+' 복사');});
 out.push(h('button',{class:'btn alt',type:'button',on:{click:pkCopy(d,function(){return d.body+'\n\n'+d.comments.map(function(c,i){return '---- 댓글 '+(i+1)+' ----\n'+c;}).join('\n\n');},qn)}},'글+댓글 전체 복사'));
 return out;
}
function wsCommentSections(d,n2,n3){
 if(!d.comments)return [h('div',{class:'ws-sec'},[h('h4',null,'2. 댓글 1: GitHub 소스'),h('pre',{class:'gl-pre'},d.comment),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(d.comment,n2);}}},'댓글 1 복사'),n2])]),
  h('div',{class:'ws-sec'},[h('h4',null,'3. 댓글 2: 바로 해볼 실습 코드'),h('pre',{class:'gl-pre'},d.code),h('p',{class:'small'},((d.seed.code||{}).verified||'')),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(d.code,n3);}}},'코드 댓글 복사'),n3])])];
 return d.comments.map(function(c,i){var nn=h('span',{class:'small'});return h('div',{class:'ws-sec'},[h('h4',null,(i+2)+'. 댓글 '+(i+1)+(i===0?' (GitHub·목록 1)':i===d.comments.length-1?' (실습 코드)':' (목록 '+(i+1)+')')),h('pre',{class:'gl-pre'},c),h('p',{class:'small'},[...c].length+' / 500자'),h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){glCopy(c,nn);}}},'댓글 '+(i+1)+' 복사'),nn])]);});
}

