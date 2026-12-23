'use strict';

(() => {
  const R = DerbyRules;
  const $ = id => document.getElementById(id);
  const all = selector => document.querySelectorAll(selector);
  const text = (id, value) => { $(id).textContent = value; };
  const names = { v: 'Valerio', c: 'Clarissa', r: 'Reale' };
  const date = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short' });
  const hour = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
  const now = () => client.demoTime ?? Date.now();
  let state, toastTimer, closeTick, deadline;
  const modal = $('sync-modal');

  // Nei frammenti HTML entrano solo costanti. Dati del server e campi liberi
  // sono assegnati tramite textContent e value.
  function node(tag, value, className = '') {
    const el = document.createElement(tag);
    el.textContent = value;
    el.className = className;
    return el;
  }

  let pendingPredictionChange = null;

  function requestPredictionChange({ owner, field, current, next, apply }) {
    text('prediction-confirm-owner', 'Stai modificando il pronostico di ' + owner + (field ? ' · ' + field : '') + '.');
    text('prediction-confirm-current', current || 'Nessuna scelta');
    text('prediction-confirm-next', next || 'Nessuna scelta');
    pendingPredictionChange = apply;
    const box = $('prediction-confirm');
    box.classList.remove('hidden');
    box.classList.add('flex');
    $('prediction-confirm-cancel').focus();
  }

  function resolvePredictionChange(accept) {
    const apply = pendingPredictionChange;
    pendingPredictionChange = null;
    const box = $('prediction-confirm');
    box.classList.add('hidden');
    box.classList.remove('flex');
    if (accept && apply) apply();
  }

  $('prediction-confirm-cancel').onclick = () => resolvePredictionChange(false);
  $('prediction-confirm-accept').onclick = () => resolvePredictionChange(true);
  $('prediction-confirm').addEventListener('click', event => {
    if (event.target === $('prediction-confirm')) resolvePredictionChange(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && pendingPredictionChange) resolvePredictionChange(false);
  });

  function notify(message) {
    if (modal.open) {
      text('modal-message', message);
      return;
    }
    text('toast', message);
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3000);
  }

  function status(mode, message) {
    $('open-sync-btn').dataset.mode = mode;
    const label = { busy: 'In corso', ok: 'Cloud', pending: 'Bozza', error: 'Attenzione', demo: 'Demo' }[mode];
    text('sync-badge-text', label);
    $('open-sync-btn').setAttribute('aria-label', label + ' · Impostazioni di sincronizzazione');
    text('modal-status-text', message);
    $('sync-warning').hidden = mode !== 'error';
    text('sync-warning', message);
    $('sb-push-btn').disabled = mode === 'busy' || client.blocked;
    $('sb-pull-btn').disabled = mode === 'busy';
    if (mode === 'error') stopClose();
  }

  const client = new DerbySync.Client({
    status,
    change(next, remote) {
      state = next;
      if (remote) {
        stopClose();
        renderAll(true);
        notify('Dati aggiornati dall’altro dispositivo.');
      }
    },
    expire() { lock('Sessione scaduta. Inserisci di nuovo il codice.'); },
    async loadSeed() {
      // In una stanza di test vuota crea uno stato iniziale pulito.
      // Non importa né copia dati dell'archivio privato di produzione.
      $('access-code').value = '';
      return {
        md: 1,
        md16: [],
        md16Prize: '',
        baseStandings: {
          valerioPts: 0,
          clarissaPts: 0,
          valerioWins: 0,
          clarissaWins: 0,
          playedDays: 0
        },
        albo: [],
        undo: null,
        supercoppaPrize: '',
        supercoppa: {
          esito90: { v: '', c: '', r: '' },
          scarto90: { v: '', c: '', r: '' },
          extra: { v: '', c: '', r: '' },
          winner: { v: '', c: '', r: '' }
        }
      };
    }
  });

  function lock(message = '') {
    stopClose();
    client.stop();
    state = null;
    modal.close();
    $('app-shell').hidden = true;
    $('login-screen').hidden = false;
    $('toast').hidden = true;
    for (const id of ['albo-list', 'fixtures', 'matches-list', 'sc-form']) $(id).replaceChildren();
    for (const id of ['access-code', 'md16-prize', 'sc-prize', 'new-md-text', 'sb-key']) $(id).value = '';
    text('login-message', message);
    showCode(false);
    window.scrollTo(0, 0);
  }

  function showCode(show) {
    $('access-code').type = show ? 'text' : 'password';
    $('show-code').querySelector('use').setAttribute('href', show ? '#i-EyeOff' : '#i-Eye');
    $('show-code').setAttribute('aria-label', show ? 'Nascondi codice' : 'Mostra codice');
  }

  async function enter(code) {
    $('login-submit').disabled = $('access-code').disabled = true;
    $('login-submit').querySelector('span').textContent = 'Verifica in corso…';
    text('login-message', '');
    try {
      await client.start(code);
      renderAll();
      switchTab('home');
      $('access-code').value = '';
      showCode(false);
      $('login-screen').hidden = true;
      $('app-shell').hidden = false;
      if (client.dirty) notify('Bozza locale recuperata.');
    } catch (error) {
      lock(error.status === 401 && code === undefined ? 'Sessione scaduta. Accedi di nuovo.' : error.message);
    } finally {
      $('login-submit').disabled = $('access-code').disabled = false;
      $('login-submit').querySelector('span').textContent = 'Entra nel Derby';
    }
  }

  $('show-code').onclick = () => showCode($('access-code').type === 'password');
  $('login-form').onsubmit = event => {
    event.preventDefault();
    enter($('access-code').value);
  };

  function switchTab(tab) {
    all('.tab').forEach(section => { section.hidden = section.id !== 'tab-' + tab; });
    all('[data-tab]').forEach(button => {
      if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (tab === 'home') renderHome();
    if (tab === 'schedina') applyLocks();
    window.scrollTo(0, 0);
  }

  all('[data-tab],[data-go]').forEach(button => {
    button.onclick = () => switchTab(button.dataset.tab || button.dataset.go);
  });

  function renderHome() {
    const { md, md16: matches, baseStandings: b, albo } = state;
    const t = R.totals(matches, state.volante, state.md);
    const v = b.valerioPts + t.v, c = b.clarissaPts + t.c;
    const share = v + c ? Math.round(1000 * v / (v + c)) / 10 : 50;
    text('home-played-badge', b.playedDays + (b.playedDays === 1 ? ' giornata' : ' giornate'));
    for (const [key, total, wins, pct] of [['v', v, b.valerioWins, share], ['c', c, b.clarissaWins, 100 - share]]) {
      text('home-' + key + '-points', total);
      text('home-' + key + '-wins', wins + (wins === 1 ? ' vittoria' : ' vittorie'));
      text('home-' + key + '-pct', pct.toFixed(1).replace('.', ',') + '%');
      $('home-' + key + '-bar').style.width = pct + '%';
    }
    const gap = Math.abs(v - c);
    text('home-gap-text', (gap ? (v > c ? 'Valerio' : 'Clarissa') + ' in testa di ' + gap +
      (gap === 1 ? ' punto' : ' punti') : 'Parità in classifica') + (t.done ? ' · Punti provvisori' : ''));

    const list = [...matches].sort((a, b) => (R.kickoff(a.time) ?? Infinity) - (R.kickoff(b.time) ?? Infinity));
    const remaining = list.filter(m => !R.finished(m));
    const started = remaining.some(m => R.locked(m, now()));
    const next = remaining.find(m => R.kickoff(m.time) > now());
    const time = next && R.kickoff(next.time);
    text('home-next-title', md + 'ª giornata di Serie A');
    text('home-next-time', t.all ? 'Risultati completi' : started || t.done ? 'Turno in corso' :
      time ? 'Si parte il ' + date.format(time) + ' · ' + hour.format(time) : 'Prossimo turno');
    text('home-next-desc', !matches.length ? 'Aggiungi le partite della nuova giornata.' :
      t.all ? 'Verifica i marcatori prima di chiudere il turno.' : t.done || started ?
      t.done + ' risultati su ' + matches.length + (next ? ' · Prossima il ' + date.format(time) + ' alle ' + hour.format(time) : '') :
      next ? next.home + ' – ' + next.away : 'Orari da definire');
    text('home-next-btn', matches.length ? 'Apri schedina' : 'Inserisci partite');

    const fixtures = $('fixtures');
    fixtures.replaceChildren();
    text('fixtures-title', t.all ? 'Risultati' : 'Partite della ' + md + 'ª');
    if (!matches.length) fixtures.append(node('p', 'Calendario da inserire.'));
    for (const m of (t.all ? list : remaining).slice(0, 4)) {
      const row = node('div', '', 'fixture');
      const ko = R.kickoff(m.time);
      const when = node('time', ko ? date.format(ko) : 'Orario');
      when.append(node('b', t.all ? m.rh + ' – ' + m.ra : ko ? hour.format(ko) : '—'));
      row.append(when, node('span', m.home + ' – ' + m.away));
      fixtures.append(row);
    }
    const last = albo.at(-1);
    const points = item => Number(item.score.split('-')[0]) || 0;
    const record = albo.reduce((best, item) => !best || points(item) > points(best) ? item : best, null);
    text('tile-last-day', last ? 'Ultima giornata · ' + last.day : 'Ultima giornata');
    text('tile-last-score', last ? last.score.replace('-', ' – ') : '');
    text('tile-last-sub', last ? last.winner : '—');
    text('tile-rec-score', record ? points(record) + ' pt' : '');
    text('tile-rec-sub', record ? record.winner + ' · ' + record.day : '—');
    const cup = R.cupScore(state.supercoppa);
    text('cup-summary', cup.done ? cup.v + ' – ' + cup.c : '');
  }

  function renderHistory() {
    const b = state.baseStandings;
    text('albo-sub', state.albo.length + ' turni');
    text('albo-v-wins', b.valerioWins + ' V');
    text('albo-c-wins', b.clarissaWins + ' V');
    const list = $('albo-list');
    list.replaceChildren();
    for (const item of [...state.albo].reverse()) {
      const row = node('div', '', 'history');
      const info = node('div', '');
      const color = item.winner === names.v ? 'v' : item.winner === names.c ? 'c' : '';
      info.append(node('b', item.winner, color), node('small', item.prize));
      row.append(node('span', item.day), info, node('span', item.score.replace('-', ' – '), 'history-score'));
      list.append(row);
    }
    $('app-shell').dispatchEvent(new CustomEvent('derby:state', {
      detail: JSON.parse(JSON.stringify(state))
    }));
  }

  function goalInputs(who) {
    return `<div class="goals">
      <input class="goal" data-field="${who}h" type="text" inputmode="numeric" placeholder="–">
      <span>:</span>
      <input class="goal" data-field="${who}a" type="text" inputmode="numeric" placeholder="–">
    </div>`;
  }

  function renderDay() {
    const matches = state.md16;
    text('md-title', 'Schedina · ' + state.md + 'ª');
    $('md16-prize').value = state.md16Prize;
    $('undo-close-btn').hidden = !state.undo;
    $('close-md-btn').hidden = !matches.length;
    $('new-md-form').hidden = !!matches.length;
    if ($('new-md-text').dataset.day !== String(state.md)) {
      $('new-md-text').dataset.day = state.md;
      $('new-md-text').value = '';
      text('new-md-error', '');
    }
    const list = $('matches-list');
    list.replaceChildren();
    for (const m of matches) {
      const card = node('article', '', 'panel match');
      card.id = 'm-' + m.id;
      card.innerHTML = `
        <div class="match-head">
          <div>
            <div class="line"><input class="kick" data-field="time" title="Ora italiana · gg/mm hh:mm">
              <span class="badge"></span></div>
            <h3></h3>
          </div>
          <div class="result">Risultato${goalInputs('r')}</div>
        </div>
        <div class="predictions">${['v', 'c'].map(who => `
          <div class="${who}">
            <div class="line"><span>${names[who]}</span><span class="pts"></span></div>
            ${goalInputs(who)}
            <textarea rows="1" data-field="${who}Scorers" class="scorers" placeholder="Marcatori"></textarea>
          </div>`).join('')}
        </div>
        <label>Marcatori reali (solo gol regolari)<input data-field="rScorers" class="scorers" placeholder="Nomi separati da virgola"></label>
        <label>Autogol<input data-field="rOwnGoals" class="scorers" placeholder="Nome del giocatore · separa con virgole"></label>
        <p class="error" role="status"></p>`;
      const title = m.home + ' – ' + m.away;
      card.querySelector('h3').textContent = title;
      for (const input of card.querySelectorAll('[data-field]')) {
        const key = input.dataset.field;
        input.id = card.id + '-' + key;
        input.dataset.id = m.id;
        input.value = m[key];
        const description = key === 'time' ? 'Orario' :
          key === 'rScorers' ? 'Risultato reale · marcatori dei gol regolari' :
          key === 'rOwnGoals' ? 'Risultato reale · autogol' :
          names[key[0]] + ' · ' + (key.endsWith('Scorers') ? 'Marcatori' : 'Gol ' + (key[1] === 'h' ? m.home : m.away));
        input.setAttribute('aria-label', description + ' · ' + title);
      }
      list.append(card);
    }
    updateDay();
    applyLocks();
  }

  function applyLocks() {
    if (!state) return;
    const timestamp = now();
    for (const m of state.md16) {
      const locked = R.locked(m, timestamp);
      const id = 'm-' + m.id;
      for (const key of R.predictionKeys) {
        const input = $(id + '-' + key);
        if (locked && !input.disabled) input.value = m[key];
        input.disabled = locked;
      }
      const badge = $(id).querySelector('.badge');
      badge.dataset.state = R.finished(m) ? 'done' : locked ? 'locked' : 'open';
      badge.textContent = R.finished(m) ? 'Terminata' : locked ? 'In corso' :
        R.kickoff(m.time) === null ? 'Verifica orario' : 'In programma';
    }
  }

  function updateDay() {
    for (const m of state.md16) {
      const card = $('m-' + m.id);
      for (const who of ['v', 'c']) {
        const result = R.matchPoints(m, who);
        card.querySelector('.' + who + ' .pts').textContent = result.ready ?
          result.total + ' pt' + (result.bonus ? ' (+' + result.bonus + ')' : '') : '—';
      }
      const excess = ['v','c','r'].filter(who => {
        const h = R.toInt(m[who + 'h']), a = R.toInt(m[who + 'a']);
        return h !== null && a !== null && (who === 'r' ? R.scorers(m.rScorers).length + R.scorers(m.rOwnGoals).length : R.scorers(m[who + 'Scorers']).length) > h + a;
      });
      const invalid = R.scoreKeys.some(k => m[k] && R.toInt(m[k]) === null);
      card.querySelector('.error').textContent = invalid ? 'Controlla i gol. Usa solo numeri interi da zero in su.' :
        excess.length ? 'Voci oltre il numero di gol ignorate (' + excess.map(w => names[w] || 'Risultato reale').join(', ') + ').' : '';
    }
    const t = R.totals(state.md16, state.volante, state.md);
    text('live-v-total', t.v + ' pt');
    text('live-c-total', t.c + ' pt');
    text('day-progress', state.md16.length ? t.done + ' risultati su ' + state.md16.length : 'Calendario da inserire');
  }

  function commitMatchChange(input, match, key, value) {
    match[key] = value;
    input.value = value;
    updateDay();
    applyLocks();
    renderLiveActions();
    client.edit();
    if (['rh', 'ra', 'rScorers', 'rOwnGoals'].includes(key) || closeTick) armClose();
  }

  function editMatch(event) {
    const input = event.target;
    const key = input.dataset.field;
    if (!key) return;
    const prediction = ['vh', 'va', 'vScorers', 'ch', 'ca', 'cScorers'].includes(key);
    if (prediction && event.type !== 'change') return;
    if (!prediction && (key === 'time') !== (event.type === 'change')) return;
    const m = state.md16.find(item => item.id === Number(input.dataset.id));
    if (!m) return;
    const next = input.value;
    const previous = m[key];
    if (prediction && R.locked(m, now())) {
      input.value = previous;
      applyLocks();
      notify('Partita iniziata. Pronostici bloccati.');
      return;
    }
    if (key === 'time' && R.kickoff(next) === null) {
      input.value = previous;
      notify('Orario non valido. Usa gg/mm hh:mm, ora italiana.');
      return;
    }
    if (R.scoreKeys.includes(key) && next && R.toInt(next) === null) {
      input.value = previous;
      notify('Inserisci un numero intero da zero in su.');
      return;
    }
    if (next === previous) return;
    if (prediction && previous !== '') {
      input.value = previous;
      const owner = names[key[0]];
      const field = key.endsWith('Scorers') ? 'Marcatori' : 'Gol ' + (key.endsWith('h') ? m.home : m.away);
      requestPredictionChange({
        owner, field, current: previous, next,
        apply: () => commitMatchChange(input, m, key, next)
      });
      return;
    }
    commitMatchChange(input, m, key, next);
  }  $('matches-list').oninput = $('matches-list').onchange = editMatch;

  function stopClose() {
    clearInterval(closeTick);
    closeTick = null;
    $('close-banner').hidden = true;
  }

  function armClose() {
    stopClose();
    if (!R.totals(state.md16, state.volante, state.md).all || client.blocked || $('open-sync-btn').dataset.mode === 'error') return;
    deadline = Date.now() + 90000;
    $('close-banner').hidden = false;
    const tick = () => {
      if (!client.active || !R.totals(state.md16, state.volante, state.md).all) return stopClose();
      if (Date.now() >= deadline) return closeDay(true);
      text('close-banner-text', 'Controlla i marcatori. Chiusura automatica tra ' +
        Math.ceil((deadline - Date.now()) / 1000) + ' s.');
    };
    closeTick = setInterval(tick, 1000);
    tick();
  }

  function closeDay(auto) {
    if (!state?.md16.length) return;
    const t = R.totals(state.md16, state.volante, state.md);
    if (auto && !t.all) return stopClose();
    const missing = state.md16.length - t.done;
    const warning = missing ? 'Mancano ' + missing + ' risultati. Le partite incomplete varranno zero. ' : '';
    if (!auto && !confirm(warning + 'Chiudere la ' + state.md + 'ª giornata con Valerio a ' + t.v +
      ' punti e Clarissa a ' + t.c + '?')) return;
    stopClose();
    R.closeDay(state);
    renderAll();
    client.edit();
    const last = state.albo.at(-1);
    notify('Giornata chiusa · ' + last.winner + ' ' + last.score);
    switchTab('schedina');
  }

  $('close-md-btn').onclick = () => closeDay(false);
  $('close-now-btn').onclick = () => closeDay(true);
  $('close-wait-btn').onclick = stopClose;
  $('undo-close-btn').onclick = () => {
    if ((state.md16.length || state.md16Prize || $('new-md-text').value) &&
        !confirm('Riaprendo la giornata precedente perderai la nuova schedina. Continuare?')) return;
    stopClose();
    R.undoClose(state);
    renderAll();
    client.edit();
    notify('Chiusura annullata.');
  };

  $('new-md-btn').onclick = () => {
    const { ok, bad } = R.parseMatchesText($('new-md-text').value);
    if (!ok.length || bad.length) {
      text('new-md-error', bad.length ? 'Controlla formato, data e duplicati alle righe ' + bad.join(', ') + '.' :
        'Inserisci almeno una partita.');
      return;
    }
    state.md16 = ok;
    $('new-md-text').value = '';
    text('new-md-error', '');
    renderAll();
    client.edit();
    notify('Partite aggiunte · ' + ok.length);
  };

  $('md16-prize').oninput = event => {
    state.md16Prize = event.target.value;
    client.edit();
    if (closeTick) armClose();
  };
  $('sc-prize').oninput = event => {
    state.supercoppaPrize = event.target.value;
    client.edit();
  };

  const cupLabels = {
    esito90: 'Esito dopo i 90 minuti', scarto90: 'Scarto gol nei 90 minuti',
    extra: 'Supplementari o rigori', winner: 'Vincitore del trofeo'
  };

  function renderCup() {
    $('sc-prize').value = state.supercoppaPrize;
    const list = $('sc-form');
    list.replaceChildren();
    const teamOptions = ['Inter', 'SS Lazio'];
    for (const key of R.cupKeys) {
      const card = node('article', '', 'panel cup');
      card.innerHTML = '<div class="cup-question-head"><div><span class="cup-step"></span><h3></h3></div><span class="badge">2 punti</span></div><p class="cup-question-help"></p><div class="triplet"></div><p class="error" role="status"></p>';
      card.querySelector('.cup-step').textContent = 'PRONOSTICO';
      card.querySelector('h3').textContent = cupLabels[key];
      card.querySelector('.cup-question-help').textContent = ({
        esito90: 'Chi sarà in vantaggio al termine dei 90 minuti?',
        scarto90: 'Differenza reti Inter meno Lazio, al termine dei 90 minuti.',
        extra: 'La finale arriverà ai supplementari o ai rigori?',
        winner: 'Chi alzerà il trofeo?'
      })[key];
      const listOptions = {
        esito90: ['1', 'X', '2'],
        scarto90: Array.from({length: 21}, (_, i) => String(i - 10)),
        extra: ['Sì', 'No'],
        winner: teamOptions
      }[key];
      for (const who of ['v', 'c', 'r']) {
        const label = node('label', '', 'cup-choice ' + who);
        const tag = node('span', who === 'r' ? 'Risultato reale' : 'Pronostico ' + names[who], 'cup-choice-name');
        const input = document.createElement('select');
        input.id = 'sc-' + key + '-' + who;
        input.dataset.sc = key;
        input.dataset.who = who;
        input.setAttribute('aria-label', (who === 'r' ? 'Risultato reale' : 'Pronostico ' + names[who]) + ' · ' + cupLabels[key]);
        const value = state.supercoppa[key][who];
        input.add(new Option('Seleziona…', ''));
        listOptions.forEach(item => input.add(new Option(
          key === 'scarto90' ? (Number(item) > 0 ? '+' + item : item === '0' ? '0 (pari)' : item) :
          key === 'esito90' ? ({'1':'Inter','X':'Pareggio','2':'SS Lazio'}[item]) : item,
          item
        )));
        const match = listOptions.find(item => R.cupValue(key, item) === R.cupValue(key, value));
        if (!match && value) input.add(new Option(value, value));
        input.value = match || value || '';
        input.onchange = () => {
          const previous = state.supercoppa[key][who];
          const next = input.value;
          if (who !== 'r' && previous !== '' && next !== previous) {
            input.value = previous;
            requestPredictionChange({
              owner: names[who],
              field: cupLabels[key],
              current: previous,
              next,
              apply: () => {
                state.supercoppa[key][who] = next;
                input.value = next;
                updateCup();
                client.edit();
              }
            });
            return;
          }
          if (next === previous) return;
          state.supercoppa[key][who] = next;
          updateCup();
          client.edit();
        };
        label.append(tag, input);
        card.querySelector('.triplet').append(label);
      }
      list.append(card);
    }
    updateCup();
  }

  function updateCup() {
    const { v, c, done } = R.cupScore(state.supercoppa);
    for (const key of R.cupKeys) {
      const row = state.supercoppa[key];
      const invalid = Object.values(row).some(value => value && !R.cupValue(key, value));
      $('sc-' + key + '-r').closest('.cup').querySelector('.error').textContent =
        invalid ? 'Controlla i valori inseriti.' : '';
    }
    text('sc-v-total', v + ' pt');
    text('sc-c-total', c + ' pt');
    text('sc-winner-banner', done === 0 ? 'Inserisci gli esiti reali per calcolare i punti.' :
      done < 4 ? 'Punteggio provvisorio · ' + done + ' esiti su 4' :
      v === c ? 'Parità. Spareggio prima sull’esito finale, poi sullo scarto al 90°.' :
      'Vince la Supercoppa ' + (v > c ? names.v : names.c) + '!');
  }

  function renderLiveActions() {
    const matches = state.md16 || [];
    const live = matches.filter(m => R.locked(m, now()) && !R.finished(m));
    const fill = (id, items, empty) => {
      const select = $(id), previous = select.value;
      select.replaceChildren();
      for (const m of items) {
        const option = document.createElement('option');
        option.value = String(m.id);
        option.textContent = m.home + ' – ' + m.away;
        select.append(option);
      }
      if (items.some(m => String(m.id) === previous)) select.value = previous;
      else if (!items.length) {
        const option = document.createElement('option');
        option.value = ''; option.textContent = empty; select.append(option);
      }
    };
    fill('volante-match', live, 'Nessuna partita live disponibile');
    fill('admin-match', matches, 'Nessuna partita nella giornata');
    const volante = state.volante?.day === state.md ? state.volante : { uses: { v: [], c: [] } };
    for (const who of ['v','c']) if (!Array.isArray(volante.uses?.[who])) volante.uses[who] = [];
    const usedV = volante.uses.v.length, usedC = volante.uses.c.length;
    text('volante-remaining', 'Valerio ' + (2-usedV) + '/2 · Clarissa ' + (2-usedC) + '/2');
    const history = $('volante-history'); history.replaceChildren();
    for (const who of ['v','c']) for (const entry of volante.uses[who]) {
      const match = matches.find(m => String(m.id) === String(entry.matchId));
      const points = match && R.finished(match)
        ? R.volantePoints([match], { day: state.md, uses: { v: who === 'v' ? [entry] : [], c: who === 'c' ? [entry] : [] } }, state.md, who)
        : null;
      history.append(node('p', names[who] + ' · ' + (match ? match.home + ' – ' + match.away : 'Partita archiviata') +
        ' · ' + entry.pick + (points === null ? ' · in attesa del risultato' : ' · ' + points + ' pt') +
        ' · ' + new Date(entry.usedAt).toLocaleString('it-IT')));
    }
    const adminLog = $('admin-history'); adminLog.replaceChildren();
    for (const item of (state.adminCorrections || []).slice(-5).reverse()) {
      adminLog.append(node('p', 'G' + item.day + ' · ' + (item.participant === 'v' ? 'Valerio' : 'Clarissa') +
        ' · ' + item.reason + ' · ' + new Date(item.correctedAt).toLocaleString('it-IT')));
    }
    $('volante-submit').disabled = live.length === 0;
    $('admin-correct-submit').disabled = matches.length === 0;
  }

  $('volante-submit').onclick = async () => {
    const who = $('volante-player').value, code = $('volante-code').value.trim();
    const matchId = $('volante-match').value, pick = $('volante-pick').value;
    if (!matchId) return notify('Non ci sono partite disponibili per il bonus.');
    $('volante-submit').disabled = true;
    try {
      if (client.dirty && !(await client.sync('save'))) throw new Error('Prima sincronizza le modifiche locali e riprova.');
      await client.participantLogin(who, code);
      const result = await client.useVolante(who, matchId, pick);
      $('volante-code').value = '';
      await client.sync('reload');
      renderLiveActions();
      text('volante-status', 'Bonus registrato. Utilizzi residui: ' + result.remaining + ' su 2.');
      notify('Pronostico Volante registrato.');
    } catch (error) {
      text('volante-status', error.message);
      notify(error.message);
    } finally { $('volante-submit').disabled = false; }
  };

  $('admin-correct-submit').onclick = async () => {
    const code = $('admin-code').value.trim(), who = $('admin-player').value;
    const matchId = $('admin-match').value, reason = $('admin-reason').value.trim();
    if (!matchId) return notify('Seleziona una partita.');
    const patch = {};
    const home = $('admin-home').value.trim(), away = $('admin-away').value.trim();
    const scorers = $('admin-scorers').value.trim();
    if (home !== '') patch[who + 'h'] = home;
    if (away !== '') patch[who + 'a'] = away;
    if (scorers !== '') patch[who + 'Scorers'] = scorers;
    if (!Object.keys(patch).length) return notify('Inserisci almeno un valore da correggere.');
    $('admin-correct-submit').disabled = true;
    try {
      if (client.dirty && !(await client.sync('save'))) throw new Error('Prima sincronizza le modifiche locali e riprova.');
      await client.adminLogin(code);
      await client.adminCorrect(matchId, who, patch, reason);
      $('admin-code').value = $('admin-home').value = $('admin-away').value = $('admin-scorers').value = $('admin-reason').value = '';
      await client.sync('reload');
      renderLiveActions();
      text('admin-status', 'Correzione registrata e tracciata sul server.');
      notify('Correzione amministrativa salvata.');
    } catch (error) {
      text('admin-status', error.message);
      notify(error.message);
    } finally { $('admin-correct-submit').disabled = false; }
  };

  function renderAll(restore = false) {
    const active = restore && document.activeElement;
    const id = active?.id;
    const selection = active && active.selectionStart != null ? [active.selectionStart, active.selectionEnd] : null;
    renderDay();
    renderCup();
    renderHome();
    renderHistory();
    renderLiveActions();
    if (id && $(id) && !$(id).disabled && !modal.open) {
      $(id).focus({ preventScroll: true });
      if (selection) $(id).setSelectionRange(...selection);
    }
  }

  $('open-sync-btn').onclick = () => {
    $('sb-url').value = client.cfg.url;
    $('sb-key').value = client.cfg.key;
    $('sb-room').value = client.cfg.room;
    $('sb-autosave').checked = client.cfg.autosave;
    $('settings').querySelector('details').open = false;
    text('modal-message', '');
    modal.showModal();
  };
  $('close-sync-btn').onclick = () => modal.close();
  $('settings').onsubmit = event => {
    event.preventDefault();
    try {
      const changed = client.configure({
        url: $('sb-url').value, key: $('sb-key').value, room: $('sb-room').value,
        autosave: $('sb-autosave').checked
      });
      if (changed) lock('Connessione cambiata. Accedi alla nuova stanza.');
      else {
        client.status();
        notify('Impostazioni salvate.');
      }
    } catch (error) { notify(error.message); }
  };
  $('logout').onclick = () => {
    if (client.dirty && !confirm('Ci sono modifiche non inviate. Uscire comunque?')) return;
    lock();
  };
  $('export').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Derby-di-Casa-G' + state.md + '-' + new Date().toISOString().slice(0, 10) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  };
  all('.save').forEach(button => {
    button.onclick = async () => {
      if (client.blocked) {
        $('open-sync-btn').click();
        return;
      }
      if (await client.sync('save')) notify('Dati salvati.');
    };
  });
  $('sb-pull-btn').onclick = async () => {
    if (client.dirty && !confirm('Scartare la bozza locale e ricaricare i dati dal cloud?')) return;
    if (await client.sync('reload')) notify('Dati ricaricati.');
  };

  function refresh() {
    if (document.visibilityState !== 'visible' || !client.active) return;
    applyLocks();
    if (!$('tab-home').hidden) renderHome();
    client.sync();
  }
  setInterval(refresh, 8000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('offline', () => {
    if (client.active) status('error', 'Sei offline. Le modifiche restano sul dispositivo.');
  });
  if (client.token) enter();
  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !client.demoTime) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {
      console.warn('Installazione offline non disponibile.');
    });
  }
})();
