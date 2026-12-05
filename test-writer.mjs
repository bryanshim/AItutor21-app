/* 글쓰기 AI 중계 시험. 실제 네트워크와 실제 키를 쓰지 않는다(가짜 fetch, 임시 폴더). */
import assert from 'node:assert';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createWriter} from './writer.mjs';
const checks=[],ok=n=>checks.push(n);
const root=await fs.mkdtemp(path.join(os.tmpdir(),'writer-'));
const P='해외 글을 참고해서 재미있는 스레드 글을 써 줘. 참고할 글: 예시 내용입니다.';
let seen=null;
const good=async(url,opt)=>{seen={url,opt};return new Response(JSON.stringify({model:'test/model',choices:[{message:{content:'{"title":"제목","body":"본문"}'}}],usage:{prompt_tokens:10,completion_tokens:5}}),{status:200});};
{const w=createWriter({root,fetchImpl:good,env:{}});const r=await w.write({prompt:P});assert.equal(r.status,409);assert.equal(seen,null);assert.equal((await w.status()).configured,false);ok('no key: refused without calling upstream');}
{const w=createWriter({root,fetchImpl:good,env:{OPENROUTER_API_KEY:'sk-or-test-key-1234567890'}});const r=await w.write({prompt:P});assert.equal(r.status,200);assert.ok(r.body.text.includes('제목'));assert.equal(r.body.model,'test/model');
 const sent=JSON.parse(seen.opt.body);assert.equal(seen.url,'https://openrouter.ai/api/v1/chat/completions');assert.equal(sent.messages[0].content,P);assert.equal(sent.model,'anthropic/claude-sonnet-5.5');assert.ok(!JSON.stringify(r.body).includes('sk-or-test'));ok('with key: fixed url, prompt forwarded, key never returned');}
{const w=createWriter({root,fetchImpl:good,env:{OPENROUTER_API_KEY:'sk-or-test-key-1234567890',OFFICE_WRITER_MODEL:'anthropic/claude-haiku-5.5'}});await w.write({prompt:P});assert.equal(JSON.parse(seen.opt.body).model,'anthropic/claude-haiku-5.5');
 assert.equal((await w.write({prompt:'짧음'})).status,400);assert.equal((await w.write({prompt:'가'.repeat(12001)})).status,400);ok('model override and prompt length limits');}
{const w=createWriter({root,fetchImpl:async()=>new Response(JSON.stringify({error:{message:'no credit'}}),{status:402}),env:{OPENROUTER_API_KEY:'sk-or-test-key-1234567890'}});const r=await w.write({prompt:P});assert.equal(r.status,402);assert.ok(/잔액/.test(r.body.error));
 const w2=createWriter({root,fetchImpl:async()=>{throw new Error('boom sk-or-test-key-1234567890');},env:{OPENROUTER_API_KEY:'sk-or-test-key-1234567890'}});const r2=await w2.write({prompt:P});assert.equal(r2.status,502);assert.ok(!r2.body.error.includes('sk-or-test'));ok('upstream errors mapped, key masked in error text');}
{const w=createWriter({root,fetchImpl:good,env:{OPENROUTER_API_KEY:'sk-or-test-key-1234567890'}});let last;for(let i=0;i<7;i++)last=await w.write({prompt:P});assert.equal(last.status,429);
 await fs.writeFile(path.join(root,'jev-api-key.txt'),'ts-typesafe-key-000000000000\n');const w3=createWriter({root,fetchImpl:good,env:{}});assert.equal((await w3.status()).configured,false);ok('rate limit 6 per minute; non-OpenRouter saved key is not used');}
await fs.rm(root,{recursive:true,force:true});
console.log(JSON.stringify({passed:checks.length,checks},null,2));
