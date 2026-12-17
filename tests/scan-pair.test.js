import {test} from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../api/scan-pair.js',import.meta.url),'utf8').replace(/^import .*?;/,'').replace('export default async function handler','async function handler');

  test('pairing rejects invalid requests and confirms cache writes, deletion and outages',async()=>{
  const map=new Map(); let offline=false;let calls=0;
  const handler=vm.runInNewContext(src+'\nhandler',{getCache:({namespace})=>{
    calls++;assert.equal(namespace,'freshy-dms-camera-v2');if(offline)throw Error('cache not ready');
    return {get:key=>map.get(key),set:(key,x,options)=>{assert.equal(options.ttl,180);map.set(key,x)},delete:key=>map.delete(key)}
  }});
  const payload='A_3-'.repeat(21),room='a'.repeat(64),query={room,slot:'offer'},headers={'sec-fetch-site':'same-origin','content-type':'application/json; charset=utf-8'};

  async function request(code,method='GET',rest={}){
   const res={head:{},setHeader(k,v){this.head[k]=v},status(c){this.code=c;return this},end(){},json(b){this.body=b}};
   await handler({method,headers,query,body:{payload},...rest},res);
   assert.equal(res.code,code);assert.equal(res.head['Cache-Control'],'no-store');assert.equal(res.head['Referrer-Policy'],'no-referrer');return res;
  }
  await request(405,'OPTIONS');
  await request(400,'GET',{query:null});
  await request(400,'GET',{query:{room,slot:'bad'}});
  await request(400,'GET',{query:{room:[room],slot:'answer'}});
  await request(403,'GET',{headers:{'sec-fetch-site':'cross-site'}});
  await request(403,'DELETE',{headers:{'sec-fetch-site':'same-site'}});
  await request(415,'POST',{headers:{'content-type':'text/plain'}});
  await request(400,'POST',{body:null});
  await request(400,'POST',{body:{payload:'short'}});
  await request(400,'POST',{body:{payload:'a'.repeat(36001)}});
  assert.equal(calls,0);
  await request(404);
  await request(204,'POST');
  assert.equal((await request(200)).body.payload,payload);
  await request(404,'GET',{query:{room,slot:'answer'}});
  await request(204,'DELETE');
  await request(404);
  offline=true;
  await request(503);
  await request(503,'POST');
});
