'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = require('../rules.js');

// Execute the actual save guard from the Edge source in isolation.
// No network, database, credentials or Edge Function deployment.
// Fail explicitly if the source block changes rather than silently testing a copy.
const source = fs.readFileSync(path.join(__dirname, '../supabase/functions/derby-auth/index.ts'), 'utf8');
const start = source.indexOf('      const old=Array.isArray(current.data.md16)');
const end = source.indexOf('      if(!await cas(db,current,next))', start);
assert.ok(start >= 0 && end > start, 'Locate actual save guard');
const guard = source.slice(start, end).replace(/\(m:any\)/g, '(m)').replace(/const n:any=/g, 'const n=')
  .replace(/\(value:unknown\)/g, '(value)').replace(/\(a:unknown,b:unknown\)/g, '(a,b)')
  .replace(/\(d:any\)/g,'(d)').replace(/\(k:string,value:unknown\)/g,'(k,value)')
  .replace(/\(k:string,a:unknown,b:unknown\)/g,'(k,a,b)');
// Use the actual backend kickoff parser, rather than the frontend substitute.
const volanteSource=fs.readFileSync(path.join(__dirname,'../supabase/functions/derby-auth/volante.ts'),'utf8');
const parserStart=volanteSource.indexOf('export function kickoffTimestamp(');
const parserEnd=volanteSource.indexOf('/** Validate a personal bonus',parserStart);
assert.ok(parserStart>=0 && parserEnd>parserStart,'Locate backend kickoff parser');
const parser=volanteSource.slice(parserStart,parserEnd)
  .replace('export function kickoffTimestamp(value: unknown): number | null','function kickoffTimestamp(value)');
const kickoffTimestamp=vm.runInNewContext(parser+';kickoffTimestamp;');
const now = Date.parse('2027-01-02T18:00:00+01:00');
function check(current, next) {
  return vm.runInNewContext('(function(){' + guard + ';return {status:200};})()', {
    current: {data: current}, next,
    kickoffTimestamp,
    validScore: x => x !== '' && x !== null && x !== undefined && Number.isInteger(Number(x)) && Number(x) >= 0,
    same: (a,b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? ''),
    Date: {now: () => now},
    respond: (data,status) => ({data,status})
  }).status;
}
const fixture = {id:1, time:'02/01 15:00', home:'A', away:'B', vh:'1',va:'0',ch:'0',ca:'1',rh:'',ra:''};
const state = m => ({md:17,md16:[m]});
test('started match rejects prediction edit', () => {
  assert.equal(check(state(fixture),state({...fixture,vh:'2'})),423);
});
test('started match allows official score 0-0', () => {
  assert.equal(check(state(fixture),state({...fixture,rh:'0',ra:'0'})),200);
});
test('future match allows prediction edit', () => {
  const m={...fixture,time:'03/01 15:00'};
  assert.equal(check(state(m),state({...m,vh:'2'})),200);
});
test('finished 0-0 must still reject prediction edit', () => {
  const m={...fixture,rh:'0',ra:'0'};
  assert.equal(check(state(m),state({...m,vh:'2'})),423);
});
test('finished nonzero score must still reject prediction edit', () => {
  const m={...fixture,rh:'2',ra:'1'};
  assert.equal(check(state(m),state({...m,ch:'2'})),423);
});

test('closing a completed day preserves the existing close flow', () => {
  const before = {
    md:17, md16:[{...fixture,rh:'0',ra:'0',vScorers:'',cScorers:'',rScorers:''}],
    md16Prize:'', albo:[], undo:null,
    baseStandings:{valerioPts:0,clarissaPts:0,valerioWins:0,clarissaWins:0,playedDays:0}
  };
  const after = structuredClone(before);
  R.closeDay(after);
  assert.equal(after.md,18);
  assert.equal(after.md16.length,0);
  assert.equal(check(before,after),200);
  const reopened = structuredClone(after);
  R.undoClose(reopened);
  assert.deepEqual(reopened.md16,before.md16);
  assert.equal(check(after,reopened),200);
});
test('finished match allows a correction to official score without prediction changes', () => {
  const m={...fixture,rh:'0',ra:'0'};
  assert.equal(check(state(m),state({...m,rh:'1'})),200);
});

test('finished match cannot be removed from the same day', () => {
  const m={...fixture,rh:'0',ra:'0'};
  assert.equal(check(state(m),{md:17,md16:[]}),423);
});
test('incrementing the day without a valid archive snapshot cannot remove a finished match', () => {
  const m={...fixture,rh:'0',ra:'0'};
  assert.equal(check(state(m),{md:18,md16:[]}),423);
});
test('a closing snapshot cannot contain a modified prediction', () => {
  const before = {
    md:17, md16:[{...fixture,rh:'0',ra:'0',vScorers:'',cScorers:'',rScorers:''}],
    md16Prize:'', albo:[], undo:null,
    baseStandings:{valerioPts:0,clarissaPts:0,valerioWins:0,clarissaWins:0,playedDays:0}
  };
  const after = structuredClone(before);
  R.closeDay(after);
  after.undo.md16[0].vh='9';
  assert.equal(check(before,after),423);
});
test('existing undo may replace a completed new-day fixture with the exact archived snapshot', () => {
  const previous = {
    md:17, md16:[{...fixture,rh:'0',ra:'0',vScorers:'',cScorers:'',rScorers:''}],
    md16Prize:'', albo:[], undo:null,
    baseStandings:{valerioPts:0,clarissaPts:0,valerioWins:0,clarissaWins:0,playedDays:0}
  };
  const current = structuredClone(previous);
  R.closeDay(current);
  current.md16=[{...fixture,home:'C',away:'D',rh:'1',ra:'1'}];
  const reopened=structuredClone(current);
  R.undoClose(reopened);
  assert.equal(check(current,reopened),200);
  reopened.md16[0].vh='9';
  assert.equal(check(current,reopened),423);
});

function compositeDay() {
  return {
    md:17, md16:[{...fixture,rh:'',ra:'',vScorers:'',cScorers:'',rScorers:''}],
    md16Prize:'', albo:[], undo:null,
    baseStandings:{valerioPts:0,clarissaPts:0,valerioWins:0,clarissaWins:0,playedDays:0}
  };
}
test('last official score and close in one save preserve existing flow', () => {
  const before=compositeDay();
  const after=structuredClone(before);
  Object.assign(after.md16[0],{rh:'0',ra:'0'});
  R.closeDay(after);
  assert.equal(check(before,after),200);
});
test('composite close cannot change a started prediction in archived snapshot', () => {
  const before=compositeDay();
  const after=structuredClone(before);
  Object.assign(after.md16[0],{rh:'0',ra:'0',vh:'9'});
  R.closeDay(after);
  assert.equal(check(before,after),423);
});
test('same-day save cannot rewrite the previous archive snapshot and then reopen it', () => {
  const previous=compositeDay();
  Object.assign(previous.md16[0],{rh:'0',ra:'0'});
  const current=structuredClone(previous);
  R.closeDay(current);
  const tampered=structuredClone(current);
  tampered.undo.md16[0].vh='9';
  assert.equal(check(current,tampered),423);
});

test('close and load next fixture list in one save retains the archived predictions', () => {
  const before=compositeDay();
  const after=structuredClone(before);
  Object.assign(after.md16[0],{rh:'0',ra:'0'});
  R.closeDay(after);
  after.md16=[{...fixture,time:'03/01 15:00',home:'C',away:'D'}];
  assert.equal(check(before,after),200);
  after.undo.md16[0].vh='9';
  assert.equal(check(before,after),423);
});
test('equivalent archive with reordered JSON object keys is not an edit', () => {
  const before=compositeDay();
  Object.assign(before.md16[0],{rh:'0',ra:'0'});
  R.closeDay(before);
  const after=structuredClone(before);
  after.undo=Object.fromEntries(Object.entries(after.undo).reverse());
  after.undo.md16[0]=Object.fromEntries(Object.entries(after.undo.md16[0]).reverse());
  assert.equal(check(before,after),200);
});
test('invalid day jump without a valid transition is rejected even with no active fixtures', () => {
  const before=compositeDay();
  Object.assign(before.md16[0],{rh:'0',ra:'0'});
  R.closeDay(before);
  assert.equal(check(before,{...before,md:20}),423);
});
test('composite close with duplicated archived fixture is rejected', () => {
  const before=compositeDay();
  const after=structuredClone(before);
  Object.assign(after.md16[0],{rh:'0',ra:'0'});
  R.closeDay(after);
  after.undo.md16.push(structuredClone(after.undo.md16[0]));
  assert.equal(check(before,after),423);
});
test('previous server refusal for closure of a started incomplete match remains', () => {
  const before=compositeDay();
  const after=structuredClone(before);
  R.closeDay(after);
  assert.equal(check(before,after),423);
});

test('actual server kickoff parser resolves winter and summer Rome time', () => {
  assert.equal(kickoffTimestamp('02/01 15:00'),Date.parse('2027-01-02T14:00:00Z'));
  assert.equal(kickoffTimestamp('22/08 18:30'),Date.parse('2026-08-22T16:30:00Z'));
});
test('finished match with invalid kickoff still rejects prediction changes', () => {
  const m={...fixture,time:'not scheduled',rh:'0',ra:'0'};
  assert.equal(kickoffTimestamp(m.time),null);
  assert.equal(check(state(m),state({...m,vh:'9'})),423);
});
test('actual server parser rejects impossible dates and nonexistent DST hour', () => {
  for(const time of ['31/02 15:00','28/03 02:30','02/01 25:00']) {
    assert.equal(kickoffTimestamp(time),null,time);
  }
});

// The frontend deliberately normalizes older persisted JSON on every read.
// Compare the raw archived record with the actual client representation.
function archivedLegacyDay() {
  const raw=compositeDay();
  Object.assign(raw.md16[0],{rh:'0',ra:'0'});
  R.closeDay(raw);
  return raw;
}
for(const [name,mutate] of [
  ['missing prize',raw=>delete raw.undo.md16Prize],
  ['numeric score',raw=>{raw.undo.md16[0].vh=1;}],
  ['missing scorer',raw=>delete raw.undo.md16[0].vScorers],
  ['null own goal',raw=>{raw.undo.md16[0].rOwnGoals=null;}]
]) {
  test(`legacy archive ${name} allows an unrelated same-day save`,()=>{
    const raw=archivedLegacyDay();
    mutate(raw);
    const next=R.validateState(raw);
    next.md16Prize='Premio test';
    assert.equal(check(raw,next),200);
  });
}
test('legacy archive can be reopened through the normalized client snapshot',()=>{
  const raw=archivedLegacyDay();
  delete raw.undo.md16Prize;
  raw.undo.md16[0].vh=1;
  delete raw.undo.md16[0].vScorers;
  const next=R.validateState(raw);
  R.undoClose(next);
  assert.equal(check(raw,next),200);
  next.md16[0].vh='9';
  assert.equal(check(raw,next),423);
});
test('active locked legacy match accepts numeric-to-string representation but not changed prediction',()=>{
  const raw=compositeDay();
  Object.assign(raw.md16[0],{vh:1,va:0,rh:0,ra:0});
  const next=R.validateState(raw);
  next.md16Prize='Premio test';
  assert.equal(check(raw,next),200);
  next.md16[0].vh='9';
  assert.equal(check(raw,next),423);
});
test('closing a locked legacy match accepts its normalized archived values',()=>{
  const raw=compositeDay();
  Object.assign(raw.md16[0],{vh:1,va:0,rh:0,ra:0});
  const next=R.validateState(raw);
  R.closeDay(next);
  assert.equal(check(raw,next),200);
  next.undo.md16[0].vh='9';
  assert.equal(check(raw,next),423);
});
test('archive equality never ignores changed historical score, result, scorer, fixture, or unexpected data',()=>{
  const raw=archivedLegacyDay();
  raw.undo.md16[0].vh=1;
  for(const [key,value] of [['vh','9'],['rh','2'],['vScorers','Rossi'],['home','C'],['time','03/01 15:00'],['extraData','new']]) {
    const next=R.validateState(raw);
    next.undo.md16[0][key]=value;
    assert.equal(check(raw,next),423,key);
  }
  const next=R.validateState(raw);
  next.undo.md16Prize='Premio alterato';
  assert.equal(check(raw,next),423);
});
test('archive equality does not coerce numeric-looking text or invalid values',()=>{
  const raw=archivedLegacyDay();
  raw.undo.md16[0].vh=1;
  for(const value of ['01',true,-1,1.5,undefined]) {
    const next=R.validateState(raw);
    next.undo.md16[0].vh=value;
    assert.equal(check(raw,next),423,String(value));
  }
});
