import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import decisions from './decision-engine.cjs';
let queue=Promise.resolve();
function assertValid(s){
 const errors=[];
 for(const key of ['knowledgeGraph','contextGraph']){const g=s[key];if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)){errors.push(key+': graph missing');continue;}const ids=new Set(g.nodes.map(n=>n.id));if(ids.size!==g.nodes.length)errors.push(key+': duplicate node');for(const e of g.edges)if(!ids.has(e.from)||!ids.has(e.to))errors.push(key+': dangling edge');}
 const ev=new Set([...(s.evidence||[]),...(s.snapshots||[])].map(x=>x.id));
 for(const key of ['tasks','agents']){const arr=s[key]||[];if(new Set(arr.map(x=>x.id)).size!==arr.length)errors.push(key+': duplicate id');}
 for(const task of s.tasks||[])for(const id of task.evidenceIds||[])if(!ev.has(id))errors.push('task references missing evidence');
 if(errors.length)throw Object.assign(new Error('상태 검증 실패: '+errors.join(', ')),{status:422});
}
export async function handleWorkbench(req,res,u,{root,readJson,reply}){
 const action=u.pathname.slice('/api/workbench/'.length);
 if(!['run','undo','reset'].includes(action)){reply(res,404,{ok:false,error:'알 수 없는 작업'});return;}
 if(req.method!=='POST'){reply(res,405,{ok:false,error:'POST만 허용'});return;}
 const payload=await readJson(req,16384);
 if(!payload||!Number.isSafeInteger(payload.expectedRevision)||payload.expectedRevision<0||typeof payload.requestId!=='string'||!payload.requestId||payload.requestId.length>120){reply(res,400,{ok:false,error:'requestId와 expectedRevision이 필요합니다.'});return;}
 const operation=async()=>{
  const lock=path.join(root,'.workbench.lock');let lockHandle;
  try{lockHandle=await fs.open(lock,'wx');await lockHandle.writeFile(JSON.stringify({pid:process.pid,at:new Date().toISOString()}));}catch(e){throw Object.assign(new Error('다른 결정 저장 작업 중입니다. 잠시 뒤 다시 시도하세요.'),{status:423});}
  try{
  const originalText=await fs.readFile(path.join(root,'state.json'),'utf8');const original=JSON.parse(originalText);
  const output=decisions[action](original,payload,{mode:'local'});
  const next=output.state;
  for(const key of ['posts','governance','strategy','account','snapshots','agents'])if(JSON.stringify(next[key])!==JSON.stringify(original[key]))throw Object.assign(new Error('선택 결과가 외부 권한 또는 원본 관측을 바꿀 수 없습니다.'),{status:422});
  assertValid(next);
  if(!output.duplicate){
   next.updatedAt=new Date().toISOString();
   const temp=path.join(root,'.workbench-'+randomUUID()+'.tmp');
   try{await fs.writeFile(temp,JSON.stringify(next,null,2),{flag:'wx'});if(await fs.readFile(path.join(root,'state.json'),'utf8')!==originalText)throw Object.assign(new Error('다른 작업이 상태를 변경했습니다. 최신 상태에서 다시 선택하세요.'),{status:409});await fs.rename(temp,path.join(root,'state.json'));}catch(e){await fs.rm(temp,{force:true}).catch(()=>{});throw e;}
  }
  // State itself contains the decision history. No original meeting or external publishing endpoint is touched.
  reply(res,200,{ok:true,state:next,result:output.result,duplicate:!!output.duplicate});
  }finally{await lockHandle?.close();await fs.rm(lock,{force:true});}
 };
 const task=queue.then(operation);queue=task.catch(()=>{});await task;
}
