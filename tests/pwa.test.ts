import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import manifest from '../app/manifest';

test('manifest is installable and its icons match their stated sizes', () => {
  const m=manifest();
  assert.equal(m.start_url,'/');assert.equal(m.scope,'/');assert.equal(m.display,'standalone');
  assert.deepEqual(m.icons!.map(i=>i.sizes+':'+(i.purpose||'any')),['192x192:any','512x512:any','512x512:maskable']);
  for (const icon of [...m.icons!,{src:'/icons/apple-touch-icon.png',sizes:'180x180'}]) {
    const png=readFileSync(new URL('../public'+icon.src,import.meta.url));
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
  }
});
test('service worker only steps in for failed page loads', async () => {
  const on:Record<string,(e:any)=>void>={},stored:string[]=[];
  let offline=false;
  vm.runInNewContext(readFileSync(new URL('../public/sw.js',import.meta.url),'utf8'),{
    URL,Request:class{constructor(public url:string){}},
    self:{addEventListener:(n:string,f:any)=>{on[n]=f;},skipWaiting(){},clients:{claim(){}},location:{origin:'https://rooms.test'}},
    caches:{open:async()=>({add:async(r:any)=>{stored.push(r.url??r);}}),keys:async()=>[],match:async(k:string)=>'cached '+k},
    fetch:async()=>{if(offline)throw new TypeError('offline');return 'network';},
  });
  let pending:Promise<unknown>|undefined;
  on.install({waitUntil:(p:Promise<unknown>)=>{pending=p;}});await pending;
  assert.deepEqual(stored,['/offline.html']);
  const ask=(path:string,mode:string)=>{let r:Promise<unknown>|undefined;on.fetch({request:{url:'https://rooms.test'+path,mode,method:'GET'},respondWith:(p:Promise<unknown>)=>{r=p;}});return r;};
  assert.equal(await ask('/','navigate'),'network');
  offline=true;
  assert.equal(await ask('/','navigate'),'cached /offline.html');
  assert.equal(ask('/api/bookings?day=2026-11-02','cors'),undefined);
  assert.equal(ask('/api/auth/callback/google','navigate'),undefined);
  assert.equal(ask('/_next/static/app.js','no-cors'),undefined);
  assert.deepEqual(stored,['/offline.html']);
});
