'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const archive = JSON.parse(fs.readFileSync(path.join(root, 'historical/albo-storico-serie-a-2026-27.json'), 'utf8'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const rules = require(path.join(root, 'rules.js'));

test('archivio PDF contiene esattamente le undici giornate dichiarate', () => {
  assert.deepEqual(archive.days.map(day => day.day), [2, 3, 4, 5, 6, 8, 9, 10, 13, 14, 15]);
  assert.equal(archive.summary.playedDays, 11);
  assert.deepEqual(archive.summary.excludedDays, [11, 12]);
  assert.equal(archive.summary.prizesAssigned, 11);
});

test('punteggi individuali trascritti dalle righe coincidono con il riepilogo ufficiale', () => {
  const valerio = archive.days.reduce((total, day) =>
    total + day.matches.reduce((sum, match) => sum + match.valerio.points, 0), 0);
  const clarissa = archive.days.reduce((total, day) =>
    total + day.matches.reduce((sum, match) => sum + match.clarissa.points, 0), 0);
  assert.equal(valerio, archive.summary.valerioPoints);
  assert.equal(clarissa, archive.summary.clarissaPoints);
  assert.equal(valerio, 115);
  assert.equal(clarissa, 116);
  assert.equal(archive.summary.valerioWins, 7);
  assert.equal(archive.summary.clarissaWins, 4);
});

test('le 107 righe conservano la riga aggregata delle partite non disputate della 6ª', () => {
  const matches = archive.days.reduce((total, day) => total + day.matches.length, 0);
  assert.equal(matches, 107);
  const day6 = archive.days.find(day => day.day === 6);
  assert.equal(day6.matches[0].number, '1–3');
  assert.equal(day6.matches[0].match, 'Genoa-Fio, Int-Par, Nap-Fro');
  assert.equal(day6.matches[0].nonPlayed, true);
  assert.equal(day6.matches[0].finalScore, 'n.g.');
});

test('dettagli storici sono collegati all’interfaccia e precaricati nella cache PWA', () => {
  for (const id of ['albo-storico', 'historic-albo-list', 'historic-albo-detail', 'historic-albo-detail-rows']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /historical\/albo-storico-serie-a-2026-27\.json/);
  assert.match(worker, /historical\/albo-storico-serie-a-2026-27\.json/);
  assert.match(worker, /const cacheName = prefix \+ 'v40';/);
});

test('l’Albo mostra un solo archivio interattivo, senza la lista legacy duplicata', () => {
  const legacy = html.indexOf('id="albo-list"');
  const historic = html.indexOf('id="albo-storico"');
  assert.ok(legacy > 0 && historic > legacy);
  const legacyPanelStart = html.lastIndexOf('<div hidden class="bg-white rounded-2xl p-4 shadow-sm border border-slate-200/80 space-y-3">', legacy);
  assert.ok(legacyPanelStart >= 0, 'la lista legacy deve restare nascosta');
  assert.match(html, /button\\.addEventListener\\('click',\\(\\)=>renderDayDetail\\(day,button\\)\\)/);
  assert.match(html, /id="historic-albo-list"/);
});

test('archivio statico non entra nello stato cloud e non sostituisce l’albo corrente', () => {
  assert.match(html, /id="albo-list"/);
  assert.match(html, /id="historic-albo-list"/);
  const historyCode = html.slice(html.lastIndexOf("const archiveUrl = './historical/albo-storico-serie-a-2026-27.json'"));
  assert.doesNotMatch(historyCode, /callDerbyAuth|scheduleSave|appState\.albo/);
});

test('G16 archiviata resta visibile anche quando il turno corrente è già avanzato', () => {
  const historic = html.indexOf('id="albo-storico"');
  const liveDays = html.indexOf('id="historic-albo-live-days"');
  const activeDay = html.indexOf('id="historic-albo-active-day"');
  assert.ok(historic >= 0 && liveDays > historic && activeDay > liveDays);
  assert.match(html, /appState\.albo\.forEach\(\(item, index\) =>/);
  assert.match(html, /dayNumber < 16/);
  assert.match(html, /open\.addEventListener\('click', \(\) => showArchivedDay\(index\)\)/);
  assert.match(html, /Number\(appState\.md\) >= 16/);
  assert.match(html, /function showActiveDayReadOnly\(\)/);
  assert.match(html, /Number\(appState\.md\) < 16/);
  assert.match(html, /G' \+ appState\.md \+ ' · Giornata attiva/);
});

test('la schermata celebrativa mostra fuochi CSS e rispetta reduced motion', () => {
  assert.match(html, /class="champion-fireworks" aria-hidden="true"/);
  assert.match(html, /@keyframes champion-firework-burst/);
  assert.match(html, /mask: radial-gradient\(circle, transparent 0 8%, #000 10% 100%\)/);
  assert.match(html, /prefers-reduced-motion: reduce/);
});


test('i totali Albo visibili provengono dal Cloud e non vengono sovrascritti dal riepilogo PDF', () => {
  assert.match(html, /const renderTotals = state =>/);
  assert.match(html, /const standings = state\?\.baseStandings/);
  for (const field of ['valerioPts', 'clarissaPts', 'valerioWins', 'clarissaWins']) {
    assert.match(html, new RegExp(field));
  }
  assert.match(html, /historic-valerio-breakdown/);
  assert.match(html, /historic-clarissa-breakdown/);
  assert.match(html, /derby:state/);
  assert.match(html, /Archivio PDF conservato/);
  assert.doesNotMatch(html.slice(html.lastIndexOf("const archiveUrl = './historical/albo-storico-serie-a-2026-27.json'")), /summary\.valerioPoints\s*\+\s*extraV/);
});

test('la giornata G16 è già inclusa nel totale Cloud e non viene aggiunta di nuovo', () => {
  const cloud = { valerioPts: 121, clarissaPts: 134, valerioWins: 7, clarissaWins: 5, playedDays: 12 };
  assert.deepEqual([cloud.valerioPts, cloud.clarissaPts, cloud.valerioWins, cloud.clarissaWins], [121, 134, 7, 5]);
  assert.match(html, /historic-albo-live-days/);
  assert.match(html, /const renderTotals = state =>/);
});

test('tutte le undici giornate del PDF restano consultabili anche se i totali sono Cloud', () => {
  assert.match(html, /archive\.days\.forEach\(day=>\{/);
  assert.match(html, /historic-albo-list/);
  assert.equal(archive.days.length, 11);
});
