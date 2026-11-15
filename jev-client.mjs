/* Jev(TypeSafe System One) 호출 중계. 브라우저는 API 키를 보지 못하고, 서버가 고정 주소로만 요청한다.
 * 키 출처: 환경변수 TYPESAFE_API_KEY 또는 앱 폴더의 jev-api-key.txt(이 PC에만 저장, GitHub에서 제외). 키는 어떤 응답에도 되돌려 주지 않는다. */
import fs from 'node:fs/promises';
import path from 'node:path';
const BASE='https://api.typesafe.ai/v1/systemone';
const OR_BASE='https://openrouter.ai/api/v1/systemone';/* OpenRouter 문서: POST /api/v1/systemone, 키는 OpenRouter 키 하나면 되고 요금은 OpenRouter 계정에 청구 */
const ID=/^[a-z][a-z0-9_]{0,39}$/;
const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
export function validateRequest(b){
 const e=[];if(!b||typeof b!=='object')return ['요청이 객체가 아님'];
 if(!str(b.state,6000))e.push('state는 1~6000자 문자열');
 const q=b.questions;if(!q||typeof q!=='object'||Array.isArray(q))return e.concat('questions가 객체가 아님');
 const ids=Object.keys(q);if(!ids.length||ids.length>8)e.push('질문은 1~8개');
 for(const id of ids){const x=q[id];if(!ID.test(id)){e.push('질문 id 형식 오류: '+id.slice(0,20));continue;}
  if(!x||typeof x!=='object'){e.push(id+': 객체가 아님');continue;}
  if(!str(x.instructions,400))e.push(id+': instructions 1~400자');
  if(x.type==='noul'){if(x.criteria!=null)e.push(id+': noul에는 criteria가 없음');}
  else if(x.type==='score'){if(!Array.isArray(x.criteria)||x.criteria.length<2||x.criteria.length>8||x.criteria.some(c=>!str(c,200)))e.push(id+': score criteria는 2~8줄');}
  else if(x.type==='choice'){const k=x.criteria&&typeof x.criteria==='object'&&!Array.isArray(x.criteria)?Object.keys(x.criteria):[];if(k.length<2||k.length>8||k.some(n=>!/^[A-Za-z0-9_]{1,30}$/.test(n)||!str(x.criteria[n],200)))e.push(id+': choice criteria는 이름: 설명 2~8개');}
  else e.push(id+': type은 choice, score, noul 중 하나');}
 return e;
}
export function createJev({root,fetchImpl=fetch,base=BASE,orBase=OR_BASE,env=process.env}){
 const file=path.join(root,'jev-api-key.txt');let busy=false,stamps=[];
 const kind=k=>/^sk-or-/.test(k)?'openrouter':'typesafe';
 async function key(){try{const t=(await fs.readFile(file,'utf8')).trim();if(t)return {k:t,src:'앱에 저장한 파일',kind:kind(t)};}catch{}if(env.TYPESAFE_API_KEY&&String(env.TYPESAFE_API_KEY).trim()){const k=String(env.TYPESAFE_API_KEY).trim();return {k,src:'환경변수',kind:kind(k)};}if(env.OPENROUTER_API_KEY&&String(env.OPENROUTER_API_KEY).trim()){const k=String(env.OPENROUTER_API_KEY).trim();return {k,src:'환경변수',kind:'openrouter'};}return null;}
 async function status(){const k=await key();const or=k&&k.kind==='openrouter';return {configured:!!k,source:k?k.src:null,provider:k?k.kind:null,model:or?'~typesafe/jev-latest':'jev-latest',priceNote:'입력 100만 토큰당 0.042달러, 출력 무료(공식 문서 기준, 변동 가능)'+(or?'. OpenRouter 계정에 청구되고 수수료 유무는 확인하지 못했습니다':'')};}
 async function saveKey(v){const k=String(v||'').trim();if(!/^[A-Za-z0-9_.\-]{16,200}$/.test(k))return {ok:false,error:'키 형식이 맞지 않습니다(영문·숫자·_.- 16~200자)'};await fs.writeFile(file+'.tmp',k+'\n',{mode:0o600});await fs.rename(file+'.tmp',file);return {ok:true};}
 async function clearKey(){try{await fs.rm(file,{force:true});}catch{}return {ok:true};}
 async function ask(b){
  const errs=validateRequest(b);if(errs.length)return {status:400,body:{error:'요청 검사 실패',details:errs.slice(0,6)}};
  const k=await key();if(!k)return {status:409,body:{error:'Jev API 키가 설정되지 않았습니다'}};
  const now=Date.now();stamps=stamps.filter(t=>now-t<60000);if(stamps.length>=10)return {status:429,body:{error:'1분에 10번까지만 보낼 수 있습니다'}};
  if(busy)return {status:409,body:{error:'이전 요청이 아직 처리 중입니다'}};busy=true;stamps.push(now);
  try{
   const or=k.kind==='openrouter';const r=await fetchImpl(or?orBase:base,{method:'POST',headers:{'Authorization':'Bearer '+k.k,'Content-Type':'application/json'},body:JSON.stringify({state:b.state,model:or?'~typesafe/jev-latest':'jev-latest',questions:b.questions}),signal:AbortSignal.timeout(30000)});
   const text=await r.text();let j=null;try{j=JSON.parse(text);}catch{}
   if(!r.ok)return {status:r.status===401||r.status===403?401:502,body:{error:r.status===401||r.status===403?'API 키가 거절되었습니다(만료되었거나 잘못된 키일 수 있습니다. 키를 새로 만들어 주세요)':'Jev 응답 오류 HTTP '+r.status,upstream:j&&typeof j==='object'?{message:String((j.error&&typeof j.error==='object'?j.error.message:j.error)||j.message||'').slice(0,200)}:null}};
   if(!j||typeof j!=='object'||!j.answers)return {status:502,body:{error:'Jev 응답을 해석하지 못했습니다'}};
   return {status:200,body:{model:j.model||null,answers:j.answers,usage:j.usage||null}};
  }catch(e){return {status:502,body:{error:'Jev에 연결하지 못했습니다: '+String(e.message||e).replace(k.k,'***').slice(0,120)}};}
  finally{busy=false;}
 }
 return {status,saveKey,clearKey,ask};
}
