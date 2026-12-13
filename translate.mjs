/* 외국어 글을 한국어로 옮기는 기계 번역. 앱이 직접 AI를 부를 수 없어 공개 번역 주소를 쓴다.
 * 입력은 글 문자열뿐이고 주소는 고정이다(사용자 입력이 주소가 되지 않음). 결과는 파일에 캐시한다. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const BASE='https://translate.googleapis.com/translate_a/single';
const hash=t=>createHash('sha1').update(t).digest('hex').slice(0,20);
export function createTranslator({root,fetchImpl=fetch,base=BASE}){
 const file=path.join(root,'translate-cache.json');let cache=null;
 async function load(){if(cache)return cache;try{cache=JSON.parse(await fs.readFile(file,'utf8'));}catch{cache={};}return cache;}
 async function save(){try{await fs.writeFile(file+'.tmp',JSON.stringify(cache));await fs.rename(file+'.tmp',file);}catch{}}
 async function one(text){
  const url=base+'?client=gtx&sl=auto&tl=ko&dt=t&q='+encodeURIComponent(text);
  const r=await fetchImpl(url,{headers:{'user-agent':'Mozilla/5.0 (compatible; AItutor21-office/1.0)'},signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error('번역 응답 '+r.status);
  const j=await r.json();const segs=Array.isArray(j&&j[0])?j[0].map(s=>s&&s[0]).filter(Boolean).join(''):'';
  if(!segs)throw new Error('번역 결과 없음');
  return {ko:segs.trim(),lang:typeof j[2]==='string'?j[2]:null};
 }
 async function translate(texts){
  const c=await load(),out=[];let dirty=false;
  for(const raw of texts.slice(0,16)){const t=String(raw||'').trim().slice(0,600);if(!t){out.push({src:raw,ko:'',lang:null,ok:false});continue;}
   const k=hash(t);if(c[k]){out.push({src:t,ko:c[k].ko,lang:c[k].lang,ok:true,cached:true});continue;}
   try{const r=await one(t);c[k]={ko:r.ko,lang:r.lang,at:new Date().toISOString()};dirty=true;out.push({src:t,ko:r.ko,lang:r.lang,ok:true});}
   catch(e){out.push({src:t,ko:'',lang:null,ok:false,error:String(e.message).slice(0,80)});}}
  if(dirty)await save();return out;
 }
 return {translate};
}
