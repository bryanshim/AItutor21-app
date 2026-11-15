import fs from 'node:fs/promises';import {ensureBoard} from './apply-research.mjs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));const seeds=JSON.parse(await fs.readFile(path.join(root,'global-seeds.json'),'utf8'));
const rec={id:'ap-global-posts',kind:'strategy',title:'해외 인기글 글쓰기 메뉴',sourceSummary:'X·텔레그램(·Threads) 공개 글을 조회수 순으로 확인하고 사실을 따로 대조해 글감으로 정리했다.',analysis:[{label:'확인',text:'각 글의 조회수와 관측 시점을 기록하고, 글감의 핵심 사실은 원자료로 대조했다.',evidenceIds:[]},{label:'한계',text:'조회수는 확산 규모이며 내용이 맞다는 증거가 아니다. 일부 글은 인용 자료 원문을 확인하지 못했다.',evidenceIds:[]}],proposal:'주제를 입력해 방향 3개 중 하나를 고르면 글과 ChatGPT 그림 요청문이 만들어지는 메뉴로 운영한다.',reason:'해외에서 반응이 컸던 글의 구조를 빌리되, 사실 확인 범위를 글에 그대로 남기기 위해서다.',alternatives:['해외 글 번역 게시','조회수 높은 글을 확인 없이 인용'],review:[{who:'근거 구분',finding:'확인됨·단서 있음·원문 미확인을 글감마다 표시',evidenceId:'live-1'}],status:'메뉴 제작·미게시',action:{groupId:'writing',optionId:'empathy',label:'글쓰기 전략 보기'},graphIds:{kg:'topic',cg:'gate'},visibility:'public'};
/* 파일의 글감과 state의 게시판 기록(이력·추가된 글·갱신 기록)을 합친다. 기존 기록은 지우지 않는다. */
function mergeTopic(fileTopic,stateTopic){
 const out=structuredClone(fileTopic),old=new Map(((stateTopic&&stateTopic.seeds)||[]).map(s=>[s.id,s])),ids=new Set(out.seeds.map(s=>s.id));
 for(const s of out.seeds){const o=old.get(s.id);if(!o)continue;for(const k of ['history','addedAt','addedRun','lastCheckedAt','verificationLog'])if(o[k]!==undefined)s[k]=o[k];
  const last=o.history&&o.history[o.history.length-1];if(last&&Date.parse(last.observedAt)>Date.parse((s.metrics||{}).observedAt||0))s.metrics={...s.metrics,...o.metrics};}
 for(const o of old.values())if(!ids.has(o.id))out.seeds.push(o);
 if(stateTopic&&Array.isArray(stateTopic.updates))out.updates=stateTopic.updates;
 if(stateTopic&&Date.parse(stateTopic.observedAt||0)>Date.parse(out.observedAt||0))out.observedAt=stateTopic.observedAt;
 return ensureBoard(out);
}
const stateNow=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));const mergedTopic=mergeTopic(seeds,stateNow.globalTopic);
for(const f of ['state.json','public-approved.json']){const p=path.join(root,f);const d=JSON.parse(await fs.readFile(p,'utf8'));d.globalTopic=mergedTopic;d.analysisProposals=(d.analysisProposals||[]).filter(r=>r.id!==rec.id);d.analysisProposals.splice(1,0,rec);d.updatedAt=new Date().toISOString();const out=f==='state.json'?path.join(root,'state.globaltmp'):p;await fs.writeFile(out,JSON.stringify(d,null,2));}
await fs.writeFile(path.join(root,'global-seeds.json'),JSON.stringify(mergedTopic,null,2));console.log(JSON.stringify({seeds:mergedTopic.seeds.length,updates:mergedTopic.updates.length}));