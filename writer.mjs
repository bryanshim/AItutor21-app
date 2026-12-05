/* 글쓰기 AI 호출 중계(4. 스레드 자동화의 "프롬프트로 글 자동화"). 브라우저는 API 키를 보지 못하고, 서버가 고정 주소(OpenRouter 채팅 API)로만 요청한다.
 * 키는 Jev와 같은 곳에서 읽는다: 앱에 저장한 jev-api-key.txt(OpenRouter 키일 때만) 또는 환경변수 OPENROUTER_API_KEY. 키는 어떤 응답에도 되돌려 주지 않는다.
 * 요금은 OpenRouter 계정에 청구된다. 사용자가 버튼을 누를 때만 호출하고, 실패해도 자동으로 다시 보내지 않는다. */
import fs from 'node:fs/promises';
import path from 'node:path';
const BASE='https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL='anthropic/claude-sonnet-5.5';
export function createWriter({root,fetchImpl=fetch,base=BASE,env=process.env}){
 const file=path.join(root,'jev-api-key.txt');let busy=false,stamps=[];
 const model=()=>{const m=String(env.OFFICE_WRITER_MODEL||'').trim();return /^[A-Za-z0-9._\/:~-]{3,80}$/.test(m)?m:DEFAULT_MODEL;};
 async function key(){try{const t=(await fs.readFile(file,'utf8')).trim();if(/^sk-or-/.test(t))return {k:t,src:'앱에 저장한 파일'};}catch{}const e=String(env.OPENROUTER_API_KEY||'').trim();return e?{k:e,src:'환경변수'}:null;}
 async function status(){const k=await key();return {configured:!!k,source:k?k.src:null,model:model(),note:'OpenRouter 계정에 요금이 청구됩니다. 글 1건은 입력 약 2천 토큰, 출력 1천 토큰 이내입니다(실제 사용량은 응답에 표시).'};}
 async function write(b){
  const p=b&&typeof b.prompt==='string'?b.prompt.trim():'';
  if(p.length<20||p.length>12000)return {status:400,body:{error:'프롬프트는 20~12,000자'}};
  const k=await key();if(!k)return {status:409,body:{error:'OpenRouter API 키가 설정되지 않았습니다. "Jev AI" 메뉴에서 OpenRouter 키를 저장하거나 환경변수 OPENROUTER_API_KEY를 설정하세요'}};
  const now=Date.now();stamps=stamps.filter(t=>now-t<60000);if(stamps.length>=6)return {status:429,body:{error:'1분에 6번까지만 보낼 수 있습니다'}};
  if(busy)return {status:409,body:{error:'이전 글쓰기 요청이 아직 처리 중입니다'}};busy=true;stamps.push(now);
  try{
   const r=await fetchImpl(base,{method:'POST',headers:{'Authorization':'Bearer '+k.k,'Content-Type':'application/json'},body:JSON.stringify({model:model(),messages:[{role:'user',content:p}],max_tokens:1000,temperature:0.8}),signal:AbortSignal.timeout(60000)});
   const text=await r.text();let j=null;try{j=JSON.parse(text);}catch{}
   if(!r.ok){const um=j&&typeof j==='object'?String((j.error&&typeof j.error==='object'?j.error.message:j.error)||j.message||'').slice(0,200):'';
    return {status:r.status===401||r.status===403?401:r.status===402?402:502,body:{error:r.status===401||r.status===403?'API 키가 거절되었습니다':r.status===402?'OpenRouter 잔액이 부족합니다':'글쓰기 AI 응답 오류 HTTP '+r.status,upstream:um||null}};}
   const out=j&&j.choices&&j.choices[0]&&j.choices[0].message&&j.choices[0].message.content;
   if(typeof out!=='string'||!out.trim())return {status:502,body:{error:'글쓰기 AI 응답을 해석하지 못했습니다'}};
   return {status:200,body:{text:out.slice(0,6000),model:String(j.model||model()).slice(0,80),usage:j.usage&&typeof j.usage==='object'?{prompt_tokens:j.usage.prompt_tokens??null,completion_tokens:j.usage.completion_tokens??null,cost:j.usage.cost??null}:null}};
  }catch(e){return {status:502,body:{error:'글쓰기 AI에 연결하지 못했습니다: '+String(e.name==='TimeoutError'?'60초 시간 초과':(e.message||e)).replace(k.k,'***').slice(0,120)}};}
  finally{busy=false;}
 }
 return {status,write};
}
