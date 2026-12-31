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
const guard = source.slice(start, end).replace(/\(m:any\)/g, '(m)').replace(/const n:any=/g, 'const n=');
const now = Date.parse('2027-01-02T18:00:00+01:00');
function check(current, next) {
  return vm.runInNewContext('(function(){' + guard + ';return {status:200};})()', {
    current: {data: current}, next,
    kickoffTimestamp: R.kickoff,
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
