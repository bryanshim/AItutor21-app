/* 앱 안에서 바로 실행되고 진행이 계속 보이는 작업들.
 * - research: 1단계. GitHub 별, X 좋아요, Telegram 조회수를 다시 읽고 Hacker News에서 새 인기글 후보를 찾는다.
 * - mine: 2단계. 내 글의 공개 페이지가 살아 있는지 확인하고 재측정 대기를 계산한다. (조회수는 로그인이 필요해 읽지 않는다)
 * - mine-manual: 2단계. 사용자가 직접 입력한 조회수 등을 검증해 즉시 반영한다.
 * - verify: 3단계. 글에 쓴 GitHub 저장소와 원글 주소가 지금도 살아 있는지 확인한다. state는 바꾸지 않는다.
 * 규칙: 정해진 5개 사이트만 읽는다(주소는 글감 ID에서 우리가 직접 조립). 한 번에 같은 종류 1개만. 중단 가능. 실패해도 나머지를 계속한다. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import {createRequire} from 'node:module';
const MA=createRequire(import.meta.url)('./mine-analysis.js');
import {applyToRoot} from './apply-research.mjs';
import {applyMineToRoot} from './apply-mine.mjs';

const UA='Mozilla/5.0 (compatible; AItutor21-office/1.0)';
const REAL={github:'https://api.github.com',hn:'https://hn.algolia.com',tg:'https://t.me',devto:'https://dev.to',x:'https://cdn.syndication.twimg.com',threads:'https://www.threads.com'};
export function upstreamFor(env){const b=env.OFFICE_DATA_ROOT&&env.OFFICE_UPSTREAM_BASE;if(b)return Object.fromEntries(Object.keys(REAL).map(k=>[k,b.replace(/\/$/,'')+'/'+k]));return {...REAL};}
const sleep=(ms,sig)=>new Promise((res,rej)=>{const t=setTimeout(res,ms);if(sig)sig.addEventListener('abort',()=>{clearTimeout(t);rej(new Error('중단됨'));},{once:true});});
const isNum=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&Math.floor(v)===v;

/* ---------- 주소 해석(엄격). 글감의 url 문자열을 그대로 요청하지 않는다. ---------- */
export const repoName=n=>{const m=/^([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})$/.exec(String(n||''));return m&&m[2]!=='.'&&m[2]!=='..'?m[1]+'/'+m[2]:null;};
export function hnId(url){const m=/^https:\/\/news\.ycombinator\.com\/item\?id=(\d{1,12})$/.exec(String(url||''));return m?m[1]:null;}
export function xId(url){const m=/^https:\/\/(?:x|twitter)\.com\/\w{1,30}\/status\/(\d{5,25})(?:[/?#]|$)/.exec(String(url||''));return m?m[1]:null;}
export function devtoRef(url){const m=/^https:\/\/dev\.to\/([A-Za-z0-9_-]{1,40})\/([A-Za-z0-9_-]{3,200})\/?$/.exec(String(url||''));return m?{user:m[1],slug:m[2]}:null;}
export function tgRef(url){const m=/^https:\/\/t\.me\/([A-Za-z0-9_]{4,40})\/(\d{1,9})(?:[/?#]|$)/.exec(String(url||''));return m?{ch:m[1],id:m[2]}:null;}
export function threadsRef(url){const m=/^https:\/\/www\.threads\.(?:com|net)\/@([\w.]{1,40})\/post\/([\w-]{6,24})(?:[/?#]|$)/.exec(String(url||''));return m?{user:m[1],id:m[2]}:null;}
export function parseViews(txt){const m=/^\s*([\d.,]+)\s*([KMB]?)\s*$/i.exec(String(txt||''));if(!m)return null;const n=parseFloat(m[1].replace(/,/g,''));if(!Number.isFinite(n))return null;const mult={'':1,K:1e3,M:1e6,B:1e9}[m[2].toUpperCase()];return Math.round(n*mult);}
const fmtN=n=>n==null?'미확인':Number(n).toLocaleString('ko-KR');

/* ---------- 원문 기사 읽기(임의 주소). 공개 https 주소만 허용하고 내부망·로컬 주소는 막는다. ---------- */
const privIp=ip=>{if(net.isIPv4(ip)){const p=ip.split('.').map(Number);return p[0]===10||p[0]===127||p[0]===0||(p[0]===169&&p[1]===254)||(p[0]===172&&p[1]>=16&&p[1]<=31)||(p[0]===192&&p[1]===168)||(p[0]===100&&p[1]>=64&&p[1]<=127)||p[0]>=224;}const s=ip.toLowerCase();return s==='::1'||s==='::'||/^f[cd]/.test(s)||/^fe[89ab]/.test(s)||s.startsWith('::ffff:')||s.startsWith('64:ff9b:');};
export async function publicHttps(url,lookup=dns.lookup){let u;try{u=new URL(String(url));}catch{return null;}if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443'))return null;const h=u.hostname.replace(/^\[|\]$/g,'');if(net.isIP(h))return privIp(h)?null:u;if(!/\./.test(h)||/\.(local|internal|localhost|lan|home|corp)$/i.test(h))return null;try{const a=await lookup(h,{all:true});if(!a.length||a.some(x=>privIp(x.address)))return null;}catch{return null;}return u;}
const ent=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/&#x([0-9a-f]{1,6});/gi,(m,x)=>{try{return String.fromCodePoint(parseInt(x,16));}catch{return ' ';}}).replace(/&#(\d{1,7});/g,(m,d)=>{try{return String.fromCodePoint(Number(d));}catch{return ' ';}}).replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&[lr]squo;/g,"'").replace(/&[lr]dquo;/g,'"').replace(/&[mn]dash;/g,'-').replace(/&hellip;/g,'...').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const GH_RESERVED=new Set(['features','about','pricing','sponsors','orgs','topics','login','marketplace','apps','settings','site','collections','enterprise','customer-stories','readme','security','contact','join','explore','notifications','issues','pulls','search','trending','events','codespaces','solutions','resources','team','open-source','premium-support','signup','session','account']);
export function extractArticle(html){
 const raw=String(html||'');
 const s=raw.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg|nav|header|footer|aside|form|template|iframe|figure)\b[\s\S]*?<\/\1>/gi,' ');
 const meta=n=>{const m=new RegExp('<meta[^>]+(?:name|property)=["\']'+n+'["\'][^>]*content=["\']([^"\']{1,800})["\']','i').exec(raw)||new RegExp('<meta[^>]+content=["\']([^"\']{1,800})["\'][^>]*(?:name|property)=["\']'+n+'["\']','i').exec(raw);return m?ent(m[1]):'';};
 const title=meta('og:title')||ent((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(raw)||[])[1]);
 const desc=meta('og:description')||meta('description');
 const scope=(/<article\b[\s\S]*<\/article>/i.exec(s)||/<main\b[\s\S]*<\/main>/i.exec(s)||[s])[0];
 const paras=[];const re=/<p\b[^>]*>([\s\S]*?)<\/p>/gi;let m;while((m=re.exec(scope))&&paras.length<60){const t=ent(m[1]);if(t.length>=80&&!paras.includes(t))paras.push(t);}
 const repos=[];const rr=/https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})/g;let g;
 while((g=rr.exec(scope))&&repos.length<5){if(GH_RESERVED.has(g[1].toLowerCase()))continue;const n=repoName(g[1]+'/'+g[2].replace(/\.git$/,''));if(n&&!repos.includes(n))repos.push(n);}
 return {title,desc,paras,repos};
}

async function readLimited(res,limit){const reader=res.body.getReader();const chunks=[];let size=0;for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){try{await reader.cancel();}catch{}break;}chunks.push(value);}return Buffer.concat(chunks.map(c=>Buffer.from(c))).toString('utf8');}

export function createJobs({root,upstream=upstreamFor(process.env),rateMs=350,fetchImpl=fetch,articleFetch=null}){
 const dir=path.join(root,'jobs'),jobs=new Map();
 const ready=(async()=>{await fs.mkdir(dir,{recursive:true});for(const f of await fs.readdir(dir)){if(!/^[a-f0-9-]{36}\.json$/.test(f))continue;try{const j=JSON.parse(await fs.readFile(path.join(dir,f),'utf8'));if(j.status==='running'){j.status='failed';j.finishedAt=new Date().toISOString();j.steps.push({at:j.finishedAt,level:'err',text:'서버가 다시 시작되어 이 작업은 중간에 끊겼습니다.'});await fs.writeFile(path.join(dir,f),JSON.stringify(j,null,2));}}catch{}}})();
 async function trim(){const fs0=(await fs.readdir(dir)).filter(f=>/^[a-f0-9-]{36}\.json$/.test(f));if(fs0.length<=40)return;const withT=await Promise.all(fs0.map(async f=>({f,t:(await fs.stat(path.join(dir,f))).mtimeMs})));withT.sort((a,b)=>a.t-b.t);for(const x of withT.slice(0,fs0.length-40))await fs.rm(path.join(dir,x.f),{force:true});}
 const pub=j=>({id:j.id,kind:j.kind,status:j.status,startedAt:j.startedAt,finishedAt:j.finishedAt||null,progress:j.progress,steps:j.steps,result:j.result||null});
 /* 같은 파일에 쓰기가 겹치면 내용이 깨지므로 한 줄로 세워 차례로 쓴다 */
 let saveQ=Promise.resolve();
 const save=j=>{const body=JSON.stringify(pub(j),null,2),f=path.join(dir,j.id+'.json');saveQ=saveQ.then(()=>fs.writeFile(f,body)).catch(()=>{});return saveQ;};
 function log(j,level,text){if(j.steps.length>=500)return;j.steps.push({at:new Date().toISOString(),level,text});save(j);}
 function prog(j,done,total){if(total!=null)j.progress.total=total;j.progress.done=done;}
 async function http(j,url){await sleep(rateMs,j.ac.signal);const sig=AbortSignal.any([j.ac.signal,AbortSignal.timeout(12000)]);const r=await fetchImpl(url,{headers:{'user-agent':UA,accept:'*/*'},signal:sig,redirect:'follow'});const text=await readLimited(r,1500000);return {status:r.status,text,headers:r.headers};}
 const cancelled=j=>{if(j.ac.signal.aborted)throw new Error('중단됨');};

 /* ---------- 글감 하나의 공개 수치 읽기 ---------- */
 async function probeSeed(j,seed){
  const out={metrics:null,notes:[],ok:false,status:null};
  const xid=xId(seed.url),tg=tgRef(seed.url),th=threadsRef(seed.url),hn=hnId(seed.url);
  if(hn){const r=await http(j,`${upstream.hn}/api/v1/items/${hn}`);out.status=r.status;
   if(r.status!==200){out.notes.push('Hacker News 응답 '+r.status+(r.status===404?' (글을 찾지 못함)':''));return out;}
   let d;try{d=JSON.parse(r.text);}catch{out.notes.push('Hacker News 응답을 해석하지 못함');return out;}
   out.ok=true;out.notes.push('Hacker News 글이 있음'+(isNum(d.points)?' · 추천 '+fmtN(d.points)+'점':'')+' (추천 수는 관심도이며 조회수가 아님)');return out;}
  if(xid){const r=await http(j,`${upstream.x}/tweet-result?id=${xid}&token=a`);out.status=r.status;
   if(r.status!==200){out.notes.push('X 공개 API 응답 '+r.status+' (글이 삭제됐거나 막혔을 수 있음)');return out;}
   let d;try{d=JSON.parse(r.text);}catch{out.notes.push('X 응답을 해석하지 못함');return out;}
   const m={};if(isNum(d.favorite_count))m.likes=d.favorite_count;if(isNum(d.conversation_count))m.replies=d.conversation_count;
   out.ok=true;out.metrics=Object.keys(m).length?m:null;out.notes.push('좋아요 '+fmtN(m.likes)+' · 답글 '+fmtN(m.replies)+' (X 조회수는 공개 API에 없어 읽지 않음)');return out;}
  if(tg){const r=await http(j,`${upstream.tg}/${tg.ch}/${tg.id}?embed=1&mode=tme`);out.status=r.status;
   if(r.status!==200){out.notes.push('Telegram 응답 '+r.status);return out;}
   const v=/tgme_widget_message_views">([^<]+)</.exec(r.text);const n=v?parseViews(v[1]):null;out.ok=true;
   if(n==null)out.notes.push('조회수 표기를 찾지 못함');else{out.metrics={views:n};out.notes.push('조회 '+fmtN(n)+' (표기 "'+v[1].trim()+'" 반올림값)');}return out;}
  if(th){const r=await http(j,`${upstream.threads}/@${th.user}/post/${th.id}`);out.status=r.status;
   if(r.status===200){out.ok=true;out.notes.push('글이 공개 페이지에 있음(200). Threads는 공개 페이지에 수치가 없어 조회수는 읽지 않음');}
   else out.notes.push('Threads 응답 '+r.status+(r.status===404?' (글을 찾지 못함)':''));return out;}
  out.notes.push('이 주소 형식은 자동 확인 대상이 아님');return out;
 }
 async function checkRepo(j,name){
  const n=repoName(name);if(!n)return {ok:false,note:'저장소 이름 형식 오류'};
  const r=await http(j,`${upstream.github}/repos/${n}`);
  if(r.status===403||r.status===429)return {ok:false,limited:true,note:'GitHub 요청 한도 도달(HTTP '+r.status+')'};
  if(r.status===404)return {ok:false,note:'저장소를 찾지 못함(이름이 바뀌었거나 삭제됨)'};
  if(r.status!==200)return {ok:false,note:'GitHub 응답 '+r.status};
  let d;try{d=JSON.parse(r.text);}catch{return {ok:false,note:'GitHub 응답을 해석하지 못함'};}
  if(!isNum(d.stargazers_count))return {ok:false,note:'별 수를 읽지 못함'};
  return {ok:true,observed:{stars:d.stargazers_count,license:(d.license&&d.license.spdx_id)||null,pushedAt:d.pushed_at?String(d.pushed_at).slice(0,10):null,archived:!!d.archived,checkedOn:new Date().toISOString(),source:'GitHub API'},full:d.full_name};
 }

 /* ---------- 작업 본문 ---------- */
 const QUERIES0=['AI tutor','AI education','ChatGPT students','AI teachers classroom','AI homework'];
 /* 프롬프트에서 온 검색어(1번 화면의 "이 프롬프트로 조사 실행"). 영문·숫자·한글과 일부 기호만, 2~60자, 최대 6개. 주소로 쓰이지 않고 검색어 값으로만 들어간다. */
 const cleanQueries=p=>{const a=Array.isArray(p&&p.queries)?p.queries:[];const out=[];for(const x of a){const q=String(x||'').replace(/[^A-Za-z0-9가-힣 .+#-]/g,' ').replace(/\s+/g,' ').trim();if(q.length>=2&&q.length<=60&&!out.includes(q))out.push(q);if(out.length>=6)break;}return out;};
 const relevant0=t=>/\b(ai|llm|gpt|chatgpt|claude|gemini)\b/i.test(t)&&/(tutor|teach|student|school|education|learn|homework|classroom|exam|course)/i.test(t);
 async function runResearch(j,payload){
  /* 프롬프트 검색어가 오면 그 검색어로 찾고, 제목에 검색어의 낱말이 하나라도 있으면 관련 글로 본다. 없으면 기본 검색어(AI 교육)로 찾는다. */
  const custom=cleanQueries(payload),QUERIES=custom.length?custom:QUERIES0;
  /* 검색어의 낱말(짧은 낱말과 흔한 낱말 제외)을 앞부분 기준으로 느슨하게 맞춘다: grads는 graduate, hiring은 hire와도 맞는다. */
  const STOPW=new Set(['and','the','for','with','from','your','that','this','what','how','new','level','entry','using','into','about']);
  const stems=[...new Set(custom.join(' ').toLowerCase().split(/\s+/).filter(w=>w!=='ai'&&!STOPW.has(w)&&(/[가-힣]/.test(w)?w.length>=2:w.length>=4)).map(w=>/[가-힣]/.test(w)?w:w.slice(0,Math.max(4,w.length-2))))];
  const hasStem=t=>{const s=String(t||'').toLowerCase();return stems.some(w=>s.includes(w));};
  /* 프롬프트 조사: 목록형 출처(dev.to, Telegram)는 제목에 검색어 낱말이 있어야 하고, 검색형 출처(Hacker News, GitHub)는 검색이 이미 걸렀으므로 AI 낱말이나 검색어 낱말 중 하나만 있으면 된다. 기본 조사는 예전 기준(AI 교육) 그대로다. */
  const relevant=custom.length&&stems.length?hasStem:relevant0;
  const relSearch=custom.length?(t=>hasStem(t)||/\b(ai|a\.i\.|llm|gpt|chatgpt|claude|gemini|openai|anthropic|copilot|agents?)\b/i.test(String(t||''))):relevant0;
  const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),gt=st.globalTopic||{seeds:[]},seeds=gt.seeds||[];
  const repos=[...new Set(seeds.map(s=>s.github&&s.github.name).filter(Boolean))];
  const total=repos.length+seeds.length+QUERIES.length+1;let done=0;prog(j,0,total);
  if(custom.length)log(j,'info','프롬프트에서 뽑은 검색어로 찾습니다: '+custom.join(' / '));
  log(j,'info','글감 '+seeds.length+'건, GitHub 저장소 '+repos.length+'곳을 확인합니다. 이미 게시판에 있는 기록은 지우지 않고 추가만 합니다.');
  const research={from:'앱 조사 실행',checkedAt:new Date().toISOString(),query:QUERIES.join(', '),searched:[],metrics:[],github:[],candidates:[],autoAdd:true,failed:[],note:''};let warn=0;
  /* 1) GitHub */
  log(j,'info','① GitHub 저장소 별·라이선스 다시 읽기');let ghOk=0,limited=false;
  for(const name of repos){cancelled(j);
   if(limited){log(j,'warn','건너뜀: '+name+' (요청 한도)');warn++;prog(j,++done);continue;}
   try{const r=await checkRepo(j,name);
    if(r.ok){ghOk++;const users=seeds.filter(s=>s.github&&s.github.name===name),prev=users[0].github.observed||{};research.github.push({ids:users.map(s=>s.id),observed:r.observed});
     const d=prev.stars!=null?r.observed.stars-prev.stars:null;log(j,'ok',name+' ★ '+fmtN(prev.stars)+' → '+fmtN(r.observed.stars)+(d?' ('+(d>0?'+':'')+d+')':' (변화 없음)')+' · '+(r.observed.license||'라이선스 미표기')+(r.observed.archived?' · 보관됨(archived)':''));}
    else{warn++;if(r.limited)limited=true;log(j,'warn',name+': '+r.note);research.failed.push({what:name,reason:r.note});}
   }catch(e){if(e.message==='중단됨')throw e;warn++;log(j,'warn',name+': 읽지 못함 ('+String(e.message).slice(0,60)+')');research.failed.push({what:name,reason:'네트워크 오류'});}
   prog(j,++done);}
  research.searched.push({platform:'GitHub',query:'저장소 '+repos.length+'곳',found:ghOk});
  /* 2) 글감 공개 수치 */
  log(j,'info','② 글감 '+seeds.length+'건의 공개 수치 다시 읽기 (X 좋아요·답글, Telegram 조회수, Threads 존재 확인)');const counts={X:[0,0],Telegram:[0,0],Threads:[0,0]};
  for(const s of seeds){cancelled(j);const label=s.hookTitle.slice(0,22);
   try{const r=await probeSeed(j,s);const plat=s.platform in counts?s.platform:null;if(plat)counts[plat][0]++;
    if(r.ok){if(plat)counts[plat][1]++;if(r.metrics)research.metrics.push({id:s.id,observedAt:new Date().toISOString(),...r.metrics,source:s.platform==='Telegram'?'Telegram 임베드(표기 반올림)':'X 공개 API'});log(j,'ok',s.platform+' · '+label+' — '+r.notes.join(' / '));}
    else{warn++;log(j,'warn',s.platform+' · '+label+' — '+r.notes.join(' / '));research.failed.push({what:s.id,reason:r.notes[0]||'읽지 못함'});}
   }catch(e){if(e.message==='중단됨')throw e;warn++;log(j,'warn',s.platform+' · '+label+' — 읽지 못함 ('+String(e.message).slice(0,60)+')');research.failed.push({what:s.id,reason:'네트워크 오류'});}
   prog(j,++done);}
  for(const [k,v] of Object.entries(counts))if(v[0])research.searched.push({platform:k,query:'글감 수치 재관측',found:v[1]});
  /* 3) 새 후보 */
  log(j,'info','③ Hacker News에서 최근 30일 AI 교육 인기글 찾기 (추천 150점 이상)');
  const since=Math.floor(Date.now()/1000)-30*86400,known=new Set(seeds.map(s=>s.url)),seen=new Map();let qOk=0;
  for(const q of QUERIES){cancelled(j);
   try{const url=`${upstream.hn}/api/v1/search?query=${encodeURIComponent(q)}&tags=story&numericFilters=${encodeURIComponent('points>=150,created_at_i>'+since)}&hitsPerPage=10`;const r=await http(j,url);
    if(r.status!==200)throw new Error('HTTP '+r.status);const hits=(JSON.parse(r.text).hits||[]).filter(h=>h&&isNum(h.points)&&h.title&&relSearch(h.title)&&/^\d{1,12}$/.test(String(h.objectID)));let fresh=0;
    for(const h of hits)if(!seen.has(h.objectID)){seen.set(h.objectID,h);fresh++;}
    qOk++;log(j,'ok','"'+q+'": 관련 글 '+hits.length+'건 (새로 모은 것 '+fresh+'건)');
   }catch(e){if(e.message==='중단됨')throw e;warn++;log(j,'warn','"'+q+'": 읽지 못함 ('+String(e.message).slice(0,60)+')');research.failed.push({what:'HN '+q,reason:'읽지 못함'});}
   prog(j,++done);}
  const cands=[...seen.values()].sort((a,b)=>b.points-a.points).slice(0,8);
  for(const h of cands){const link=`https://news.ycombinator.com/item?id=${h.objectID}`;if(known.has(link)||(h.url&&known.has(h.url)))continue;
   research.candidates.push({id:'hn-'+h.objectID,platform:'Hacker News',title:String(h.title).slice(0,200),url:link,sourceUrl:/^https:\/\//.test(String(h.url||''))?h.url:null,author:h.author?String(h.author).slice(0,80):null,date:String(h.created_at||'').slice(0,10)||new Date().toISOString().slice(0,10),metrics:{points:h.points,comments:isNum(h.num_comments)?h.num_comments:null,observedAt:new Date().toISOString()}});}
  research.searched.push({platform:'Hacker News',query:QUERIES.join(' / '),found:cands.length});
  /* 새 글이 한 건도 없으면 범위를 단계적으로 넓혀 최소 1건을 찾는다 */
  {
   log(j,'info','모든 출처에서 인기글을 더 찾습니다 (Hacker News 확장, Telegram, dev.to, GitHub). 가장 인기 있을 글 1건은 반드시 추가합니다');
   const knownSet=new Set([...known,...((gt.candidates||[]).map(c=>c.url))]);const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40);
   const nowIso=()=>new Date().toISOString();
   const pool=[];
   const take=(list)=>{let n=0;for(const c of list){if(!c||!c.url||knownSet.has(c.url)||pool.some(x=>x.id===c.id)||research.candidates.some(x=>x.id===c.id))continue;pool.push(c);n++;}return n;};
   const stages=[
    {name:'Hacker News 최근 90일 추천 100점 이상',run:async()=>{const since=Math.floor(Date.now()/1000)-90*86400,found=[];for(const q of QUERIES){cancelled(j);const r=await http(j,upstream.hn+'/api/v1/search?query='+encodeURIComponent(q)+'&tags=story&numericFilters='+encodeURIComponent('points>=100,created_at_i>'+since)+'&hitsPerPage=10');if(r.status!==200)continue;for(const h of (JSON.parse(r.text).hits||[]))if(h&&isNum(h.points)&&h.title&&relSearch(h.title)&&/^\d{1,12}$/.test(String(h.objectID)))found.push({id:'hn-'+h.objectID,platform:'Hacker News',title:String(h.title).slice(0,200),url:'https://news.ycombinator.com/item?id='+h.objectID,sourceUrl:/^https:\/\//.test(String(h.url||''))?h.url:null,author:h.author?String(h.author).slice(0,80):null,date:String(h.created_at||'').slice(0,10)||nowIso().slice(0,10),metrics:{points:h.points,comments:isNum(h.num_comments)?h.num_comments:null,observedAt:nowIso()}});}return take(found,2);}},
    {name:'Telegram 공개 채널 최근 글',run:async()=>{const chans=[...new Set(seeds.map(s=>tgRef(s.url)).filter(Boolean).map(x=>x.ch))].slice(0,6),found=[];for(const ch of chans){cancelled(j);const r=await http(j,upstream.tg+'/s/'+ch);if(r.status!==200)continue;const parts=r.text.split('data-post="').slice(1);for(const p of parts){const m=/^([A-Za-z0-9_]{4,40})\/(\d{1,9})"/.exec(p);if(!m||m[1].toLowerCase()!==ch.toLowerCase())continue;const tx=/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/.exec(p);const text=tx?tx[1].replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,' ').replace(/\s+/g,' ').trim():'';const v=/tgme_widget_message_views">([^<]+)</.exec(p),views=v?parseViews(v[1]):null;if(!text||views==null)continue;if(!(relevant(text)||(!custom.length&&/(AI|인공지능|챗GPT|GPT|교육|학습|수업)/i.test(text))))continue;const dt=/datetime="([^"]+)"/.exec(p);found.push({id:('tg-'+slug(ch)+'-'+m[2]).slice(0,60),platform:'Telegram',title:text.slice(0,120),url:'https://t.me/'+m[1]+'/'+m[2],sourceUrl:null,author:'@'+m[1],date:dt?dt[1].slice(0,10):nowIso().slice(0,10),metrics:{points:views,comments:null,label:'Telegram 조회',observedAt:nowIso()}});}}return take(found,2);}},
    {name:'dev.to 최근 30일 인기 글',run:async()=>{const r=await http(j,upstream.devto+'/api/articles?tag=ai&top=30&per_page=30');if(r.status!==200)return 0;const found=[];for(const a of (JSON.parse(r.text)||[]))if(a&&a.url&&/^https:\/\//.test(a.url)&&isNum(a.positive_reactions_count)&&a.title&&relevant(a.title+' '+(a.description||'')))found.push({id:'dv-'+a.id,platform:'dev.to',title:String(a.title).slice(0,200),url:a.url,sourceUrl:null,author:a.user&&a.user.username?String(a.user.username).slice(0,80):null,date:String(a.published_at||'').slice(0,10)||nowIso().slice(0,10),metrics:{points:a.positive_reactions_count,comments:isNum(a.comments_count)?a.comments_count:null,label:'dev.to 반응',observedAt:nowIso()}});return take(found,2);}},
    {name:'GitHub 최근 활동한 AI 교육 저장소',run:async()=>{const d=new Date(Date.now()-60*86400000).toISOString().slice(0,10);const r=await http(j,upstream.github+'/search/repositories?q='+encodeURIComponent((custom.length?custom[0]:'AI education')+' pushed:>'+d)+'&sort=stars&order=desc&per_page=10');if(r.status!==200)return 0;const found=[];for(const it of (JSON.parse(r.text).items||[]))if(it&&repoName(it.full_name)&&isNum(it.stargazers_count)&&relSearch((it.full_name||'')+' '+(it.description||'')))found.push({id:('gh-'+slug(it.full_name)).slice(0,60),platform:'GitHub',title:(it.full_name+(it.description?': '+it.description:'')).slice(0,200),url:'https://github.com/'+it.full_name,sourceUrl:null,author:it.owner&&it.owner.login?String(it.owner.login).slice(0,80):null,date:String(it.pushed_at||'').slice(0,10)||nowIso().slice(0,10),metrics:{points:it.stargazers_count,comments:null,label:'GitHub 별',observedAt:nowIso()}});return take(found,2);}},
    {name:'Hacker News 최근 1년 추천 50점 이상',run:async()=>{const since=Math.floor(Date.now()/1000)-365*86400,found=[];for(const q of QUERIES){cancelled(j);const r=await http(j,upstream.hn+'/api/v1/search?query='+encodeURIComponent(q)+'&tags=story&numericFilters='+encodeURIComponent('points>=50,created_at_i>'+since)+'&hitsPerPage=10');if(r.status!==200)continue;for(const h of (JSON.parse(r.text).hits||[]))if(h&&isNum(h.points)&&h.title&&relSearch(h.title)&&/^\d{1,12}$/.test(String(h.objectID)))found.push({id:'hn-'+h.objectID,platform:'Hacker News',title:String(h.title).slice(0,200),url:'https://news.ycombinator.com/item?id='+h.objectID,sourceUrl:/^https:\/\//.test(String(h.url||''))?h.url:null,author:h.author?String(h.author).slice(0,80):null,date:String(h.created_at||'').slice(0,10)||nowIso().slice(0,10),metrics:{points:h.points,comments:isNum(h.num_comments)?h.num_comments:null,observedAt:nowIso()}});}return take(found,2);}}
   ];
   for(const stg of stages){cancelled(j);try{const n=await stg.run();log(j,n?'ok':'info','확장 검색 · '+stg.name+': 새 글 '+n+'건');research.searched.push({platform:stg.name.split(' ')[0],query:'확장: '+stg.name,found:n});}catch(e){if(e.message==='중단됨')throw e;warn++;log(j,'warn','확장 검색 · '+stg.name+': 읽지 못함 ('+String(e.message).slice(0,50)+')');}}
   /* 인기 비교: 플랫폼마다 단위가 달라 기준값 대비 배율로 비교한다(실제 조회수끼리의 비교가 아님). 각 출처의 최고 1건과 전체 최고 1건을 추가한다 */
   const REF={'Hacker News':300,Telegram:3000,'dev.to':150,GitHub:1500},idx=c=>c.metrics.points/(REF[c.platform]||300);
   const byPlat={};for(const c of pool.sort((a,b)=>idx(b)-idx(a))){if(!byPlat[c.platform])byPlat[c.platform]=c;}
   for(const c of Object.values(byPlat)){research.candidates.push(c);}
   const all=research.candidates.slice().sort((a,b)=>idx(b)-idx(a));
   if(all[0]){all[0].topPick=true;log(j,'ok','이번 조사 최고 인기 후보: ['+all[0].platform+'] '+all[0].title.slice(0,50)+' ('+(all[0].metrics.label||'HN 추천')+' '+fmtN(all[0].metrics.points)+', 기준 대비 '+(Math.round(idx(all[0])*10)/10)+'배)');}
   else log(j,'warn','모든 출처를 확인했지만 게시판에 없는 새 글을 찾지 못했습니다');
   for(const [pl,c] of Object.entries(byPlat))log(j,'ok','출처별 최고: ['+pl+'] '+c.title.slice(0,40)+' ('+(c.metrics.label||'HN 추천')+' '+fmtN(c.metrics.points)+')');
  }
  log(j,cands.length?'ok':'info','새로 찾은 글 '+research.candidates.length+'건을 게시판 글감으로 추가할 준비를 마쳤습니다'+(cands[0]?' (최고 '+cands[0].points+'점: '+cands[0].title.slice(0,40)+')':''));
  /* 4) 반영 */
  cancelled(j);log(j,'info','④ 게시판에 반영 (새 글은 글감으로 추가, 형식 검사 → 검증 → 안전하게 교체)');
  research.note='앱 "조사 실행" 결과. X 조회수·Threads 수치는 공개 자료에 없어 읽지 않았습니다.'+(warn?' 경고 '+warn+'건.':'');
  try{const out=await applyToRoot(root,research);const sm=out.summary;prog(j,total,total);
   log(j,sm.autoAdded?'ok':'info','새 글감 추가: '+sm.autoAdded+'건'+(sm.autoAdded?' (게시판 맨 위 "신규" 표시, 제목·추천 수·주소만 읽은 상태라 글 세트는 아직 없음)':' (이번에 새로 찾은 글이 없습니다)'));
   log(j,'ok','반영 완료: 새 글감 '+sm.autoAdded+'건, 수치 변동 '+sm.changed+'건, 변화 없음 '+sm.unchanged+'건, GitHub 변동 '+sm.github+'건, 새 후보 '+sm.candidates+'건, 후보 점수 변동 '+sm.candidatesChanged+'건'+(sm.rejected?', 거절 '+sm.rejected+'건':'')+(sm.failed?', 읽지 못한 것 '+sm.failed+'건':''));
   for(const x of out.update.rejected)log(j,'warn','반영 거절: '+x.id+' · '+x.reason);
   j.result={ok:true,warnings:warn,summary:sm,updateId:sm.updateId,text:'새 글감 '+sm.autoAdded+' · 수치 변동 '+sm.changed+' · GitHub 변동 '+sm.github+' · 새 후보 '+sm.candidates+' · 경고 '+warn};
  }catch(e){log(j,'err','반영하지 못했습니다: '+String(e.message).slice(0,200)+' (게시판은 바뀌지 않았습니다)');j.result={ok:false,warnings:warn,text:'반영 실패: '+String(e.message).slice(0,120)};throw Object.assign(new Error('반영 실패'),{handled:true});}
 }

 async function runMine(j){
  const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),posts=st.posts||[];const total=posts.length+3;let done=0;prog(j,0,total);
  log(j,'info','내 글 '+posts.length+'건을 확인합니다. 읽기만 하고 아무것도 올리거나 바꾸지 않습니다.');let alive=0,missing=0,noUrl=0,warn=0;
  for(const p of posts){cancelled(j);const label=String(p.title).slice(0,24);const ref=threadsRef(p.permalink);
   if(!ref||ref.user.toLowerCase()!=='bryanaiphd_'){noUrl++;log(j,'info',label+' — 글 주소가 없어 존재 확인을 건너뜀');prog(j,++done);continue;}
   try{const r=await http(j,`${upstream.threads}/@${ref.user}/post/${ref.id}`);
    if(r.status===200){alive++;log(j,'ok',label+' — 공개 페이지 확인(200)');}else{missing++;warn++;log(j,'warn',label+' — 응답 '+r.status+(r.status===404?' (글을 찾지 못함)':''));}
   }catch(e){if(e.message==='중단됨')throw e;warn++;log(j,'warn',label+' — 읽지 못함 ('+String(e.message).slice(0,60)+')');}
   prog(j,++done);}
  cancelled(j);log(j,'warn','조회수·도달·프로필 클릭은 로그인된 Threads 인사이트에서만 보입니다. 앱이 직접 읽을 수 없습니다. 아래 "조회수 직접 입력"으로 바로 넣거나, 작업 세션에 맡기세요.');prog(j,++done);
  /* 재측정 대기 */
  const due=[];for(const p of posts){const t=Date.parse(p.publishedAt||'');if(Number.isNaN(t))continue;const ms=(p.metrics||[]).filter(m=>m&&m.observedAt);for(const hh of [24,72]){const at=t+hh*3600e3;if(Date.now()>=at&&!ms.some(m=>Date.parse(m.observedAt)>=at))due.push(String(p.title).slice(0,20)+' '+hh+'시간');}}
  log(j,due.length?'warn':'ok',due.length?'재측정이 필요한 글 '+due.length+'건: '+due.join(', '):'24시간·72시간 재측정이 필요한 글은 지금 없습니다.');prog(j,++done);
  /* 내 인기 글 분석: 기록된 조회 관측으로 상위 글의 공통점을 찾아 3단계 추천에 쓴다 */
  cancelled(j);let anText='';{const an=MA.maAnalyze(posts);
   if(an.ok){log(j,'info','내 인기 글 분석 (조회 관측이 있는 글 '+an.n+'건 중 상위 '+an.k+'건)');an.top.slice(0,5).forEach((x,i)=>log(j,'ok',(i+1)+'. '+x.title.slice(0,34)+' · 조회 '+fmtN(x.views)));an.takeaways.slice(0,3).forEach(t=>log(j,'ok',t));log(j,'ok','3단계 반영: '+an.angleWhy+' 글감 순위에도 상위 글과 겹치는 주제 가산점이 붙습니다.');
    const newest=Math.max(...posts.map(p=>{const m=(p.metrics||[]).filter(x=>x&&x.observedAt).map(x=>Date.parse(x.observedAt));return m.length?Math.max(...m):0;}));const ageH=(Date.now()-newest)/3600e3;if(ageH>24)log(j,'warn','가장 최근 조회 관측이 '+Math.round(ageH)+'시간 전 값입니다. 최신 값은 "조회수 직접 입력"이나 작업 세션으로 갱신하세요.');
    anText=' · 인기 글 분석 상위 '+an.k+'건 → 3단계 방향 '+an.angle;}
   else log(j,'warn','내 인기 글 분석을 건너뜀: '+an.reason);}
  prog(j,Math.min(total-1,done+1));
  /* 기록 */
  cancelled(j);
  try{const out=await applyMineToRoot(root,{from:'앱 확인 실행',checkedAt:new Date().toISOString(),note:'공개 페이지 확인: 존재 '+alive+'건'+(missing?', 문제 '+missing+'건':'')+(noUrl?', 주소 없음 '+noUrl+'건':'')+'. 조회수는 읽지 않음(로그인 필요).'});
   prog(j,total,total);log(j,'ok','갱신 기록에 한 줄을 남겼습니다.');j.result={ok:true,warnings:warn,summary:out.summary,text:'공개 페이지 확인 '+alive+'/'+posts.length+' · 재측정 대기 '+due.length+anText+' · 조회수는 직접 입력 필요'};
  }catch(e){log(j,'err','기록하지 못했습니다: '+String(e.message).slice(0,160));j.result={ok:false,warnings:warn,text:'기록 실패'};throw Object.assign(new Error('기록 실패'),{handled:true});}
 }

 async function runMineManual(j,payload){
  const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),byId=new Map((st.posts||[]).map(p=>[p.id,p]));
  const rows=Array.isArray(payload&&payload.posts)?payload.posts.slice(0,60):[];prog(j,0,rows.length+2);let done=0;const now=new Date().toISOString();
  log(j,'info','직접 입력한 수치를 검사합니다. 입력값은 관측 시각 '+new Date(now).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',hour12:false})+' KST(지금)으로 기록됩니다.');
  const posts=[];for(const r of rows){const p=r&&byId.get(String(r.id||''));const label=p?String(p.title).slice(0,22):String(r&&r.id||'?').slice(0,22);
   if(!p){log(j,'warn',label+' — 모르는 글 ID라 건너뜀');prog(j,++done);continue;}
   const m={observedAt:now};let bad=false,any=false;for(const k of ['views','likes','replies','reposts']){if(r[k]===''||r[k]==null)continue;if(!isNum(r[k])){bad=true;break;}m[k]=r[k];any=true;}
   if(bad){log(j,'warn',label+' — 음이 아닌 정수만 입력할 수 있어 건너뜀');}else if(!any){/* 빈 칸은 조용히 건너뜀 */}else{posts.push({id:p.id,title:p.title,metrics:m});log(j,'ok',label+' — '+['views','likes','replies','reposts'].filter(k=>m[k]!=null).map(k=>({views:'조회',likes:'좋아요',replies:'답글',reposts:'재게시'}[k])+' '+fmtN(m[k])).join(' · '));}
   prog(j,++done);}
  const a=payload&&payload.account;let account;
  if(a&&typeof a==='object'&&['views','viewers','netFollowers','reactions','profileClicks'].some(k=>a[k]!==''&&a[k]!=null)){const metrics={};let bad=false;for(const k of ['views','viewers','netFollowers','reactions','profileClicks']){if(a[k]===''||a[k]==null)continue;if(!isNum(a[k])){bad=true;break;}metrics[k]=a[k];}
   if(bad||!/^\d{4}-\d{2}-\d{2}$/.test(String(a.periodStart||''))||!/^\d{4}-\d{2}-\d{2}$/.test(String(a.periodEnd||'')))log(j,'warn','계정 30일 지표 — 기간(YYYY-MM-DD)과 정수 수치가 필요해 건너뜀');else{account={observedAt:now,scope:'account_30d',periodStart:a.periodStart,periodEnd:a.periodEnd,source:'사용자 직접 입력(앱) · Threads 인사이트 화면',metrics,note:'사용자가 인사이트 화면을 보고 입력한 값'};log(j,'ok','계정 30일 지표 '+a.periodStart+' ~ '+a.periodEnd+' 입력 확인');}}
  prog(j,++done);
  if(!posts.length&&!account){log(j,'warn','반영할 수치가 없습니다. 입력칸을 하나 이상 채우세요.');j.result={ok:false,warnings:1,text:'입력된 수치 없음'};return;}
  try{const out=await applyMineToRoot(root,{from:'직접 입력(앱)',checkedAt:now,posts,account,note:'사용자가 앱에서 직접 입력한 값'});const sm=out.summary;prog(j,rows.length+2,rows.length+2);
   log(j,'ok','반영 완료: 수치 변동 '+sm.changed+'건, 변화 없음 '+sm.unchanged+'건'+(sm.account?', 계정 지표 1건':'')+(sm.failed?', 반영하지 못한 것 '+sm.failed+'건':''));for(const x of out.update.failed)log(j,'warn',x.what+': '+x.reason);
   j.result={ok:true,warnings:sm.failed,summary:sm,text:'수치 변동 '+sm.changed+' · 변화 없음 '+sm.unchanged+(sm.account?' · 계정 지표 1건':'')};
  }catch(e){log(j,'err','반영하지 못했습니다: '+String(e.message).slice(0,200)+' (아무것도 바뀌지 않았습니다)');j.result={ok:false,warnings:1,text:'반영 실패'};throw Object.assign(new Error('반영 실패'),{handled:true});}
 }

 async function runVerify(j,payload){
  const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),ids=Array.isArray(payload&&payload.seedIds)?payload.seedIds.slice(0,12).map(String):[];
  const seeds=(st.globalTopic.seeds||[]).filter(s=>ids.includes(s.id)),repos=[...new Set(seeds.map(s=>s.github&&s.github.name).filter(Boolean))];
  const total=repos.length+seeds.length;let done=0;prog(j,0,total);const out={repos:{},sources:{}};
  log(j,'info','글에 쓴 근거를 지금 다시 확인합니다 (게시판 기록은 바꾸지 않음).');
  for(const name of repos){cancelled(j);try{const r=await checkRepo(j,name);if(r.ok){out.repos[name]={ok:true,stars:r.observed.stars,license:r.observed.license,pushedAt:r.observed.pushedAt,archived:r.observed.archived,checkedAt:r.observed.checkedOn};log(j,'ok','GitHub '+name+' — 있음 · ★ '+fmtN(r.observed.stars)+' · '+(r.observed.license||'라이선스 미표기'));}else{out.repos[name]={ok:false,note:r.note};log(j,'warn','GitHub '+name+' — '+r.note);}}catch(e){if(e.message==='중단됨')throw e;out.repos[name]={ok:false,note:'네트워크 오류'};log(j,'warn','GitHub '+name+' — 읽지 못함');}prog(j,++done);}
  for(const s of seeds){cancelled(j);try{const r=await probeSeed(j,s);out.sources[s.id]={ok:r.ok,note:r.notes[0]||''};log(j,r.ok?'ok':'warn','원글 '+s.platform+' · '+s.hookTitle.slice(0,22)+' — '+(r.notes[0]||''));}catch(e){if(e.message==='중단됨')throw e;out.sources[s.id]={ok:false,note:'네트워크 오류'};log(j,'warn','원글 '+s.platform+' · '+s.hookTitle.slice(0,22)+' — 읽지 못함');}prog(j,++done);}
  const bad=Object.values(out.repos).filter(x=>!x.ok).length+Object.values(out.sources).filter(x=>!x.ok).length;
  j.result={ok:true,warnings:bad,data:out,text:'GitHub '+Object.values(out.repos).filter(x=>x.ok).length+'/'+repos.length+' 확인 · 원글 '+Object.values(out.sources).filter(x=>x.ok).length+'/'+seeds.length+' 확인'};
  log(j,bad?'warn':'ok','확인 끝: '+j.result.text);
 }


 /* ---------- 본문 읽기: 제목·수치만 있는 자동 수집 글감의 원문 일부를 공개 주소에서 읽는다(읽기만, 기록은 바꾸지 않음) ---------- */
 const clean=t=>String(t||'').replace(/<[^>]+>/g,' ').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').replace(/&#x2F;/g,'/').replace(/\s+/g,' ').trim();
 const cut=(t,n)=>{const a=[...String(t)];return a.length>n?a.slice(0,n-1).join('')+'…':a.join('');};
 /* 원문 기사: 실제 운영에서만 읽는다(시험은 가짜 상위 서버만 쓰므로 건너뜀). 리다이렉트는 3번까지, 매번 주소를 다시 검사한다. */
 const liveNet=upstream.hn===REAL.hn||!!articleFetch;
 async function readArticle(j,url){
  if(!liveNet)return {ok:false,note:'시험 환경이라 기사 본문은 읽지 않음'};
  let cur=String(url||'');
  for(let hop=0;hop<4;hop++){
   const u=articleFetch?new URL(cur):await publicHttps(cur);if(!u)return {ok:false,note:'읽을 수 없는 주소(https 공개 주소만 읽음)'};
   await sleep(rateMs,j.ac.signal);const sig=AbortSignal.any([j.ac.signal,AbortSignal.timeout(12000)]);
   let r;try{r=await (articleFetch||fetchImpl)(u.href,{headers:{'user-agent':UA,accept:'text/html,application/xhtml+xml'},signal:sig,redirect:'manual'});}catch(e){if(j.ac.signal.aborted)throw new Error('중단됨');return {ok:false,note:'사이트에 연결하지 못함('+String(e.name==='TimeoutError'?'12초 시간 초과':e.message).slice(0,40)+')'};}
   if(r.status>=300&&r.status<400){const loc=r.headers.get('location');try{await r.body?.cancel();}catch{}if(!loc)return {ok:false,note:'이동 주소 없음'};try{cur=new URL(loc,u).href;}catch{return {ok:false,note:'이동 주소 형식 오류'};}continue;}
   if(r.status!==200){try{await r.body?.cancel();}catch{}return {ok:false,note:'사이트 응답 '+r.status+(r.status===403||r.status===429?' (자동 읽기를 막는 사이트)':'')};}
   if(!/text\/html|application\/xhtml/i.test(String(r.headers.get('content-type')||''))){try{await r.body?.cancel();}catch{}return {ok:false,note:'웹 문서가 아님(PDF나 영상 등)'};}
   const a=extractArticle(await readLimited(r,1500000));
   if(!a.paras.length&&!a.desc)return {ok:false,note:'본문 문단을 찾지 못함(화면을 스크립트로 그리는 사이트일 수 있음)'};
   return {ok:true,url:u.href,title:cut(a.title,140),desc:cut(a.desc,300),paras:a.paras.slice(0,5).map(p=>cut(p,280)),total:a.paras.length,repos:(a.repos||[]).slice(0,3)};
  }
  return {ok:false,note:'이동이 너무 많음'};
 }
 /* 글이 가리키는 GitHub 저장소를 GitHub API로 확인한다. 없거나 요청 한도에 걸리면 null. relation에는 공식 원본인지, 언급만 된 저장소인지 적는다. */
 async function repoInfo(j,name,relation){const n=repoName(name);if(!n)return null;try{const r=await checkRepo(j,n);if(!r.ok)return null;const full=repoName(r.full)||n;return {name:full,url:'https://github.com/'+full,stars:r.observed.stars,license:r.observed.license,checkedOn:r.observed.checkedOn,relation};}catch(e){if(e.message==='중단됨')throw e;return null;}}
 async function readSeed(j,s){
  const hn=hnId(s.url),tg=tgRef(s.url),dv=devtoRef(s.url),gh=/^https:\/\/github\.com\/([^/]+\/[^/]+)\/?$/.exec(String(s.url||''));
  if(hn){const r=await http(j,upstream.hn+'/api/v1/items/'+hn);if(r.status!==200)return {ok:false,note:'Hacker News 응답 '+r.status};let d;try{d=JSON.parse(r.text);}catch{return {ok:false,note:'해석 실패'};}
   const kids=(d.children||[]).filter(c=>c.text).map(c=>({a:String(c.author||''),t:cut(clean(c.text),200)})).filter(c=>c.t.length>40).slice(0,3);
   const outUrl=/^https:\/\//.test(String(d.url||''))?String(d.url):null;const art=outUrl?await readArticle(j,outUrl):null;
   const ghm=outUrl&&/^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/?(?:[#?].*)?$/.exec(outUrl);
   const repo=ghm?await repoInfo(j,ghm[1],'원글이 소개한 저장소(공식 원본)'):(art&&art.ok&&art.repos&&art.repos.length?await repoInfo(j,art.repos[0],'원문 기사에 링크된 저장소(기사가 언급한 저장소이며 공식 구현인지는 확인하지 못함)'):null);
   return {ok:true,kind:'hn',repo,title:cut(clean(d.title),140),quotes:kids,points:isNum(d.points)?d.points:null,comments:Array.isArray(d.children)?d.children.length:null,outUrl,article:art&&art.ok?art:null,articleNote:art?(art.ok?'':art.note):'연결된 기사 없음',note:'Hacker News 제목과 댓글 '+kids.length+'개 읽음'+(art?(art.ok?' · 원문 기사 '+art.paras.length+'문단 읽음(전체 '+art.total+'문단 중 앞부분)':' · 원문 기사는 읽지 못함: '+art.note):'')};}
  if(gh){const n=repoName(gh[1]);if(!n)return {ok:false,note:'저장소 이름 형식 오류'};const r=await http(j,upstream.github+'/repos/'+n);if(r.status!==200)return {ok:false,note:'GitHub 응답 '+r.status};let d;try{d=JSON.parse(r.text);}catch{return {ok:false,note:'해석 실패'};}
   const ghFull=repoName(d.full_name)||n;
   return {ok:true,kind:'gh',repo:{name:ghFull,url:'https://github.com/'+ghFull,stars:isNum(d.stargazers_count)?d.stargazers_count:null,license:(d.license&&d.license.spdx_id)||null,checkedOn:new Date().toISOString(),relation:'원글이 이 저장소(공식 원본)'},desc:cut(clean(d.description),220),stars:isNum(d.stargazers_count)?d.stargazers_count:null,license:(d.license&&d.license.spdx_id)||null,pushedAt:d.pushed_at?String(d.pushed_at).slice(0,10):null,topics:(d.topics||[]).slice(0,6),note:'GitHub 저장소 설명 읽음(README는 읽지 않음)'};}
  if(dv){const r=await http(j,upstream.devto+'/api/articles/'+dv.user+'/'+dv.slug);if(r.status!==200)return {ok:false,note:'dev.to 응답 '+r.status};let d;try{d=JSON.parse(r.text);}catch{return {ok:false,note:'해석 실패'};}
   const paras=String(d.body_markdown||'').replace(/^---[\s\S]*?---/,'').split(/\n\s*\n/).map(p=>clean(p.replace(/[#>*`_]/g,''))).filter(p=>p.length>60).slice(0,2).map(p=>cut(p,200));
   const dvr=/https:\/\/github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100})/.exec(String(d.body_markdown||''));
   const dvRepo=dvr?await repoInfo(j,dvr[1].replace(/\.git$/,''),'글에 링크된 저장소(글쓴이가 언급한 저장소이며 공식 구현인지는 확인하지 못함)'):null;
   return {ok:true,kind:'dv',repo:dvRepo,desc:cut(clean(d.description),200),paras,minutes:isNum(d.reading_time_minutes)?d.reading_time_minutes:null,tags:String(d.tags||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,5),note:'dev.to 글 설명과 앞부분 '+paras.length+'문단 읽음'};}
  if(tg){const r=await http(j,upstream.tg+'/'+tg.ch+'/'+tg.id+'?embed=1&mode=tme');if(r.status!==200)return {ok:false,note:'Telegram 응답 '+r.status};const m=/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/.exec(r.text);const txt=m?cut(clean(m[1]),320):'';
   return txt?{ok:true,kind:'tg',text:txt,note:'Telegram 글 앞부분 읽음'}:{ok:false,note:'글 본문을 찾지 못함'};}
  if(/^https:\/\//.test(String(s.url||''))&&!xId(s.url)&&!threadsRef(s.url)){const art=await readArticle(j,s.url);if(art.ok)return {ok:true,kind:'web',repo:art.repos&&art.repos.length?await repoInfo(j,art.repos[0],'원문에 링크된 저장소(원문이 언급한 저장소이며 공식 구현인지는 확인하지 못함)'):null,article:art,note:'원문 '+art.paras.length+'문단 읽음(전체 '+art.total+'문단 중 앞부분)'};return {ok:false,note:'원문을 읽지 못함: '+art.note};}
  return {ok:false,note:xId(s.url)||threadsRef(s.url)?'X와 Threads 글 본문은 로그인 없이는 읽을 수 없음':'이 주소 형식은 읽기 대상이 아님'};
 }
 async function runRead(j,payload){
  const st=JSON.parse(await fs.readFile(path.join(root,'state.json'),'utf8')),ids=Array.isArray(payload&&payload.seedIds)?payload.seedIds.slice(0,6).map(String):[];
  const seeds=(st.globalTopic.seeds||[]).filter(s=>ids.includes(s.id));prog(j,0,seeds.length);const out={};let done=0;
  log(j,'info','고른 글의 원문 일부를 공개 주소에서 읽습니다 (읽기만 하고 게시판 기록은 바꾸지 않음).');
  for(const s of seeds){cancelled(j);try{const r=await readSeed(j,s);out[s.id]=r;log(j,r.ok?'ok':'warn',s.platform+' · '+cut(s.hookTitle||s.sourceTitle||s.id,24)+' — '+r.note);}catch(e){if(e.message==='중단됨')throw e;out[s.id]={ok:false,note:'네트워크 오류'};log(j,'warn',s.platform+' — 네트워크 오류');}prog(j,++done);}
  j.result={ok:true,warnings:Object.values(out).filter(x=>!x.ok).length,data:out,text:'원문 읽기 '+Object.values(out).filter(x=>x.ok).length+'/'+seeds.length};log(j,'ok','읽기 끝: '+j.result.text);
 }
 const RUNNERS={research:runResearch,mine:runMine,'mine-manual':runMineManual,verify:runVerify,read:runRead};
 const LOCK={research:'research',mine:'mine','mine-manual':'mine',verify:'verify',read:'read'};
 async function start(kind,payload){
  await ready;if(!RUNNERS[kind])return {status:400,body:{error:'알 수 없는 작업'}};
  for(const j of jobs.values())if(j.status==='running'&&LOCK[j.kind]===LOCK[kind])return {status:200,body:{id:j.id,existing:true}};
  const j={id:randomUUID(),kind,status:'running',startedAt:new Date().toISOString(),steps:[],progress:{done:0,total:0},ac:new AbortController(),result:null};jobs.set(j.id,j);await save(j);
  (async()=>{try{await RUNNERS[kind](j,payload);j.status=j.ac.signal.aborted?'cancelled':'done';}
   catch(e){if(e.message==='중단됨'||j.ac.signal.aborted){j.status='cancelled';log(j,'warn','사용자가 중단했습니다. 이미 반영된 것은 없고, 반영 전이라면 게시판은 그대로입니다.');if(!j.result)j.result={ok:false,warnings:0,text:'중단됨'};}
    else{j.status='failed';if(!e.handled)log(j,'err','작업이 중간에 실패했습니다: '+String(e.message).slice(0,200));if(!j.result)j.result={ok:false,warnings:0,text:'실패'};}}
   j.finishedAt=new Date().toISOString();await save(j);await trim().catch(()=>{});})();
  return {status:201,body:{id:j.id}};
 }
 async function load(id){if(jobs.has(id))return pub(jobs.get(id));try{return JSON.parse(await fs.readFile(path.join(dir,id+'.json'),'utf8'));}catch{return null;}}
 async function list(kind,limit){await ready;const out=[];for(const f of await fs.readdir(dir)){if(!/^[a-f0-9-]{36}\.json$/.test(f))continue;const id=f.slice(0,-5),j=await load(id);if(j&&(!kind||j.kind===kind))out.push({id:j.id,kind:j.kind,status:j.status,startedAt:j.startedAt,finishedAt:j.finishedAt,progress:j.progress,text:j.result&&j.result.text||''});}
  out.sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt));return out.slice(0,limit);}

 async function handle(req,res,u,{readJson,reply}){
  if(u.pathname==='/api/jobs'&&req.method==='GET'){const kind=u.searchParams.get('kind');if(kind&&!RUNNERS[kind]){reply(res,400,{error:'알 수 없는 작업'});return true;}reply(res,200,{items:await list(kind,Math.min(20,Number(u.searchParams.get('limit'))||5))});return true;}
  if(u.pathname==='/api/jobs'&&req.method==='POST'){const b=await readJson(req,200000);const r=await start(String(b&&b.kind||''),b&&b.payload);reply(res,r.status,r.body);return true;}
  const m=/^\/api\/jobs\/([a-f0-9-]{36})(\/cancel)?$/.exec(u.pathname);
  if(m&&req.method==='GET'&&!m[2]){const j=await load(m[1]);reply(res,j?200:404,j||{error:'작업을 찾지 못함'});return true;}
  if(m&&req.method==='POST'&&m[2]){await readJson(req,1000);const j=jobs.get(m[1]);if(!j||j.status!=='running'){reply(res,409,{error:'실행 중인 작업이 아님'});return true;}j.ac.abort();reply(res,202,{ok:true});return true;}
  return false;
 }
 return {handle,start,load,list,ready};
}
