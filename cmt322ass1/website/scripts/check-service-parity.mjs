import {readdir} from 'node:fs/promises';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const target=resolve(process.argv[2] || '../hosting');
for (const name of ['api-utils','accounts-api','feedback-api','announcements-api','businesses-api','scenarios-api']) {
  const file='server/'+name+'.js';
  const read=async path=>(await readFile(path,'utf8')).replaceAll('\r\n','\n');
  assert.equal(await read(resolve(target,file)),await read(new URL('../'+file,import.meta.url)),file+' differs');
}
console.log('All six service modules match.');

for (const name of ['locations','route-data','legacy-data','feedback-store','demo-impact-data','demo-road-network','route-geography','scenario-contract','business-contract']) {
  const file='assets/js/'+name+'.js';
  const read=async path=>(await readFile(path,'utf8')).replaceAll('\r\n','\n');
  assert.equal(await read(resolve(target,file)),await read(new URL('../'+file,import.meta.url)),file+' differs');
}
console.log('All nine shared modules match.');

for(const [from,to,ext] of [['assets/js','public/assets/js','.js'],['assets/css','public/assets/css','.css'],['.','site-pages','.html']]){
  const folder=new URL('../'+from+'/',import.meta.url);
  for(const name of await readdir(folder)){
    if(!name.endsWith(ext))continue;
    const original=await readFile(new URL(name,folder),'utf8');
    const deployed=await readFile(resolve(target,to,name),'utf8');
    assert.ok(original.replaceAll('\r\n','\n')===deployed.replaceAll('\r\n','\n'),name+' differs');
  }
}
console.log('All portal pages, top-level scripts and styles match.');
