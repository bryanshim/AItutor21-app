import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {startIsolatedOffice} from './test-isolation.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const checks=[];const ok=n=>checks.push({name:n,status:'passed'});
const basic=pw=>'Basic '+Buffer.from('anyone:'+pw).toString('base64');
function req(base,p,{method='GET',headers={},body=null}={}){return new Promise((resolve,reject)=>{const u=new URL(base);const r=http.request({host:u.hostname,port:u.port,path:p,method,headers},res=>{let t='';res.on('data',c=>t+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text:t}));});r.on('error',reject);if(body)r.write(body);r.end();});}

/* 비밀번호 + 읽기 전용 */
{
 const box=await startIsolatedOffice(here,{OFFICE_PASSWORD:'correct horse battery',OFFICE_READONLY:'1'});
 try{
  let r=await req(box.base,'/api/health');assert.equal(r.status,401);assert(/Basic/.test(r.headers['www-authenticate']||''));ok('without a password every request is refused with 401');
  r=await req(box.base,'/api/health',{headers:{Authorization:basic('wrong')}});assert.equal(r.status,401);ok('a wrong password is refused');
  r=await req(box.base,'/api/health',{headers:{Authorization:basic('correct horse battery')}});assert.equal(r.status,200);ok('the right password is accepted');
  r=await req(box.base,'/api/health',{headers:{Authorization:basic('correct horse battery'),Host:'abc123-18767.asse.devtunnels.ms'}});assert.equal(r.status,200);ok('with a password a tunnel Host name is accepted');
  const host=new URL(box.base).host;
  r=await req(box.base,'/api/jev/ask',{method:'POST',headers:{Authorization:basic('correct horse battery'),Origin:'http://'+host,'Content-Type':'application/json'},body:JSON.stringify({state:'x',questions:{}})});assert.equal(r.status,403);assert(/읽기 전용/.test(r.text));ok('read-only mode refuses POST even with the right password');
  r=await req(box.base,'/api/state',{headers:{Authorization:basic('correct horse battery')}});assert.equal(r.status,200);assert(!r.text.includes('correct horse'));ok('state can be read with the password');
  let last=0;for(let i=0;i<12;i++){last=(await req(box.base,'/api/health',{headers:{Authorization:basic('bad'+i)}})).status;}
  assert.equal(last,429);r=await req(box.base,'/api/health',{headers:{Authorization:basic('correct horse battery')}});assert.equal(r.status,429);ok('too many wrong passwords lock the server for a minute');
 }finally{await box.close();}
}
/* 비밀번호 없음: 기존 동작 */
{
 const box=await startIsolatedOffice(here,{});
 try{
  let r=await req(box.base,'/api/health');assert.equal(r.status,200);ok('without OFFICE_PASSWORD local use needs no password');
  r=await req(box.base,'/api/health',{headers:{Host:'evil.example'}});assert.equal(r.status,403);ok('without OFFICE_PASSWORD a foreign Host is still refused');
 }finally{await box.close();}
}
const report={at:new Date().toISOString(),passed:checks.length,checks};
await fs.writeFile(path.join(here,'auth-test-results.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({passed:report.passed,names:checks.map(c=>c.name)},null,1));
