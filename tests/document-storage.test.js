import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const page=await readFile(new URL('../index.html',import.meta.url),'utf8');
const slice=(start,end)=>page.slice(page.indexOf(start),page.indexOf(end,page.indexOf(start)));
const code=slice('function validDocumentId(','/* ---------- Offline')+
  slice('function missingDocument(', 'async function previewDoc(')+
  '\n;({API,saveDoc,openDocForm,viewHistory,restoreDocVersion})';
const doc={id:7,subject:'เอกสารทดสอบ',docNo:'A-1',files:[],history:[]};

function harness(response){
  const calls=[],messages=[],spins=[];
  let connections=0,closed=0;
  function from(table){
    const call={table};
    calls.push(call);
    return {
      update(data){call.op='update';call.data=data;return this},
      insert(data){call.op='insert';call.data=data;return this},
      delete(){call.op='delete';return this},
      eq(key,value){call.filter=[key,value];return this},
      select(fields){call.select=fields;return this},
      then(resolve,reject){return Promise.resolve().then(()=>response(call)).then(resolve,reject)}
    };
  }
  const ui=vm.runInNewContext(code,{
    sb:{from},fetch(){connections++;throw Error('unexpected server fallback')},
    lsDB(){connections++;throw Error('unexpected sample')},
    Swal:{fire:async input=>{messages.push(input);return {isConfirmed:true}}},
    SESSION:{fullname:'ผู้ทดสอบ',id:1,role:'Admin'},$:key=>({value:key,checked:false}),
    showSpin:state=>spins.push(state),closeModal:()=>closed++,renderDocTable(){},pendingFiles:[]
  });
  return {...ui,calls,messages,spins,connections:()=>connections,closed:()=>closed};
}

test('only one matching row confirms a Supabase document write',async()=>{
  for(const data of [[],null,[{}],[{id:0}],[{id:[7]}],[{id:8}],[doc,doc]]){
    const {API,connections}=harness(()=>({data}));
    assert.equal((await API.put('/docs/7',doc)).ok,false);
    assert.equal((await API.del('/docs/7')).ok,false);
    assert.equal((await API.post('/docs',doc)).ok,false);
    assert.equal(connections(),0);
  }
  const {API,calls}=harness(()=>({data:[doc]}));
  assert.equal((await API.post('/docs',{subject:'เอกสารทดสอบ'})).item.id,7);
  assert.equal((await API.put('/docs/7',doc)).ok,true);
  assert.equal((await API.del('/docs/7')).ok,true);
  for(const call of calls.slice(1)){
    assert.equal(call.select,'id');
    assert.deepEqual(call.filter,['id',7]);
  }
  for(const bad of ['7x','0','9007199254740993']){
    assert.equal((await API.del('/docs/'+bad)).ok,false);
    assert.equal((await API.put('/docs/'+bad,doc)).ok,false);
  }
  assert.equal(calls.length,3);
});

test('missing or inaccessible records cannot fall back to an alternate store or start a blank edit',async()=>{
  for(const response of [()=>({data:[]}),()=>({data:[doc],error:'denied'}),()=>{throw Error('offline')} ]){
    const h=harness(response);
    await h.openDocForm(7);await h.viewHistory(7);await h.saveDoc(7,doc);
    assert.equal(h.messages.length,3);
    assert.ok(h.messages.every(m=>m.icon==='warning'));
    assert.equal(h.calls.some(c=>c.op),false);
    assert.equal(h.spins.at(-1),false);
    assert.equal(h.closed(),0);
    assert.equal((await h.API.post('/docs',{})).ok,false);
    assert.equal((await h.API.put('/docs/7',doc)).ok,false);
    assert.equal((await h.API.del('/docs/7')).ok,false);
    assert.equal(h.connections(),0);
  }
});

test('editing a changed record or receiving a zero-row response leaves the form open',async()=>{
  const h=harness(c=>({data:c.op?[]:[doc]}));
  await h.saveDoc(7,{...doc,subject:'เก่า'});
  assert.equal(h.calls.some(c=>c.op),false);
  await h.saveDoc(7,doc);
  assert.equal(h.calls.at(-1).data.history.at(-1).snapshot.subject,doc.subject);
  assert.equal(h.closed(),0);
  assert.equal(h.spins.at(-1),false);
  assert.equal(h.messages.at(-1).icon,'error');
});

test('restoring a revision retains the current revision for another restore',async()=>{
  const current={...doc,history:[{at:123,snapshot:{...doc,subject:'รุ่นแรก'}}]};
  const h=harness(()=>({data:[current]}));
  await h.restoreDocVersion(7,0);
  await new Promise(resolve=>setImmediate(resolve));
  const updated=h.calls.at(-1).data;
  assert.equal(updated.subject,'รุ่นแรก');
  assert.equal(updated.history.at(-1).snapshot.subject,doc.subject);
  assert.equal(h.closed(),1);
  assert.equal(h.spins.at(-1),false);
});

test('scan and library links keep the correct destination with or without a trailing slash',async()=>{
  const {routes}=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
  for(const name of ['scan','library'])for(const slash of ['','/']){
    const path='/'+name+slash;
    const route=routes.find(r=>new RegExp('^'+r.src+'$').test(path));
    assert.equal(route.status,307);
    assert.equal(path.replace(new RegExp('^'+route.src+'$'),route.headers.Location),
      'https://freshy-water-scan-center.phatthanapon26.chatgpt.site/'+name);
  }
});
