'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../supabase/functions/derby-auth/index.ts'),'utf8');
const start=source.indexOf('async function cas(');
const end=source.indexOf('function matchById(',start);
assert.ok(start>=0 && end>start,'Locate actual CAS implementation');
const cas=vm.runInNewContext(source.slice(start,end)
  .replace('db: any, current: any, data: any','db, current, data')+';cas;',{
    ROOM:'isolated-test-room',
    Date:class extends Date { constructor(){super('2027-01-02T18:00:01.000Z');} }
  });
function database(error=null) {
  let row={room_code:'isolated-test-room',updated_at:'2027-01-02T18:00:00.000Z',data:{score:'0-0'}};
  const calls=[];
  const db={from(table){
    assert.equal(table,'derby_state');
    const filters=[];
    let patch;
    const chain={
      update(value){patch=structuredClone(value);return chain;},
      eq(key,value){filters.push([key,value]);return chain;},
      select(fields){assert.equal(fields,'updated_at');return chain;},
      async maybeSingle(){
        calls.push(filters);
        if(error)return {data:null,error};
        if(!filters.every(([k,v])=>row[k]===v))return {data:null,error:null};
        row={...row,...patch};
        return {data:{updated_at:row.updated_at},error:null};
      }
    };
    return chain;
  }};
  return {db,calls,get row(){return structuredClone(row);}};
}
test('actual CAS rejects second write with same initial revision',async()=>{
  const store=database();
  const first=store.row, second=store.row;
  assert.equal(await cas(store.db,first,{score:'1-0'}),true);
  assert.equal(await cas(store.db,second,{score:'0-1'}),false);
  assert.equal(store.row.data.score,'1-0');
  assert.deepEqual(store.calls[0],[['room_code','isolated-test-room'],['updated_at',first.updated_at]]);
});
test('actual CAS propagates database error without claiming success',async()=>{
  const error=new Error('simulated database failure');
  const store=database(error);
  await assert.rejects(cas(store.db,store.row,{score:'2-0'}),e=>e===error);
  assert.equal(store.row.data.score,'0-0');
});
test('actual CAS accepts retry using newly read revision',async()=>{
  const store=database();
  const initial=store.row;
  assert.equal(await cas(store.db,initial,{score:'1-0'}),true);
  assert.equal(await cas(store.db,store.row,{score:'2-0'}),true);
  assert.equal(store.row.data.score,'2-0');
});
