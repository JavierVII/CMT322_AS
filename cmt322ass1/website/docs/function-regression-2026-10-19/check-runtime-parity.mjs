import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const reportDirectory=dirname(fileURLToPath(import.meta.url));
const websiteRoot=resolve(reportDirectory,'../..');
const baseURL='https://mutialine-hub-cmt322.hanbowen9698397.chatgpt.site';
const manifestPath=resolve(websiteRoot,'docs/full-site-2026-10-19/published-files.json');
const startedAt=new Date().toISOString();
const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const localFiles=new Map();

function htmlApplicationBytes(bytes){
  const platformInjections=[];
  const normalized=bytes.toString('utf8').replace(/<script>[\s\S]*?<\/script>(?=<\/body>)/g,script=>{
    // Remove only the observed Cloudflare challenge bootstrap, never application scripts.
    if(!script.includes('window.__CF$cv$params')||!script.includes('/cdn-cgi/challenge-platform/scripts/jsd/main.js')||!script.includes("document.createElement('iframe')"))return script;
    platformInjections.push({kind:'cloudflare-challenge-bootstrap',bytes:Buffer.byteLength(script),sha256:sha256(script)});
    return '';
  });
  return {bytes:Buffer.from(normalized),platformInjections};
}

async function getPublic(path){
  let lastError;
  for(let attempt=1;attempt<=2;attempt++){
    try{
      const response=await fetch(new URL(path,`${baseURL}/`),{signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache'},redirect:'follow'});
      const bytes=Buffer.from(await response.arrayBuffer());
      return {response,bytes,attempts:attempt};
    }catch(error){lastError=error;}
  }
  throw lastError;
}

async function checkFile(entry){
  const absolutePath=resolve(websiteRoot,entry.path);
  if(!absolutePath.startsWith(`${websiteRoot}${sep}`))throw new Error(`File outside website root: ${entry.path}`);
  const local=await readFile(absolutePath);
  localFiles.set(entry.path,local);
  const base={path:entry.path,kind:entry.path.endsWith('.html')?'html':'static',localBytes:local.length,localSHA256:sha256(local),manifestSHA256:entry.sha256,localMatchesManifest:sha256(local)===entry.sha256};
  try{
    const {response,bytes,attempts}=await getPublic(entry.path.split('/').map(encodeURIComponent).join('/'));
    const normalized=base.kind==='html'?htmlApplicationBytes(bytes):{bytes,platformInjections:[]};
    const rawMatch=sha256(bytes)===base.localSHA256;
    const applicationMatch=sha256(normalized.bytes)===base.localSHA256;
    return {...base,status:response.status,finalURL:response.url,contentType:response.headers.get('content-type'),attempts,publicBytes:bytes.length,publicSHA256:sha256(bytes),applicationSHA256:sha256(normalized.bytes),rawMatch,applicationMatch,platformInjections:normalized.platformInjections,result:!response.ok?'http-error':rawMatch?'exact-match':applicationMatch?'platform-injection-only':'application-mismatch'};
  }catch(error){return {...base,result:'request-error',error:String(error.message??error)};}
}

const files=new Array(manifest.length);
let nextFile=0;
await Promise.all(Array.from({length:6},async()=>{
  while(nextFile<manifest.length){const index=nextFile++;files[index]=await checkFile(manifest[index]);}
}));

const routeEntries=manifest.filter(entry=>entry.path.endsWith('.html')&&!entry.path.includes('/'));
const routes=await Promise.all(routeEntries.map(async entry=>{
  const path=entry.path==='index.html'?'/':`/${entry.path.slice(0,-5)}`;
  const expectedPage=localFiles.get(entry.path).toString('utf8').match(/<body\b[^>]*\bdata-page="([^"]+)"/)?.[1]??null;
  try{
    const {response,bytes,attempts}=await getPublic(path);
    const normalized=htmlApplicationBytes(bytes);
    const actualPage=normalized.bytes.toString('utf8').match(/<body\b[^>]*\bdata-page="([^"]+)"/)?.[1]??null;
    const applicationMatch=sha256(normalized.bytes)===sha256(localFiles.get(entry.path));
    return {path,expectedFile:entry.path,status:response.status,finalURL:response.url,attempts,expectedPage,actualPage,applicationMatch,platformInjections:normalized.platformInjections,result:response.ok&&applicationMatch&&actualPage===expectedPage?'pass':'fail'};
  }catch(error){return {path,expectedFile:entry.path,expectedPage,result:'request-error',error:String(error.message??error)};}
}));

const normalizationInputs=[
  {page:'feedback',query:'source=demo&station=S07'},
  {page:'track',query:'source=official&id=FB-20261012-A1B2C3D4'}
].flatMap(({page,query})=>['','/','.html'].map(suffix=>({page,path:`/${page}${suffix}?${query}`})));
const routeNormalization=await Promise.all(normalizationInputs.map(async input=>{
  const requestedURL=new URL(input.path,baseURL).href;
  let currentURL=requestedURL;
  const hops=[];
  try{
    for(let count=0;count<10;count++){
      const response=await fetch(currentURL,{redirect:'manual',signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache'}});
      const location=response.headers.get('location');
      const bytes=Buffer.from(await response.arrayBuffer());
      hops.push({url:currentURL,status:response.status,location});
      if([301,302,303,307,308].includes(response.status)&&location){
        const nextURL=new URL(location,currentURL);
        if(nextURL.origin!==new URL(baseURL).origin)throw new Error(`Unexpected external redirect: ${nextURL.origin}`);
        currentURL=nextURL.href;
        continue;
      }
      const finalURL=new URL(currentURL);
      const expectedParams=[...new URL(requestedURL).searchParams].sort();
      const actualParams=[...finalURL.searchParams].sort();
      const queryPreserved=JSON.stringify(expectedParams)===JSON.stringify(actualParams);
      const actualPage=bytes.toString('utf8').match(/<body\b[^>]*\bdata-page="([^"]+)"/)?.[1]??null;
      const expectedModule=`assets/js/${input.page}.js`;
      const relativeModuleURL=new URL(expectedModule,currentURL).href;
      const relativeAssetsResolveAtRoot=new URL(relativeModuleURL).pathname===`/${expectedModule}`;
      return {...input,requestedURL,finalURL:currentURL,status:response.status,location:hops[0].location,hops,actualPage,queryPreserved,relativeModuleURL,relativeAssetsResolveAtRoot,result:response.ok&&actualPage===input.page&&queryPreserved&&relativeAssetsResolveAtRoot?'pass':'fail'};
    }
    throw new Error('Redirect limit exceeded');
  }catch(error){return {...input,requestedURL,finalURL:currentURL,hops,result:'request-error',error:String(error.message??error)};}
}));

const result={
  startedAt,finishedAt:new Date().toISOString(),baseURL,manifest:'docs/full-site-2026-10-19/published-files.json',
  scope:'Public HTTP byte/hash checks only. No browser, credentials, private APIs or runtime interaction; current local files are compared independently of the prior manifest hashes.',
  htmlNormalization:'Only the observed inline Cloudflare challenge bootstrap directly before </body> is removed; its size and SHA-256 are recorded. Remaining HTML must byte-match the local application file.',
  summary:{
    manifestFiles:manifest.length,filesChecked:files.length,localManifestMatches:files.filter(file=>file.localMatchesManifest).length,
    staticFiles:files.filter(file=>file.kind==='static').length,staticExactMatches:files.filter(file=>file.kind==='static'&&file.result==='exact-match').length,
    htmlFiles:files.filter(file=>file.kind==='html').length,htmlExactMatches:files.filter(file=>file.kind==='html'&&file.result==='exact-match').length,
    htmlPlatformOnlyMatches:files.filter(file=>file.kind==='html'&&file.result==='platform-injection-only').length,
    applicationMatches:files.filter(file=>file.applicationMatch&&file.status===200).length,
    fileFailures:files.filter(file=>!['exact-match','platform-injection-only'].includes(file.result)).length,
    routesChecked:routes.length,routesPassed:routes.filter(route=>route.result==='pass').length,
    normalizationChecks:routeNormalization.length,normalizationPassed:routeNormalization.filter(route=>route.result==='pass').length
  },
  files,routes,routeNormalization
};
await mkdir(reportDirectory,{recursive:true});
await writeFile(resolve(reportDirectory,'runtime-parity.json'),`${JSON.stringify(result,null,2)}\n`);
console.log(JSON.stringify(result.summary,null,2));
const failures=files.filter(file=>!['exact-match','platform-injection-only'].includes(file.result));
const routeFailures=routes.filter(route=>route.result!=='pass');
const normalizationFailures=routeNormalization.filter(route=>route.result!=='pass');
console.log(JSON.stringify({routeNormalization},null,2));
if(failures.length||routeFailures.length||normalizationFailures.length){console.log(JSON.stringify({failures,routeFailures,normalizationFailures},null,2));process.exitCode=1;}
