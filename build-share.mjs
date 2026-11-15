import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
// Only explicitly curated public data. Never read raw meetings, inbox, uploads, or private state here.
const data=JSON.parse(await fs.readFile(path.join(root,'public-approved.json'),'utf8'));
if(data.publicReadOnly!==true)throw new Error('Public export must be read-only');
const forbiddenKeys=new Set(['rawText','dataBase64','email','password','access_token','auth_token','privatePath']);
function audit(v){if(Array.isArray(v)){v.forEach(audit);return;}if(v&&typeof v==='object'){for(const [k,x]of Object.entries(v)){if(forbiddenKeys.has(k))throw new Error('Private field in public export: '+k);audit(x);}}else if(typeof v==='string'&&(/C:\\Users\\/i.test(v)||/심주섭인공지능사업추진실|티립스 최재중|박종태대표/.test(v)))throw new Error('Private value in public export');}
audit(data);
let html=await fs.readFile(path.join(root,'index.html'),'utf8');
const embedded=JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
html=html.replace('<script>','<script>window.OFFICE_PUBLIC_READONLY=true;window.OFFICE_PUBLIC_STATE='+embedded+';</script>\n<script>');
if(!html.includes('function load(){'))throw new Error('Public loader insertion point missing');
html=html.replace('function load(){','function load(){\n if(window.OFFICE_PUBLIC_READONLY&&window.OFFICE_PUBLIC_STATE){var restored=restoreDecisionWorkbench(window.OFFICE_PUBLIC_STATE);var same=S&&JSON.stringify(S)===JSON.stringify(restored);S=restored;srcMode="외부 공유용 정적 스냅샷";fetchErr=null;lastFetch=new Date();render(same);return Promise.resolve();}');
html=html.replace('앱 화면은 브라우저와 서버가 열려 있는 동안만 갱신됩니다. 상시 실행 서비스가 아닙니다.','운영 원본은 읽기 전용입니다. 선택 결과는 내 브라우저에만 저장되며 로컬 앱과 동기화되지 않습니다.').replaceAll('서버 state','공유 스냅샷').replaceAll('마지막 수신:','화면 시각:').replace('(5초 주기, 탭 표시 중)','(데이터는 공유 시점 고정)');
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">');
await fs.mkdir(path.join(root,'public-share'),{recursive:true});await fs.writeFile(path.join(root,'public-share','index.html'),html);const outDir=process.env.OFFICE_SHARE_OUT?path.resolve(process.env.OFFICE_SHARE_OUT):path.join(root,'dist');await fs.mkdir(outDir,{recursive:true});for(const n of (process.env.OFFICE_SHARE_LEGACY==='1'?['AItutor21_공유용.html','AItutor21_AI오피스_인터랙티브.html','AItutor21_AI오피스_v2.html','AItutor21_AI교육_스튜디오.html']:['AItutor21_AI교육_스튜디오.html']))await fs.writeFile(path.join(outDir,n),html);
const result={builtAt:new Date().toISOString(),privacyAudit:'passed',readOnly:true,bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex'),automaticRuntime:false};await fs.writeFile(path.join(root,'public-build-report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
