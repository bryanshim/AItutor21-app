/* 2단계 "내 스레드 글 분석" 갱신 결과를 반영하는 도구.
 * 사용: node apply-mine.mjs <mine.json> [--root <폴더>] [--inbox <지시함 항목 ID 앞부분>]
 * 규칙: 내 글과 관측 기록은 지우지 않는다. 새 글은 추가만, 수치는 metrics 배열에 쌓기만 한다.
 * 계정 30일 스냅샷은 새 항목으로 추가만 한다. 검증을 통과해야만 state.json을 원자 교체한다. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const here=path.dirname(fileURLToPath(import.meta.url));
const isStr=(v,min=1,max=2000)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
const isNum=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&Math.floor(v)===v;
const isIso=v=>typeof v==='string'&&!Number.isNaN(Date.parse(v));
const FIELDS=['views','likes','replies','reposts','quotes','shares','profileVisits','viewers','follows'];
const ACCOUNT_KEYS=['views','viewers','netFollowers','reactions','profileClicks'];

export function validatePost(p){
 const e=[];if(!p||typeof p!=='object')return ['글이 객체가 아님'];
 if(!/^[A-Za-z0-9_-]{6,24}$/.test(String(p.id||'')))e.push('id는 Threads 글 ID 형식(영문·숫자·_-, 6~24자)');
 if(!isStr(p.title,1,200))e.push('title 1~200자');
 if(p.publishedAt!=null&&!isIso(p.publishedAt))e.push('publishedAt은 ISO 시각 또는 생략');
 for(const k of ['permalink','insightUrl'])if(p[k]!=null&&!/^https:\/\/(www\.)?threads\.(com|net)\//.test(String(p[k])))e.push(k+'는 threads 주소(https)');
 return e;
}
function readMetric(x){const vals={};for(const k of FIELDS){if(x[k]==null)continue;if(!isNum(x[k]))return null;vals[k]=x[k];}return Object.keys(vals).length?vals:null;}

/* 순수 함수 */
export function applyMine(state,res,nowIso){
 const st=structuredClone(state);if(!Array.isArray(st.posts))throw new Error('posts 없음');
 const now=isIso(res.checkedAt)?new Date(res.checkedAt).toISOString():nowIso;
 if(Date.parse(now)-Date.parse(nowIso)>60000)throw new Error('checkedAt이 미래 시각');
 st.mineUpdates=Array.isArray(st.mineUpdates)?st.mineUpdates:[];
 const updId='m-'+now.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+createHash('sha1').update(JSON.stringify(res)).digest('hex').slice(0,6);
 if(st.mineUpdates.some(u=>u.id===updId))throw new Error('같은 분석 결과가 이미 반영됨: '+updId);
 const upd={id:updId,at:now,from:res.requestId?'앱 버튼 요청':(res.from||'수동 분석'),requestId:res.requestId||null,added:[],changed:[],unchanged:[],failed:[],rejected:[],account:null,note:String(res.note||'').slice(0,500)};
 const byId=new Map(st.posts.map(p=>[p.id,p]));
 for(const x of res.posts||[]){
  const errs=validatePost(x);if(errs.length){upd.rejected.push({id:String(x&&x.id||'?').slice(0,40),reason:'형식 오류: '+errs.join(', ')});continue;}
  let p=byId.get(x.id);
  if(!p){p={id:x.id,title:x.title,insightUrl:x.insightUrl||undefined,permalink:x.permalink||undefined,status:'published-observed',publishedAt:x.publishedAt||null,metrics:[],ageNote:'분석 갱신으로 새로 확인한 글. 게시 경과 시간에 따라 해석'};for(const k of Object.keys(p))if(p[k]===undefined)delete p[k];st.posts.push(p);byId.set(p.id,p);upd.added.push({id:p.id,title:p.title});}
  else{
   if(!p.publishedAt&&x.publishedAt)p.publishedAt=x.publishedAt;
   if(!p.permalink&&x.permalink)p.permalink=x.permalink;if(!p.insightUrl&&x.insightUrl)p.insightUrl=x.insightUrl;
  }
  if(x.detail&&typeof x.detail==='object'&&!p.detail){const d=x.detail;if(isIso(d.readAt)&&isNum(d.chars)&&isStr(d.text,1,700)){p.detail={readAt:d.readAt,chars:d.chars,text:d.text,source:String(d.source||'').slice(0,100)};upd.details=(upd.details||0)+1;}else upd.failed.push({what:p.id,reason:'detail은 readAt, chars, text(1~700자)가 필요'});}
  if(x.metrics){
   const m=x.metrics,vals=isIso(m.observedAt)?readMetric(m):null;
   if(!vals){upd.failed.push({what:p.id,reason:'metrics는 observedAt과 음이 아닌 정수 수치 하나 이상이 필요'});continue;}
   p.metrics=Array.isArray(p.metrics)?p.metrics:[];
   const last=p.metrics.slice().sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)).pop();
   if(p.publishedAt&&Date.parse(m.observedAt)<Date.parse(p.publishedAt)){upd.failed.push({what:p.id,reason:'관측 시각이 게시 시각보다 앞섬'});continue;}
   if(last&&Date.parse(m.observedAt)<Date.parse(last.observedAt)){upd.failed.push({what:p.id,reason:'관측 시각이 이전 기록보다 앞섬'});continue;}
   const next={observedAt:m.observedAt,...vals};
   const same=last&&FIELDS.every(k=>(vals[k]===undefined||vals[k]===last[k]));
   if(same){upd.unchanged.push({id:p.id,title:p.title});continue;}
   p.metrics.push(next);
   if(upd.added.some(a=>a.id===p.id)){continue;}
   upd.changed.push({id:p.id,title:p.title,views:{from:last?last.views??null:null,to:next.views??null},likes:{from:last?last.likes??null:null,to:next.likes??null},replies:{from:last?last.replies??null:null,to:next.replies??null},reposts:{from:last?last.reposts??null:null,to:next.reposts??null}});
  }
 }
 if(res.account){
  const a=res.account,m=a.metrics||{};
  const okKeys=Object.keys(m).every(k=>ACCOUNT_KEYS.includes(k)&&(m[k]===null||isNum(m[k])));
  if(!isIso(a.observedAt)||a.scope!=='account_30d'||!isStr(a.periodStart,10,10)||!isStr(a.periodEnd,10,10)||!isStr(a.source,5,300)||!Object.keys(m).length||!okKeys)upd.failed.push({what:'account',reason:'스냅샷은 scope account_30d, 기간, 출처, 허용된 숫자 지표가 필요'});
  else{
   const prev=(st.snapshots||[]).filter(s=>s.scope==='account_30d'&&s.observedAt).sort((x,y)=>Date.parse(y.observedAt)-Date.parse(x.observedAt))[0];
   if(prev&&Date.parse(a.observedAt)<Date.parse(prev.observedAt))upd.failed.push({what:'account',reason:'관측 시각이 이전 스냅샷보다 앞섬'});
   else{const id='live-'+(st.snapshots||[]).length+'-'+now.replace(/\D/g,'').slice(0,12);st.snapshots=st.snapshots||[];st.snapshots.push({id,observedAt:a.observedAt,source:a.source,scope:'account_30d',periodStart:a.periodStart,periodEnd:a.periodEnd,metrics:m,note:String(a.note||'').slice(0,400)});upd.account={id,periodStart:a.periodStart,periodEnd:a.periodEnd};}
  }
 }
 for(const f of (res.failed||[]).slice(0,20))if(f&&isStr(f.what,1,120))upd.failed.push({what:f.what,reason:String(f.reason||'').slice(0,200)});
 if(!upd.added.length&&!upd.changed.length&&!upd.unchanged.length&&!upd.failed.length&&!upd.rejected.length&&!upd.account&&!upd.note)throw new Error('반영할 내용이 없음(note라도 남겨야 함)');
 st.mineUpdates.unshift(upd);st.updatedAt=nowIso;
 return {state:st,update:upd,summary:{updateId:updId,added:upd.added.length,changed:upd.changed.length,unchanged:upd.unchanged.length,account:upd.account?1:0,rejected:upd.rejected.length,failed:upd.failed.length}};
}
export function summaryText(sm){
 const p=['새 글 '+sm.added+'건','수치 변동 '+sm.changed+'건','변화 없음 '+sm.unchanged+'건'];
 if(sm.account)p.push('계정 스냅샷 1건');if(sm.rejected)p.push('반영 거절 '+sm.rejected+'건');if(sm.failed)p.push('실패 '+sm.failed+'건');return p.join(' · ');
}
/* Windows에서는 다른 프로그램(백신, 편집기, 색인기)이 파일을 잠깐 잡고 있으면 교체가 EPERM/EBUSY로 실패한다. 잠깐씩 기다리며 다시 시도하고, 끝내 안 되면 임시 파일을 지우고 이유를 알린다. */
async function renameRetry(from,to){
 for(let i=0;;i++){
  try{await fs.rename(from,to);return;}
  catch(e){if(!['EPERM','EBUSY','EACCES'].includes(e.code)||i>=14){await fs.rm(from,{force:true}).catch(()=>{});if(['EPERM','EBUSY','EACCES'].includes(e.code))throw new Error('다른 프로그램이 '+to.split(/[\\/]/).pop()+' 파일을 잡고 있어 저장하지 못했습니다('+e.code+'). 잠시 뒤 다시 실행하세요');throw e;}
   await new Promise(r=>setTimeout(r,120+i*80));}
 }
}
async function atomicWrite(file,text){const t=file+'.'+process.pid+'.tmp';await fs.writeFile(t,text);await renameRetry(t,file);}

/* 공개용 파일에는 수치·새 글·스냅샷·기록만 옮긴다. approval 같은 내부 필드는 옮기지 않는다. */
export function mirrorPublic(pub,st){
 if(!Array.isArray(pub.posts))return pub;
 const mapPub=new Map(pub.posts.map(p=>[p.id,p]));
 for(const p of st.posts){
  const q=mapPub.get(p.id);
  if(q){q.metrics=p.metrics;if(!q.publishedAt&&p.publishedAt)q.publishedAt=p.publishedAt;}
  else{const c={id:p.id,title:p.title,status:p.status,publishedAt:p.publishedAt||null,metrics:p.metrics||[],ageNote:p.ageNote};if(p.permalink)c.permalink=p.permalink;if(p.insightUrl)c.insightUrl=p.insightUrl;pub.posts.push(c);}
 }
 if(Array.isArray(pub.snapshots)){const ids=new Set(pub.snapshots.map(s=>s.id));for(const s of st.snapshots||[])if(!ids.has(s.id))pub.snapshots.push(s);}
 pub.mineUpdates=st.mineUpdates;pub.updatedAt=st.updatedAt;return pub;
}

export async function applyMineToRoot(root,res,opts={}){
 const stateFile=path.join(root,'state.json');
 for(let attempt=0;attempt<3;attempt++){
  const raw=await fs.readFile(stateFile,'utf8'),state=JSON.parse(raw);
  const out=applyMine(state,res,new Date().toISOString());
  const tmp=stateFile+'.'+process.pid+'.check.json';await fs.writeFile(tmp,JSON.stringify(out.state,null,2));
  const v=spawnSync(process.execPath,[path.join(here,'validate-state.mjs'),tmp],{encoding:'utf8'});
  if(v.status!==0){await fs.rm(tmp,{force:true});throw new Error('validate-state 실패: '+(v.stdout||v.stderr).slice(0,300));}
  if((await fs.readFile(stateFile,'utf8'))!==raw){await fs.rm(tmp,{force:true});continue;}
  await renameRetry(tmp,stateFile);
  try{const p=path.join(root,'public-approved.json'),d=JSON.parse(await fs.readFile(p,'utf8'));await atomicWrite(p,JSON.stringify(mirrorPublic(d,out.state),null,2));}catch(e){if(e.code!=='ENOENT')throw e;}
  if(opts.inbox){
   const dir=path.join(root,'inbox'),f=(await fs.readdir(dir)).find(n=>n.endsWith('.json')&&n.startsWith(opts.inbox));
   if(f){const p=path.join(dir,f),it=JSON.parse(await fs.readFile(p,'utf8'));
    if(it.status==='pending'&&String(it.text).startsWith('[내 글 분석 요청]')){it.status='processed';it.processedAt=new Date().toISOString();it.result={updateId:out.summary.updateId,summary:summaryText(out.summary),counts:out.summary,note:out.update.note};await atomicWrite(p,JSON.stringify(it,null,2));}}
  }
  return out;
 }
 throw new Error('state.json이 계속 바뀌어 3번 시도 후 중단(아무것도 바꾸지 않음)');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=process.argv.slice(2),file=a[0];const opt=n=>{const i=a.indexOf(n);return i>=0?a[i+1]:null;};
 if(!file){console.error('사용: node apply-mine.mjs <mine.json> [--root 폴더] [--inbox ID]');process.exit(2);}
 try{const res=JSON.parse(await fs.readFile(file,'utf8'));const out=await applyMineToRoot(path.resolve(opt('--root')||here),res,{inbox:opt('--inbox')});console.log(JSON.stringify({ok:true,...out.summary,rejected_detail:out.update.rejected,failed_detail:out.update.failed},null,2));}
 catch(e){console.error(JSON.stringify({ok:false,error:String(e.message||e)}));process.exit(1);}
}
