/* 앞서 작성한 글·보고를 원문→분석→제안→검토→실행 결과로 탐색한다. */
var proposalUI={filter:'all',selected:'ap-shop',showRevision:false};
(function(){var st=document.createElement('style');st.id='ap-style';st.textContent='.ap-layout{display:grid;grid-template-columns:minmax(220px,.75fr) minmax(0,1.8fr);gap:16px;align-items:start}.ap-list{display:grid;gap:8px}.ap-item{text-align:left;width:100%;padding:12px;background:var(--paper2);color:var(--ink);border:2px solid var(--ink);border-radius:9px;cursor:pointer;font:inherit}.ap-item.active{background:var(--teal2);border-width:3px}.ap-item small{display:block;margin-top:6px}.ap-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.ap-pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#fff;padding:12px;border-radius:8px;border:1px solid var(--ink)}.ap-step{padding:12px 0;border-bottom:1px solid var(--line)}.ap-step h3{margin:0 0 8px}.ap-kind{font-size:12px;font-weight:bold;margin-right:8px}.ap-layout>*{min-width:0}@media(max-width:800px){.ap-layout{grid-template-columns:1fr}.ap-list{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}}';document.head.appendChild(st);})();
function apRefresh(){forceView=true;viewSig=null;render();}
function apGraph(record,kind){if(typeof dwbUI!=='undefined')dwbUI.focus[kind]=false;selNode[kind]=(record.graphIds||{})[kind]||null;tab=kind;apRefresh();window.scrollTo(0,0);}
function apOpen(record,option){openDecisionWorkbench(option?'publication':record.action.groupId,option||record.action.optionId,record.draftId||'');}
function vAnalysisProposals(){
 var root=h('div',{'data-v':'analysis'}),all=(S.analysisProposals||[]).filter(function(r){return !pub()||r.visibility!=='local';});
 root.appendChild(h('h1',null,'분석·제안 기록'));
 root.appendChild(h('p',{class:'sub'},'앞서 작성한 글과 보고를 “무엇을 분석했고, 왜 제안했으며, 무엇을 바꿨는가”로 정리했습니다. 제안·실제 반영·게시를 구분합니다.'));
 var filters=[['all','전체'],['draft','글 초안'],['strategy','성과·전략'],['operations','운영 개선']],fb=h('div',{class:'ap-actions'});
 filters.forEach(function(f){fb.appendChild(h('button',{class:'btn'+(proposalUI.filter===f[0]?'':' alt'),'aria-pressed':proposalUI.filter===f[0]?'true':'false',on:{click:function(){proposalUI.filter=f[0];proposalUI.showRevision=false;apRefresh();}}},f[1]));});root.appendChild(fb);
 var items=all.filter(function(r){return proposalUI.filter==='all'||r.kind===proposalUI.filter||(proposalUI.filter==='strategy'&&r.kind==='performance');});
 if(!items.length){root.appendChild(h('p',null,'이 분류의 기록이 없습니다.'));return root;}
 var picked=items.find(function(r){return r.id===proposalUI.selected;})||items[0];proposalUI.selected=picked.id;
 root.appendChild(h('p',{class:'small'},'이 분류 '+items.length+'건 · 원본 회의·개인정보·실제 업로드 원본은 공개하지 않음'));
 var layout=h('div',{class:'ap-layout'}),list=h('div',{class:'ap-list','aria-label':'분석·제안 목록'});
 items.forEach(function(r){list.appendChild(h('button',{class:'ap-item'+(r.id===picked.id?' active':''),'aria-pressed':r.id===picked.id?'true':'false',on:{click:function(){proposalUI.selected=r.id;proposalUI.showRevision=false;apRefresh();}}},[h('b',null,r.title),h('small',null,r.status)]));});layout.appendChild(list);
 var detail=h('section',{class:'card','aria-label':'선택한 분석·제안 상세'}),r=picked,draft=(S.drafts||[]).find(function(d){return d.id===r.draftId;});
 detail.appendChild(h('h2',null,r.title));detail.appendChild(h('div',{class:'pill'},r.status));
 var source=h('div',{class:'ap-step'},[h('h3',null,'1. 무엇을 보고 썼나'),h('p',null,r.sourceSummary)]);
 if(r.originalBody)source.appendChild(h('details',null,[h('summary',null,'초기 초안 보기 (검토 전·미게시)'),h('pre',{class:'ap-pre'},r.originalBody)]));
 if(draft)source.appendChild(h('details',{open:''},[h('summary',null,'현재 보관된 글 원문 (미게시)'),h('pre',{class:'ap-pre'},draft.body)]));if(draft&&draft.comment)source.appendChild(h('details',null,[h('summary',null,'실습·참고 댓글 제안'),h('pre',{class:'ap-pre'},draft.comment)]));detail.appendChild(source);
 var analysis=h('div',{class:'ap-step'},h('h3',null,'2. 이렇게 분석했다'));
 (r.analysis||[]).forEach(function(a){analysis.appendChild(h('p',null,[h('span',{class:'ap-kind'},a.label),a.text]));var es=(a.evidenceIds||[]).map(evById).filter(Boolean);es.forEach(function(e){analysis.appendChild(h('details',null,[h('summary',null,'근거 요약 · '+e.id),h('p',{class:'small'},e.claim+' · '+e.source+(e.observedAt?' · '+dt(e.observedAt):''))]));});});detail.appendChild(analysis);
 var proposal=h('div',{class:'ap-step'},[h('h3',null,'3. 그래서 이렇게 제안했다'),h('p',null,r.proposal),h('p',{class:'small'},'제안 이유: '+r.reason)]);
 if((r.alternatives||[]).length)proposal.appendChild(h('p',{class:'small'},'비교한 다른 방향: '+r.alternatives.join(' / ')));detail.appendChild(proposal);
 var review=h('div',{class:'ap-step'},h('h3',null,'4. 검토하고 바꾼 내용'));
 (r.review||[]).forEach(function(v){review.appendChild(h('p',null,[h('b',null,v.who+': '),v.finding]));});
 if(r.revisionBody){review.appendChild(h('button',{class:'btn alt','aria-expanded':proposalUI.showRevision?'true':'false',on:{click:function(){proposalUI.showRevision=!proposalUI.showRevision;apRefresh();}}},proposalUI.showRevision?'짧은 수정안 접기':'제안한 짧은 수정안 보기'));if(proposalUI.showRevision){review.appendChild(h('p',{class:'small'},r.revisionStatus||'사전 작성 수정안 · 미게시'));review.appendChild(h('pre',{class:'ap-pre'},r.revisionBody));}}
 detail.appendChild(review);
 var action=h('div',{class:'ap-step'},[h('h3',null,'5. 고르고 결과를 확인한다'),h('p',{class:'small'},'아래 버튼은 선택 화면을 엽니다. 거기서 실행하면 실제 결과물·다음 작업·그래프가 바뀝니다. 공개 체험은 내 브라우저에만 저장되며 실제 운영 승인이나 SNS 게시가 아닙니다.')]);
 var ar=h('div',{class:'ap-actions'});if(r.action)ar.appendChild(h('button',{class:'btn',on:{click:function(){apOpen(r);}}},r.action.label||'이 제안으로 결과 만들기'));
 if(r.draftId&&r.revisionBody)ar.appendChild(h('button',{class:'btn alt',on:{click:function(){apOpen(r,'revise');}}},'이 글의 수정안으로 실행'));
 ar.appendChild(h('button',{class:'btn alt',on:{click:function(){apGraph(r,'kg');}}},'관련 지식그래프'));ar.appendChild(h('button',{class:'btn alt',on:{click:function(){apGraph(r,'cg');}}},'관련 컨텍스트그래프'));action.appendChild(ar);
 var runs=((S.workbench||{}).runs||[]).filter(function(x){return r.draftId?x.sourceDraftId===r.draftId:(r.action&&x.groupId===r.action.groupId&&x.optionId===r.action.optionId);});
 if(runs.length){action.appendChild(h('p',null,'관련 선택 실행 기록 '+runs.length+'건 (제안 채택·실제 게시와는 별개)'));runs.slice(-3).forEach(function(x){action.appendChild(h('p',{class:'small'},(x.title||x.optionId||'선택')+' · '+(x.status||'결과 저장')));});}else action.appendChild(h('p',{class:'small'},'이 제안에 해당하는 선택 실행 기록은 아직 없습니다.'));
 detail.appendChild(action);layout.appendChild(detail);root.appendChild(layout);return root;
}

function downloadOfficeHTML(){
 if(!pub()){var a=document.createElement('a');a.href='/api/share.html';a.download='AItutor21_AI교육_스튜디오.html';a.click();return;}
 var doc=document.documentElement.cloneNode(true);['nav','view','meta'].forEach(function(id){var n=doc.querySelector('#'+id);if(n){n.textContent='';if(id==='nav')n.removeAttribute('data-v2');}});
 ['download-office-html','dwb-style','ap-style','writing-style','gl-style','ws-style','office-redesign-style','v2-top'].forEach(function(id){var n=doc.querySelector('#'+id);if(n)n.remove();});
 var blob=new Blob(['<!doctype html>\n'+doc.outerHTML],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='AItutor21_AI교육_스튜디오.html';a.click();setTimeout(function(){URL.revokeObjectURL(url);},2000);
}
if(nav&&nav.parentElement&&!document.getElementById('download-office-html'))nav.parentElement.appendChild(h('button',{id:'download-office-html',class:'btn alt',style:'margin:12px 0;width:100%',on:{click:downloadOfficeHTML}},'HTML 내려받기'));
