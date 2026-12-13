/* 글쓰기 자동화: 프롬프트를 보내면 시작한다.
 * 글 + GitHub 댓글 + 실습 코드 댓글 + ChatGPT 그림 요청/붙여넣기 + 게시 승인 단계.
 * 이 앱은 게시하지 않는다. 승인 요청은 지시함에 기록만 한다. */
var WS_DEFAULT='해외 인기글 참조해서 AI 교육 관련된 인기 끌만한 재미있는 스레드 글 써줘';
var WS_DEFAULT_TOPIC='AI 교육';
var wsExtra=[];
var wsUI={autoImage:true,autostart:false,verify:null,verifyAt:null,prompt:WS_DEFAULT,msg:'',run:null,booted:false,queue:[],queueErr:''};
(function(){if(document.getElementById('ws-style'))return;var st=document.createElement('style');st.id='ws-style';st.textContent='.app .ws-steps{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}.app .ws-steps li{display:flex;gap:10px;align-items:flex-start;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#fff}.app .ws-steps li i{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:#22c55e;color:#fff;font-style:normal;font-size:12px;line-height:20px;text-align:center}.app .ws-steps li.wait i{background:#f59e0b}.app .ws-steps li.off i{background:#94a3b8}.app .ws-chk{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.app .ws-chk span{font-size:12px;border:1px solid #cbd5e1;border-radius:99px;padding:1px 10px;background:#fff}.app .ws-chk span.ok{border-color:#86efac;background:#f0fdf4;color:#166534}.app .ws-chk span.warn{border-color:#fde68a;background:#fffbeb;color:#92400e}.app textarea.ws-prompt{min-height:170px}.app .ws-draft textarea{min-height:240px}.app .ws-sec{border-top:1px solid #e2e8f0;margin-top:14px;padding-top:12px}.app .ws-sec h4{margin:0 0 6px;font-size:14px}.app .ws-zone{border:2px dashed #94a3b8;border-radius:10px;padding:16px;text-align:center;color:#475569;background:#f8fafc;cursor:pointer}.app .ws-zone:focus{outline:2px solid #3b82f6;border-color:#3b82f6;background:#eff6ff}.app .ws-img{display:block;max-width:100%;max-height:360px;border:1px solid #e2e8f0;border-radius:10px;margin-top:8px}.app .ws-appr{border:1px solid #fde68a;background:#fffbeb;border-radius:10px;padding:12px}.app .ws-quick{display:flex;flex-wrap:wrap;gap:8px;align-items:center;border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:10px;margin:8px 0}.app .ws-imgrow{flex:1 1 100%;display:flex;gap:10px;align-items:center;flex-wrap:wrap}.app .ws-imgstat.wait{color:#92400e;font-weight:600}.app .ws-imgstat.ok{color:#166534;font-weight:600}.app .ws-appr label{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;margin:6px 0}';document.head.appendChild(st);})();
function wsAllDrafts(){return (wsUI.run?wsUI.run.drafts:[]).concat(wsExtra);}
function wsRefresh(){forceView=true;viewSig=null;render();}
var WS_DIR=/(설명|추가|넣어|넣고|넣기|고쳐|바꿔|수정|없어|없네|없음|부족|쉽게|짧게|길게|자세히|간단히|해줘|해라$|하세요$|해$|하게|말고|써$|만들어|그냥|복붙|붙여|좀$|더$|줘$|주세요$)/;
/* 프롬프트 구조: 첫 줄은 지시문, 그 아래 "[참고할 글]" 묶음은 고른 글의 제목·출처·내용이다. 글을 고르면 묶음이 자동으로 채워지고,
 * 사용자가 묶음을 고치거나 지시문 아래에 글을 붙여 넣으면 그 내용으로 초안을 만든다(프롬프트 기반 자동화). */
var WS_REF='[참고할 글]';
function wsHead(p){p=String(p||'');var i=p.indexOf(WS_REF);return (i>=0?p.slice(0,i):p).trim();}
function wsInstr(p){var h0=wsHead(p).split('\n');return h0[0]+(h0.slice(1).filter(function(l){return /^\s*주제\s*[:：]/.test(l);})[0]?'\n'+h0.slice(1).filter(function(l){return /^\s*주제\s*[:：]/.test(l);})[0]:'');}
function wsRefBlock(s){
 if(!s)return '';var r=glRead[s.id],ko=function(t){return (typeof glKoOf==='function'&&glKoOf(t))||t;},body='';
 if(r&&r.article)body=ko(r.article.desc||(r.article.paras||[])[0]||'');else if(r&&r.text)body=ko(r.text);else if(r&&r.desc)body=ko(r.desc);else body=s.paraphrase||s.factOne||'';
 return WS_REF+'\n제목: '+wsSelTitle(s)+'\n출처: '+s.platform+' '+(s.author||'')+' · '+s.url+'\n내용: '+(String(body).replace(/\s+/g,' ').trim()||'(아직 읽지 않음. 글 자동화를 누르면 원문을 읽습니다)');
}
/* 고른 글을 프롬프트에 반영한다. force가 아니면 사용자가 묶음을 고친 경우 덮어쓰지 않는다. */
function wsSyncPrompt(force){
 var p=String(wsUI.prompt||''),i=p.indexOf(WS_REF),cur=i>=0?p.slice(i).trim():'';
 if(!force&&cur&&cur!==String(wsUI.refAuto||'').trim())return;
 /* 지시문 아래에 직접 붙여 넣은 글이 있으면 고른 글 묶음을 자동으로 덧붙이지 않는다 */
 if(!force&&!cur&&wsHead(p).split('\n').slice(1).filter(function(l){return !/^\s*주제\s*[:：]/.test(l);}).join('').trim().length>=40)return;
 var s=glSelSeed(),blk=s?wsRefBlock(s):'';wsUI.prompt=(wsHead(p)||WS_DEFAULT)+(blk?'\n\n'+blk:'');wsUI.refAuto=blk;
}
/* 사용자가 프롬프트에 직접 적은 재료(고친 묶음, 또는 지시문 아래에 붙여 넣은 글) */
function wsMaterial(p){
 p=String(p||'');var i=p.indexOf(WS_REF),extra=wsHead(p).split('\n').slice(1).filter(function(l){return !/^\s*주제\s*[:：]/.test(l);}).join('\n').trim(),o={title:null,text:''};
 if(i>=0){var blk=p.slice(i).trim();if(blk!==String(wsUI.refAuto||'').trim()){var mt=blk.match(/제목\s*[:：]\s*([^\n]+)/),mb=blk.match(/내용\s*[:：]\s*([\s\S]+)$/);o.title=mt?mt[1].trim():null;o.text=mb?mb[1].trim():'';}}
 if(extra.length>=40){o.text=extra+(o.text?'\n'+o.text:'');o.own=true;}
 return (o.text||o.title)?o:null;
}
function wsSeedFromPrompt(seed,mat){
 var t=String(mat.text||'').replace(/[*#|]+/g,' ').replace(/\s+/g,' ').trim(),m=t.match(/^(.{8,90}?[.!?]|.{8,60}?[다요]\.?)\s/),first=m?m[1].trim():awCut(t,70),rest=t.slice(first.length).trim();
 var o=Object.assign({},seed,{promptBased:true});
 if(mat.title)o.hookTitle=awCut(mat.title,36);
 /* 고른 글 없이 직접 붙여 넣은 글이면 제목·출처·수치를 고른 해외 글에서 가져오지 않는다 */
 if(mat.own){o.hookTitle=awCut(first.replace(/[.!?]+$/,''),36);o.platform='프롬프트에 붙여 넣은 글';o.author='';o.metrics={};o.hn=null;o.id='prompt-'+wsHash(t);}
 if(t){o.hookKo='“'+awCut(first,80)+'”';o.explain=awCut(rest||t,190);o.factOne=awCut(t,110);}
 return o;
}
function wsMainText(p){return wsHead(p).split('\n')[0]||'';}
function wsDirectives(p){return wsMainText(p).split(/\s+/).filter(function(x){return x&&WS_DIR.test(x)&&!/^(써줘|써|줘|써줘\.)$/.test(x);});}
function wsNoLeak(w,id){var dirs=wsDirectives(wsUI.prompt),phrase=dirs.join(' '),p=String(wsUI.prompt||'').trim();var tl=String(w.title||'');if(dirs.some(function(x){return tl.indexOf(x)>=0;}))return false;if(phrase.length>=4&&w.body.indexOf(phrase)>=0)return false;if(p.length>8&&w.body.indexOf(p)>=0)return false;return true;}
function wsTopic(p){
 p=wsInstr(p);var m=String(p||'').match(/주제\s*[:：]\s*([^\n]+)/);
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
function wsCtx(){var u=(typeof PF!=='undefined'&&PF&&PF.use)?PF.use:null;return {an:(u&&u.an)||((typeof maAnalyze==='function')?maAnalyze(stPosts()):null),ga:(u&&u.ga)||((typeof gaAnalyze==='function')?gaAnalyze(glSeeds()):null),posts:stPosts(),fg:wsFollowCtx()};}
/* 팔로워 성장 반영: 내 글의 방문·팔로우 관측이 있거나 후속 글 후보를 골랐을 때만 "다음에 얻을 것" 한 줄을 만든다. */
function wsFollowCtx(){
 if(typeof fgRows!=='function')return null;
 var rows=[];try{rows=fgRows();}catch(e){rows=[];}
 var best=rows.filter(function(r){return r.followsPer10k!=null;})[0],big=rows.filter(function(r){return r.views!=null&&r.followsPer10k!=null;}).sort(function(a,b){return b.views-a.views;})[0];
 var p=(typeof fgUI!=='undefined'&&fgUI)?fgUI.pick:null;
 if(!p&&!best)return null;
 var LINES={'유입형':'다음 글에서는 이 상황을 바로 푸는 방법 한 가지를 다룹니다.','전문성형':'다음 글에서는 이걸 내 일에 적용하는 순서를 다룹니다.','연재형':'다음 편에서는 여기서 생기는 다음 질문을 다룹니다.'};
 var line=LINES[p?p.type:'전문성형'];
 var why=(best&&big&&best.postId!==big.postId)?'내 글 기록에서 조회가 가장 큰 글은 조회 1만 회당 팔로우가 '+fgPer10kText(big.followsPer10k)+'명, 가장 높은 글은 '+fgPer10kText(best.followsPer10k)+'명이었습니다. 조회만으로는 팔로우가 늘지 않아, 이 계정을 다시 볼 이유를 한 줄 넣습니다(효과는 가설이며 다음 글을 실제로 올려야 합니다)':'팔로워 성장 기준으로 이 계정을 다시 볼 이유를 한 줄 넣습니다(효과는 가설이며 다음 글을 실제로 올려야 합니다)';
 if(p)why='팔로워 성장에서 고른 '+p.type+' 후보를 반영했습니다. '+why;
 return {line:line,why:why,type:p?p.type:null};
}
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
 var seed=glSeedFor(topic,a.id),__mat=wsMaterial(wsUI.prompt);if(__mat&&seed)seed=wsSeedFromPrompt(seed,__mat);var w=glWriteAdaptive(a.id,topic,seed,wsCtx());var __ai=(wsUI.ai&&wsUI.ai.key===wsAIKey())?wsUI.ai:null;if(__ai){w.ruleBody=w.body;w.title=__ai.title;w.body=__ai.title+'\n\n'+__ai.body;}var c=glComment(seed),code=glCode(seed),pr=glPrompt(a.id,topic,seed,w.body),n=[...w.body].length,sv=(seed.verification||{}).status||'',nc=[...c].length,nk=[...code].length;
 return {angle:a,seed:seed,title:w.title,body:w.body,adaptBody:w.body,changes:w.changes,baseBody:w.base.body,dropped:w.dropped,comment:c,code:code,prompt:pr,img:null,approval:null,ui:{},checks:[
  {ok:n<=500,t:'본문 '+n+'/500자'},
  {ok:true,t:'1·2단계 반영 '+w.changes.length+'건'+(w.changes.length?': '+w.changes.map(function(x){return x.src;}).filter(function(v,i,s){return s.indexOf(v)===i;}).join('·'):' (바꿀 근거 없음)')},
  {ok:/\(by 메타\)\s*$/.test(w.title),t:'제목 끝 (by 메타)'},
  {ok:!!(seed.github&&seed.github.url)&&nc<=500,t:'GitHub 출처 댓글 '+nc+'/500자'},
  {ok:!!code&&nk<=500,t:'실습 코드 댓글 '+nk+'/500자'},
  {ok:!!pr&&pr.indexOf(w.title.replace(/ \(by 메타\)$/,''))>=0&&pr.indexOf(glKey(w.body))>=0,t:'그림 요청문에 글 내용 포함'},
  {ok:/쉽게 말하면\n\S/.test(w.body)&&/해보기\n\S/.test(w.body),t:'글 설명(쉽게 말하면·해보기) 포함'},
  {ok:wsNoLeak(w,a.id),t:'프롬프트 지시문이 글에 그대로 들어가지 않음'}].concat(__ai?[{ok:true,warn:true,t:'AI가 프롬프트로 쓴 글('+__ai.model+'). 사실과 숫자는 원글과 대조해 직접 확인'}]:[]).concat(seed.promptBased?[{ok:true,warn:true,t:'프롬프트에 적은 내용으로 글을 만듦(앱이 사실 여부를 확인하지 않음)'}]:[]).concat(wsFollowerChecks(w,c)).concat([
  (function(){var dup=stTitleDup(w.title);return {ok:!dup,warn:!!dup,t:dup?'내 기존 글과 제목이 겹침: '+dup.title:'내 기존 글과 제목 겹침 없음 (2단계 기록 '+stPosts().length+'건과 비교)'};})(),
  {ok:glRank(seed)===1,warn:glRank(seed)!==1,t:'근거 확인 상태: '+(sv||'없음')+(glRank(seed)===1?'':' (사실로 단정하지 말 것)')},
  {ok:glSelSeed()?true:glScore(seed,topic)>0,warn:glSelSeed()?false:glScore(seed,topic)===0,t:glSelSeed()?'직접 고른 근거 글 사용':glScore(seed,topic)>0?'주제와 맞는 근거 글':'주제와 직접 맞는 글 없음, 확인된 글로 대체'}])};
}
/* 팔로워 성장 기준 검수: 제작 메모 유출은 막고, 팔로우 요청 반복과 "다음에 얻을 것" 누락은 권고로 알린다. */
function wsFollowerChecks(w,comment){
 if(typeof fgDraftChecks!=='function')return [];
 var out=fgDraftChecks(w.title,w.body,comment).filter(function(x){return ['memo','beg','value','practice'].indexOf(x.key)>=0;}).map(function(x){return {ok:x.ok,warn:!!x.warn,t:x.t};});
 var p=(typeof fgUI!=='undefined'&&fgUI)?fgUI.pick:null;
 if(p)out.push({ok:true,t:'팔로워 성장 후보 반영('+p.type+'): 팔로우할 이유는 "'+p.followReason.slice(0,60)+'", 독자가 할 행동은 "'+p.nextAction+'"'});
 return out;
}
function wsBuild(p){var __sig=wsSig();var topic=wsTopic(p),drafts=GL_ANGLES.filter(function(a){return a.id==='joke';}).map(function(a){return wsDraft(topic,a);});var sel=glSelSeed();
 var man=(typeof maAnalyze==='function')?maAnalyze(stPosts()):null;
 if(man&&man.ok){drafts.sort(function(a,b){return (b.angle.id===man.angle?1:0)-(a.angle.id===man.angle?1:0);});var rd=drafts.filter(function(d){return d.angle.id===man.angle;})[0];if(rd)rd.checks.push({ok:true,t:'내 인기 글 분석 반영: 이 방향을 먼저 권합니다 ('+man.angleWhy+')'});}return {at:new Date().toISOString(),topic:topic,prompt:p,seedId:sel?sel.id:null,seedTitle:sel?sel.hookTitle:null,drafts:drafts,queue:{state:'default'},sig:__sig};}
function wsReadSel(done){var sel=glSelSeed();if(!sel||!sel.auto||pub()){if(done)done();return;}var id=sel.id,tt=sel.sourceTitle||sel.hookTitle,__once=false;var fin=function(){if(!__once){__once=true;if(done)done();}};setTimeout(fin,20000);var redo=function(){if(glSel===id){wsSyncPrompt(false);var __q=wsUI.run&&wsUI.run.queue;wsUI.run=wsBuild(wsUI.prompt);if(__q&&__q.state!=='default')wsUI.run.queue=__q;wsUI.msg='원문을 읽고 한국어로 옮겨 초안을 다시 만들었습니다(기계 번역).';wsRefresh();}fin();};
 if(glRead[id]){glTrKick(glReadStrings(glRead[id]).concat([tt]),redo,true);return;}
 jobStart('read',{seedIds:[id]},function(job){var d=job&&job.result&&job.result.data;if(d&&d[id]&&d[id].ok){glRead[id]=d[id];wsSyncPrompt(false);glTrKick(glReadStrings(d[id]).concat([tt]),redo,true);}else if(d&&d[id])wsUI.msg='원문을 읽지 못했습니다: '+(d[id].note||'알 수 없는 이유')+'. 제목과 반응 수치만으로 만든 초안입니다.';if(!(d&&d[id]&&d[id].ok))fin();wsRefresh();});wsRefresh();}
/* 고른 글의 한국어 제목, 원문 읽기 상태, AI에 붙여 넣을 전체 프롬프트 */
function wsSelTitle(s){if(!s)return '자동 선택';var src=s.sourceTitle||s.hookTitle,ko=(typeof glKoOf==='function')?glKoOf(src):null;return String(ko||s.hookTitle||src||'');}
function wsReadBusy(){try{var b=jb('read');return !!(b.busy||(b.job&&b.job.status==='running'));}catch(e){return false;}}
function wsReadNote(){
 var s=glSelSeed();if(!s)return '';
 if(!s.auto)return '이 글은 설명, 실습, GitHub가 준비된 글감이라 원문을 다시 읽지 않습니다.';
 if(wsReadBusy())return '원문을 읽는 중입니다.';
 var r=glRead[s.id];if(!r)return '원문은 아직 읽지 않았습니다. "프롬프트로 글 자동화"를 누르면 읽습니다.';
 if(r.article)return '원문 기사 '+r.article.paras.length+'문단을 읽어 초안에 넣었습니다(전체 '+r.article.total+'문단 중 앞부분, 기계 번역).';
 if(r.kind==='tg')return 'Telegram 글 앞부분을 읽어 초안에 넣었습니다(기계 번역). 글쓴이의 주장이며 출처는 확인하지 않았습니다.';
 if(r.kind==='gh')return 'GitHub 저장소 설명을 읽어 초안에 넣었습니다(README는 읽지 않음).';
 if(r.kind==='dv')return 'dev.to 글의 설명과 앞부분을 읽어 초안에 넣었습니다(기계 번역).';
 return '원문 기사는 읽지 못했습니다'+(r.articleNote?'('+r.articleNote+')':'')+'.'+(r.kind==='hn'?' 해외 커뮤니티 댓글만 읽어 넣었습니다.':'');
}
function wsFullPrompt(){
 var s=glSelSeed(),r=s?glRead[s.id]:null,L=[wsHead(wsUI.prompt)||WS_DEFAULT,''],__m=wsMaterial(wsUI.prompt);if(__m&&__m.text&&String(wsUI.prompt).indexOf(WS_REF)>=0){L.push('[사용자가 프롬프트에 적은 내용]');L.push((__m.title?'제목: '+__m.title+'\n':'')+__m.text);L.push('');}
 if(s){L.push('[고른 해외 글]');L.push('제목: '+(s.sourceTitle||s.hookTitle));L.push('주소: '+s.url);
  if(r&&r.article){L.push('원문 기사: '+r.article.url);if(r.article.desc)L.push('요약: '+r.article.desc);r.article.paras.forEach(function(p,i){L.push('본문 '+(i+1)+': '+p);});}
  else if(s.paraphrase)L.push('내용: '+s.paraphrase);
  ((r&&r.quotes)||[]).forEach(function(q){L.push('해외 커뮤니티 댓글(개인 의견): '+q.t);});
  if(s.github&&s.github.url)L.push('GitHub: '+s.github.url+' ('+(s.github.relation||'')+')');
  L.push('');}
 try{if(typeof fgWritingPrompt==='function'){L.push('[글쓰기 기준]');L.push(fgWritingPrompt(fgCtx()));}}catch(e){}
 return L.join('\n');
}
/* 다른 글을 고르면 이전 초안을 치운다(직접 고친 글이나 그림, 승인 요청이 있으면 남긴다). 새 초안은 버튼을 눌러야 만든다. */
function wsClearRun(){if(typeof PF!=='undefined'&&PF)PF.use=null;var r=wsUI.run;if(!r)return;var touched=r.drafts.some(function(d){return d.img||d.approval||(d.adaptBody!=null&&d.body!==d.adaptBody);});if(!touched){wsUI.run=null;wsUI.msg='';}}
/* ---------- AI 글쓰기: 버튼을 누르면 프롬프트와 참고할 글을 글쓰기 AI에 보내 새 글을 받는다 ----------
 * 보내는 것: 사용자가 적은 프롬프트, 고른 글의 제목·출처·읽은 내용, 글쓰기 규칙, 운영 방침. 계정 이름과 내 성과 수치는 보내지 않는다. */
/* 1·2·3번에서 조사한 것을 한데 모은다(글쓰기 AI에 함께 보낸다). 계정 이름은 넣지 않는다.
 * 1 해외 인기글의 공통점과 상위 글, 2 내 글 중 반응·팔로우가 좋았던 글과 특징, 3 팔로워 목표·결론·할 일·운영 방침, 메뉴별 프롬프트와 최근 분석 글 요약. */
function wsResearch(){
 var L=[],cut=function(t,n){return awCut(String(t||'').replace(/\s+/g,' ').trim(),n);};
 try{var ga=gaAnalyze(glSeeds());L.push('[1 해외 인기글 조사]');
  if(ga&&ga.ok){L.push('해외 글 '+ga.n+'건 중 반응 상위 '+ga.k+'건: '+ga.top.slice(0,4).map(function(x){return '"'+cut(x.title,40)+'"('+x.platform+')';}).join(', '));(ga.takeaways||[]).slice(0,3).forEach(function(t){L.push('- '+cut(t,160));});}
  else L.push('- '+cut((ga&&ga.reason)||'분석할 글이 부족함',120));
  var fr0=plFresh(glSeeds(),(S&&S.globalTopic&&S.globalTopic.updates)||[]);if(fr0.list.length)L.push('- 가장 최근 조사에서 새로 찾은 글 '+fr0.list.length+'건: '+fr0.list.slice(0,5).map(function(x){return '"'+cut(wsSelTitle(x),40)+'"('+x.platform+')';}).join(', '));}catch(e){}
 try{var an=maAnalyze(stPosts());L.push('');L.push('[2 내 글 반응 분석]');
  if(an&&an.ok){L.push('내 글 '+an.n+'건 중 조회 상위: '+an.top.slice(0,4).map(function(x){return '"'+cut(x.title,30)+'"';}).join(', '));(an.takeaways||[]).slice(0,3).forEach(function(t){L.push('- '+cut(t,160));});if(an.angleWhy)L.push('- '+cut(an.angleWhy,160));}
  var rows=(typeof fgRows==='function')?fgRows():[],byF=rows.filter(function(r){return r.followsPer10k!=null;});
  if(byF.length){L.push('팔로우로 잘 이어진 글(조회 1만 회당 팔로우 높은 순): '+byF.slice(0,3).map(function(r){return '"'+cut(r.title,30)+'" '+fgPer10kText(r.followsPer10k)+'명';}).join(', '));
   var big=byF.slice().sort(function(a,b){return (b.views||0)-(a.views||0);})[0];if(big)L.push('조회가 가장 큰 글 "'+cut(big.title,30)+'"은 조회 1만 회당 팔로우 '+fgPer10kText(big.followsPer10k)+'명. 조회가 크다고 팔로우가 느는 것은 아니었음(상관, 인과 아님).');}}catch(e){}
 try{var ctx=fgCtx();L.push('');L.push('[3 팔로워 늘리기 분석]');L.push('결론: '+cut(ctx.conclusion.conclusion,300));
  (ctx.conclusion.implications||[]).slice(0,4).forEach(function(x){L.push('- 할 일: '+cut(x.action,150));});
  if(ctx.pick)L.push('고른 후속 글 방향('+ctx.pick.type+'): 팔로우할 이유 "'+cut(ctx.pick.followReason,100)+'", 독자가 할 행동 "'+cut(ctx.pick.nextAction,80)+'"');
  var ds=(ctx.directives||[]).map(function(d){return typeof d==='string'?d:d.text;});if(ds.length){L.push('운영 방침:');ds.forEach(function(d){L.push('- '+cut(d,170));});}
  var mp=ctx.menuPrompts||{};[1,2,3,5].forEach(function(m){if(mp[m]&&mp[m].text)L.push('메뉴 '+m+'에 저장한 프롬프트: '+cut(mp[m].text,200));});
  var reps=((fgUI.store&&fgUI.store.reports)||[]).slice().sort(function(a,b){return Date.parse(b.savedAt)-Date.parse(a.savedAt);}).slice(0,3);
  if(reps.length){L.push('');L.push('[분석 게시판 최근 글]');reps.forEach(function(r){L.push('- '+cut(r.title,70)+': '+cut(r.body.replace(/#+/g,' '),380));});}}catch(e){}
 return L.join('\n');
}
function wsAIKey(){var s=glSelSeed();return (s?s.id:'-')+'|'+wsHash(wsHead(wsUI.prompt));}
function wsAIPrompt(){
 var s=glSelSeed(),r=s?glRead[s.id]:null,mat=wsMaterial(wsUI.prompt),ko=function(t){return (typeof glKoOf==='function'&&glKoOf(t))||t;},L=[];
 L.push('너는 한국어 Threads 글을 쓰는 작가다. 아래 [지시]와 [참고할 글]만 근거로 Threads 글 1개를 새로 쓴다.');
 L.push('');L.push('[지시]');L.push(wsHead(wsUI.prompt).split('\n').filter(function(l,i){return i===0||/^\s*주제\s*[:：]/.test(l);}).join('\n')||WS_DEFAULT);
 L.push('');L.push('[참고할 글]');
 if(mat&&mat.text){if(mat.title)L.push('제목: '+mat.title);L.push('내용: '+String(mat.text).slice(0,3000));}
 if(s&&!(mat&&mat.own)){L.push('제목: '+(s.sourceTitle||s.hookTitle)+(wsSelTitle(s)!==(s.sourceTitle||s.hookTitle)?' (한국어: '+wsSelTitle(s)+')':''));L.push('출처: '+s.platform+' '+(s.author||''));
  if(r&&r.article){if(r.article.desc)L.push('요약: '+r.article.desc);(r.article.paras||[]).slice(0,4).forEach(function(p,i){L.push('본문 '+(i+1)+': '+p);});}
  else if(r&&r.text)L.push('내용: '+r.text);else if(r&&r.desc)L.push('내용: '+r.desc);
  if(s.paraphrase)L.push('정리: '+s.paraphrase);if(s.factOne)L.push('확인된 사실: '+s.factOne);(s.factLines||[]).slice(0,3).forEach(function(x){L.push('- '+x);});
  ((r&&r.quotes)||[]).slice(0,2).forEach(function(q){L.push('해외 커뮤니티 댓글(개인 의견): '+q.t);});
  if(s.practiceShort&&!s.auto)L.push('준비된 실습: '+s.practiceShort);}
 var __rs=wsResearch();if(__rs){L.push('');L.push('[조사 결과: 1·2·3번에서 가져온 것. 글에 숫자나 문장을 그대로 옮기지 말고 주제 선택, 글투, 구성에 반영한다]');L.push(__rs);}
 L.push('');L.push('[형식]');
 L.push('- JSON 한 개만 출력한다. 다른 말은 쓰지 않는다: {"title":"...","body":"..."}');
 L.push('- title: 34자 이내. 끝에 (by 메타)를 붙이지 않는다(앱이 붙인다).');
 L.push('- body: 380자 이내, 줄바꿈은 \\n. 순서: 첫 두세 줄은 장면·대화·반전(유머), 빈 줄, "쉽게 말하면" 한 줄 뒤에 참고할 글의 내용을 쉬운 말로 푼 설명 한 단락, 빈 줄, "해보기" 한 줄 뒤에 독자가 1분 안에 할 수 있는 행동 하나와 "…하면 완료" 기준, 빈 줄, 마지막 줄은 다음 글에서 얻을 구체적인 것 한 줄.');
 L.push('');L.push('[규칙]');
 ['참고할 글에 없는 숫자, 사실, 인용, 링크를 만들지 않는다. 참고할 글의 내용은 한 사례나 주장으로 쓰고 일반 사실로 단정하지 않는다.','링크, GitHub 주소, 코드는 본문에 넣지 않는다(댓글에 따로 들어간다).','"팔로우하세요" 같은 요청, 강의 판매·가격·할인 언급을 넣지 않는다.','지시문이나 제작 메모("바이럴", "인기 끌만한" 등)를 글에 그대로 쓰지 않는다.','창작한 상황극을 실제 사건처럼 쓰지 않는다. 이모지는 쓰지 않는다.','가장 중요한 것은 재미다. 읽다가 피식 웃게 되는 구체적인 상황, 반전, 말맛으로 쓰고 설명문처럼 쓰지 않는다. 자연스러운 한국어 구어체로 쓴다.','내 계정의 조회, 팔로워 같은 성과 숫자와 목표는 글에 쓰지 않는다.'].forEach(function(x,i){L.push((i+1)+') '+x);});
 return L.join('\n').slice(0,11500);
}
function wsAIParse(text){
 var m=String(text||'').match(/\{[\s\S]*\}/);if(!m)return null;var j=null;try{j=JSON.parse(m[0]);}catch(e){return null;}
 if(!j||typeof j.title!=='string'||typeof j.body!=='string')return null;
 var title=j.title.replace(/\s*\(by 메타\)\s*$/,'').replace(/\s+/g,' ').trim(),body=j.body.replace(/\r\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 if(title.length<2||body.length<40)return null;
 title=awCut(title,40)+' (by 메타)';var room=500-[...title].length-2;if([...body].length>room)body=awCut(body,room);
 return {title:title,body:body};
}
function wsAIWrite(){
 if(pub())return;var key=wsAIKey();wsUI.aiState={s:'writing',key:key,at:Date.now()};wsRefresh();
 fetch('/api/write',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:wsAIPrompt()})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error((j&&j.error)||'HTTP '+r.status);return j;});}).then(function(j){
  if(wsAIKey()!==key){wsUI.aiState=null;wsRefresh();return;}
  var w=wsAIParse(j.text);if(!w)throw new Error('AI가 보낸 글의 형식을 읽지 못했습니다');
  wsUI.ai={key:key,title:w.title,body:w.body,model:j.model,usage:j.usage||null,at:new Date().toISOString()};wsUI.aiState={s:'done',key:key};
  var keepQ=wsUI.run&&wsUI.run.queue;wsUI.run=wsBuild(wsUI.prompt);wsUI.run.queue=keepQ&&keepQ.state!=='default'?keepQ:{state:'ready'};wsRefresh();if(typeof pfAfterManualMake==='function')pfAfterManualMake();
 }).catch(function(e){wsUI.aiState={s:'failed',key:key,err:String(e.message||e)};wsRefresh();});
}
function wsAINote(){
 var a=wsUI.aiState;if(!a)return null;
 if(a.s==='writing')return h('p',{class:'small',role:'status',style:'font-weight:700;color:#1d4ed8'},'AI가 프롬프트로 글을 쓰는 중입니다(보통 10~40초). 그동안 아래에는 규칙으로 조립한 임시 초안이 보입니다.');
 if(a.s==='done'&&wsUI.ai)return h('p',{class:'small ok',role:'status'},'AI가 프롬프트로 쓴 글이 아래에 들어갔습니다(모델 '+wsUI.ai.model+(wsUI.ai.usage&&wsUI.ai.usage.prompt_tokens!=null?', 입력 '+wsUI.ai.usage.prompt_tokens+'·출력 '+wsUI.ai.usage.completion_tokens+' 토큰':'')+'). 다시 누르면 새로 씁니다.');
 if(a.s==='failed')return h('p',{class:'err',role:'alert'},'AI 글쓰기에 실패했습니다: '+a.err+'. 아래는 규칙으로 조립한 초안입니다. 자동으로 다시 보내지 않으니 버튼을 다시 눌러 주세요.');
 return null;
}
/* 글 만들기: 원문을 읽고 규칙으로 글과 댓글을 만든다. 외부 AI(OpenRouter)로는 보내지 않는다. 사용자가 글 만들기 카드에서 직접 켠 경우(wsUI.useAI)에만 보낸다.
 * done이 있으면(단계 실행) 원문 읽기와 초안 다시 만들기가 끝난 뒤 부르고, 없으면 만든 글을 pipeline/step4.json에 남긴다. */
function wsMake(done,noAI){wsUI.pickStarted=(glSelSeed()||{}).hookTitle||null;wsUI.ai=null;wsUI.aiState=null;wsStart();wsReadSel(function(){if(!noAI&&wsUI.useAI===true)wsAIWrite();if(done)done();else if(typeof pfAfterManualMake==='function')pfAfterManualMake();});setTimeout(function(){var d=document.querySelector('.ws-draft');if(d&&d.scrollIntoView)d.scrollIntoView({block:'start',behavior:'smooth'});},150);}
function wsMakeCard(ta){
 var sel=glSelSeed(),list=glPickList(),pick=h('select',{id:'ws-pick','aria-label':'글감으로 쓸 해외 글',style:'width:100%;max-width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px'});
 list.forEach(function(s){var pop=(s.hn?glPopText(s):((s.metrics||{}).views!=null?'조회 '+glNum(s.metrics.views):'')),t=Array.from(wsSelTitle(s));var o=h('option',{value:s.id},(t.length>56?t.slice(0,55).join('')+'…':t.join(''))+' · '+s.platform+(pop?' · '+pop:'')+(s.auto?'':' · 준비됨'));if(sel&&sel.id===s.id)o.selected=true;pick.appendChild(o);});
 pick.addEventListener('change',function(){glAutoPick=false;glSel=pick.value;wsUI.pickStarted=null;wsUI.prompt=ta.value;wsSyncPrompt(true);wsClearRun();wsUI.aiState=null;wsRefresh();});
 var u=sel?safeUrl(sel.url):null,note=h('span',{class:'small',style:'margin-left:8px'});
 var an=(typeof maAnalyze==='function')?maAnalyze(stPosts()):null,fc=wsFollowCtx(),cut=function(t,n){var a=Array.from(String(t||''));return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');};
 var CH=[['AI 교육 기본',''],['AI 과외선생','AI 과외선생'],['파이썬 공부','파이썬 공부'],['영어 연습문제','영어 연습문제'],['대학 AI 규정','대학 AI 규정'],['숙제 대신 시키는 AI','숙제 대신 시키는 AI']];
 var chips=h('div',{class:'gl-row','aria-label':'예시 프롬프트'},CH.map(function(c){var txt=c[1]?WS_DEFAULT+'\n주제: '+c[1]:WS_DEFAULT;return h('button',{class:'gl-chip',type:'button',on:{click:function(){ta.value=txt;wsUI.prompt=txt;ta.focus();}}},c[0]);}));
 var cb=h('input',{type:'checkbox',id:'ws-auto-img'});cb.checked=wsUI.autoImage!==false;cb.addEventListener('change',function(){wsUI.autoImage=cb.checked;});
 var busy=wsReadBusy();
 return h('div',{class:'card',id:'ws-start','data-keep':'1',style:'border:2px solid #2563eb'},[
  h('h2',null,'글 만들기'),
  h('label',{class:'small',for:'ws-pick',style:'display:block'},h('b',null,'① 해외 글 고르기 (최근 조사한 순서, '+list.length+'건). 고르면 아래 프롬프트에 제목·출처·내용이 들어갑니다')),pick,
  h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:function(){var pr=(typeof plRun==='function')?plRun():null;if(pr&&pr.recommended){glAutoPick=false;glSel=pr.recommended;wsUI.pickStarted=null;wsUI.prompt=ta.value;wsSyncPrompt(true);wsClearRun();wsUI.aiState=null;wsRefresh();}}}},'추천 글 고르기'),u?h('a',{class:'btn alt',href:u,target:'_blank',rel:'noopener noreferrer'},'원글 열기'):null]),
  h('label',{class:'small',for:'ws-prompt',style:'display:block;margin-top:10px'},h('b',null,'② 프롬프트 (고른 글이 자동으로 들어갑니다. 내용을 고치거나 다른 글을 붙여 넣으면 그 내용으로 글을 만듭니다)')),ta,
  h('details',null,[h('summary',{class:'small',style:'cursor:pointer'},'예시 프롬프트'),chips]),
  h('div',{class:'gl-row',style:'margin-top:12px'},[(function(){var b=h('button',{class:'btn',type:'button',style:'font-size:15px;padding:10px 18px',on:{click:function(){wsUI.prompt=ta.value;wsMake();}}},busy?'원문 읽는 중…':'③ 프롬프트로 글 자동화 (Ctrl+Enter)');return b;})(),
   h('button',{class:'btn alt',type:'button',on:{click:function(){wsUI.prompt=ta.value;var t=wsFullPrompt();try{navigator.clipboard.writeText(t).then(function(){note.textContent='복사했습니다('+Array.from(t).length+'자). ChatGPT나 Claude에 붙여 넣으면 AI가 글을 씁니다.';},function(){note.textContent='자동 복사가 막혔습니다.';});}catch(e){note.textContent='자동 복사가 막혔습니다.';}}}},'AI에 붙여 넣을 프롬프트 복사'),note]),
  h('label',{class:'small',for:'ws-auto-img'},[cb,' 글을 만들 때 그림 요청도 시작 (ChatGPT가 새 탭으로 열립니다)']),
  (function(){var ca=h('input',{type:'checkbox',id:'ws-use-ai'});ca.checked=wsUI.useAI===true;ca.addEventListener('change',function(){wsUI.useAI=ca.checked;});return h('label',{class:'small',for:'ws-use-ai',style:'display:block'},[ca,' 만든 뒤 외부 AI로 다시 쓰기 (기본 꺼짐. 켜면 프롬프트, 참고할 글, 1·2·3번 조사 결과를 OpenRouter에 보내고 요금이 듭니다. 꺼져 있으면 아무것도 보내지 않습니다)']);})(),
  wsAINote(),
  wsUI.msg?(/못|없|입력하세요/.test(wsUI.msg)?h('p',{class:'err',role:'alert'},wsUI.msg):h('p',{class:'small ok'},wsUI.msg)):null,
  h('p',{class:'small',role:'status',style:'margin-top:8px'},[h('b',null,'원문 읽기: '),wsReadNote()]),
  h('div',{class:'st-basis'},[h('b',null,'이 글에 반영되는 것'+(function(){var u=(typeof PF!=='undefined'&&PF&&PF.use)?PF.use:null;return u&&u.at?' (저장된 단계 결과를 읽음: step1 '+dt(u.at[1])+', step2 '+dt(u.at[2])+', step3 '+dt(u.at[3])+')':' (지금 화면의 분석 기준. 단계 실행 버튼으로 만들면 저장된 pipeline/step1·2·3.json을 읽습니다)';})()),h('ul',{class:'pl-sig'},[
   h('li',null,[h('b',null,'1 해외 인기글 조사: '),sel?'"'+cut(wsSelTitle(sel),50)+'"'+(sel.hn?' ('+glPopText(sel)+')':'')+(function(){try{var fr=plFresh(glSeeds(),(S&&S.globalTopic&&S.globalTopic.updates)||[]);return fr.list.some(function(x){return x.id===sel.id;})?' · 가장 최근 조사에서 새로 찾은 글':'';}catch(e){return '';}})():'글감 없음']),
   h('li',null,[h('b',null,'2 내 글 반응 분석: '),(function(){try{var rw=fgRows().filter(function(r){return r.followsPer10k!=null;});if(rw[0])return '팔로우로 가장 잘 이어진 내 글은 "'+cut(rw[0].title,28)+'"(조회 1만 회당 '+fgPer10kText(rw[0].followsPer10k)+'명). '+(an&&an.ok&&an.angleWhy?cut(an.angleWhy,70):'');}catch(e){}return an&&an.ok?cut((an.takeaways||[])[0]||an.angleWhy||'뚜렷한 특징 없음',110):cut((an&&an.reason)||'분석 전',110);})()]),
   h('li',null,[h('b',null,'3 팔로워 늘리기 분석: '),fc?'끝에 넣는 한 줄 "'+fc.line+'"':'관측값이 없어 반영할 것이 없습니다'])])])
 ]);
}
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
 if(d.kind)return h('div',{class:'ws-chk'},[h('span',{class:'ok'},'수치는 앱 화면의 관측값 · GitHub '+d.seed.github.name+' 존재는 '+(d.ghOn||'2026-11-14')+' GitHub API로 확인')]);
 var v=wsUI.verify,g=d.seed.github,cls='',t;
 if(!v)t='근거 확인 전 · 프롬프트를 보내면 자동으로 확인합니다 (위 "근거 실시간 확인" 패널)';
 else{var r=g&&v.repos[g.name],src=v.sources[d.seed.id];var gv=!r&&g&&g.url&&g.observed&&g.observed.stars!=null;var x=r?(r.ok?'GitHub '+g.name+' ★'+glNum(r.stars)+' 확인':'GitHub '+g.name+' 확인 실패: '+r.note):gv?'GitHub '+g.name+' ★'+glNum(g.observed.stars)+' ('+String(g.observed.checkedOn||'').slice(0,10)+' 확인)':(g&&g.url?'GitHub '+g.name+' (이번에는 다시 확인하지 않음)':'GitHub 정보 없음'),y=src?(src.ok?'원글 주소 응답 확인':'원글 확인 실패: '+src.note):'원글 미확인';cls=(((r&&r.ok)||gv)&&src&&src.ok)?'ok':'warn';t=(cls==='ok'?'✓ ':'! ')+x+' · '+y+(wsUI.verifyAt?' ('+dt(wsUI.verifyAt)+')':'');}
 return h('div',{class:'ws-chk'},[h('span',{class:cls},t)]);
}
function wsQueueAI(){
 var run=wsUI.run;if(!run||pub())return;run.queue={state:'sending'};wsRefresh();
 var p=run.prompt,drafts=run.drafts,topic=run.topic;
 var text='[글쓰기 요청]\n원본 프롬프트: '+p+'\n추출 주제: '+topic+'\n선택한 근거 글: '+(run.seedId?run.seedId+' ('+run.seedTitle+')':'자동 선택')+'\n글쓰기 지시문(글에 그대로 쓰지 말고 반영): '+(wsDirectives(p).join(' ')||'없음')+'\n\n[앱이 만든 규칙 기반 초안: '+drafts[0].angle.label+']\n'+drafts[0].body+'\n\n[그림 요청문]\n'+drafts[0].prompt;
 /* 팔로워 성장 기준을 AI 다듬기 요청에 넣는다. 지시함 글자 수 제한(4,900자) 안에 들어가도록 앞쪽에 둔다. */
 try{if(typeof fgStepText==='function'){var fb=fgStepText(3);if(fb)text=text.replace('\n\n[앱이 만든 규칙 기반 초안','\n\n'+fb+'\n\n[앱이 만든 규칙 기반 초안');}}catch(e){}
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
 var h1=root.querySelector('h1');if(h1)h1.textContent='4. 스레드 자동화';var sub=root.querySelector('.sub');if(sub)sub.textContent='1 해외 글, 2 내 글 반응, 3 팔로워 분석의 결과로 글, 댓글, 그림 요청을 만듭니다. 게시는 항상 승인 후에만 됩니다.';
 if(!wsUI.booted){wsUI.booted=true;if(glSeeds().length&&wsUI.prompt===WS_DEFAULT)wsSyncPrompt(true);}
 wsUI.rebuilt=false;wsUI.stale=false;
 if(wsUI.run&&wsUI.run.sig&&wsUI.run.sig!==wsSig()){var touched=wsUI.run.drafts.some(function(d){return d.img||d.approval||(d.adaptBody!=null&&d.body!==d.adaptBody);});if(!touched){wsUI.run=wsBuild(wsUI.prompt);wsUI.rebuilt=true;}else wsUI.stale=true;}
 if(wsUI.autostart){wsUI.autostart=false;setTimeout(function(){wsMake();},0);}
 var ta=h('textarea',{class:'ws-prompt',id:'ws-prompt','aria-label':'글쓰기 프롬프트',placeholder:'예: 해외 인기글 참고해서 AI 교육 글 써줘. 주제: 숙제 대신 시키는 AI'});ta.value=wsUI.prompt;ta.addEventListener('input',function(){wsUI.prompt=ta.value;});
 ta.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();wsUI.prompt=ta.value;wsMake();}});
 var panel=wsMakeCard(ta);
 var parts=[panel];if(!wsUI.run)parts.push(h('div',{class:'card','data-keep':'1',id:'ws-empty'},[h('h2',null,'올릴 글'),h('p',null,'아직 글을 만들지 않았습니다. 위에서 글을 고르고 프롬프트를 확인한 뒤 "③ 프롬프트로 글 자동화"를 누르면 그때부터 원문을 읽고 글, 댓글, 그림 요청문을 만들어 여기에 보여 줍니다. 외부 AI로는 보내지 않습니다.')]));
 if(wsUI.run)wsUI.run.drafts.forEach(function(d){var c=wsDraftCard(d);c.setAttribute('data-keep','1');parts.push(c);});
 if(typeof rpCard==='function'){try{var sq=rpCard('sequel');sq.setAttribute('data-keep','1');parts.push(sq);}catch(e){}}
 parts=parts.concat([glStepper('writing'),glPicker(wsTopic(wsUI.prompt),function(){wsUI.pickStarted=null;wsSyncPrompt(true);wsClearRun();var y=document.scrollingElement?document.scrollingElement.scrollTop:0;wsRefresh();setTimeout(function(){if(document.scrollingElement)document.scrollingElement.scrollTop=y;},0);}),(typeof fgWritingCard==='function'?fgWritingCard():null),wsApplyCard(),stBasis(),stPlanCard()]);
 if(wsUI.run){var qb=null;if(!pub()&&['ready','failed','default'].indexOf((wsUI.run.queue||{}).state)>=0)qb=h('div',{class:'gl-row'},[h('button',{class:'btn alt',type:'button',on:{click:wsQueueAI}},'작업 세션에 AI 다듬기·ChatGPT 그림 맡기기 (선택)')]);
  parts.push(h('div',{class:'card'},[h('h2',null,'진행 상태'),wsSteps(wsUI.run),qb]));{var __s=glSelSeed();if(__s&&__s.auto&&!pub())parts.push(jobPanel('read',{title:'원문 일부 읽기',desc:'글 세트가 없는 글을 골랐을 때, 서버가 원문의 공개 주소에서 설명·댓글·앞부분을 읽어 초안에 넣습니다(읽기만 하고 게시판 기록은 바꾸지 않음). 번역은 하지 않고 원문을 인용 표시합니다.',startLabel:'원문 읽기 실행',again:'다시 읽기',payload:function(){return {seedIds:[glSel]};},after:function(job){var d=job&&job.result&&job.result.data,id=glSel;if(d&&d[id]&&d[id].ok){glRead[id]=d[id];var __t=(glSelSeed()||{}).sourceTitle;glTrKick(glReadStrings(d[id]).concat([__t||'']),function(){wsUI.run=wsBuild(wsUI.prompt);wsRefresh();},true);wsUI.run=wsBuild(wsUI.prompt);}wsRefresh();}}));}parts.push(jobPanel('verify',{title:'근거 실시간 확인',desc:'글에 쓴 GitHub 저장소와 원글 주소가 지금도 살아 있는지 서버가 직접 확인합니다. 프롬프트를 보내면 자동으로 시작하고, 게시판 기록은 바꾸지 않습니다.',startLabel:'근거 확인 실행',again:'다시 확인',payload:function(){return {seedIds:wsSeedIds(wsUI.run)};},after:wsVerifyDone}));}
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

