import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
let html=await fs.readFile(path.join(root,'index.html'),'utf8');
if(!html.includes('["decide","보고·결정·결과"]')){
 html=html.replace('tab="office"','tab="decide"').replace('var TABS=[["office"','var TABS=[["decide","보고·결정·결과"],["analysis","분석·제안 기록"],["office"');
 html=html.replace('var NEWTABS=["att","meet","ref"]','var NEWTABS=["att","meet","ref","decide","analysis"]');
 html=html.replace('var fn={att:vAtt','var fn={decide:vDecisionWorkbench,analysis:vAnalysisProposals,att:vAtt');
 html=html.replace('S&&S.snapshots&&S.snapshots.length]);','S&&S.snapshots&&S.snapshots.length,dwbSig(),S&&S.analysisProposals]);');
 html=html.replaceAll('S=j;','S=restoreDecisionWorkbench(j);');
 html=html.replace('외부 공유용 읽기 전용·관측 시점 스냅샷·자동 실행 없음','운영 원본 읽기 전용 · 선택 체험은 내 브라우저 · SNS 자동 게시 없음').replaceAll('외부 공유용 읽기 전용 스냅샷','공유 스냅샷 · 개인 선택 체험');
 html=html.replace('var g=kind==="kg"?S.knowledgeGraph:S.contextGraph;','var g=workbenchGraph(kind==="kg"?S.knowledgeGraph:S.contextGraph,kind);');
 html=html.replace('root.appendChild(h("h1",null,kind==="kg"?"지식그래프":"컨텍스트그래프"));','root.appendChild(h("h1",null,kind==="kg"?"지식그래프":"컨텍스트그래프"));\n  root.appendChild(workbenchGraphControls(kind));');
 html=html.replace('root.appendChild(d);\n  return root;\n}\nfunction wrap','if(sn)d.appendChild(workbenchNodeActions(kind,sn));\n  root.appendChild(d);\n  return root;\n}\nfunction wrap');
 html=html.replace('  g.edges.forEach(function(e){\n    var a=pos[e.from]', '  var focusId=selNode[kind],near={};if(focusId){near[focusId]=1;g.edges.forEach(function(e){if(e.from===focusId)near[e.to]=1;if(e.to===focusId)near[e.from]=1;});}\n  g.edges.forEach(function(e){\n    var hot=!focusId||e.from===focusId||e.to===focusId;\n    var a=pos[e.from]');
 html=html.replace('"stroke-width":2,"stroke-dasharray":weak?', '"stroke-width":hot?3:1,"opacity":hot?1:0.2,"stroke-dasharray":weak?');
 html=html.replace('style:"cursor:pointer",on:{click:function(){selNode[kind]', 'style:"cursor:pointer;opacity:"+(!focusId||near[nd.id]?1:0.3),on:{click:function(){selNode[kind]');
 html=html.replace('function vOffice(){\n  var root=h("div",{"data-v":"office"});','function vOffice(){\n  var root=h("div",{"data-v":"office"});\n  root.appendChild(h("button",{class:"btn",on:{click:function(){tab="decide";forceView=true;viewSig=null;render();window.scrollTo(0,0);}}},"임원보고 받고 선택·결과 만들기"));');
 const bStart=html.indexOf('function boardView(m){'),bEnd=html.indexOf('function vMeet()',bStart);
 if(bStart<0||bEnd<0)throw new Error('Board hook missing');
 html=html.slice(0,bStart)+`function boardView(m){
 var qs=(m.summary||{}).questions||[],b=h("div",{class:"card",style:"background:var(--paper2)"},h("h3",null,"임원보고 → 선택 → 결과"));
 b.appendChild(perfBlock());b.appendChild(draftBlock());
 b.appendChild(h("h3",null,"3. 고르면 무엇이 달라지나"));
 b.appendChild(h("p",{class:"small"},"선택지를 누르면 예상 결과가 있는 실행 화면으로 이동합니다. 실행 후 결과물·작업·두 그래프가 바뀝니다. 공개 체험은 실제 운영 승인과 다릅니다."));
 var mapping={revenue:{group:'route',ids:['institution','public-class','enterprise']},deliverable:{group:'deliverable',ids:['promo','video','office']},approval:{group:'publication',ids:['review','series']}};
 qs.forEach(function(q){var card=h("div",{class:"draft"},h("b",null,q.text)),map=mapping[q.id];
 (q.options||[]).forEach(function(o,i){var option=map&&map.ids[i],spec=option&&OfficeDecisions.catalogue().find(function(g){return g.id===map.group;}).options.find(function(x){return x.id===option;});
 var box=h("div",{class:"opt"},[h("b",null,o+(q.recommended===o?" (추천안·미채택)":""))]);
 if(spec){box.appendChild(h("p",{class:"small"},"선택 후: "+spec.consequence));box.appendChild(h("button",{class:"btn",on:{click:function(){openDecisionWorkbench(map.group,option);}}},"이 선택으로 결과 만들기"));}
 card.appendChild(box);});if(q.reason)card.appendChild(h("p",{class:"small"},"추천 이유: "+q.reason));b.appendChild(card);});return b;
}

`+html.slice(bEnd);
 html=html.replace('관측 시점의 회의 요약과 사람 결정만 보여줍니다.','회의 요약에서 선택하고, 브라우저 체험 결과와 그래프 변화를 확인합니다.').replace('회의 내용을 초벌 분류하고, 보드에서 사람이 선택지를 고르면 선택만 저장합니다. 게시·자동 실행 없음.','회의 분석 후 선택→결과물→업무→그래프를 연결합니다. SNS 게시·결제는 별도 승인입니다.');
}
if(!html.includes('["writing","')){html=html.replace('var TABS=[["decide"','var TABS=[["writing","글쓰기 자동화·성과"],["decide"').replace('tab="decide", selAgent','tab="writing", selAgent').replace('var fn={decide:','var fn={writing:vWriting,decide:').replace('["att","meet","ref","decide","analysis"]','["att","meet","ref","decide","analysis","writing"]').replace('dwbSig(),S&&S.analysisProposals]);','dwbSig(),S&&S.analysisProposals,S&&S.writingStrategies,S&&S.automationCases]);');}
if(!html.includes('["quality","점검·자기평가"]')){html=html.replace('var TABS=[','var TABS=[["quality","점검·자기평가"],').replace('var fn={writing:','var fn={quality:vQuality,writing:');}
html=html.replace('ref:vRef,','ref:vRefPlus,');
html=html.replace('writing:vWriting,','writing:vWritingPlus,');
if(!html.includes('["global","')){html=html.replace('var TABS=[','var TABS=[["global","해외 인기글 글쓰기"],').replace('var fn={','var fn={global:vGlobal,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"global"')?m:'var NEWTABS=['+a+',"global"]');}
/* 3단계 작업: mine 탭 등록과 메뉴 이름. 여러 번 실행해도 같은 결과(멱등). */
if(!html.includes('["mine","')){html=html.replace('var TABS=[','var TABS=[["mine","2. 내 스레드 글 분석"],').replace('var fn={','var fn={mine:vMine,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"mine"')?m:'var NEWTABS=['+a+',"mine"]');}
if(!html.includes('S&&S.mineUpdates&&')){html=html.replace('S&&S.automationCases]);','S&&S.automationCases,S&&S.mineUpdates&&S.mineUpdates.length,S&&S.globalTopic&&S.globalTopic.updates&&S.globalTopic.updates.length,S&&S.globalTopic&&S.globalTopic.candidates&&S.globalTopic.candidates.length]);');}
html=html.replace('["global","해외 인기글 글쓰기"]','["global","1. 해외 인기글 분석"]').replace('["writing","글쓰기 자동화·성과"]','["writing","3. 스레드 글 자동화"]');
/* JEV 교육 데이터: jev-data.json을 화면용 jev-data.js로 만든다 */
await fs.writeFile(path.join(root,'jev-data.js'),'var JEV_DATA='+JSON.stringify(JSON.parse(await fs.readFile(path.join(root,'jev-data.json'),'utf8')))+';\n');
if(!html.includes('["jevsec","')){html=html.replace('var TABS=[','var TABS=[["jevsec","보안 공부"],["jevbiz","사업계획서 공부"],["jevai","AI 공부"],').replace('var fn={','var fn={jevsec:vJevSec,jevbiz:vJevBiz,jevai:vJevAi,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"jevsec"')?m:'var NEWTABS=['+a+',"jevsec","jevbiz","jevai"]');}
/* JEV 보안 사례·온톨로지 데이터 */
await fs.writeFile(path.join(root,'jev-cases-data.js'),'var JEV_CASES='+JSON.stringify(JSON.parse(await fs.readFile(path.join(root,'jev-cases.json'),'utf8')))+';\n');
if(!html.includes('["jevcase","')){html=html.replace('var TABS=[','var TABS=[["jevcase","보안 사례"],["jevonto","온톨로지 그래프"],').replace('var fn={','var fn={jevcase:vJevCase,jevonto:vJevOnto,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"jevcase"')?m:'var NEWTABS=['+a+',"jevcase","jevonto"]');}
if(!html.includes('["jevpack","')){html=html.replace('var TABS=[','var TABS=[["jevpack","공모전 자료팩"],["jevtodo","오늘 지시 목록"],').replace('var fn={','var fn={jevpack:vJevPack,jevtodo:vJevToday,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"jevpack"')?m:'var NEWTABS=['+a+',"jevpack","jevtodo"]');}
if(!html.includes('["arch","')){html=html.replace('var TABS=[','var TABS=[["arch","시스템 구조"],').replace('var fn={','var fn={arch:vArch,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"arch"')?m:'var NEWTABS=['+a+',"arch"]');}
if(!html.includes('["sns","')){html=html.replace('var TABS=[','var TABS=[["sns","분석 결과 한눈에"],').replace('var fn={','var fn={sns:vSnsHub,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"sns"')?m:'var NEWTABS=['+a+',"sns"]');}
if(!html.includes('["jevhub","')){html=html.replace('var TABS=[','var TABS=[["jevhub","Jev AI"],').replace('var fn={','var fn={jevhub:vJevHub,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"jevhub"')?m:'var NEWTABS=['+a+',"jevhub"]');}
if(!html.includes('["lkd","')){html=html.replace('var TABS=[','var TABS=[["lkd","링크드인 성과 분석"],').replace('var fn={','var fn={lkd:vLkd,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"lkd"')?m:'var NEWTABS=['+a+',"lkd"]');}
/* 팔로워 성장: 3단계 흐름 안의 화면(2단계 결과를 팔로워 관점으로 읽는다) */
if(!html.includes('["follow","')){html=html.replace('var TABS=[','var TABS=[["follow","팔로워 성장"],').replace('var fn={','var fn={follow:vFollower,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"follow"')?m:'var NEWTABS=['+a+',"follow"]');}
/* 5. 유료 강의 판매 */
if(!html.includes('["sales","')){html=html.replace('var TABS=[','var TABS=[["sales","5. 유료 강의 판매"],').replace('var fn={','var fn={sales:vSales,');html=html.replace(/var NEWTABS=\[([^\]]*)\]/,(m,a)=>a.includes('"sales"')?m:'var NEWTABS=['+a+',"sales"]');}
/* 핵심 5단계 메뉴 이름(2026-11-16 정리). 여러 번 실행해도 같은 결과. */
html=html.replace('["global","1. 해외 인기글 분석"]','["global","1. 해외 인기글 조사"]').replace('["mine","2. 내 스레드 글 분석"]','["mine","2. 내 글 반응 분석"]').replace('["writing","3. 스레드 글 자동화"]','["writing","3. 스레드 자동화"]').replace('["follow","팔로워 성장"]','["follow","4. 팔로워 늘리기 분석"]');
/* 순서 변경(2026-11-16): 3 팔로워 늘리기 분석, 4 스레드 자동화. 1·2·3의 결과가 4로 모인다. */
html=html.replace('["writing","3. 스레드 자동화"]','["writing","4. 스레드 자동화"]').replace('["follow","4. 팔로워 늘리기 분석"]','["follow","3. 팔로워 늘리기 분석"]');
html=html.replace('["jevtodo","오늘 지시 목록"]','["jevtodo","지시 목록·자기평가"]');
/* 핵심 화면은 결론 카드만 남기고 나머지를 첨부로 접는다. */
if(!html.includes('pgCollapse(_pv,tab)')){html=html.replace('view.appendChild(_pv);','try{if(typeof pgCollapse==="function")pgCollapse(_pv,tab);}catch(e){}view.appendChild(_pv);');}
if(!html.includes('pgVerdictCard(tab)')){html=html.replace('view.appendChild(fn());',"var _pv=fn();try{if(typeof pgVerdictCard==='function'){var _vc=pgVerdictCard(tab);if(_vc)_pv.insertBefore(_vc,_pv.children[1]||null);}}catch(e){}view.appendChild(_pv);try{pgFixScroll(view);}catch(e){}");}
if(!html.includes('data-pg-draft')){html=html.replace('h("textarea",{readonly:"readonly","aria-label":"초안 본문",style:"min-height:90px"});ta.value=body;','h("textarea",{readonly:"readonly","aria-label":"초안 본문","data-pg-draft":"1",style:"min-height:90px"});ta.value=body;ta.rows=Math.min(26,Math.max(6,String(body).split("\\n").length+1));').replace('출처·분석 메타데이터는 포함되지 않습니다.")]));','출처·분석 메타데이터는 포함되지 않습니다.")].concat(typeof pgDraftExtra==="function"?pgDraftExtra(d):[])));');}
const files=['decision-engine.cjs','decision-ui.js','analysis-ui.js','writing-ui.js','quality-ui.js','reference-ui.js','global-ui.js','writing-start.js','steps-ui.js','mine-analysis.js','mine-cause-ui.js','plan-core.js','adapt-write.js','plan-ui.js','result-posts.js','jev-data.js','jev-core.js','jev-ui.js','jev-cases-data.js','jev-cases-core.js','jev-cases-ui.js','jev-pack-data.js','jev-extra-ui.js','translate-ui.js','arch-ui.js','lkd-ui.js','jev-live-ui.js','jev-hub-ui.js','sns-hub-ui.js','follower-core.js','follower-ui.js','sales-ui.js','verdict-ui.js','pipeline-ui.js'];
let code=(await Promise.all(files.map(f=>fs.readFile(path.join(root,f),'utf8')))).join('\n');
try{
 const css=await fs.readFile(path.join(root,'design-shell.css'),'utf8'),office=await fs.readFile(path.join(root,'office-v2.js'),'utf8');
 html=html.replace(/<style>[\s\S]*?<\/style>/,'<style>\n'+css+'\n</style>');
 code+='\n'+office;
 html=html.replace(/var S=null, tab="[^"]+"/,'var S=null, tab="office"');
 const navMatch=html.match(/var TABS=(\[\[.*?\]\]);/);if(navMatch){const navItems=JSON.parse(navMatch[1]);html=html.replace(navMatch[0],'var TABS='+JSON.stringify([["office","오피스"],...navItems.filter(x=>x[0]!=="office")])+';');}
}catch(e){if(e.code!=='ENOENT')throw e;}
if(code.includes('</script>'))throw new Error('Unsafe closing script in module');
const begin='/* OFFICE INTERACTIONS BEGIN */',end='/* OFFICE INTERACTIONS END */';
const block=begin+'\n'+code+'\n'+end;
const a=html.indexOf(begin),z=html.indexOf(end);
if(a>=0&&z>a)html=html.slice(0,a)+block+html.slice(z+end.length);else{const p=html.lastIndexOf('\nload();');if(p<0)throw new Error('Bootstrap missing');html=html.slice(0,p)+'\n'+block+'\n'+html.slice(p);}
await fs.writeFile(path.join(root,'index.html'),html);
console.log(JSON.stringify({tabs:['decide','analysis'],modules:files,bytes:Buffer.byteLength(html)}));
