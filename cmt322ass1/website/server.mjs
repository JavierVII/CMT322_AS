import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const pages=new Set(['index','project','announcements','map','directory','feedback','track','login','account','admin']);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost:3220').pathname);
    // This static preview has no authentication service. Explicitly report
    // an unconfigured guest so the public navigation can still be previewed.
    if (pathname === '/api/auth/session' && req.method === 'GET') {
      res.writeHead(200, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      return res.end(JSON.stringify({ok:true, configured:false, authenticated:false, authorized:false}));
    }
    const route=pathname==='/'?'/index.html':pages.has(pathname.slice(1))?pathname+'.html':pathname;
    const file=path.resolve(root,'.'+route);
    if (!file.startsWith(root) || path.relative(root,file).startsWith('..')) {res.writeHead(403);return res.end('Forbidden');}
    if(!(await stat(file)).isFile()) throw new Error('Not a file');
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method==='HEAD'?undefined:body);
  } catch {res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('404 — File not found');}
});
server.on('error',error=>{console.error(`Unable to start http://localhost:3220: ${error.message}`);process.exitCode=1;});
server.listen(3220,'localhost',()=>console.log('MutiaLine Hub: http://localhost:3220/ (Ctrl+C to stop)'));
