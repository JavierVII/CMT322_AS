import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root = fileURLToPath(new URL('../../', import.meta.url));
const runs=[];
for (const [name,args] of [
 ['unit',['--test','tests/data.test.mjs','tests/store.test.mjs']],
 ['core-chrome',['tests/browser-check.mjs']],
 ['core-edge',['tests/browser-check.mjs','--edge']],
 ['information-chrome',['tests/information-browser.mjs']],
 ['information-edge',['tests/information-browser.mjs','--edge']],
 ['adversarial-chrome',['tests/review-2026-10-16.mjs']],
 ['adversarial-edge',['tests/review-2026-10-16.mjs','--edge']]
]) {
 const startedAt=new Date().toISOString();let output='';
 const exitCode=await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,args,{cwd:root,windowsHide:true,env:{...process.env,MUTIALINE_QA_DIR:'../docs/redesign-2026-10-16/'}});
  child.stdout.on('data',b=>{output+=b;process.stdout.write(b);});
  child.stderr.on('data',b=>{output+=b;process.stderr.write(b);});
  child.on('error',reject);child.on('exit',resolve);
 });
 await fs.writeFile(new URL(name+'.log',import.meta.url),output);
 runs.push({name,startedAt,finishedAt:new Date().toISOString(),exitCode});
 await fs.writeFile(new URL('regression-runs.json',import.meta.url),JSON.stringify(runs,null,2));
}
process.exitCode=runs.some(run=>run.exitCode!==0)?1:0;
console.log(JSON.stringify(runs));
