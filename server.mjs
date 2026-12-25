import http from 'node:http';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { allowedRead,relativePath,types,slugOK } from './paths.mjs';

const HOST='127.0.0.1', DEFAULT_PORT=4317;
const security = Object.freeze({
  'Cache-Control':'no-store',
  'Content-Security-Policy':"frame-ancestors 'none'",
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
});
export function logicalRoute(target) {
  if(typeof target!=='string'||target.length>1024) return null;
  const path=target.split('?')[0];
  if(path==='/') return path;
  // Only ASCII allowlisted paths are served. Reject percent encodings, backslashes,
  // dot segments, absolute URI requests, and repeated slashes before normalization.
  if(path[0]!=='/') return null;
  const rel=path.slice(1).replace(/\/$/,'');
  return relativePath(rel)?path:null;
}
export async function makeServer(root) {
  const descriptor=JSON.parse((await allowedRead(root,'routes.json',65536)).toString('utf8'));
  if(!descriptor || !Array.isArray(descriptor.apps) || descriptor.apps.length<1 ||
    descriptor.apps.length>30 || !Array.isArray(descriptor.files) || descriptor.files.length>250)
    throw new Error('Invalid runtime file list.');
  const slugs=new Set(descriptor.apps);
  if(slugs.size!==descriptor.apps.length||[...slugs].some(x=>typeof x!=='string'||!slugOK(x))) throw new Error('Invalid application ID.');
  const mapping = new Map(), redirects=new Map();
  const ui = new Set(['studio/index.html','studio/app.mjs','studio/style.css','studio/mark.svg','studio/catalog.mjs']);
  let runtimeBytes=0;
  for(const rel of descriptor.files) {
    if(!relativePath(rel) || !Object.hasOwn(types,extname(rel))) throw new Error('Unsupported runtime file.');
    const [prefix,slug,...rest]=rel.split('/');
    if(!ui.has(rel) && (prefix!=='apps'||!slugs.has(slug)||rest.length<1)) throw new Error('Unexpected runtime route.');
    if(mapping.has('/'+rel)) throw new Error('Duplicate runtime route.');
    const body=await allowedRead(root,rel);
    runtimeBytes+=body.length;
    if(runtimeBytes>24*1024*1024) throw new Error('Static runtime package is too large.');
    mapping.set('/'+rel,{body,type:types[extname(rel)]});
  }
  if([...ui].some(rel=>!mapping.has('/'+rel))) throw new Error('Missing launcher assets.');
  mapping.set('/',mapping.get('/studio/index.html'));
  redirects.set('/studio','/');
  redirects.set('/studio/','/');
  for (const slug of slugs) {
    const base='/apps/'+slug;
    const entry=mapping.get(base+'/index.html');
    if(!entry) throw new Error('Missing application entry.');
    redirects.set(base,base+'/');
    mapping.set(base+'/',entry);
  }

  return http.createServer({maxHeaderSize:8192, requestTimeout:10000,headersTimeout:5000},(req,res)=>{
    const send=(status,body,headers={})=>{
      const content=Buffer.from(body);
      res.writeHead(status,{...security, 'Content-Type':'text/plain; charset=utf-8','Content-Length':content.length,...headers});
      res.end(req.method==='HEAD'?undefined:content);
    };
    const port=res.socket?.localPort;
    if(req.headers.host!==HOST+':'+port && req.headers.host!=='localhost:'+port) {
      send(421,'Wrong host'); return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD') { send(405,'Method not allowed',{Allow:'GET, HEAD'}); return; }
    const route=logicalRoute(req.url);
    if(!route) { send(400,'Bad request'); return; }
    if(redirects.has(route)) { send(308,'',{Location:redirects.get(route)}); return; }
    const resource=mapping.get(route);
    if(!resource) { send(404,'Not found'); return; }
    send(200,resource.body,{'Content-Type':resource.type});
  });
}
export async function listen(root,port=DEFAULT_PORT) {
  if(!Number.isInteger(port)||port<0||port>65535) throw new Error('Port must be an integer from 0 to 65535.');
  const server=await makeServer(root);
  return new Promise((resolveServer,reject)=>{
    server.once('error',reject);
    server.listen(port,HOST,()=>{
      server.off('error',reject);
      resolveServer(server);
    });
  });
}
function openBrowser(url) {
  const [cmd,args] = process.platform==='win32'?['explorer.exe',[url]] :
    process.platform==='darwin'?['open',[url]] : ['xdg-open',[url]];
  const launcher=spawn(cmd,args,{stdio:'ignore',windowsHide:true});
  launcher.on('error',()=>console.log('Open the printed address in your browser.'));
  launcher.unref();
}
async function main() {
  let port=DEFAULT_PORT, open=false;
  for(const arg of process.argv.slice(2)) {
    if(arg==='--open') open=true;
    else if(/^--port=\d{1,5}$/u.test(arg)) port=Number(arg.slice(7));
    else throw new Error('Usage: node server.mjs [--open] [--port=4317]');
  }
  const root=fileURLToPath(new URL('.',import.meta.url));
  const server=await listen(root,port);
  const url='http://'+HOST+':'+server.address().port+'/';
  console.log('Oncilla Offline Studio · '+url);
  console.log('Keep this window open during use. Stop with Ctrl+C.');
  if(open)openBrowser(url);
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  main().catch(error=>{
    console.error(error.code==='EADDRINUSE'?'Port already in use. Try node server.mjs --port=4318.':error.message);
    process.exitCode=1;
  });
}
