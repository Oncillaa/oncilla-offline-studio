import {lstat,readFile,realpath} from 'node:fs/promises';
import {resolve,relative,isAbsolute,sep} from 'node:path';

export const types = Object.freeze({
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.diff':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2',
});
export function relativePath(path) {
  return typeof path==='string' && path.length>0 && path.length<=160 &&
    path.split('/').every(part=>/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/u.test(part)&&part!=='.'&&part!=='..');
}
export function slugOK(slug) { return /^[a-z][a-z0-9-]{1,39}$/u.test(slug); }
export function within(base,target) {
  const sub=relative(base,target);
  return Boolean(sub)&&sub!=='..'&&!sub.startsWith('..'+sep)&&!isAbsolute(sub);
}
export async function allowedRead(root,rel,maxBytes=5*1024*1024) {
  if(!relativePath(rel)) throw new Error('Rejected unsafe asset path.');
  const base=await realpath(root);
  let candidate=base;
  const parts=rel.split('/');
  for (const [i,part] of parts.entries()) {
    candidate=resolve(candidate,part);
    const stat=await lstat(candidate);
    if(stat.isSymbolicLink()||(i===parts.length-1?!stat.isFile():!stat.isDirectory())) throw new Error(`Invalid asset type: ${rel}`);
    if(i===parts.length-1 && stat.size>maxBytes) throw new Error(`Asset exceeds size limit: ${rel}`);
  }
  if(!within(base,await realpath(candidate))) throw new Error('Asset is outside its root.');
  const data=await readFile(candidate);
  if(data.length>maxBytes) throw new Error(`Asset exceeds size limit: ${rel}`);
  return data;
}
