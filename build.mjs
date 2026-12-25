import {createHash} from 'node:crypto';
import {lstat,mkdir,mkdtemp,realpath,readdir,rename,rm,writeFile} from 'node:fs/promises';
import {dirname,extname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {apps,studio,version} from './catalog.mjs';
import {selectExtras} from './catalog.extras.mjs';
import {allowedRead,relativePath,types,slugOK} from './paths.mjs';
import {makeZip} from './zip.mjs';

const CORE=['server.mjs','paths.mjs','Start.cmd','START-HERE.txt','LICENSE'];
const STUDIO_GENERATED='studio/catalog.mjs';
const PACKAGE_NAME='Oncilla-Offline-Studio';


function validate(selected) {
  const cleaned=new Set();
  for(const app of selected) {
    if(!slugOK(app.slug)||cleaned.has(app.slug)||!app.files.includes('index.html')) throw new Error('Bad catalog slug or missing index.');
    if(new Set(app.files).size!==app.files.length||app.files.some(rel=>!relativePath(rel)||!Object.hasOwn(types,extname(rel))))
      throw new Error('Unsupported app asset list: '+app.slug);
    cleaned.add(app.slug);
  }
  if(new Set(studio).size!==studio.length||studio.some(rel=>!relativePath(rel)||!rel.startsWith('studio/')||!Object.hasOwn(types,extname(rel))))
    throw new Error('Bad studio asset list.');
}
async function fromRoot(root,selected) {
  validate(selected);
  const files=new Map(), browserPaths=[], catalog=[];
  const set=(name,body)=>{
    if(!relativePath(name)||files.has(name)) throw new Error('Unsupported or duplicate file: '+name);
    files.set(name,body);
  };
  for(const rel of CORE) set(rel,await allowedRead(root,rel));
  for(const rel of studio) {
    set(rel,await allowedRead(root,rel));
    browserPaths.push(rel);
  }
  const sources=dirname(root);
  for(const app of selected) {
    const source=join(sources,app.slug);
    const status=await lstat(source);
    if(!status.isDirectory()||status.isSymbolicLink()||await realpath(source)!==source)
      throw new Error('Expected a real neighboring project directory: '+app.slug);
    for(const rel of app.files) {
      const out='apps/'+app.slug+'/'+rel;
      set(out,await allowedRead(source,rel));
      browserPaths.push(out);
    }
    set('licenses/'+app.slug+'.txt',await allowedRead(source,'LICENSE'));
    const {files:_files,...ui}=app;
    catalog.push(ui);
  }
  const json=JSON.stringify(catalog,null,2);
  set(STUDIO_GENERATED,Buffer.from('export const version='+JSON.stringify(version)+';\nexport const catalog='+json+';\n'));
  browserPaths.push(STUDIO_GENERATED);
  set('routes.json',Buffer.from(JSON.stringify({apps:catalog.map(x=>x.slug),files:browserPaths},null,2)+'\n'));
  return files;
}
async function build() {
  const params=process.argv.slice(2);
  if(params.length>1 || params.length===1 && params[0]!=='--extras')
    throw new Error('Usage: node build.mjs [--extras]. Sources and output paths are fixed.');
  const root=await realpath(fileURLToPath(new URL('.',import.meta.url)));
  const extended=params[0]==='--extras';
  const chosen=extended?selectExtras(JSON.parse((await allowedRead(root,'extra-apps.json',8192)).toString('utf8'))):[];
  const selected=[...apps,...chosen];
  const files=await fromRoot(root,selected);
  const localName=PACKAGE_NAME+(extended?'-Extended':'');
  const SUFFIX='oncilla-offline-studio-'+version+(extended?'-extended':'')+'.zip';
  const out=join(root,'dist');
  await mkdir(out,{recursive:true});
  if(!(await lstat(out)).isDirectory()||await realpath(out)!==out) throw new Error('dist must be a real local project directory.');
  const target=join(out,localName), targetZip=join(out,SUFFIX), targetSum=targetZip+'.sha256';
  for(const name of await readdir(out)) {
    if([localName,SUFFIX,SUFFIX+'.sha256'].includes(name)) throw new Error('A previous build exists. Move it out of dist before building again.');
  }
  const staging=await mkdtemp(join(out,'.build-'));
  try {
    const stagedContents=join(staging,PACKAGE_NAME);
    await mkdir(stagedContents);
    for(const [rel,data] of files) {
      const destination=join(stagedContents,rel);
      await mkdir(dirname(destination),{recursive:true});
      await writeFile(destination,data,{flag:'wx'});
    }
    const archive=makeZip(new Map([...files].map(([rel,data])=>[PACKAGE_NAME+'/'+rel,data])));
    const sum=createHash('sha256').update(archive).digest('hex')+'  '+SUFFIX+'\n';
    await writeFile(join(staging,SUFFIX),archive,{flag:'wx'});
    await writeFile(join(staging,SUFFIX+'.sha256'),sum,{flag:'wx'});
    await rename(stagedContents,target);
    await rename(join(staging,SUFFIX),targetZip);
    await rename(join(staging,SUFFIX+'.sha256'),targetSum);
    console.log(`Built ${selected.length} apps, ${files.size} bundled files; ${archive.length} archive bytes.`);
    console.log(sum.trim());
    console.log('Unpacked: '+target);
  } finally { await rm(staging,{recursive:true,force:true}); }
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  build().catch(error=>{console.error(error.message);process.exitCode=1;});
}
