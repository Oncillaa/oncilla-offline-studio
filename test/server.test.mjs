import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdir,mkdtemp,rm,symlink,writeFile} from 'node:fs/promises';
import {listen,logicalRoute,makeServer} from '../server.mjs';
import {allowedRead,relativePath} from '../paths.mjs';
import {makeZip} from '../zip.mjs';

const assets={
  'studio/index.html':'<!doctype html><title>Launcher</title>',
  'studio/app.mjs':'export const launch=true;',
  'studio/style.css':'html {color: white;}',
  'studio/mark.svg':'<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  'studio/catalog.mjs':'export const catalog=[];',
  'apps/demo/index.html':'<!doctype html><title>Demo app</title>',
  'apps/demo/app.mjs':'export const answer=42;',
  'apps/demo/manifest.webmanifest':'{"start_url":"./"}',
  'apps/demo/sw.js':'// scoped worker fixture',
  'apps/demo/examples/sample.diff':'example patch',
};
async function fixture(t) {
  const root=await mkdtemp(join(tmpdir(),'oncilla-suite-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  for(const [rel,contents] of Object.entries(assets)) {
    const file=join(root,rel);
    await mkdir(dirname(file),{recursive:true});
    await writeFile(file,contents);
  }
  await writeFile(join(root,'readme-private.txt'),'must not be served');
  await writeFile(join(root,'routes.json'),JSON.stringify({apps:['demo'],files:Object.keys(assets)}));
  return root;
}
async function harness(t) {
  const root=await fixture(t), server=await listen(root,0), port=server.address().port;
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  return {server,root,port};
}
function request(port,path,{method='GET',host='127.0.0.1:'+port}={}) {
  return new Promise((resolve,reject)=>{
    const req=http.request({hostname:'127.0.0.1',port,method,path,headers:{Host:host}},res=>{
      const chunks=[];
      res.on('data',data=>chunks.push(data));
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text:Buffer.concat(chunks).toString('utf8')}));
    });
    req.on('error',reject);req.end();
  });
}

test('loopback-only listener, studio home, and canonical app paths',async(t)=>{
  const {server,port}=await harness(t);
  assert.equal(server.address().address,'127.0.0.1');
  assert.match((await request(port,'/')).text,/Launcher/);
  const redirect=await request(port,'/apps/demo');
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.location,'/apps/demo/');
  assert.match((await request(port,'/apps/demo/')).text,/Demo app/);
  assert.match((await request(port,'/apps/demo/?lang=en')).text,/Demo app/);
});
test('HTTP MIME types, HEAD behavior, and no caching or clickjacking',async(t)=>{
  const {port}=await harness(t);
  const cases=[
    ['/studio/style.css','text/css; charset=utf-8'],
    ['/studio/app.mjs','text/javascript; charset=utf-8'],
    ['/apps/demo/manifest.webmanifest','application/manifest+json; charset=utf-8'],
    ['/apps/demo/sw.js','text/javascript; charset=utf-8'],
    ['/apps/demo/examples/sample.diff','text/plain; charset=utf-8'],
  ];
  for(const [route,type] of cases) {
    const response=await request(port,route,{method:'HEAD'});
    assert.equal(response.status,200);
    assert.equal(response.text,'');
    assert.equal(response.headers['content-type'],type);
    assert.equal(response.headers['x-content-type-options'],'nosniff');
    assert.equal(response.headers['cache-control'],'no-store');
    assert.equal(response.headers['content-security-policy'],"frame-ancestors 'none'");
  }
});
test('no external host, arbitrary file reads, API writes or directory listings',async(t)=>{
  const {port}=await harness(t);
  assert.equal((await request(port,'/',{host:'example.test:'+port})).status,421);
  assert.equal((await request(port,'/',{method:'POST'})).status,405);
  for(const path of ['/studio/catalog.mjs/nope','/apps/','/apps/demo/examples/','/readme-private.txt','/routes.json','/Start.cmd','/licenses/demo.txt'])
    assert.equal((await request(port,path)).status,404,path);
});
test('raw request paths never normalize unsafe path segments into assets',async(t)=>{
  const {port}=await harness(t);
  for(const path of ['/apps/demo/../../studio/index.html','/apps/demo/%2e%2e/app.mjs',
                     '/apps/demo/..\\studio/app.mjs','/apps/demo/%2F..%2Fstudio/index.html',
                     '/apps//demo/','/apps/demo/./index.html','http://127.0.0.1/studio/index.html'])
    assert.equal((await request(port,path)).status,400,path);
  assert.equal(logicalRoute(null),null);
  assert.equal(relativePath('../demo'),false);
  assert.equal(relativePath('apps/demo/.config'),false);
});
test('bundle route descriptor cannot expose host files or hidden paths',async(t)=>{
  const root=await fixture(t);
  for(const rel of ['../test.txt','server.mjs','studio/app.mjs/../README','apps/not-demo/tmp.js','apps/demo/.env','apps/demo/index.md']) {
    await writeFile(join(root,'routes.json'),JSON.stringify({apps:['demo'],files:[rel]}));
    await assert.rejects(makeServer(root),/Unsupported|Unexpected/);
  }
});
test('asset and parent symlinks are refused', {skip:process.platform==='win32'}, async(t)=>{
  const root=await fixture(t);
  await symlink(join(root,'readme-private.txt'),join(root,'apps','demo','alias.js'));
  await symlink(join(root,'studio'),join(root,'apps','demo','alias'));
  await assert.rejects(allowedRead(root,'apps/demo/alias.js'),/Invalid asset/);
  await assert.rejects(allowedRead(root,'apps/demo/alias/app.mjs'),/Invalid asset/);
});
test('ZIP output deterministic regardless of insertion order',()=>{
  const a=Buffer.from('abc'), b=Buffer.from('testing long data '.repeat(60));
  const first=makeZip(new Map([['local/b.txt',b],['local/a.txt',a]]));
  const second=makeZip(new Map([['local/a.txt',a],['local/b.txt',b]]));
  assert.deepEqual(first,second);
  assert.equal(first.readUInt32LE(0),0x04034b50);
  assert.equal(first.readUInt32LE(first.length-22),0x06054b50);
  assert.equal(first.readUInt16LE(first.length-12),2);
});

test('optional pack config selects known app IDs but never accepts file paths',async()=>{
  const {selectExtras}=await import('../catalog.extras.mjs');
  assert.equal(selectExtras({version:1,apps:['jsonvista']})[0].slug,'jsonvista');
  for(const unsafe of [
    {version:1,apps:['../jsonvista']},{version:1,apps:['jsonvista','jsonvista']},
    {version:1,apps:['jsonvista'],files:['secret.json']},{version:2,apps:['jsonvista']},
    {version:1,apps:['/workspace/sensitive']},{version:1,apps:[{slug:'jsonvista'}]},
  ]) assert.throws(()=>selectExtras(unsafe));
});
