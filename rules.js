'use strict';

// Logica indipendente dal DOM. I nomi md16 e md16Prize restano quelli dello
// schema originale anche per le giornate successive.
const DerbyRules = (() => {
  const cupKeys = ['esito90', 'scarto90', 'extra', 'winner'];
  const scoreKeys = ['vh', 'va', 'ch', 'ca', 'rh', 'ra'];
  const predictionKeys = ['time', 'vh', 'va', 'vScorers', 'ch', 'ca', 'cScorers'];
  const clone = obj => JSON.parse(JSON.stringify(obj));
  const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const number = x => Number.isSafeInteger(x) && x >= 0;

  function toInt(value) {
    if (!/^\d+$/.test(String(value ?? '').trim())) return null;
    const n = Number(value);
    return number(n) ? n : null;
  }

  function norm(value) {
    return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '')
      .replace(/[’‘]/g, "'").trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function scorers(value) {
    return String(value ?? '').split(',').map(norm).filter(Boolean);
  }

  function calcMatch(ph, pa, predictions, rh, ra, actual) {
    [ph, pa, rh, ra] = [ph, pa, rh, ra].map(toInt);
    if ([ph, pa, rh, ra].includes(null)) {
      return { base: 0, bonus: 0, total: 0, ready: false };
    }
    const sign = Math.sign(rh - ra);
    let base = 0, bonus = 0;
    if (sign === Math.sign(ph - pa)) {
      if (ph === rh && pa === ra) base = sign === 0 ? 6 : 5;
      else base = ph - pa === rh - ra ? 3 : 1;

      // Una voce per gol. Ogni occorrenza può essere usata una volta sola.
      const goals = new Map();
      for (const name of scorers(actual).slice(0, rh + ra)) {
        goals.set(name, (goals.get(name) || 0) + 1);
      }
      for (const name of scorers(predictions).slice(0, ph + pa)) {
        if (goals.get(name)) {
          bonus += 2;
          goals.set(name, goals.get(name) - 1);
        }
      }
    }
    return { base, bonus, total: base + bonus, ready: true };
  }

  function matchPoints(m, who) {
    return calcMatch(m[who + 'h'], m[who + 'a'], m[who + 'Scorers'], m.rh, m.ra, m.rScorers);
  }

  function finished(m) {
    return toInt(m.rh) !== null && toInt(m.ra) !== null;
  }

  function volantePoints(matches, volante, day, who) {
    if (!volante || volante.day !== day || !volante.uses || !Array.isArray(volante.uses[who])) return 0;
    return volante.uses[who].reduce((sum, entry) => {
      const match = matches.find(m => String(m.id) === String(entry.matchId));
      if (!match || !finished(match)) return sum;
      const sign = Math.sign(toInt(match.rh) - toInt(match.ra));
      const actual = sign > 0 ? '1' : sign < 0 ? '2' : 'X';
      return sum + (entry.pick === actual ? 1 : 0);
    }, 0);
  }

  function totals(matches, volante = null, day = null) {
    const done = matches.filter(finished).length;
    const sum = who => matches.reduce((n, m) => n + matchPoints(m, who).total, 0) +
      volantePoints(matches, volante, day, who);
    return { v: sum('v'), c: sum('c'), done, all: done > 0 && done === matches.length };
  }


  // Ricostruisce solo fasce orarie interamente concluse, in ordine cronologico.
  // Partite contemporanee sono un unico blocco: nessun ordine inventato.
  function comebackSummary(matches, volante, day) {
    const slots = new Map();
    let recoveryV = 0, recoveryC = 0, lead = 0, deficitV = 0, deficitC = 0;
    for (const match of matches) {
      const start = kickoff(match.time);
      if (start === null) return { recoveryV: 0, recoveryC: 0 };
      if (!slots.has(start)) slots.set(start, []);
      slots.get(start).push(match);
    }
    for (const start of [...slots.keys()].sort((a,b) => a-b)) {
      const slot = slots.get(start);
      if (!slot.every(finished)) break;
      const score = totals(slot, volante, day);
      lead += score.v - score.c;
      recoveryV = Math.max(recoveryV, Math.min(deficitV, deficitV + lead));
      recoveryC = Math.max(recoveryC, Math.min(deficitC, deficitC - lead));
      deficitV = Math.max(deficitV, -lead);
      deficitC = Math.max(deficitC, lead);
    }
    return { recoveryV, recoveryC };
  }

  // Riepilogo deterministico dei badge della giornata attiva.
  // Esatto e marcatori usano lo stesso calcolo dei punti della classifica.
  function badgeSummary(matches, volante = null, day = null) {
    const list = Array.isArray(matches) ? matches : [];
    const score = totals(list, volante, day);
    let exactV = false, exactC = false, bonusV = 0, bonusC = 0;
    let allFinished = list.length > 0;
    for (const match of list) {
      const v = matchPoints(match, 'v');
      const c = matchPoints(match, 'c');
      exactV ||= v.base === 5 || v.base === 6;
      exactC ||= c.base === 5 || c.base === 6;
      bonusV += v.bonus;
      bonusC += c.bonus;
      if (!finished(match)) allFinished = false;
    }
    const volanteV = volantePoints(list, volante, day, 'v');
    const volanteC = volantePoints(list, volante, day, 'c');
    const lead = score.v - score.c;
    const winner = allFinished && lead !== 0 ? (lead > 0 ? 'Valerio' : 'Clarissa') : '';
    return { totals: score, exactV, exactC, bonusV, bonusC, volanteV, volanteC, lead, allFinished, winner, ...comebackSummary(list, volante, day) };
  }

  function cupValue(key, value) {
    const v = norm(value);
    if (key === 'scarto90') return /^[+-]?\d+$/.test(v) ? String(Number(v)) : '';
    if (key === 'esito90') return ['1', 'x', '2'].includes(v) ? v : '';
    if (key === 'extra') return ['si', 'no'].includes(v) ? v : '';
    return v;
  }

  function cupScore(cup) {
    const result = { v: 0, c: 0, done: 0 };
    for (const key of cupKeys) {
      const row = cup[key];
      const actual = cupValue(key, row.r);
      if (!actual) continue;
      result.done++;
      for (const who of ['v', 'c']) {
        if (cupValue(key, row[who]) === actual) result[who] += 2;
      }
    }
    return result;
  }

  // La stagione 2026/27 cambia anno a gennaio. Risolvi l'ora civile in
  // Europe/Rome anche sui dispositivi impostati su altri fusi orari.
  const rome = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const datePattern = /^(?:[a-zà-ÿ]+\.?\s+)?(\d{1,2})\/(\d{1,2})\s+(\d{1,2})[:.](\d{2})$/i;
  function kickoff(value) {
    const match = datePattern.exec(String(value ?? '').trim());
    if (!match) return null;
    const [day, month, hour, minute] = match.slice(1).map(Number);
    const year = month >= 7 ? 2026 : 2027;
    const wall = Date.UTC(year, month - 1, day, hour, minute);
    for (const offset of [2, 1]) {
      const stamp = wall - offset * 3600000;
      const parts = Object.fromEntries(rome.formatToParts(stamp).map(p => [p.type, Number(p.value)]));
      if (parts.year === year && parts.month === month && parts.day === day &&
          parts.hour === hour && parts.minute === minute) return stamp;
    }
    return null; // Data impossibile o ora saltata nel passaggio all'ora legale.
  }

  function locked(m, now = Date.now()) {
    const start = kickoff(m.time);
    return start !== null && start <= now;
  }

  function parseMatchesText(text) {
    const ok = [], bad = [], seen = new Set();
    const linePattern = /^(.+?\d{1,2}[:.]\d{2})(?:\s*[|;,]\s*|\s+)(.+?)\s+[-–—]\s+(.+)$/;
    text.split(/\r?\n/).forEach((raw, index) => {
      const line = raw.trim();
      if (!line) return;
      const fields = linePattern.exec(line);
      if (!fields || kickoff(fields[1]) === null) {
        bad.push(index + 1);
        return;
      }
      const [, time, home, away] = fields;
      const pair = JSON.stringify([norm(home), norm(away)]);
      if (norm(home) === norm(away) || seen.has(pair)) {
        bad.push(index + 1);
        return;
      }
      seen.add(pair);
      ok.push({
        id: ok.length + 1, time: time.replace(/\.(?=\d{2}$)/, ':'),
        home: home.trim(), away: away.trim(),
        vh: '', va: '', vScorers: '', ch: '', ca: '', cScorers: '',
        rh: '', ra: '', rScorers: ''
      });
    });
    return { ok, bad };
  }

  function closeDay(state) {
    if (!state.md16.length) return;
    const { md, baseStandings: b, md16, md16Prize, albo } = state;
    const { v, c } = totals(md16, state.volante, md);
    state.undo = clone({ md, baseStandings: b, md16, md16Prize, albo });
    b.valerioPts += v;
    b.clarissaPts += c;
    b.playedDays++;
    if (v > c) b.valerioWins++;
    if (c > v) b.clarissaWins++;
    albo.push({
      day: 'G' + md, winner: v === c ? 'Pareggio' : v > c ? 'Valerio' : 'Clarissa',
      score: Math.max(v, c) + '-' + Math.min(v, c), prize: md16Prize.trim() || '—', volante: clone(state.volante?.day === md ? state.volante : { day: md, uses: { v: [], c: [] } })
    });
    state.md++;
    state.md16 = [];
    state.md16Prize = '';
  }

  function undoClose(state) {
    if (!state.undo) return;
    for (const key of ['md', 'baseStandings', 'md16', 'md16Prize', 'albo']) state[key] = state.undo[key];
    state.undo = null;
  }

  // Non rimpiazzare uno stato remoto incompleto con i pronostici di partenza.
  function validateState(input) {
    const fail = () => { throw new Error('Dati della stagione non validi. Nessun dato sovrascritto.'); };
    const state = clone(input ?? null);
    function checkDay(d) {
      if (!isObject(d) || !number(d.md) || d.md < 1 || !Array.isArray(d.md16) ||
          !Array.isArray(d.albo) || !isObject(d.baseStandings)) fail();
      for (const key of ['valerioPts', 'clarissaPts', 'valerioWins', 'clarissaWins', 'playedDays']) {
        if (!number(d.baseStandings[key])) fail();
      }
      d.md16Prize ??= '';
      if (typeof d.md16Prize !== 'string') fail();
      const ids = new Set();
      for (const m of d.md16) {
        if (!isObject(m) || !number(m.id) || ids.has(m.id) ||
            !['home', 'away', 'time'].every(k => typeof m[k] === 'string')) fail();
        ids.add(m.id);
        for (const k of [...scoreKeys, 'vScorers', 'cScorers', 'rScorers', 'rOwnGoals']) {
          // rOwnGoals è opzionale per mantenere identici gli stati storici.
          if (k === 'rOwnGoals' && m[k] === undefined) continue;
          m[k] ??= '';
          if (number(m[k])) m[k] = String(m[k]);
          if (typeof m[k] !== 'string') fail();
        }
      }
      for (const row of d.albo) {
        if (!isObject(row) || !['day', 'winner', 'score', 'prize'].every(k => typeof row[k] === 'string')) fail();
      }
    }
    checkDay(state);
    state.undo ??= null;
    if (state.undo !== null) checkDay(state.undo);
    state.supercoppaPrize ??= '';
    state.supercoppa ??= {};
    if (!isObject(state.supercoppa) || typeof state.supercoppaPrize !== 'string') fail();
    for (const key of cupKeys) {
      const row = state.supercoppa[key] ??= {};
      if (!isObject(row)) fail();
      for (const k of ['v', 'c', 'r']) {
        row[k] ??= '';
        if (typeof row[k] !== 'string' && !number(row[k])) fail();
        row[k] = String(row[k]);
      }
    }
    return state;
  }


  // Adapter di compatibilità per il runtime inline attuale.
  // Mantiene intenzionalmente il punteggio storico finché il frontend non
  // viene migrato per intero alle regole Codex (che applicano matching esatto
  // e molteplicità dei marcatori). Non usare per nuove schermate.
  function legacyCalcMatch(phStr, paStr, pScorersStr, rhStr, raStr, rScorersStr) {
    const score = value => {
      if (value === '' || value === null || value === undefined) return null;
      const parsed = parseInt(value, 10);
      return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
    };
    const ph = score(phStr), pa = score(paStr), rh = score(rhStr), ra = score(raStr);
    if (ph === null || pa === null || rh === null || ra === null) {
      return { base: 0, bonus: 0, total: 0, ready: false };
    }
    const outcome = (home, away) => home > away ? '1' : home < away ? '2' : 'X';
    const predicted = outcome(ph, pa), actual = outcome(rh, ra);
    let base = 0, bonus = 0;
    if (ph === rh && pa === ra) base = actual === 'X' ? 6 : 5;
    else if (predicted === actual && ph - pa === rh - ra) base = 3;
    else if (predicted === actual) base = 1;
    if (predicted === actual) {
      const predictedScorers = String(pScorersStr || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      const actualScorers = String(rScorersStr || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      const matched = new Set();
      predictedScorers.forEach(name => {
        if (actualScorers.some(real => real === name || real.includes(name) || name.includes(real))) matched.add(name);
      });
      bonus = matched.size * 2;
    }
    return { base, bonus, total: base + bonus, ready: true };
  }

  return { clone, toInt, scorers, calcMatch, legacyCalcMatch, matchPoints, finished, totals, volantePoints, cupScore, cupValue,
    kickoff, locked, parseMatchesText, closeDay, undoClose, validateState, cupKeys, scoreKeys, predictionKeys, badgeSummary };
})();
if (typeof module !== 'undefined') module.exports = DerbyRules;
