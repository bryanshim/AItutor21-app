import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const file=process.argv[2]||path.join(root,'state.json');
const s=JSON.parse(await fs.readFile(file,'utf8')),errors=[];
for(const k of ['knowledgeGraph','contextGraph']){const g=s[k];if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)){errors.push(k+': missing graph');continue;}const ids=new Set(g.nodes.map(n=>n.id));if(ids.size!==g.nodes.length)errors.push(k+': duplicate node ids');for(const e of g.edges)if(!ids.has(e.from)||!ids.has(e.to))errors.push(k+': dangling edge '+e.from+' -> '+e.to);}
for(const k of ['tasks','agents']){const arr=s[k]||[];if(new Set(arr.map(x=>x.id)).size!==arr.length)errors.push(k+': duplicate ids');}
const evidence=new Set([...(s.evidence||[]),...(s.snapshots||[])].map(x=>x.id));for(const t of s.tasks||[])for(const e of t.evidenceIds||[])if(!evidence.has(e))errors.push('task '+t.id+': unknown evidence '+e);
for(const snap of s.snapshots||[])for(const [key,value]of Object.entries(snap.metrics||{}))if(value!==null&&(typeof value!=='number'||!Number.isFinite(value)))errors.push('snapshot '+snap.id+': invalid metric '+key);
const out={ok:errors.length===0,checkedAt:new Date().toISOString(),errors,counts:{agents:(s.agents||[]).length,tasks:(s.tasks||[]).length,graphs:2}};console.log(JSON.stringify(out,null,2));if(errors.length)process.exitCode=1;
