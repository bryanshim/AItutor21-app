/* 핵심 5단계의 실행 결과를 단계마다 JSON 파일로 저장하고 다음 단계가 읽게 한다.
 * 파일: pipeline/step1.json ~ step5.json (가장 최근 결과), pipeline/history/stepN-시각.json (이전 결과, 단계마다 최근 20개).
 * 내 글의 성과 수치가 들어가므로 이 폴더는 GitHub, zip, 공유본에 넣지 않는다. 외부로 보내지 않는다. */
import fs from 'node:fs/promises';
import path from 'node:path';
export const PIPE_NAMES={1:'해외 인기글 조사',2:'내 글 반응 분석',3:'팔로워 늘리기 분석',4:'스레드 자동화',5:'유료 강의 판매'};
const err=(status,message)=>Object.assign(new Error(message),{status});
const stamp=iso=>iso.replace(/[-:.TZ]/g,'').slice(0,17);
const fileOf=n=>'step'+n+'.json';
export async function readPipeline(root){
 const dir=path.join(root,'pipeline'),steps={};
 for(const n of [1,2,3,4,5]){try{steps[n]=JSON.parse(await fs.readFile(path.join(dir,fileOf(n)),'utf8'));}catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;steps[n]=null;}}
 return {steps};
}
export async function savePipeline(root,step,data,nowIso=new Date().toISOString()){
 if(![1,2,3,4,5].includes(step))throw err(400,'step은 1~5');
 if(!data||typeof data!=='object'||Array.isArray(data))throw err(400,'data는 객체');
 const rec={...data,step,name:PIPE_NAMES[step],savedAt:nowIso,file:'pipeline/'+fileOf(step)},body=JSON.stringify(rec,null,2);
 if(Buffer.byteLength(body)>400000)throw err(413,'결과가 너무 큼(400KB 초과)');
 const dir=path.join(root,'pipeline'),hist=path.join(dir,'history');await fs.mkdir(hist,{recursive:true});
 const file=path.join(dir,fileOf(step)),tmp=file+'.'+process.pid+'.tmp';await fs.writeFile(tmp,body);
 for(let i=0;;i++){try{await fs.rename(tmp,file);break;}catch(e){if(!['EPERM','EBUSY','EACCES'].includes(e.code)||i>=14){await fs.rm(tmp,{force:true}).catch(()=>{});throw e;}await new Promise(r=>setTimeout(r,120+i*80));}}
 await fs.writeFile(path.join(hist,'step'+step+'-'+stamp(nowIso)+'.json'),body);
 const old=(await fs.readdir(hist)).filter(f=>f.startsWith('step'+step+'-')&&f.endsWith('.json')).sort();
 for(const f of old.slice(0,Math.max(0,old.length-20)))await fs.rm(path.join(hist,f),{force:true});
 return rec;
}
export async function handlePipeline(req,res,u,{root,readJson,reply}){
 if(req.method==='GET'&&u.pathname==='/api/pipeline'){reply(res,200,await readPipeline(root));return;}
 if(req.method==='POST'&&u.pathname==='/api/pipeline/save'){
  const b=await readJson(req,500000);
  try{const saved=await savePipeline(root,Number(b&&b.step),b&&b.data);reply(res,201,{ok:true,saved});}
  catch(e){reply(res,e.status||500,{ok:false,error:e.status?e.message:'단계 결과 저장 실패'});}
  return;
 }
 reply(res,req.method==='POST'?404:405,{ok:false,error:'지원하지 않는 요청'});
}
