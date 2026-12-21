import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const reportDirectory=dirname(fileURLToPath(import.meta.url));
const websiteRoot=resolve(reportDirectory,'../..');
const origin='https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site';
const parity=JSON.parse(await readFile(resolve(reportDirectory,'runtime-parity.json'),'utf8'));
const manifest=JSON.parse(await readFile(resolve(websiteRoot,'docs/full-site-2026-10-19/published-files.json'),'utf8'));
const references=[],skipped=[];
function add(from,value,kind,base=from){
  if(!value||/^(?:data:|https?:|\/\/|mailto:|tel:|#)/i.test(value)){skipped.push({from,value,kind,reason:'external, embedded or fragment-only reference'});return;}
  const pathOnly=value.split(/[?#]/,1)[0];
  if(pathOnly.includes('${')||/[<>]/.test(pathOnly)){skipped.push({from,value,kind,reason:'runtime-generated path'});return;}
  const targetURL=new URL(pathOnly,new URL(base,`${origin}/`));
  if(targetURL.origin!==origin)return;
  let target=decodeURIComponent(targetURL.pathname.slice(1));
  if(!target)target='index.html';
  else if(!target.includes('.')&&manifest.some(entry=>entry.path===`${target}.html`))target+='.html';
  references.push({from,value,kind,target});
}

const sourceFiles=manifest.filter(entry=>/\.(?:html|css|js)$/.test(entry.path));
for(const {path} of sourceFiles){
  const text=await readFile(resolve(websiteRoot,path),'utf8');
  if(path.endsWith('.html')){
    for(const match of text.matchAll(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/g))add(path,match[2],'HTML resource/link');
  }else if(path.endsWith('.css')){
    for(const match of text.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]*))\s*\)/g))add(path,match[1]??match[2]??match[3],'CSS url');
    for(const match of text.matchAll(/@import\s+(["'])(.*?)\1/g))add(path,match[2],'CSS import');
  }else if(!path.startsWith('assets/vendor/')){
    for(const match of text.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)(["'])(\.[^"']*)\1/g))add(path,match[2],'JavaScript module');
    for(const match of text.matchAll(/(["'`])(assets\/[^"'`\s<>]+)\1/g))add(path,match[2],'JavaScript asset literal','index.html');
    for(const match of text.matchAll(/(["'`])((?:index|announcements|map|directory|feedback|track|project)\.html(?:[?#][^"'`\s<>]*)?)\1/g))add(path,match[2],'JavaScript route literal','index.html');
  }
}

const targets=await Promise.all([...new Set(references.map(reference=>reference.target))].map(async path=>{
  const absolutePath=resolve(websiteRoot,path);
  const inside=absolutePath.startsWith(`${websiteRoot}${sep}`);
  let exists=false;
  if(inside){try{exists=(await stat(absolutePath)).isFile();}catch{}}
  const checked=parity.files.find(entry=>entry.path===path);
  const publicMatches=Boolean(checked&&checked.status===200&&checked.applicationMatch);
  return {path,localExists:exists,publishedInManifest:Boolean(checked),publicStatus:checked?.status??null,publicMatchesLocal:publicMatches,publicFinalURL:checked?.finalURL??null,result:inside&&exists&&publicMatches?'pass':'fail'};
}));
const failures=targets.filter(target=>target.result!=='pass');
const result={checkedAt:new Date().toISOString(),baseURL:origin,
  scope:'Static local references in the seven HTML documents, CSS url/import rules, application JavaScript module imports, and literal application asset/HTML route paths. Query parameters are ignored for route existence; runtime-generated paths, fragment targets, vendor bundle internals and third-party endpoints are outside this link-existence check. No page interactions or private data accessed.',
  publicEvidence:{file:'runtime-parity.json',finishedAt:parity.finishedAt,method:'Reuse public HTTP 200 and SHA-256 results from this run for each unique target.'},
  summary:{sourceFilesScanned:sourceFiles.length,referenceOccurrences:references.length,uniqueTargets:targets.length,targetsPassed:targets.length-failures.length,targetsFailed:failures.length,skippedOccurrences:skipped.length},
  references,targets,skipped
};
await writeFile(resolve(reportDirectory,'static-reference-audit.json'),`${JSON.stringify(result,null,2)}\n`);
console.log(JSON.stringify(result.summary,null,2));
if(failures.length){console.log(JSON.stringify(failures,null,2));process.exitCode=1;}
