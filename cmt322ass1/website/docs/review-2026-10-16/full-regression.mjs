import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const folder = fileURLToPath(new URL('./', import.meta.url));
const root = fileURLToPath(new URL('../../', import.meta.url));
const docs = path.join(root, 'docs');
const names = (await fs.readdir(docs)).filter(n => /^(browser-|layout-|qa-|information-)/.test(n));
const baseline = path.join(folder, 'previous-evidence');
await fs.mkdir(baseline, { recursive:true });
for (const name of names) await fs.copyFile(path.join(docs,name),path.join(baseline,name));
try { await fs.cp(path.join(docs,'screenshots'),path.join(baseline,'screenshots'),{recursive:true}); } catch(e) { if(e.code!=='ENOENT') throw e; }
const runs=[];
for (const [name, args] of [
 ['core-chrome',['tests/browser-check.mjs']],
 ['core-edge',['tests/browser-check.mjs','--edge']],
 ['information-chrome',['tests/information-browser.mjs']],
 ['information-edge',['tests/information-browser.mjs','--edge']]
]) {
 const startedAt=new Date().toISOString(); let output='';
 const code=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,args,{cwd:root,windowsHide:true});
  child.stdout.on('data',b=>{output+=b;process.stdout.write(b);});
  child.stderr.on('data',b=>{output+=b;process.stderr.write(b);});
  child.on('error',reject);child.on('exit',resolve);
 });
 await fs.writeFile(path.join(folder,name+'.log'),output);
 runs.push({name,startedAt,finishedAt:new Date().toISOString(),exitCode:code});
 await fs.writeFile(path.join(folder,'regression-runs.json'),JSON.stringify(runs,null,2));
}
for(const name of (await fs.readdir(docs)).filter(n=>/^(browser-|layout-|qa-|information-)/.test(n))) await fs.copyFile(path.join(docs,name),path.join(folder,name));
await fs.cp(path.join(docs,'screenshots'),path.join(folder,'screenshots'),{recursive:true});
console.log(JSON.stringify(runs));
process.exitCode=runs.some(r=>r.exitCode!==0)?1:0;
