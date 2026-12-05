/* 팔로워 성장 저장소(follower-growth.json)와 /api/follower API.
 * state.json은 읽기만 하고 바꾸지 않는다. 관측값과 분석 보고서는 추가만 한다(삭제·수정 API 없음).
 * 분석 보고서 자동 추가는 기본 OFF다. 사용자가 화면에서 저장을 누른 경우(userConfirmed)만 저장하고,
 * 자동 저장(auto)은 설정을 켠 경우에만 받는다. 게시·댓글·팔로우·프로필 변경 기능은 없다.
 * CLI: node follower-api.mjs migrate [--root 폴더]
 *      node follower-api.mjs add-report <report.json> [--auto] [--root 폴더]
 *      node follower-api.mjs add-observations <obs.json> [--root 폴더]
 *      node follower-api.mjs add-directive "<운영 방침 한 문장>" [--root 폴더]
 *      node follower-api.mjs guidance [--step 1|2|3]   (1·2·3단계 실행 전에 읽는 지침을 출력) */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const FG=createRequire(import.meta.url)('./follower-core.js');
const FILE='follower-growth.json';
let queue=Promise.resolve();
const serial=fn=>{const t=queue.then(fn);queue=t.catch(()=>{});return t;};
const err=(status,message)=>Object.assign(new Error(message),{status});

export async function readStore(root){
 try{
  const s=JSON.parse(await fs.readFile(path.join(root,FILE),'utf8')),d=FG.fgEmptyStore();
  return {...d,...s,settings:{...d.settings,...(s.settings||{})},observations:Array.isArray(s.observations)?s.observations:[],reports:Array.isArray(s.reports)?s.reports:[],courses:Array.isArray(s.courses)?s.courses:[],migrations:Array.isArray(s.migrations)?s.migrations:[]};
 }catch(e){if(e.code==='ENOENT')return FG.fgEmptyStore();throw e;}
}
async function writeStore(root,store){
 const file=path.join(root,FILE),tmp=file+'.'+process.pid+'.'+randomUUID().slice(0,8)+'.tmp';
 try{await fs.copyFile(file,path.join(root,'follower-growth.backup-'+new Date().toISOString().replace(/[-:.TZ]/g,'').slice(0,14)+'.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
 await fs.writeFile(tmp,JSON.stringify(store,null,2));await fs.rename(tmp,file);
}

/* 관측값 추가. 형식이 틀리거나 같은 관측이 이미 있으면 받지 않는다. */
export function addObservation(store,input,nowIso){
 const o={accountId:input.accountId,postId:input.postId??null,observedAt:input.observedAt??null,publishedAt:input.publishedAt??null,scope:input.scope,periodStart:input.periodStart??null,periodEnd:input.periodEnd??null,timezone:input.timezone||'Asia/Seoul',source:input.source,evidenceRef:input.evidenceRef?String(input.evidenceRef).slice(0,300):null,status:input.status,metrics:input.metrics,note:String(input.note||'').slice(0,500)};
 const errs=FG.fgValidateObs(o,nowIso);if(errs.length)throw err(400,'관측값 형식 오류: '+errs.join(', '));
 o.id='obs-'+FG.fgObsId(o);o.savedAt=nowIso;
 if(store.observations.some(x=>x.id===o.id))throw err(409,'같은 관측값이 이미 저장돼 있습니다.');
 store.observations.push(o);return o;
}
/* 분석 보고서(게시판 글) 추가. 사용자 선택이 아니면 자동 추가 설정이 켜져 있어야 한다. */
export function addReport(store,input,nowIso){
 const auto=input.auto===true;
 if(auto&&!store.settings.autoAddReports)throw err(403,'분석 보고서 자동 추가가 꺼져 있습니다(기본 OFF). 사용자가 저장을 선택해야 합니다.');
 if(!auto&&input.userConfirmed!==true)throw err(400,'사용자가 저장을 선택한 경우(userConfirmed)만 저장합니다.');
 const errs=FG.fgValidateReport(input);if(errs.length)throw err(400,'보고서 형식 오류: '+errs.join(', '));
 const title=input.title.trim(),body=input.body.replace(/\r\n/g,'\n').trim();
 if(store.reports.some(r=>r.title===title&&r.body===body))throw err(409,'같은 보고서가 이미 저장돼 있습니다.');
 const r={id:'rep-'+nowIso.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+randomUUID().slice(0,6),title,body,kind:String(input.kind||'분석').slice(0,20),menu:[1,2,3,4,5].includes(input.menu)?input.menu:null,reportedAt:input.reportedAt||null,sourceLevel:String(input.sourceLevel||'붙여 넣은 분석(앱이 직접 확인하지 않음)').slice(0,120),savedAt:nowIso,savedBy:auto?'자동 추가':'사용자 선택',visibility:'private'};
 store.reports.push(r);return r;
}
/* 마이그레이션: state.json에서 읽은 관측값을 저장소에 옮긴다. 이미 있는 id는 건너뛴다. */
export function migrate(store,state,nowIso){
 const have=new Set(store.observations.map(o=>o.id)),derived=FG.fgFromState(state);let added=0,skipped=0;const invalid=[];
 for(const o of derived){
  if(have.has(o.id)){skipped++;continue;}
  const errs=FG.fgValidateObs(o,nowIso);if(errs.length){invalid.push({id:o.id,reason:errs.join(', ')});continue;}
  store.observations.push({...o,savedAt:nowIso,migrated:true});have.add(o.id);added++;
 }
 const rec={at:nowIso,from:'state.json',read:derived.length,added,skipped,invalid:invalid.length};
 store.migrations.push(rec);return {...rec,invalidDetail:invalid.slice(0,20)};
}

/* 판매할 유료 강의 등록. 지우지 않고 쌓는다. 같은 이름을 다시 등록하면 이전 내용은 남기고 새 내용이 현재 값이 된다. */
export function addCourse(store,input,nowIso){
 const errs=FG.fgValidateCourse(input);if(errs.length)throw err(400,'강의 형식 오류: '+errs.join(', '));
 store.courses=Array.isArray(store.courses)?store.courses:[];
 const name=input.name.replace(/\s+/g,' ').trim();
 const c={id:'course-'+nowIso.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+randomUUID().slice(0,4),name,provider:input.provider?String(input.provider).trim():null,url:input.url||null,price:input.price??null,commission:input.commission?String(input.commission).trim():null,status:input.status,note:String(input.note||'').slice(0,300),savedAt:nowIso};
 for(const old of store.courses)if(old.name===name&&!old.replacedBy)old.replacedBy=c.id;
 store.courses.push(c);return c;
}
export const currentCourses=store=>(store.courses||[]).filter(c=>!c.replacedBy);
/* 운영 방침(사용자가 저장한 문장) 추가. 지우지 않고 쌓는다. */
export function addDirective(store,input,nowIso){
 const errs=FG.fgValidateDirective(input);if(errs.length)throw err(400,'방침 형식 오류: '+errs.join(', '));
 const text=input.text.replace(/\s+/g,' ').trim();store.settings.directives=Array.isArray(store.settings.directives)?store.settings.directives:[];
 if(store.settings.directives.some(d=>d.text===text))throw err(409,'같은 방침이 이미 저장돼 있습니다.');
 const d={id:'dir-'+nowIso.replace(/[-:.TZ]/g,'').slice(0,14)+'-'+randomUUID().slice(0,4),text,source:String(input.source||'사용자 저장').slice(0,120),savedAt:nowIso};
 store.settings.directives.push(d);return d;
}
/* 1·2·3단계가 실행 때마다 읽는 지침. 저장해 둔 방침과 현재 관측값에서 매번 새로 만든다(낡은 사본을 쓰지 않는다). */
export async function buildGuidance(root,nowIso=new Date().toISOString()){
 const store=await readStore(root);let state={};try{state=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const obs=FG.fgMerge(store.observations,FG.fgFromState(state)),posts=state.posts||[],rows=FG.fgPostRows(obs,posts),goal=FG.fgGoal(store.settings.goal,obs),watch=FG.fgWatch(posts,obs,nowIso,7);
 const g=FG.fgGuidance({goal,conclusion:FG.fgConclusion(obs,rows,goal,watch),directives:store.settings.directives||[],courses:currentCourses(store),menuPrompts:store.settings.menuPrompts||{}});
 return {builtAt:nowIso,...g,text:{1:FG.fgGuidanceText(g,1),2:FG.fgGuidanceText(g,2),3:FG.fgGuidanceText(g,3)}};
}
export async function handleFollower(req,res,u,{root,readJson,reply}){
 const sub=u.pathname==='/api/follower'?'':u.pathname.slice('/api/follower/'.length);
 if(req.method==='GET'&&sub===''){reply(res,200,await readStore(root));return;}
 if(req.method==='GET'&&sub==='guidance'){const g=await buildGuidance(root);const step=Number(u.searchParams.get('step'));reply(res,200,[1,2,3].includes(step)?{builtAt:g.builtAt,step,text:g.text[step]}:g);return;}
 if(req.method!=='POST'||!['observation','report','settings','course','migrate'].includes(sub)){reply(res,req.method==='POST'?404:405,{ok:false,error:'지원하지 않는 요청'});return;}
 const body=await readJson(req,80000);
 try{
  const out=await serial(async()=>{
   const store=await readStore(root),now=new Date().toISOString();let result;
   if(sub==='observation')result={observation:addObservation(store,body||{},now)};
   /* 갱신 버튼: 내 글 기록(state.json)에 새로 들어온 관측값을 가져온다. 이미 있는 값은 건너뛰고 지우지 않는다. */
   else if(sub==='migrate'){let state={};try{state=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}result={migration:migrate(store,state,now)};}
   else if(sub==='report')result={report:addReport(store,body||{},now)};
   else if(sub==='course')result={course:addCourse(store,body||{},now)};
   else{
    if(!body||(typeof body.autoAddReports!=='boolean'&&body.goal===undefined&&body.directive===undefined&&body.menuPrompt===undefined))throw err(400,'autoAddReports(true/false), goal, directive, menuPrompt 중 하나가 필요');
    /* 메뉴별 프롬프트(1~5). 이전 값은 지우지 않고 이력으로 남긴다. */
    if(body.menuPrompt!==undefined){const mp=body.menuPrompt||{},t=typeof mp.text==='string'?mp.text.trim():'';if(![1,2,3,4,5].includes(mp.menu)||t.length<2||t.length>2000)throw err(400,'프롬프트 형식 오류: menu는 1~5, 글은 2~2,000자');
     store.settings.menuPrompts=store.settings.menuPrompts||{};store.settings.menuPromptHistory=Array.isArray(store.settings.menuPromptHistory)?store.settings.menuPromptHistory:[];
     if(store.settings.menuPrompts[mp.menu])store.settings.menuPromptHistory.push({menu:mp.menu,...store.settings.menuPrompts[mp.menu]});
     store.settings.menuPrompts[mp.menu]={text:t,savedAt:now};}
    if(body.directive!==undefined)addDirective(store,body.directive,now);
    if(typeof body.autoAddReports==='boolean')store.settings.autoAddReports=body.autoAddReports;
    if(body.goal!==undefined){const ge=FG.fgValidateGoal(body.goal,now);if(ge.length)throw err(400,'목표 형식 오류: '+ge.join(', '));
     /* 이전 목표는 지우지 않고 이력으로 남긴다. */
     if(store.settings.goal){store.settings.goalHistory=Array.isArray(store.settings.goalHistory)?store.settings.goalHistory:[];store.settings.goalHistory.push(store.settings.goal);}
     store.settings.goal={target:body.goal.target,baselineValue:body.goal.baselineValue??null,baselineAt:body.goal.baselineAt??null,baselineSource:body.goal.baselineSource??null,setAt:now};}
    store.settings.changedAt=now;result={settings:store.settings};}
   await writeStore(root,store);return {ok:true,...result,store};
  });
  reply(res,sub==='settings'?200:201,out);
 }catch(e){reply(res,e.status||500,{ok:false,error:e.status?e.message:'팔로워 성장 저장 실패'});}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=process.argv.slice(2),cmd=a[0];const opt=n=>{const i=a.indexOf(n);return i>=0?a[i+1]:null;};
 const root=path.resolve(opt('--root')||process.env.OFFICE_DATA_ROOT||here);
 try{
  if(cmd==='guidance'){const g=await buildGuidance(root),step=Number(opt('--step'));console.log([1,2,3].includes(step)?g.text[step]:[g.text[1],g.text[2],g.text[3]].join('\n\n'));process.exit(0);}
  const store=await readStore(root),now=new Date().toISOString();let out;
  if(cmd==='add-directive'){const d=addDirective(store,{text:a[1],userConfirmed:true,source:opt('--source')||'사용자 저장'},now);out={directive:d.id,text:d.text};}
  else if(cmd==='migrate'){out=migrate(store,JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),now);}
  else if(cmd==='add-report'){const r=JSON.parse(await fs.readFile(a[1],'utf8'));const rep=addReport(store,{...r,auto:a.includes('--auto'),userConfirmed:!a.includes('--auto')&&r.userConfirmed===true},now);out={report:rep.id,title:rep.title,savedBy:rep.savedBy};}
  else if(cmd==='add-observations'){const list=JSON.parse(await fs.readFile(a[1],'utf8'));const done=[];for(const x of list)done.push(addObservation(store,x,now).id);out={added:done.length};}
  else{console.error('사용: node follower-api.mjs migrate | add-report <파일> [--auto] | add-observations <파일> | add-directive "<방침>" | guidance [--step 1|2|3]  [--root 폴더]');process.exit(2);}
  await writeStore(root,store);console.log(JSON.stringify({ok:true,...out,observations:store.observations.length,reports:store.reports.length},null,2));
 }catch(e){console.error(JSON.stringify({ok:false,error:String(e.message||e)}));process.exit(1);}
}
