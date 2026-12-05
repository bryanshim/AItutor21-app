/* 조사·갱신 결과를 게시판(globalTopic)에 쌓는 도구.
 * 사용: node apply-research.mjs <research.json> [--root <폴더>] [--inbox <지시함 항목 ID>]
 * 규칙: 기존 글감은 삭제하지 않는다. 새 글은 추가만, 수치는 history에 쌓기만, 확인 상태 변경은 verificationLog에 남긴다.
 * 검증(validate-state)을 통과해야만 state.json을 원자 교체한다. 실패하면 아무것도 바꾸지 않는다. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const here=path.dirname(fileURLToPath(import.meta.url));
const isStr=(v,min=1,max=2000)=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
const isNum=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&Math.floor(v)===v;
const isIso=v=>typeof v==='string'&&!Number.isNaN(Date.parse(v));

export function normUrl(u){try{const x=new URL(u);return (x.hostname.replace(/^www\./,'')+x.pathname.replace(/\/+$/,'')+(/(^|\.)ycombinator\.com$/.test(x.hostname)?x.search:'')).toLowerCase();}catch(e){return String(u||'').toLowerCase();}}

/* 새 글감이 앱 카드·글 세트를 만들 수 있는 모양인지 검사한다. */
export function validateSeed(s){
 const e=[];if(!s||typeof s!=='object')return ['글감이 객체가 아님'];
 if(!/^[a-z0-9][a-z0-9-]{2,59}$/.test(String(s.id||'')))e.push('id는 소문자·숫자·하이픈 3~60자');
 for(const k of ['platform','author','paraphrase','hookTitle','hookKo','factOne','practiceShort','closer','bubble','scene','prop','explain','howTo'])if(!isStr(s[k]))e.push(k+' 누락');
 if(!/^https:\/\//.test(String(s.url||'')))e.push('url은 https 주소');
 if(!isStr(s.date,8,10))e.push('date 누락');
 if(!Array.isArray(s.tags)||s.tags.length<3||s.tags.some(t=>!isStr(t,1,40)))e.push('tags 3개 이상');
 if(!Array.isArray(s.factLines)||!s.factLines.length||s.factLines.some(t=>!isStr(t)))e.push('factLines 누락');
 const m=s.metrics;if(!m||!isIso(m.observedAt)||!['views','likes','reposts','replies'].some(k=>m[k]==null||isNum(m[k]))||['views','likes','reposts','replies'].some(k=>m[k]!=null&&!isNum(m[k])))e.push('metrics(observedAt와 음이 아닌 정수)');
 const v=s.verification;if(!v||!isStr(v.status,2,80)||!isStr(v.note,10,900)||!Array.isArray(v.sources)||v.sources.some(u=>!/^https:\/\//.test(u)))e.push('verification(status, note, sources[https])');
 const g=s.github;if(!g||!isStr(g.name)||!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(String(g.url||''))||!isStr(g.relation,5,300)||!g.observed||!isIso(g.observed.checkedOn)||g.observed.stars==null)e.push('github(name, url, relation, observed)');
 const c=s.code;if(!c||!['js','python'].includes(c.lang)||!isStr(c.run)||!isStr(c.code)||!isStr(c.expect)||!isStr(c.verified))e.push('code(lang js|python, run, code, expect, verified)');
 else if([...c.code].length+[...c.run].length+[...c.expect].length>470)e.push('code는 run+code+expect 470자 이하');
 for(const [k,max] of [['explain',160],['howTo',220],['hookKo',140],['closer',70],['practiceShort',130],['hookTitle',40],['bubble',50]])if(isStr(s[k],1,5000)&&[...s[k]].length>max)e.push(k+' '+max+'자 초과');
 return e;
}

export function validateCandidate(c){
 const e=[];if(!c||typeof c!=='object')return ['후보가 객체가 아님'];
 if(!/^[a-z0-9][a-z0-9-]{2,59}$/.test(String(c.id||'')))e.push('id');
 if(!isStr(c.platform,1,40))e.push('platform');if(!isStr(c.title,1,200))e.push('title');
 if(!/^https:\/\//.test(String(c.url||'')))e.push('url');if(c.sourceUrl!=null&&!/^https:\/\//.test(String(c.sourceUrl)))e.push('sourceUrl');
 if(c.author!=null&&!isStr(c.author,1,80))e.push('author');if(!isStr(c.date,8,30))e.push('date');
 const m=c.metrics;if(!m||!isIso(m.observedAt)||!isNum(m.points)||(m.comments!=null&&!isNum(m.comments))||(m.label!=null&&!isStr(m.label,1,24)))e.push('metrics(observedAt, points, comments, label)');
 return e;
}
/* 조사 실행이 찾은 후보를 게시판에 바로 올릴 때 쓰는 최소 글감. 확인한 것은 제목, 추천 수, 댓글 수, 주소뿐이다.
 * 한국어 훅·설명·GitHub·실습 코드는 없으므로 auto:true로 표시하고 글 세트에는 쓰지 않는다. */
export function buildAutoSeed(c,now,updId){
 const t=String(c.title).trim(),pts=c.metrics.points,cm=c.metrics.comments??null,obs=c.metrics.observedAt,lab=c.metrics.label||'HN 추천',unit=lab==='HN 추천'?'점':'';
 const hook=[...t].length>40?[...t].slice(0,39).join('')+'…':t;
 return {id:('auto-'+c.id).slice(0,60),auto:true,stage:'수집됨(미작성)',platform:c.platform,author:c.author||'작성자 미확인',url:c.url,sourceUrl:c.sourceUrl||null,date:String(c.date).slice(0,10),sourceTitle:t,hookTitle:hook,
  paraphrase:'원문 제목(영어, 번역 전): '+t+'. 본문은 읽지 않았습니다.',tags:['자동수집','ai','교육'],factLines:[(c.platform||'Hacker News')+' '+lab+' '+pts+unit+(cm!=null?', 댓글 '+cm+'개':'')+' (관측 '+String(obs).slice(0,10)+')'],
  metrics:{views:null,likes:null,reposts:null,replies:null,observedAt:obs},hn:{points:pts,comments:cm,label:c.metrics.label||null},
  verification:{status:'자동 수집, 내용 미확인',note:'앱이 '+(c.platform||'Hacker News')+' 목록에서 제목, '+lab+', 주소만 읽었습니다. 글 본문은 읽지 않았고 한국어 훅, 쉬운 설명, GitHub 출처, 실습 코드는 아직 없습니다.',sources:[c.url].concat(c.sourceUrl?[c.sourceUrl]:[])},
  topPick:!!c.topPick,candidateId:c.id,history:[{observedAt:obs,views:null,likes:null,reposts:null,replies:null,source:'자동 수집(HN 목록)'}],addedAt:now,addedRun:updId,lastCheckedAt:obs};
}
function snap(m,source){return {observedAt:m.observedAt,views:m.views??null,likes:m.likes??null,reposts:m.reposts??null,replies:m.replies??null,source:source||'조사'};}

/* 예전 데이터에 게시판 필드를 채운다. 여러 번 실행해도 같은 결과(멱등). */
export function ensureBoard(gt){
 for(const s of gt.seeds){
  if(!Array.isArray(s.history)||!s.history.length){const m=s.metrics||{};s.history=[snap({...m,observedAt:m.observedAt||gt.observedAt||new Date(0).toISOString()},'최초 조사')];}
  if(!s.addedAt)s.addedAt=s.history[0].observedAt;
  if(!s.lastCheckedAt)s.lastCheckedAt=s.history[s.history.length-1].observedAt;
 }
 if(!Array.isArray(gt.candidates))gt.candidates=[];
 if(!Array.isArray(gt.updates)||!gt.updates.length){
  gt.updates=[{id:'u-init',at:gt.observedAt||new Date(0).toISOString(),from:'최초 조사',added:gt.seeds.map(s=>({id:s.id,title:s.hookTitle})),changed:[],unchanged:[],failed:[],rejected:[],searched:[],note:'최초 조사 결과입니다. 이후 갱신은 이 위에 쌓입니다. 기존 글은 지우지 않습니다.'}];
 }
 return gt;
}

/* 순수 함수: state를 받아 새 state와 요약을 돌려준다. */
export function applyResearch(state,research,nowIso){
 const st=structuredClone(state);if(!st.globalTopic||!Array.isArray(st.globalTopic.seeds))throw new Error('globalTopic.seeds 없음');
 const gt=ensureBoard(st.globalTopic),now=isIso(research.checkedAt)?new Date(research.checkedAt).toISOString():nowIso;
 if(Date.parse(now)-Date.parse(nowIso)>60000)throw new Error('checkedAt이 미래 시각');
 const updId='u-'+now.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+createHash('sha1').update(JSON.stringify(research)).digest('hex').slice(0,6);
 if(gt.updates.some(u=>u.id===updId))throw new Error('같은 조사 결과가 이미 반영됨: '+updId);
 const upd={id:updId,at:now,from:research.requestId?'앱 버튼 요청':(research.from||'수동 조사'),requestId:research.requestId||null,query:String(research.query||'').slice(0,300),added:[],changed:[],unchanged:[],failed:[],rejected:[],verification:[],searched:[],github:[],candidatesAdded:[],candidatesChanged:[],promoted:[],autoAdded:[],upgraded:[],note:String(research.note||'').slice(0,500)};
 const byId=new Map(gt.seeds.map(s=>[s.id,s])),urls=new Map(gt.seeds.map(s=>[normUrl(s.url),s.id]));
 for(const x of (research.searched||[]).slice(0,20))if(x&&isStr(x.platform,1,40))upd.searched.push({platform:x.platform,query:String(x.query||'').slice(0,120),found:isNum(x.found)?x.found:null});
 for(const s of research.added||[]){
  const errs=validateSeed(s);
  if(errs.length){upd.rejected.push({id:String(s&&s.id||'?').slice(0,60),reason:'형식 오류: '+errs.join(', ')});continue;}
  const dupId=urls.get(normUrl(s.url)),oldAuto=dupId&&byId.get(dupId);
  if(oldAuto&&oldAuto.auto&&!byId.has(s.id)){
   const seed=structuredClone(s),oh=oldAuto.history||[];
   seed.history=oh.concat(oh.length&&oh[oh.length-1].observedAt===seed.metrics.observedAt?[]:[snap(seed.metrics,'글 세트 작성')]);
   seed.addedAt=oldAuto.addedAt;seed.addedRun=oldAuto.addedRun;seed.upgradedFrom=oldAuto.id;seed.lastCheckedAt=seed.metrics.observedAt;
   seed.verificationLog=(oldAuto.verificationLog||[]).concat([{at:now,from:oldAuto.verification.status,to:seed.verification.status,note:'자동 수집 글감을 글 세트로 보강'}]);
   gt.seeds[gt.seeds.indexOf(oldAuto)]=seed;byId.delete(oldAuto.id);byId.set(seed.id,seed);urls.set(normUrl(seed.url),seed.id);
   for(const c of gt.candidates)if(c.promotedSeedId===oldAuto.id){c.promotedSeedId=seed.id;c.status='글감 작성됨';}
   upd.upgraded.push({id:seed.id,from:oldAuto.id,title:seed.hookTitle});continue;}
  if(byId.has(s.id)||dupId){upd.rejected.push({id:s.id,reason:'이미 있는 글(id 또는 주소 중복)'});continue;}
  const seed=structuredClone(s);seed.history=[snap(seed.metrics,'최초 조사')];seed.addedAt=now;seed.addedRun=updId;seed.lastCheckedAt=seed.metrics.observedAt;
  gt.seeds.push(seed);byId.set(seed.id,seed);urls.set(normUrl(seed.url),seed.id);upd.added.push({id:seed.id,title:seed.hookTitle});
 }
 for(const x of research.metrics||[]){
  const s=x&&byId.get(x.id);if(!s){upd.failed.push({what:String(x&&x.id||'?').slice(0,60),reason:'수치를 갱신할 글을 찾지 못함'});continue;}
  if(!isIso(x.observedAt)){upd.failed.push({what:s.id,reason:'observedAt 누락'});continue;}
  const last=s.history[s.history.length-1];
  if(Date.parse(x.observedAt)<Date.parse(last.observedAt)){upd.failed.push({what:s.id,reason:'관측 시각이 이전 기록보다 앞섬'});continue;}
  const vals={};let bad=false;for(const k of ['views','likes','reposts','replies']){if(x[k]==null)continue;if(!isNum(x[k])){bad=true;break;}vals[k]=x[k];}
  if(bad||!Object.keys(vals).length){upd.failed.push({what:s.id,reason:'수치는 음이 아닌 정수여야 하고 하나 이상 필요'});continue;}
  const next={observedAt:x.observedAt,views:vals.views??last.views,likes:vals.likes??last.likes,reposts:vals.reposts??last.reposts,replies:vals.replies??last.replies,source:String(x.source||'재조사').slice(0,120)};
  s.lastCheckedAt=x.observedAt;
  const diff=['views','likes','reposts','replies'].some(k=>next[k]!==last[k]);
  if(!diff){upd.unchanged.push({id:s.id,title:s.hookTitle});continue;}
  s.history.push(next);s.metrics={...s.metrics,views:next.views,likes:next.likes,reposts:next.reposts,replies:next.replies,observedAt:next.observedAt};
  upd.changed.push({id:s.id,title:s.hookTitle,views:{from:last.views,to:next.views},likes:{from:last.likes,to:next.likes},replies:{from:last.replies,to:next.replies},reposts:{from:last.reposts,to:next.reposts}});
 }
 for(const x of research.verification||[]){
  const s=x&&byId.get(x.id);if(!s||!isStr(x.status,2,80)||!isStr(x.note,10,900)){upd.failed.push({what:String(x&&x.id||'?').slice(0,60),reason:'확인 상태 변경 형식 오류'});continue;}
  const from=s.verification.status;if(from===x.status&&s.verification.note===x.note)continue;
  s.verificationLog=(s.verificationLog||[]);s.verificationLog.push({at:now,from,to:x.status,note:x.note.slice(0,300)});
  s.verification={...s.verification,status:x.status,note:x.note};
  if(Array.isArray(x.sources)&&x.sources.every(u=>/^https:\/\//.test(u)))s.verification.sources=x.sources;
  upd.verification.push({id:s.id,title:s.hookTitle,from,to:x.status});
 }
 for(const g of research.github||[]){
  const o=g&&g.observed;const okObs=o&&isIso(o.checkedOn)&&isNum(o.stars)&&(o.license==null||isStr(String(o.license),1,40))&&(o.archived==null||typeof o.archived==='boolean')&&(o.pushedAt==null||isStr(String(o.pushedAt),8,30));
  if(!okObs||!Array.isArray(g.ids)){upd.failed.push({what:'github',reason:'GitHub 관측 형식 오류'});continue;}
  for(const id of g.ids){const s=byId.get(id);if(!s||!s.github){upd.failed.push({what:String(id).slice(0,60),reason:'GitHub 정보를 갱신할 글을 찾지 못함'});continue;}
   const prev=s.github.observed||{};const next={stars:o.stars,license:o.license??prev.license??null,pushedAt:o.pushedAt??prev.pushedAt??null,archived:o.archived??false,checkedOn:o.checkedOn,source:String(o.source||'GitHub API').slice(0,60)};
   const changed=prev.stars!==next.stars||prev.license!==next.license||prev.archived!==next.archived;
   s.github.observed=next;if(changed){s.github.history=Array.isArray(s.github.history)?s.github.history:[{...prev}];s.github.history.push(next);upd.github.push({id:s.id,name:s.github.name,stars:{from:prev.stars??null,to:next.stars},license:prev.license!==next.license?{from:prev.license??null,to:next.license}:null,archived:next.archived&&!prev.archived?true:null});}
  }
 }
 for(const c of research.candidates||[]){
  const errs=validateCandidate(c);if(errs.length){upd.rejected.push({id:String(c&&c.id||'?').slice(0,60),reason:'후보 형식 오류: '+errs.join(', ')});continue;}
  const old=gt.candidates.find(x=>x.id===c.id);
  if(!old){if(urls.has(normUrl(c.url))){upd.rejected.push({id:c.id,reason:'이미 글감으로 있는 주소'});continue;}
   const n={id:c.id,platform:c.platform,title:c.title,url:c.url,sourceUrl:c.sourceUrl||null,author:c.author||null,date:c.date,metrics:{points:c.metrics.points,comments:c.metrics.comments??null,label:c.metrics.label||null,observedAt:c.metrics.observedAt},topPick:!!c.topPick,history:[{observedAt:c.metrics.observedAt,points:c.metrics.points,comments:c.metrics.comments??null}],foundAt:now,foundRun:updId,status:'후보'};
   gt.candidates.push(n);upd.candidatesAdded.push({id:n.id,title:n.title,points:n.metrics.points});continue;}
  const last=old.history[old.history.length-1];
  if(Date.parse(c.metrics.observedAt)<Date.parse(last.observedAt)){upd.failed.push({what:old.id,reason:'후보 관측 시각이 이전 기록보다 앞섬'});continue;}
  if(c.metrics.points!==last.points||(c.metrics.comments??null)!==last.comments){old.history.push({observedAt:c.metrics.observedAt,points:c.metrics.points,comments:c.metrics.comments??null});old.metrics={points:c.metrics.points,comments:c.metrics.comments??null,observedAt:c.metrics.observedAt};upd.candidatesChanged.push({id:old.id,title:old.title,points:{from:last.points,to:c.metrics.points}});}
  else old.metrics={...old.metrics,observedAt:c.metrics.observedAt};
 }
 if(research.autoAdd){
  for(const c of gt.candidates){
   if(c.status!=='후보'||urls.has(normUrl(c.url))||byId.has(('auto-'+c.id).slice(0,60)))continue;
   const seed=buildAutoSeed(c,now,updId);gt.seeds.push(seed);byId.set(seed.id,seed);urls.set(normUrl(seed.url),seed.id);
   c.status='글감으로 자동 추가(미작성)';c.promotedSeedId=seed.id;upd.autoAdded.push({id:seed.id,title:seed.hookTitle,points:c.metrics.points});}
 }
 for(const p of research.promote||[]){const c=gt.candidates.find(x=>x&&x.id===(p&&p.candidateId));const s=byId.get(p&&p.seedId);if(!c||!s){upd.failed.push({what:String(p&&p.candidateId||'?').slice(0,60),reason:'후보 또는 글감을 찾지 못함'});continue;}c.status='글감 작성됨';c.promotedSeedId=s.id;upd.promoted.push({id:c.id,seedId:s.id,title:s.hookTitle});}
 for(const f of (research.failed||[]).slice(0,20))if(f&&isStr(f.what,1,120))upd.failed.push({what:f.what,reason:String(f.reason||'').slice(0,200)});
 const nothing=!upd.autoAdded.length&&!upd.upgraded.length&&!upd.github.length&&!upd.candidatesAdded.length&&!upd.candidatesChanged.length&&!upd.promoted.length&&!upd.added.length&&!upd.changed.length&&!upd.unchanged.length&&!upd.failed.length&&!upd.rejected.length&&!upd.verification.length&&!upd.searched.length&&!upd.note;
 if(nothing)throw new Error('반영할 내용이 없음(조사 범위 searched나 note라도 남겨야 함)');
 gt.updates.unshift(upd);gt.observedAt=now;st.updatedAt=nowIso;
 return {state:st,update:upd,summary:{updateId:updId,added:upd.added.length,autoAdded:upd.autoAdded.length,upgraded:upd.upgraded.length,changed:upd.changed.length,unchanged:upd.unchanged.length,verification:upd.verification.length,github:new Set(upd.github.map(g=>g.name)).size,candidates:upd.candidatesAdded.length,candidatesChanged:upd.candidatesChanged.length,rejected:upd.rejected.length,failed:upd.failed.length}};
}

export function summaryText(sm,upd){
 const p=['새 글 '+sm.added+'건'].concat(sm.autoAdded?['자동 추가 글감 '+sm.autoAdded+'건']:[]).concat(sm.upgraded?['글 세트로 보강 '+sm.upgraded+'건']:[]).concat(['수치 변동 '+sm.changed+'건','변화 없음 '+sm.unchanged+'건']);
 if(sm.verification)p.push('확인 상태 변경 '+sm.verification+'건');if(sm.github)p.push('GitHub 변동 '+sm.github+'건');if(sm.candidates)p.push('새 후보 '+sm.candidates+'건');if(sm.candidatesChanged)p.push('후보 점수 변동 '+sm.candidatesChanged+'건');if(sm.rejected)p.push('반영 거절 '+sm.rejected+'건');if(sm.failed)p.push('실패 '+sm.failed+'건');
 return p.join(' · ');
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

export async function applyToRoot(root,research,opts={}){
 const stateFile=path.join(root,'state.json');
 for(let attempt=0;attempt<3;attempt++){
  const raw=await fs.readFile(stateFile,'utf8'),state=JSON.parse(raw);
  const out=applyResearch(state,research,new Date().toISOString());
  const tmp=stateFile+'.'+process.pid+'.check.json';await fs.writeFile(tmp,JSON.stringify(out.state,null,2));
  const v=spawnSync(process.execPath,[path.join(here,'validate-state.mjs'),tmp],{encoding:'utf8'});
  if(v.status!==0){await fs.rm(tmp,{force:true});throw new Error('validate-state 실패: '+(v.stdout||v.stderr).slice(0,300));}
  const again=await fs.readFile(stateFile,'utf8');
  if(again!==raw){await fs.rm(tmp,{force:true});continue;}
  await renameRetry(tmp,stateFile);
  for(const f of ['public-approved.json']){try{const p=path.join(root,f),d=JSON.parse(await fs.readFile(p,'utf8'));d.globalTopic=out.state.globalTopic;d.updatedAt=out.state.updatedAt;await atomicWrite(p,JSON.stringify(d,null,2));}catch(e){if(e.code!=='ENOENT')throw e;}}
  await atomicWrite(path.join(root,'global-seeds.json'),JSON.stringify(out.state.globalTopic,null,2));
  if(opts.inbox){
   const dir=path.join(root,'inbox'),f=(await fs.readdir(dir)).find(n=>n.endsWith('.json')&&n.startsWith(opts.inbox));
   if(f){const p=path.join(dir,f),it=JSON.parse(await fs.readFile(p,'utf8'));
    if(it.status==='pending'&&String(it.text).startsWith('[글감 조사 요청]')){it.status='processed';it.processedAt=new Date().toISOString();it.result={updateId:out.summary.updateId,summary:summaryText(out.summary,out.update),counts:out.summary,note:out.update.note};await atomicWrite(p,JSON.stringify(it,null,2));}}
  }
  return out;
 }
 throw new Error('state.json이 계속 바뀌어 3번 시도 후 중단(아무것도 바꾸지 않음)');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=process.argv.slice(2),file=a[0];const opt=n=>{const i=a.indexOf(n);return i>=0?a[i+1]:null;};
 if(!file){console.error('사용: node apply-research.mjs <research.json> [--root 폴더] [--inbox ID]');process.exit(2);}
 try{const research=JSON.parse(await fs.readFile(file,'utf8'));const out=await applyToRoot(path.resolve(opt('--root')||here),research,{inbox:opt('--inbox')});console.log(JSON.stringify({ok:true,...out.summary,rejected_detail:out.update.rejected,failed_detail:out.update.failed},null,2));}
 catch(e){console.error(JSON.stringify({ok:false,error:String(e.message||e)}));process.exit(1);}
}
