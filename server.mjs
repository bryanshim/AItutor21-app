import {createJobs} from './jobs.mjs';
import {createTranslator} from './translate.mjs';
import {createJev} from './jev-client.mjs';
import {createWriter} from './writer.mjs';
import http from 'node:http';
import {handleWorkbench} from './workbench-api.mjs';
import {handleFollower} from './follower-api.mjs';
import {handlePipeline} from './pipeline-api.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash,timingSafeEqual} from 'node:crypto';
import {createMeeting,listMeetings,saveMeetingDecisions,createAttachment,listAttachments} from './meetings.mjs';
const root=process.env.OFFICE_DATA_ROOT?path.resolve(process.env.OFFICE_DATA_ROOT):path.dirname(fileURLToPath(import.meta.url));
const jobs=createJobs({root});
const jev=createJev({root,base:process.env.OFFICE_JEV_BASE||undefined,orBase:process.env.OFFICE_JEV_OR_BASE||undefined});
const writer=createWriter({root,base:process.env.OFFICE_WRITER_BASE||undefined});
const translator=createTranslator({root,base:process.env.OFFICE_TRANSLATE_BASE||undefined});
const port=Number(process.env.PORT||18767), host='127.0.0.1';
/* 외부 접속(터널) 보호: OFFICE_PASSWORD가 있으면 모든 요청에 비밀번호(HTTP Basic, 아이디는 아무거나)를 요구하고, 그때만 터널 주소의 Host를 허용한다.
 * OFFICE_READONLY=1이면 읽기(GET)만 허용한다. 서버는 어떤 경우에도 127.0.0.1에만 바인딩하므로 터널 프로그램이 이 PC 안에서 연결해야 한다. */
const PASSWORD=process.env.OFFICE_PASSWORD?String(process.env.OFFICE_PASSWORD):'';
const READONLY=process.env.OFFICE_READONLY==='1';
const pwDigest=PASSWORD?createHash('sha256').update(PASSWORD).digest():null;
let authFails=[];
function authOk(req){const h=String(req.headers.authorization||'');if(!h.startsWith('Basic '))return false;let dec='';try{dec=Buffer.from(h.slice(6),'base64').toString('utf8');}catch{return false;}const i=dec.indexOf(':');const pw=i>=0?dec.slice(i+1):dec;return timingSafeEqual(createHash('sha256').update(pw).digest(),pwDigest);}
const inbox=path.join(root,'inbox'); await fs.mkdir(inbox,{recursive:true}); await fs.mkdir(path.join(root,'generated'),{recursive:true});
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};
function reply(res,status,data,type='application/json; charset=utf-8'){res.writeHead(status,{...headers,'Content-Type':type});res.end(typeof data==='string'?data:JSON.stringify(data));}
async function readJson(req,maxBytes=6*1024*1024){
 if(req.headers.origin!=='http://'+req.headers.host&&!(PASSWORD&&req.headers.origin==='https://'+req.headers.host))throw Object.assign(new Error('동일 출처 앱에서만 등록 가능'),{status:403});
 if(!String(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(new Error('JSON만 허용'),{status:415});
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>maxBytes)throw Object.assign(new Error('입력 크기 초과'),{status:413});chunks.push(c);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(new Error('잘못된 JSON'),{status:400});}
}
async function items(){const names=(await fs.readdir(inbox)).filter(n=>/^[a-z0-9-]+\.json$/.test(n));return (await Promise.all(names.map(async n=>{try{return JSON.parse(await fs.readFile(path.join(inbox,n),'utf8'));}catch{return null;}}))).filter(Boolean).filter(item=>item.scope!=='test-fixture'&&item.status!=='ignored-test').sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,100);}
const server=http.createServer(async(req,res)=>{try{
 const actualPort=server.address()?.port||port;
 const allowedHosts=new Set(['127.0.0.1:'+actualPort,'localhost:'+actualPort]);
 if(!PASSWORD&&!allowedHosts.has(req.headers.host)){reply(res,403,{error:'로컬 호스트만 허용'});return;}
 if(PASSWORD){const now=Date.now();authFails=authFails.filter(x=>now-x<60000);if(authFails.length>=10){res.writeHead(429,{...headers,'Content-Type':'application/json; charset=utf-8','Retry-After':'60'});res.end(JSON.stringify({error:'비밀번호 시도가 너무 많습니다. 1분 뒤에 다시 시도하세요'}));return;}
  if(!authOk(req)){authFails.push(now);await new Promise(r=>setTimeout(r,400));res.writeHead(401,{...headers,'Content-Type':'application/json; charset=utf-8','WWW-Authenticate':'Basic realm="AItutor21", charset="UTF-8"'});res.end(JSON.stringify({error:'비밀번호가 필요합니다'}));return;}}
 if(READONLY&&req.method!=='GET'&&req.method!=='HEAD'){reply(res,403,{error:'읽기 전용 모드입니다(OFFICE_READONLY=1)'});return;}
 const u=new URL(req.url,'http://127.0.0.1:'+port);
 if(u.pathname.startsWith('/api/workbench/')){await handleWorkbench(req,res,u,{root,readJson,reply});return;}
 if(u.pathname==='/api/pipeline'||u.pathname.startsWith('/api/pipeline/')){await handlePipeline(req,res,u,{root,readJson,reply});return;}
 if(u.pathname==='/api/follower'||u.pathname.startsWith('/api/follower/')){await handleFollower(req,res,u,{root,readJson,reply});return;}
 if(req.method==='GET'&&u.pathname==='/api/jev/status'){reply(res,200,await jev.status());return;}
  if(req.method==='POST'&&u.pathname==='/api/jev/key'){const b=await readJson(req,2000);const r=b&&b.clear?await jev.clearKey():await jev.saveKey(b&&b.key);reply(res,r.ok?200:400,r.ok?await jev.status():r);return;}
  if(req.method==='POST'&&u.pathname==='/api/jev/ask'){const b=await readJson(req,20000);const r=await jev.ask(b);reply(res,r.status,r.body);return;}
  if(req.method==='GET'&&u.pathname==='/api/write/status'){reply(res,200,await writer.status());return;}
  if(req.method==='POST'&&u.pathname==='/api/write'){const b=await readJson(req,40000);const r=await writer.write(b);reply(res,r.status,r.body);return;}
  if(req.method==='POST'&&u.pathname==='/api/translate'){const b=await readJson(req,100000);const texts=Array.isArray(b&&b.texts)?b.texts.map(String).slice(0,16):[];reply(res,200,{items:await translator.translate(texts),machine:true});return;}
  if(u.pathname==='/api/jobs'||u.pathname.startsWith('/api/jobs/')){if(await jobs.handle(req,res,u,{readJson,reply}))return;}
 if(req.method==='GET'&&u.pathname==='/api/share.html'){res.setHeader('Content-Disposition','attachment; filename="AItutor21_AI_Education_Studio.html"');reply(res,200,await fs.readFile(path.join(root,'public-share','index.html'),'utf8'),'text/html; charset=utf-8');return;}
 if(req.method==='GET'&&u.pathname==='/api/health'){reply(res,200,{ok:true,mode:process.env.OFFICE_DATA_ROOT?'isolated-test':'local-pilot',port:server.address().port});return;}
 if(req.method==='GET'&&(u.pathname==='/api/state'||u.pathname==='/state.json')){reply(res,200,await fs.readFile(path.join(root,'state.json'),'utf8'));return;}
 if(req.method==='GET'&&u.pathname==='/api/export'){res.setHeader('Content-Disposition','attachment; filename="ai-office-state.json"');reply(res,200,await fs.readFile(path.join(root,'state.json'),'utf8'));return;}
 if(req.method==='GET'&&u.pathname==='/api/posting'){let f=null;try{f=JSON.parse(await fs.readFile(path.join(root,'posting-paused.json'),'utf8'));}catch{}reply(res,200,{paused:!!(f&&f.paused),since:f&&f.since||null,reason:f&&f.reason||null});return;}
  if(req.method==='GET'&&u.pathname==='/api/watcher'){let w=null;try{w=JSON.parse(await fs.readFile(path.join(root,'watcher.json'),'utf8'));}catch{}const at=w?Date.parse(w.lastSeenAt):NaN,age=Number.isFinite(at)?Date.now()-at:null;reply(res,200,{active:age!=null&&age<90000,lastSeenAt:w&&w.lastSeenAt||null,ageMs:age});return;}
  if(req.method==='GET'&&u.pathname==='/api/inbox'){reply(res,200,{items:await items()});return;}
 if(req.method==='GET'&&u.pathname==='/api/attachments'){reply(res,200,{items:await listAttachments(root)});return;}
 if(req.method==='GET'&&u.pathname==='/api/meetings'){reply(res,200,{items:await listMeetings(root)});return;}
 if(req.method==='GET'&&u.pathname==='/api/references'){reply(res,200,await fs.readFile(path.join(root,'references.json'),'utf8'));return;}
 if(req.method==='GET'&&/^\/private-assets\/[a-f0-9-]{36}\.(png|jpg|webp)$/i.test(u.pathname)){const name=u.pathname.slice('/private-assets/'.length);const b=await fs.readFile(path.join(root,'uploads',name));res.writeHead(200,{...headers,'Content-Type':name.endsWith('.webp')?'image/webp':name.endsWith('.jpg')?'image/jpeg':'image/png'});res.end(b);return;}
 if(req.method==='POST'&&u.pathname==='/api/meetings'){const r=await createMeeting(root,await readJson(req));reply(res,r.ok?201:r.status||400,r);return;}
 if(req.method==='POST'&&u.pathname==='/api/attachments'){const r=await createAttachment(root,await readJson(req));reply(res,r.ok?201:r.status||400,r);return;}
 if(req.method==='POST'&&/^\/api\/meetings\/[^/]+\/decisions$/.test(u.pathname)){const id=u.pathname.split('/')[3];const r=await saveMeetingDecisions(root,id,await readJson(req,16384));reply(res,r.ok?200:r.status||400,r);return;}
 if(req.method==='POST'&&u.pathname==='/api/inbox'){
  if(req.headers.origin!=='http://'+req.headers.host){reply(res,403,{error:'동일 출처 앱에서만 지시 등록 가능'});return;}
  if(!String(req.headers['content-type']||'').startsWith('application/json')){reply(res,415,{error:'JSON만 허용'});return;}
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>16384){reply(res,413,{error:'입력 크기 초과'});return;}chunks.push(chunk);}
  let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{reply(res,400,{error:'잘못된 JSON'});return;}
  if(typeof body.text!=='string'||!body.text.trim()||body.text.length>5000){reply(res,400,{error:'전략 지시는 1~5000자'});return;}
  if(body.text.trim().startsWith('[게시 승인]')){let pf=null;try{pf=JSON.parse(await fs.readFile(path.join(root,'posting-paused.json'),'utf8'));}catch{}if(pf&&pf.paused){reply(res,423,{error:'게시 기능이 꺼져 있습니다(사용자 지시). 승인 요청을 받지 않습니다.'});return;}}
  const item={id:randomUUID(),text:body.text.trim(),createdAt:new Date().toISOString(),status:'pending',source:'local-office-ui',note:'검토 대기. 게시·가격 변경은 별도 정책 검토 필요.'};
  await fs.writeFile(path.join(inbox,item.id+'.json'),JSON.stringify(item,null,2),{flag:'wx'});reply(res,201,{ok:true,id:item.id});return;
 }
 if(req.method==='POST'&&u.pathname==='/api/generated-image'){const b=await readJson(req,8*1024*1024);const mimes={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};const ext=mimes[b&&b.mime];if(!ext||typeof b.dataBase64!=='string'){reply(res,400,{ok:false,error:'png/jpeg/webp 이미지만 허용'});return;}const buf=Buffer.from(b.dataBase64,'base64');const okMagic=(ext==='png'&&buf.subarray(0,4).toString('hex')==='89504e47')||(ext==='jpg'&&buf.subarray(0,3).toString('hex')==='ffd8ff')||(ext==='webp'&&buf.subarray(0,4).toString()==='RIFF'&&buf.subarray(8,12).toString()==='WEBP');if(!buf.length||buf.length>5*1024*1024||!okMagic){reply(res,400,{ok:false,error:'이미지가 비었거나 5MB를 넘거나 형식이 맞지 않습니다'});return;}const id=randomUUID()+'.'+ext;await fs.mkdir(path.join(root,'generated'),{recursive:true});await fs.writeFile(path.join(root,'generated',id),buf,{flag:'wx'});reply(res,201,{ok:true,id,bytes:buf.length});return;}
 if(req.method==='GET'&&/^\/generated\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(u.pathname)){const name=u.pathname.slice('/generated/'.length);const b=await fs.readFile(path.join(root,'generated',name));res.writeHead(200,{...headers,'Content-Type':name.endsWith('.webp')?'image/webp':name.endsWith('.jpg')?'image/jpeg':'image/png'});res.end(b);return;}
 if(req.method==='GET'&&(u.pathname==='/'||u.pathname==='/index.html')){reply(res,200,await fs.readFile(path.join(root,'index.html'),'utf8'),'text/html; charset=utf-8');return;}
 if(req.method==='GET'&&/^\/assets\/[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(u.pathname)){const b=await fs.readFile(path.join(root,u.pathname.slice(1)));res.writeHead(200,{...headers,'Content-Type':u.pathname.endsWith('.webp')?'image/webp':u.pathname.endsWith('.jpg')?'image/jpeg':'image/png'});res.end(b);return;}
 reply(res,404,{error:'Not found'});
}catch(e){reply(res,e.status||(e.code==='ENOENT'?404:500),{error:e.status?e.message:e.code==='ENOENT'?'준비 중인 파일입니다.':'로컬 파일 읽기 실패'});}});
server.listen(port,host,()=>console.log('AItutor21 AI교육 스튜디오 http://'+host+':'+server.address().port));
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(()=>process.exit(0)));
