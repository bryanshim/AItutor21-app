import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
async function fingerprint(root){const hash=createHash('sha256');async function visit(p,label){let st;try{st=await fs.stat(p);}catch(e){if(e.code==='ENOENT'){hash.update(label+':missing');return;}throw e;}if(st.isDirectory()){for(const n of (await fs.readdir(p)).sort())await visit(path.join(p,n),label+'/'+n);}else{hash.update(label);hash.update(await fs.readFile(p));}}for(const name of ['state.json','inbox','meetings','attachments','uploads','private'])await visit(path.join(root,name),name);return hash.digest('hex');}

// Mutating HTTP tests must never use the production data root or port.
export async function startIsolatedOffice(sourceRoot,extraEnv={}){
 const tmpBase=(process.env.OFFICE_TEST_TMP||path.join((await import('node:os')).tmpdir(),'aitutor21-test'));await fs.mkdir(tmpBase,{recursive:true});
 const root=await fs.mkdtemp(path.join(tmpBase,'office-isolated-test-'));
 for(const name of ['state.json','references.json','index.html'])await fs.copyFile(path.join(sourceRoot,name),path.join(root,name));
 for(const name of ['meetings','attachments','uploads','private']){try{await fs.cp(path.join(sourceRoot,name),path.join(root,name),{recursive:true});}catch(e){if(e.code!=='ENOENT')throw e;}}
 await fs.mkdir(path.join(root,'inbox'),{recursive:true});
 const before=await fingerprint(sourceRoot);
 const child=spawn(process.execPath,[path.join(sourceRoot,'server.mjs')],{cwd:sourceRoot,env:{...process.env,PORT:'0',OFFICE_DATA_ROOT:root,...extraEnv},stdio:['ignore','pipe','pipe']});
 let stderr='';child.stderr.on('data',b=>{stderr+=b.toString();});
 const base=await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(new Error('Isolated server startup timeout')),10000);child.stdout.on('data',b=>{text+=b.toString();const m=/http:\/\/127\.0\.0\.1:(\d+)/.exec(text);if(m){clearTimeout(timer);resolve(m[0]);}});child.once('error',e=>{clearTimeout(timer);reject(e);});child.once('exit',code=>{clearTimeout(timer);if(code!==null)reject(new Error('Isolated server exit '+code+': '+stderr));});});
 return {root,base,async close(){if(child.exitCode===null){child.kill();await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,3000))]);}await fs.rm(root,{recursive:true,force:true});const after=await fingerprint(sourceRoot);if(before!==after)throw new Error('Production data changed during isolated tests');await fs.writeFile(path.join(sourceRoot,'isolation-proof.json'),JSON.stringify({checkedAt:new Date().toISOString(),productionUnchanged:true,mode:'separate-data-root-and-temporary-port',protected:['state','inbox','meetings','attachments','uploads','private']},null,2));}};
}
