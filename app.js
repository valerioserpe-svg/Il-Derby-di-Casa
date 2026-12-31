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
  let footballProviderBlocked = false;
  let footballFixtures = [], footballRefreshPromise = null, footballAutoRefreshTimer = null, footballRetryTimer = null;
  const footballRoundIndexPendingKey = 'derby-football-round-index-pending';
  const getFootballRoundIndexRetryAt = () => {
    try {
      const value = Number(localStorage.getItem(footballRoundIndexPendingKey));
      return Number.isFinite(value) ? value : 0;
    } catch { return 0; }
  };
  const isFootballRoundIndexPending = () => {
    try { return localStorage.getItem(footballRoundIndexPendingKey) !== null; } catch { return false; }
  };
  const setFootballRoundIndexPending = (value, retryAfterSeconds = 0) => {
    try {
      if (value) localStorage.setItem(footballRoundIndexPendingKey, String(Date.now() + Math.max(0, retryAfterSeconds) * 1000));
      else localStorage.removeItem(footballRoundIndexPendingKey);
    } catch { /* storage unavailable: current-session retry remains active */ }
  };
  function scheduleFootballRoundIndexResume(retryAfterSeconds = 75) {
    setFootballRoundIndexPending(true, retryAfterSeconds);
    if (footballRetryTimer) clearTimeout(footballRetryTimer);
    footballRetryTimer = setTimeout(() => {
      footballRetryTimer = null;
      if (client.active && document.visibilityState === 'visible') refreshFootballResults({ silent: true });
    }, Math.min(2147483000, Math.max(1000, retryAfterSeconds * 1000)));
  }
  let closeCompetitionArmed = false, closeCompetitionTimer = null;
  const modal = $('sync-modal');

  // Nei frammenti HTML entrano solo costanti. Dati del server e campi liberi
  // sono assegnati tramite textContent e value.
  function node(tag, value, className = '') {
    const el = document.createElement(tag);
    el.textContent = value;
    el.className = className;
    return el;
  }

  let onboardingStep = 0;
  let onboardingOpensCelebration = false;
  let onboardingReturnFocus = null;
  const onboardingSlides = [
    { kicker: 'BENVENUTO NEL DERBY', title: 'La sfida è\ndi casa.', copy: 'Il Derby di Casa è il gioco dei pronostici tra amici: segui le partite, metti alla prova il tuo intuito e conquista la vetta.', art: '⚽', caption: 'UNA SFIDA, TANTE GIORNATE' },
    { kicker: 'COME SI GIOCA', title: 'La tua schedina,\npartita dopo partita.', copy: 'Apri la Schedina, scegli il risultato che prevedi per ogni incontro e completa i pronostici della giornata. Puoi controllarli prima del fischio d’inizio.', art: '📝', caption: 'SCEGLI I TUOI PRONOSTICI' },
    { kicker: 'PUNTI E CLASSIFICA', title: 'Ogni pronostico\npuò fare la differenza.', copy: 'I pronostici corretti valgono punti secondo il regolamento. La Classifica mostra i risultati e racconta come cambia la sfida.', art: '🏆', caption: 'SCALA LA CLASSIFICA' },
    { kicker: 'ESPLORA IL DERBY', title: 'Tutto il Derby\nin un solo posto.', copy: 'Consulta giornate e risultati, scopri l’Albo d’Oro e i Tornei, segui la Serie A e torna alla Schedina quando vuoi.', art: '🏟️', caption: 'LA GUIDA RESTA SEMPRE DISPONIBILE' }
  ];

  let pendingPredictionChange = null;
  let championWelcomeReturnFocus = null;

  function requestPredictionChange({ owner, field, current, next, apply }) {
    text('prediction-confirm-owner', 'Stai per modificare il pronostico di ' + owner + (field ? ' · ' + field : '') + '.');
    text('prediction-confirm-current', current || 'Nessuna scelta');
    text('prediction-confirm-next', next || 'Nessuna scelta');
    pendingPredictionChange = { apply, focusTarget: document.activeElement };
    const box = $('prediction-confirm');
    box.classList.remove('hidden');
    box.classList.add('flex');
    $('prediction-confirm-cancel').focus();
  }

  function resolvePredictionChange(accept) {
    const pending = pendingPredictionChange;
    pendingPredictionChange = null;
    const box = $('prediction-confirm');
    box.classList.add('hidden');
    box.classList.remove('flex');
    if (accept && pending?.apply) {
      pending.apply();
      pending.focusTarget?.focus({ preventScroll: true });
    } else {
      pending?.focusTarget?.focus({ preventScroll: true });
    }
  }

  $('prediction-confirm-cancel').onclick = () => resolvePredictionChange(false);
  $('prediction-confirm-accept').onclick = () => resolvePredictionChange(true);
  $('prediction-confirm').addEventListener('click', event => {
    if (event.target === $('prediction-confirm')) resolvePredictionChange(false);
  });
  document.addEventListener('keydown', event => {
    if (!pendingPredictionChange) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      resolvePredictionChange(false);
      return;
    }
    if (event.key === 'Tab') {
      const box = $('prediction-confirm');
      const cancel = $('prediction-confirm-cancel');
      const accept = $('prediction-confirm-accept');
      if (!box.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? accept : cancel).focus();
      } else if (event.shiftKey && document.activeElement === cancel) {
        event.preventDefault();
        accept.focus();
      } else if (!event.shiftKey && document.activeElement === accept) {
        event.preventDefault();
        cancel.focus();
      }
    }
  });

  function notify(message) {
    if (modal.open) {
      text('modal-message', message);
      return;
    }
    text('toast-text', message);
    const toast = $('toast');
    toast.classList.remove('opacity-0');
    toast.classList.add('opacity-100');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('opacity-100');
      toast.classList.add('opacity-0');
    }, 3000);
  }

  function status(mode, message) {
    const button = $('open-sync-btn');
    button.dataset.mode = mode;
    const dot = $('sync-dot');
    // Inline color avoids relying on Tailwind's runtime scanner to discover
    // class names assembled dynamically in this external JavaScript file.
    const colors = {
      ok: '#34d399',
      busy: '#fcd34d',
      pending: '#fcd34d',
      error: '#fb7185',
      demo: '#cbd5e1'
    };
    dot.style.backgroundColor = colors[mode] || colors.demo;
    dot.dataset.mode = mode;
    const label = {
      busy: 'Sincronizzo',
      ok: 'Cloud',
      pending: 'Bozza',
      error: 'Attenzione',
      demo: 'Demo'
    }[mode] || 'Cloud';
    text('sync-badge-text', label);
    button.setAttribute('aria-label', label + ' · ' + message + ' · Impostazioni di sincronizzazione');
    button.title = message;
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
        showChampionWelcomeIfNeeded();
        notify('Dati aggiornati dall’altro dispositivo.');
      }
    },
    expire() { lock('La sessione è scaduta. Inserisci di nuovo il codice per continuare.'); },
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
    if (footballAutoRefreshTimer) clearInterval(footballAutoRefreshTimer);
    if (footballRetryTimer) clearTimeout(footballRetryTimer);
    footballAutoRefreshTimer = null;
    footballRetryTimer = null;
    footballFixtures = [];
    footballRefreshPromise = null;
    client.stop();
    state = null;
    modal.close();
    $('app-shell').hidden = true;
    $('app-shell').classList.add('hidden');
    $('onboarding')?.classList.add('hidden');
    $('champion-welcome')?.classList.add('hidden');
    $('login-screen').hidden = false;
    $('login-screen').classList.remove('hidden');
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
      $('login-screen').classList.add('hidden');
      $('app-shell').hidden = false;
      $('app-shell').classList.remove('hidden');
      openOnboarding({ after: true });
      if (client.dirty) notify('Ho recuperato le modifiche salvate su questo dispositivo.');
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
    all('.tab-panel').forEach(section => { section.classList.toggle('hidden', section.id !== 'tab-' + tab); });
    all('[data-tab]').forEach(button => {
      const selected = button.dataset.tab === tab;
      if (selected) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
      button.classList.toggle('bg-clarissa-50', selected);
      button.classList.toggle('text-clarissa-700', selected);
      button.classList.toggle('font-semibold', selected);
      button.classList.toggle('text-slate-500', !selected);
      button.classList.toggle('font-medium', !selected);
      button.classList.toggle('hover:bg-slate-50', !selected);
      // Inline presentation guarantees feedback even if utility CSS is stale
      // or a higher-specificity legacy selector targets this navigation.
      button.style.setProperty('background', selected ? '#eaf2f7' : 'transparent', 'important');
      button.style.setProperty('color', selected ? '#1d5e7d' : '#738395', 'important');
      button.style.setProperty('box-shadow', selected ? 'inset 0 0 0 1px #dce9f0' : 'none', 'important');
      button.style.setProperty('font-weight', selected ? '650' : '400', 'important');
    });
    if (tab === 'home') renderHome();
    if (tab === 'schedina') { applyLocks(); startFootballAutoRefresh(); }
    if (tab === 'seriea') { renderSerieA(); startFootballAutoRefresh(); }
    if (tab === 'coppe') showCupView('hub');
    if (tab === 'badge') renderBadgeBoard();
    // Re-apply the selected treatment after tab-specific rendering, which may
    // update nested views and legacy utility classes.
    const activeNav = document.querySelector('.derby-nav button[data-tab="' + tab + '"]');
    if (activeNav) {
      activeNav.setAttribute('aria-current', 'page');
      activeNav.style.setProperty('background-color', '#eaf2f7', 'important');
      activeNav.style.setProperty('color', '#1d5e7d', 'important');
      activeNav.style.setProperty('box-shadow', 'inset 0 0 0 1px #dce9f0', 'important');
      activeNav.style.setProperty('font-weight', '650', 'important');
      const icon = activeNav.querySelector('.nav-icon');
      if (icon) {
        icon.style.setProperty('color', '#1d5e7d', 'important');
        icon.style.setProperty('opacity', '1', 'important');
        icon.style.setProperty('stroke-width', '2.25', 'important');
      }
    }
    window.scrollTo(0, 0);
  }
  window.switchTab = switchTab;

  // Navigazione robusta via delega: i tocchi su SVG, path e label risalgono al pulsante.
  const primaryNavigation = document.querySelector('.derby-nav');
  if (primaryNavigation) {
    primaryNavigation.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest('button[data-tab]') : null;
      if (!button || !primaryNavigation.contains(button)) return;
      event.preventDefault();
      switchTab(button.dataset.tab);
    });
  }
  all('[data-go]').forEach(button => {
    button.addEventListener('click', () => switchTab(button.dataset.go));
  });

  function renderHome() {
    const { md, md16: matches, baseStandings: b, albo } = state;
    const t = R.totals(matches, state.volante, state.md);
    // baseStandings contiene tutte le giornate già chiuse (G16 inclusa).
    // Si sommano soltanto i punti della giornata ancora aperta, una sola volta.
    const v = Number(b.valerioPts || 0) + (t.all ? 0 : t.v);
    const c = Number(b.clarissaPts || 0) + (t.all ? 0 : t.c);
    const playedDays = Number(b.playedDays || 0);
    const winsV = Number(b.valerioWins || 0);
    const winsC = Number(b.clarissaWins || 0);
    const share = v + c ? Math.round(1000 * v / (v + c)) / 10 : 50;
    text('home-played-badge', playedDays + (playedDays === 1 ? ' giornata' : ' giornate'));
    for (const [key, total, wins, pct] of [['v', v, winsV, share], ['c', c, winsC, 100 - share]]) {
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
    text('home-next-desc', !matches.length ? 'Aggiungi le partite per preparare la nuova giornata.' :
      t.all ? 'Verifica i marcatori prima di chiudere il turno.' : t.done || started ?
      t.done + ' risultati su ' + matches.length + (next ? ' · Prossima il ' + date.format(time) + ' alle ' + hour.format(time) : '') :
      next ? next.home + ' – ' + next.away : 'Orari da definire');
    text('home-next-btn', matches.length ? 'Apri schedina' : 'Inserisci partite');

    const fixtures = $('fixtures');
    fixtures.replaceChildren();
    text('fixtures-title', t.all ? 'Risultati' : 'Partite della ' + md + 'ª giornata');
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

    const activeDay = $('historic-albo-active-day');
    const hasActiveDay = Number(state.md) >= 16 && Array.isArray(state.md16) && state.md16.length > 0;
    activeDay.classList.toggle('hidden', !hasActiveDay);
    activeDay.classList.toggle('flex', hasActiveDay);
    if (hasActiveDay) {
      const title = activeDay.querySelector('.min-w-0 > div:first-child');
      const subtitle = activeDay.querySelector('.min-w-0 > div:nth-child(2)');
      if (title) title.textContent = 'G' + state.md + ' · Giornata attiva';
      if (subtitle) subtitle.textContent = 'Consultazione in sola lettura · dati aggiornati dalla giornata attiva';
      $('historic-albo-active-day-open').setAttribute('aria-label', 'Apri la schedina della ' + state.md + 'ª giornata');
    }

    const liveDays = $('historic-albo-live-days');
    liveDays.replaceChildren();
    state.albo.forEach((item, index) => {
      const dayNumber = Number((String(item.day || '').match(/\d+/) || [])[0]);
      if (!Number.isFinite(dayNumber) || dayNumber < 16) return;
      const row = node('div', '', 'py-3 flex items-center justify-between gap-3');
      const info = node('div', '', 'min-w-0');
      info.append(
        node('b', item.day + ' · ' + (item.prize || '—'), 'block text-xs font-extrabold text-slate-900'),
        node('small', 'Valerio ' + (item.valerioPoints ?? '—') + ' pt · Clarissa ' + (item.clarissaPoints ?? '—') + ' pt')
      );
      const actions = node('div', '', 'flex items-center gap-2 shrink-0');
      const winner = node('span', item.winner || '—', 'text-[10px] font-bold rounded-full px-2.5 py-1 border');
      const button = node('button', 'Dettagli', 'rounded-lg border border-sky-200 bg-white px-3 py-2 text-[11px] font-semibold text-sky-800');
      button.type = 'button';
      button.disabled = !Array.isArray(item.matches) || !item.matches.length;
      button.setAttribute('aria-label', 'Apri i dettagli della ' + item.day);
      button.onclick = () => showArchivedDay(index);
      actions.append(winner, button);
      row.append(info, actions);
      liveDays.append(row);
    });
  }

  function appendReadOnlyMatch(table, match, index, archived = false) {
    const card = node('article', '', 'rounded-xl border border-slate-200 bg-white p-3 space-y-2');
    const heading = node('div', '', 'flex items-center justify-between gap-2 text-xs font-bold text-slate-800');
    heading.append(node('span', (index + 1) + '. ' + match.home + ' – ' + match.away));
    heading.append(node('span', match.rh !== '' && match.rh != null && match.ra !== '' && match.ra != null ?
      match.rh + ' – ' + match.ra : 'Da giocare', 'rounded-md bg-slate-900 px-2 py-1 text-white'));
    const details = node('div', '', 'grid grid-cols-2 gap-2 text-[11px]');
    for (const [label, key] of [['Valerio', 'v'], ['Clarissa', 'c']]) {
      const cell = node('div', '', 'rounded-lg p-2 ' + (key === 'v' ? 'bg-valerio-50 text-valerio-700' : 'bg-clarissa-50 text-clarissa-700'));
      cell.append(node('div', label + ': ' + (match[key + 'h'] ?? '—') + ' – ' + (match[key + 'a'] ?? '—'), 'font-semibold'));
      let points = 'Punti in attesa';
      if (archived) points = (match[key + 'Points'] ?? '—') + ' pt';
      else {
        const result = R.legacyCalcMatch(match[key + 'h'], match[key + 'a'], match[key + 'Scorers'], match.rh, match.ra, match.rScorers);
        if (result.ready) points = result.total + ' pt' + (result.bonus ? ' (+' + result.bonus + ' bonus)' : '');
      }
      cell.append(node('div', points, 'font-bold mt-1'));
      if (match[key + 'Scorers']) cell.append(node('div', 'Marcatori: ' + match[key + 'Scorers'], 'mt-1 text-slate-500'));
      details.append(cell);
    }
    card.append(heading, details);
    if (match.rScorers || match.rOwnGoals) {
      card.append(node('p', 'Marcatori reali: ' + (match.rScorers || '—') +
        (match.rOwnGoals ? ' · Autogol: ' + match.rOwnGoals : ''), 'text-[10px] text-slate-500'));
    }
    table.append(card);
  }

  function showArchivedDay(index) {
    const item = state.albo[index];
    if (!item || !Array.isArray(item.matches)) return;
    text('albo-detail-title', item.day + ' · ' + (item.winner || 'Giornata archiviata'));
    text('albo-detail-sub', 'Valerio ' + (item.valerioPoints ?? '—') + ' pt · Clarissa ' +
      (item.clarissaPoints ?? '—') + ' pt · Posta: ' + (item.prize || '—'));
    const table = $('albo-detail-table');
    table.replaceChildren();
    item.matches.forEach((match, i) => appendReadOnlyMatch(table, match, i, true));
    $('albo-detail').classList.remove('hidden');
    $('albo-detail').scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  function showActiveDayReadOnly() {
    if (Number(state.md) < 16 || !Array.isArray(state.md16) || !state.md16.length) return;
    text('albo-detail-title', 'G' + state.md + ' · Giornata attiva');
    text('albo-detail-sub', 'Consultazione in sola lettura · Posta: ' + (state.md16Prize || '—'));
    const table = $('albo-detail-table');
    table.replaceChildren();
    let v = 0, c = 0;
    state.md16.forEach((match, i) => {
      appendReadOnlyMatch(table, match, i, false);
      v += R.legacyCalcMatch(match.vh, match.va, match.vScorers, match.rh, match.ra, match.rScorers).total;
      c += R.legacyCalcMatch(match.ch, match.ca, match.cScorers, match.rh, match.ra, match.rScorers).total;
    });
    table.append(node('div', 'Totale parziale · Valerio ' + v + ' pt · Clarissa ' + c + ' pt',
      'rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs font-bold text-slate-800'));
    $('albo-detail').classList.remove('hidden');
    $('albo-detail').scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  function renderDay() {
    const matches = state.md16;
    text('md-title', 'Schedina · ' + state.md + 'ª');
    $('md16-prize').value = state.md16Prize;
    $('undo-close-btn').hidden = !state.undo;
    $('close-md-btn').hidden = !matches.length;
    $('new-md-form').hidden = !!matches.length;
    $('football-refresh-btn').hidden = !matches.length;
    if ($('new-md-text').dataset.day !== String(state.md)) {
      $('new-md-text').dataset.day = state.md;
      $('new-md-text').value = '';
      text('new-md-error', '');
    }
    const list = $('matches-list');
    // Preserve open controls only for the same match identity and round.
    const openDisclosures = new Set([...list.querySelectorAll('details[data-disclosure][open]')]
      .map(details => details.dataset.disclosure));
    const restoreDisclosure = (details, match, section) => {
      details.dataset.disclosure = JSON.stringify([state.md, match.id, match.home, match.away, section]);
      details.open = openDisclosures.has(details.dataset.disclosure);
    };
    list.replaceChildren();
    const teamLogoIds = {
      atalanta: 499, bologna: 500, cagliari: 490, como: 895, cremonese: 520,
      fiorentina: 502, frosinone: 512, genoa: 495, inter: 505, juventus: 496, lazio: 487,
      lecce: 867, milan: 489, monza: 1579, napoli: 492, parma: 523, roma: 497,
      sassuolo: 488, torino: 503, udinese: 494, venezia: 517, verona: 504
    };
    // Presentation only: canonical names for crests, unrelated to match/result lookup.
    const crestAliases = {
      acmilan: 'milan', asroma: 'roma', intermilan: 'inter', internazionale: 'inter',
      como1907: 'como', veneziafc: 'venezia', acmonza: 'monza', frosinonecalcio: 'frosinone',
      parmacalcio1913: 'parma', torinofc: 'torino', cagliaricalcio: 'cagliari',
      acffiorentina: 'fiorentina', genoacfc: 'genoa', juventusfc: 'juventus', sslazio: 'lazio',
      uslecce: 'lecce', sscnapoli: 'napoli', udinesecalcio: 'udinese',
      atalantabc: 'atalanta', bolognafc1909: 'bologna', sassuolocalcio: 'sassuolo'
    };
    const createTeamCrest = teamName => {
      const normalized = String(teamName || '').trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const crest = node('span', '', 'match-team-crest');
      const initials = normalized.split(/\s+/).filter(Boolean).slice(0, 2)
        .map(part => part[0]).join('').toUpperCase() || 'FC';
      const fallback = node('span', initials, 'match-team-initials');
      const slug = normalized.replace(/[^a-z0-9]/g, '');
      const canonical = Object.hasOwn(crestAliases, slug) ? crestAliases[slug] : slug;
      const teamId = Object.hasOwn(teamLogoIds, canonical) ? teamLogoIds[canonical] : null;
      if (!teamId) {
        crest.append(fallback);
        return crest;
      }
      const image = document.createElement('img');
      image.src = 'https://media.api-sports.io/football/teams/' + teamId + '.png';
      image.alt = 'Stemma ' + teamName;
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.hidden = true;
        fallback.hidden = false;
      }, { once: true });
      fallback.hidden = true;
      crest.append(image, fallback);
      return crest;
    };

    for (const m of matches) {
      const card = node('article', '', 'panel match match-card');
      card.id = 'm-' + m.id;
      const title = m.home + ' – ' + m.away;

      const head = node('div', '', 'match-head match-card-head');
      const info = node('div', '', 'match-info');
      const meta = node('div', '', 'match-meta');
      meta.append(node('span', 'SERIE A', 'match-competition'));
      const kickoff = document.createElement('input');
      kickoff.className = 'kick';
      kickoff.dataset.field = 'time';
      kickoff.title = 'Ora italiana · gg/mm hh:mm';
      kickoff.placeholder = 'Data e orario';
      const statusBadge = node('span', '', 'badge match-status');
      const kickoffRow = node('div', '', 'match-kickoff-row');
      kickoffRow.append(node('span', 'CALCIO D’INIZIO', 'match-kickoff-caption'), kickoff);
      meta.append(statusBadge, kickoffRow);
      const heading = node('h3', '', 'match-title');
      const teams = node('span', '', 'match-teams');
      const homeTeam = node('span', '', 'match-team');
      homeTeam.append(createTeamCrest(m.home), node('span', m.home, 'match-team-name'));
      const awayTeam = node('span', '', 'match-team');
      awayTeam.append(createTeamCrest(m.away), node('span', m.away, 'match-team-name'));
      teams.append(homeTeam, node('span', 'VS', 'match-vs'), awayTeam);
      heading.append(teams);
      info.append(meta, heading);
      head.append(info);

      const buildGoalStepper = (fields, owner, sideNames) => {
        const stepper = node('div', '', 'goal-stepper');
        for (const [index, field] of fields.entries()) {
          const side = node('div', '', 'goal-stepper-side');
          side.append(node('span', (index === 0 ? 'Casa · ' : 'Trasferta · ') + sideNames[index], 'goal-side-label'));
          const controls = node('div', '', 'goal-stepper-controls');
          const label = owner + ' · ' + (index === 0 ? sideNames[0] : sideNames[1]) + ' · ' + title;
          const down = node('button', '−', 'goal-step goal-step-down');
          down.type = 'button';
          down.dataset.goalStepFor = field;
          down.dataset.goalStep = '-1';
          down.setAttribute('aria-label', 'Diminuisci ' + label);
          const input = document.createElement('input');
          input.className = 'goal';
          input.dataset.field = field;
          input.type = 'text';
          input.inputMode = 'numeric';
          input.pattern = '[0-9]*';
          input.placeholder = '–';
          input.autocomplete = 'off';
          input.setAttribute('aria-label', label);
          const up = node('button', '+', 'goal-step goal-step-up');
          up.type = 'button';
          up.dataset.goalStepFor = field;
          up.dataset.goalStep = '1';
          up.setAttribute('aria-label', 'Aumenta ' + label);
          controls.append(down, input, up);
          side.append(controls);
          stepper.append(side);
        }
        return stepper;
      };

      const predictions = node('div', '', 'predictions match-players');
      for (const who of ['v','c']) {
        const player = node('section', '', 'player-row ' + who);
        const scoreDetails = document.createElement('details');
        scoreDetails.className = 'match-details match-score-details';
        restoreDisclosure(scoreDetails, m, who + '-score');
        const playerHead = node('summary', '', 'match-player-head match-details-summary match-score-summary');
        const playerIdentity = node('span', '', 'match-player-identity');
        playerIdentity.append(
          node('strong', names[who], 'match-player-name'),
          node('span', '0 pt', 'pts'),
          node('span', 'Pronostico', 'match-score-caption')
        );
        const scoreValue = node('span', '', 'match-score-value');
        scoreValue.dataset.scoreFor = who;
        playerHead.append(playerIdentity, scoreValue);
        const scoreBody = node('div', '', 'match-details-body match-score-body');
        scoreBody.append(buildGoalStepper([who + 'h', who + 'a'], names[who], [m.home, m.away]));
        scoreDetails.append(playerHead, scoreBody);

        const scorerDetails = document.createElement('details');
        scorerDetails.className = 'match-details match-player-details';
        restoreDisclosure(scorerDetails, m, who + '-scorers');
        const scorerSummary = node('summary', 'Marcatori', 'match-details-summary');
        const scorerWrap = node('div', '', 'match-details-body');
        const scorerLabel = node('label', 'Marcatori ' + names[who], 'match-field-label');
        const scorers = document.createElement('textarea');
        scorers.rows = 1;
        scorers.dataset.field = who + 'Scorers';
        scorers.className = 'scorers';
        scorers.placeholder = 'Nomi separati da virgola';
        scorerLabel.append(scorers);
        scorerWrap.append(scorerLabel);
        scorerDetails.append(scorerSummary, scorerWrap);
        player.append(scoreDetails, scorerDetails);
        predictions.append(player);
      }

      const resultRow = node('section', '', 'match-result-row');
      const resultDetails = document.createElement('details');
      resultDetails.className = 'match-details match-score-details match-real-details';
      restoreDisclosure(resultDetails, m, 'real-score');
      const resultSummary = node('summary', '', 'match-details-summary match-score-summary');
      const resultTitle = node('span', '', 'match-result-label');
      resultTitle.append(node('strong', 'Risultato reale'), node('span', 'Referto ufficiale', 'match-result-caption'));
      const realScore = node('span', '', 'match-score-value');
      realScore.dataset.scoreFor = 'r';
      resultSummary.append(resultTitle, realScore);
      const resultBody = node('div', '', 'match-details-body match-score-body');
      resultBody.append(buildGoalStepper(['rh','ra'], 'Risultato reale', [m.home, m.away]));
      resultDetails.append(resultSummary, resultBody);
      resultRow.append(resultDetails);

      const referee = document.createElement('details');
      referee.className = 'match-details match-referee';
      restoreDisclosure(referee, m, 'referee');
      const refereeSummary = node('summary', 'Referto · Marcatori reali e autogol', 'match-details-summary');
      const refereeBody = node('div', '', 'match-details-body match-referee-fields');
      const regularLabel = node('label', 'Marcatori reali · gol regolari', 'match-field-label');
      const regularInput = document.createElement('input');
      regularInput.dataset.field = 'rScorers';
      regularInput.className = 'scorers';
      regularInput.type = 'text';
      regularInput.placeholder = 'Nomi separati da virgola';
      regularLabel.append(regularInput);
      const ownLabel = node('label', 'Autogol', 'match-field-label');
      const ownInput = document.createElement('input');
      ownInput.dataset.field = 'rOwnGoals';
      ownInput.className = 'scorers';
      ownInput.type = 'text';
      ownInput.placeholder = 'Nomi separati da virgola';
      ownLabel.append(ownInput);
      refereeBody.append(regularLabel, ownLabel);
      referee.append(refereeSummary, refereeBody);

      card.append(head, predictions, resultRow, referee, node('p', '', 'error match-error'));
      for (const input of card.querySelectorAll('[data-field]')) {
        const key = input.dataset.field;
        input.id = card.id + '-' + key;
        input.dataset.id = m.id;
        input.value = m[key] ?? '';
        if (!input.getAttribute('aria-label')) {
          const description = key === 'time' ? 'Orario' :
            key === 'rScorers' ? 'Risultato reale · marcatori dei gol regolari' :
            key === 'rOwnGoals' ? 'Risultato reale · autogol' :
            names[key[0]] + ' · ' + (key.endsWith('Scorers') ? 'Marcatori' : 'Gol ' + (key[1] === 'h' ? m.home : m.away));
          input.setAttribute('aria-label', description + ' · ' + title);
        }
      }
      list.append(card);
    }
    updateDay();
    applyLocks();
  }


  function footballDateFromKickoff(value) {
    const match = /^(\d{1,2})\/(\d{1,2})/.exec(String(value || ''));
    if (!match) return null;
    const day = Number(match[1]), month = Number(match[2]);
    const currentYear = new Date().getFullYear();
    const firstHalf = new Date().getMonth() < 6;
    const year = month >= 7 ? (firstHalf ? currentYear - 1 : currentYear) : (firstHalf ? currentYear : currentYear + 1);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
    return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }

  function footballTeamKey(value) {
    const clean = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
    const aliases = {
      internazionale: 'inter', intermilan: 'inter',
      acmilan: 'milan',
      hellasverona: 'verona',
      juventusfc: 'juventus',
      sslazio: 'lazio',
      asroma: 'roma',
      sscnapoli: 'napoli',
      uslecce: 'lecce',
      udinesecalcio: 'udinese',
      atalantabc: 'atalanta',
      bolognafc1909: 'bologna',
      parmacalcio1913: 'parma',
      torinofc: 'torino',
      genoacfc: 'genoa',
      acffiorentina: 'fiorentina',
      cagliaricalcio: 'cagliari',
      como1907: 'como',
      sassuolocalcio: 'sassuolo',
      pisc: 'pisa',
      uscremonese: 'cremonese'
    };
    return aliases[clean] || clean;
  }

  function setFootballStatus(message) {
    for (const id of ['football-refresh-status', 'seriea-refresh-status']) {
      const target = $(id);
      if (target) target.textContent = message;
    }
  }

  function footballKickoffForSchedina(value) {
    if (!value) return '';
    const parsed = new Date(value);
    if (!Number.isFinite(parsed.getTime())) return '';
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(parsed).map(part => [part.type, part.value]));
    return parts.day + '/' + parts.month + ' ' + parts.hour + ':' + parts.minute;
  }

  function buildSchedinaFromFixtures(fixtures) {
    if (state.md16.length || !fixtures.length) return false;
    const matches = fixtures.map(fixture => ({
      id: Number(fixture.id),
      time: footballKickoffForSchedina(fixture.date),
      home: fixture.home?.name || '',
      away: fixture.away?.name || '',
      vh: '', va: '', vScorers: '',
      ch: '', ca: '', cScorers: '',
      rh: Number.isInteger(fixture.goals?.home) ? String(fixture.goals.home) : '',
      ra: Number.isInteger(fixture.goals?.away) ? String(fixture.goals.away) : '',
      rScorers: '', rOwnGoals: ''
    })).filter(match => Number.isSafeInteger(match.id) && match.id > 0 && match.home && match.away && match.time);
    if (!matches.length) return false;
    state.md16 = matches;
    renderDay();
    return true;
  }

  async function refreshFootballResults(options = {}) {
    const button = $('football-refresh-btn');
    const serieaButton = $('seriea-refresh-btn');
    const silent = options?.silent === true;
    if (options?.silent === true && footballProviderBlocked) return;
    if (options?.silent !== true) footballProviderBlocked = false;
    if (footballRefreshPromise) return footballRefreshPromise;
    if (client.busy) {
      setFootballStatus('Sincronizzazione dei dati in corso. Riprovo automaticamente tra pochi secondi.');
      if (!footballRetryTimer && client.active) {
        footballRetryTimer = setTimeout(() => {
          footballRetryTimer = null;
          if (document.visibilityState === 'visible' && client.active) refreshFootballResults({ silent: true });
        }, 1800);
      }
      return;
    }
    const round = 'Regular Season - ' + Number(state.md);
    if (!Number.isInteger(Number(state.md)) || Number(state.md) < 1 || Number(state.md) > 38) {
      setFootballStatus('Numero della giornata non valido.');
      return;
    }
    if (button) button.disabled = true;
    if (serieaButton) serieaButton.disabled = true;
    if (!silent) setFootballStatus('Consultazione risultati Serie A…');

    const request = (async () => {
      try {
        const response = await client.footballFixtures(null, null, round);
        setFootballRoundIndexPending(false);
        const fixtures = response.data.results;
        footballFixtures = fixtures;
        const seeded = buildSchedinaFromFixtures(fixtures);
        renderSerieA();

        const finished = new Set(['FT', 'AET', 'PEN']);
        const byMatch = new Map();
        for (const fixture of fixtures) {
          const date = String(fixture.date || '').slice(0, 10);
          if (!finished.has(fixture.status?.short) || !date ||
              !Number.isInteger(fixture.goals?.home) || !Number.isInteger(fixture.goals?.away)) continue;
          const key = date + '|' + footballTeamKey(fixture.home?.name) + '|' + footballTeamKey(fixture.away?.name);
          byMatch.set(key, fixture);
        }
        let matched = 0, updated = 0, preserved = 0;
        for (const match of state.md16) {
          const date = footballDateFromKickoff(match.time);
          if (!date) continue;
          const key = date + '|' + footballTeamKey(match.home) + '|' + footballTeamKey(match.away);
          const fixture = byMatch.get(key);
          if (!fixture) continue;
          matched++;
          // I risultati già presenti possono essere stati inseriti o corretti manualmente.
          // L'importazione automatica riempie solo campi completamente vuoti.
          if (String(match.rh ?? '') !== '' || String(match.ra ?? '') !== '') {
            preserved++;
            continue;
          }
          match.rh = String(fixture.goals.home);
          match.ra = String(fixture.goals.away);
          updated++;
        }
        if (updated) renderDay();
        if (seeded || updated) {
          client.edit();
          if (!await client.sync('save')) {
            throw new Error('Calendario acquisito, ma il salvataggio online non è ancora confermato.');
          }
        }
        const cacheNote = response.cache?.stale ? ' · cache condivisa non aggiornata' : '';
        const message = seeded
          ? fixtures.length + (fixtures.length === 1 ? ' partita caricata nella Schedina' : ' partite caricate nella Schedina') + ' e calendario salvato online' +
            (updated ? ' · ' + updated + ' risultati ufficiali acquisiti' : '') +
            (preserved ? ' · ' + preserved + ' risultati già presenti preservati' : '') + cacheNote + '.'
          : updated
          ? updated + (updated === 1 ? ' risultato aggiornato e salvato online' : ' risultati aggiornati e salvati online') +
            (preserved ? ' · ' + preserved + (preserved === 1 ? ' risultato già presente preservato' : ' risultati già presenti preservati') : '') + cacheNote + '.'
          : matched
            ? 'Risultati già presenti: ' + preserved + (preserved === 1 ? ' dato preservato senza sovrascrittura' : ' dati preservati senza sovrascrittura') + cacheNote + '.'
            : fixtures.length
              ? fixtures.length + (fixtures.length === 1 ? ' partita trovata per la giornata ' : ' partite trovate per la giornata ') + state.md + '.'
              : 'Il provider non ha restituito partite per la giornata ' + state.md + '. Verifica stagione e turno configurati.';
        setFootballStatus(message + ' · Tabellone Serie A aggiornato.');
      } catch (error) {
        const diagnostic = error.diagnosticCode || '';
        let message = error.message || 'Aggiornamento risultati non riuscito.';
        if (diagnostic === 'provider_unauthorized') {
          message += ' Verificare la configurazione server della chiave Big Balls.';
        } else if (diagnostic === 'provider_rate_limited') {
          message += ' Limite richieste del provider raggiunto; riprovare più tardi.';
        } else if (error.status === 429 && !diagnostic && Number(error.retryAfter) > 0) {
          message += ' Il servizio sta rispettando il limite interno: riprendo automaticamente tra ' +
            Math.ceil(Number(error.retryAfter)) + ' secondi.';
          scheduleFootballRoundIndexResume(Number(error.retryAfter));
        } else if (diagnostic === 'round_index_building' || diagnostic === 'round_index_worker_busy') {
          const progress = error.roundIndexProgress;
          const progressText = progress && Number.isFinite(progress.completed) && Number.isFinite(progress.total)
            ? ' (' + progress.completed + '/' + progress.total + ' partite classificate).' : '';
          const retryAfter = Math.max(5, Number(error.retryAfter) || 75);
          message += progressText + ' L’indicizzazione continua sul server; controllo automaticamente tra ' +
            Math.ceil(retryAfter) + ' secondi.';
          scheduleFootballRoundIndexResume(retryAfter);
        } else if (diagnostic === 'round_index_daily_budget') {
          const retryAfter = Math.max(60, Number(error.retryAfter) || 86400);
          message += ' Progresso conservato: riprenderò al rinnovo del budget giornaliero.';
          scheduleFootballRoundIndexResume(retryAfter);
        } else if (diagnostic === 'round_index_background_unavailable') {
          setFootballRoundIndexPending(false);
          message += ' Il runtime non ha avviato il task in background; il checkpoint resta salvato.';
        } else if (diagnostic === 'round_list_metadata_missing') {
          setFootballRoundIndexPending(false);
          const progress = error.roundIndexProgress;
          const missing = progress && Number.isFinite(progress.pending) ? progress.pending : null;
          message += ' Big Balls non ha incluso il turno ufficiale nella lista (' +
            (missing === null ? 'partite non classificate' : missing + ' partite senza turno') +
            '). Ho sospeso le richieste di dettaglio per non consumare altra quota; nessuna giornata sarà inventata.';
        } else if (diagnostic === 'round_metadata_missing') {
          message += ' Non verranno inventate associazioni tra partite e giornate.';
        } else if (diagnostic) {
          message += ' [diagnostica: ' + diagnostic + ']';
        }
        setFootballStatus(message);
      } finally {
        if (button) button.disabled = false;
        if (serieaButton) serieaButton.disabled = false;
      }
    })();
    footballRefreshPromise = request;
    try { await request; }
    finally {
      if (footballRefreshPromise === request) footballRefreshPromise = null;
    }
  }

  function startFootballAutoRefresh() {
    if (footballRetryTimer) {
      clearTimeout(footballRetryTimer);
      footballRetryTimer = null;
    }
    if (footballAutoRefreshTimer) return;
    if (!client.active) {
      setFootballStatus('Sessione non attiva: esegui nuovamente l’accesso per caricare le partite.');
      return;
    }
    if (isFootballRoundIndexPending()) {
      const remaining = Math.ceil((getFootballRoundIndexRetryAt() - Date.now()) / 1000);
      if (remaining > 0) scheduleFootballRoundIndexResume(remaining);
      else refreshFootballResults({ silent: true });
    } else if (!footballProviderBlocked) {
      refreshFootballResults({ silent: true });
    }
    footballAutoRefreshTimer = setInterval(() => {
      if (!footballProviderBlocked && document.visibilityState === 'visible' && client.active) refreshFootballResults({ silent: true });
    }, 600000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !client.active || !isFootballRoundIndexPending()) return;
    const remaining = Math.ceil((getFootballRoundIndexRetryAt() - Date.now()) / 1000);
    if (remaining > 0) scheduleFootballRoundIndexResume(remaining);
    else {
      if (footballRetryTimer) {
        clearTimeout(footballRetryTimer);
        footballRetryTimer = null;
      }
      refreshFootballResults({ silent: true });
    }
  });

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
        $(id).querySelectorAll('[data-goal-step-for="' + key + '"]').forEach(button => {
          button.disabled = locked;
        });
      }
      for (const caption of $(id).querySelectorAll('.match-score-caption')) {
        caption.textContent = locked ? 'Pronostico chiuso' : 'Pronostico';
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
      for (const who of ['v', 'c', 'r']) {
        const score = card.querySelector('[data-score-for="' + who + '"]');
        const home = R.toInt(m[who + 'h']);
        const away = R.toInt(m[who + 'a']);
        score.textContent = (home ?? '–') + ' : ' + (away ?? '–');
        score.setAttribute('aria-label', (home ?? 'non inserito') + ' a ' + (away ?? 'non inserito'));
      }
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
      card.querySelector('.error').textContent = invalid ? 'Controlla i gol: inserisci solo numeri interi maggiori o uguali a zero.' :
        excess.length ? 'Voci oltre il numero di gol ignorate (' + excess.map(w => names[w] || 'Risultato reale').join(', ') + ').' : '';
    }
    const t = R.totals(state.md16, state.volante, state.md);
    text('live-v-total', t.v + ' pt');
    text('live-c-total', t.c + ' pt');
    text('day-progress', state.md16.length ? t.done + ' risultati su ' + state.md16.length : 'Il calendario non è ancora stato inserito.');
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
      notify('La partita è iniziata: i pronostici non sono più modificabili.');
      return;
    }
    if (key === 'time' && R.kickoff(next) === null) {
      input.value = previous;
      notify('Orario non valido. Inseriscilo nel formato gg/mm hh:mm (ora italiana).');
      return;
    }
    if (R.scoreKeys.includes(key) && next && R.toInt(next) === null) {
      input.value = previous;
      notify('Inserisci un numero intero maggiore o uguale a zero.');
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
  }

  $('matches-list').onclick = event => {
    const button = event.target.closest('button[data-goal-step-for]');
    if (!button || button.disabled) return;
    const card = button.closest('.match');
    const input = [...(card?.querySelectorAll('[data-field]') || [])]
      .find(field => field.dataset.field === button.dataset.goalStepFor);
    if (!input || input.disabled) return;
    const current = R.toInt(input.value) ?? 0;
    const value = Math.max(0, current + Number(button.dataset.goalStep));
    if (value === current) return;
    input.value = String(value);
    const prediction = ['vh','va','vScorers','ch','ca','cScorers'].includes(input.dataset.field);
    input.dispatchEvent(new Event(prediction ? 'change' : 'input', { bubbles: true }));
  };
  $('matches-list').oninput = $('matches-list').onchange = editMatch;

  function stopClose() {
    clearInterval(closeTick);
    closeTick = null;
    $('close-banner').hidden = true;
  }

  function armClose() {
    stopClose();
    if (!R.totals(state.md16, state.volante, state.md).all || client.blocked || $('open-sync-btn').dataset.mode === 'error') return;
    deadline = Date.now() + 90000;
    const bannerText = $('close-banner-text');
    const banner = $('close-banner');
    const tick = () => {
      if (!client.active || !R.totals(state.md16, state.volante, state.md).all) return stopClose();
      if (Date.now() >= deadline) return closeDay(true);
      bannerText.textContent = 'Controlla i marcatori. Chiusura automatica tra ' +
        Math.ceil((deadline - Date.now()) / 1000) + ' secondi.';
    };
    tick();
    banner.hidden = false;
    banner.classList.remove('hidden');
    closeTick = setInterval(tick, 1000);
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
      text('new-md-error', bad.length ? 'Controlla il formato, la data e le eventuali partite duplicate alle righe ' + bad.join(', ') + '.' :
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

  function cupDisplayValue(key, value) {
    if (key === 'esito90') return ({ '1': 'Inter', X: 'Pareggio', '2': 'Lazio' })[value] || value;
    if (key === 'scarto90' && Number(value) > 0) return '+' + value;
    return value;
  }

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
              current: cupDisplayValue(key, previous),
              next: cupDisplayValue(key, next),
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
    const closed = Boolean(state.supercoppa?.closedAt);
    for (const key of R.cupKeys) {
      const row = state.supercoppa[key];
      const invalid = Object.values(row).some(value => value && !R.cupValue(key, value));
      $('sc-' + key + '-r').closest('.cup').querySelector('.error').textContent =
        invalid ? 'Controlla i valori inseriti: uno o più campi non sono validi.' : '';
    }
    all('#sc-form select').forEach(select => { select.disabled = closed; });
    $('sc-prize').disabled = closed;
    $('sc-closed-banner').classList.toggle('hidden', !closed);
    $('sc-close-btn').hidden = closed;
    text('sc-v-total', v + ' pt');
    text('sc-c-total', c + ' pt');
    text('sc-winner-banner', closed ? 'Competizione chiusa · Risultati definitivi.' :
      done === 0 ? 'Inserisci gli esiti reali per calcolare i punti.' :
      done < 4 ? 'Punteggio provvisorio · ' + done + ' esiti su 4' :
      v === c ? 'Parità. Spareggio prima sull’esito finale, poi sullo scarto al 90°.' :
      'Vince la Supercoppa ' + (v > c ? names.v : names.c) + '!');
  }

  function footballStatusLabel(short, long) {
    const labels = {
      TBD: 'Da definire', NS: 'In programma', '1H': '1° tempo', HT: 'Intervallo',
      '2H': '2° tempo', ET: 'Supplementari', BT: 'Intervallo supp.', P: 'Rigori',
      SUSP: 'Sospesa', INT: 'Interrotta', FT: 'Terminata', AET: 'Terminata d.t.s.',
      PEN: 'Terminata ai rigori', PST: 'Rinviata', CANC: 'Annullata',
      ABD: 'Abbandonata', AWD: 'A tavolino', WO: 'Walkover'
    };
    return labels[short] || long || 'Stato non disponibile';
  }

  function footballKickoffLabel(value) {
    if (!value) return 'Orario da definire';
    const parsed = new Date(value);
    if (!Number.isFinite(parsed.getTime())) return 'Orario da definire';
    return new Intl.DateTimeFormat('it-IT', {
      timeZone: 'Europe/Rome', weekday: 'short', day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit'
    }).format(parsed);
  }

  function renderSerieA() {
    const list = $('seriea-fixtures');
    if (!list) return;
    list.replaceChildren();
    const fixtures = [...footballFixtures].sort((a, b) =>
      Number(a.timestamp || 0) - Number(b.timestamp || 0));
    text('seriea-title', state.md + 'ª giornata · ' + (fixtures.length || state.md16.length) + ' partite');
    if (fixtures.length) {
      for (const fixture of fixtures) {
        const article = node('article', '', 'rounded-xl border border-slate-200 bg-white px-3 py-3 space-y-2');
        const meta = node('div', '', 'flex items-center justify-between gap-2');
        meta.append(node('span', footballKickoffLabel(fixture.date), 'text-[10px] font-medium text-slate-500 capitalize'));
        const status = node('span', footballStatusLabel(fixture.status?.short, fixture.status?.long),
          'shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ' +
          (['FT', 'AET', 'PEN'].includes(fixture.status?.short) ? 'bg-emerald-50 text-emerald-700' :
            ['1H', 'HT', '2H', 'ET', 'BT', 'P'].includes(fixture.status?.short) ? 'bg-amber-50 text-amber-800' :
            'bg-slate-100 text-slate-600'));
        meta.append(status);
        const teams = node('div', '', 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2');
        teams.append(node('span', fixture.home?.name || 'Casa', 'min-w-0 text-left text-xs font-semibold text-slate-800'));
        const hasScore = Number.isInteger(fixture.goals?.home) && Number.isInteger(fixture.goals?.away);
        teams.append(node('strong', hasScore ? fixture.goals.home + ' – ' + fixture.goals.away : 'vs',
          'min-w-[48px] text-center text-sm font-extrabold tabular-nums text-slate-900'));
        teams.append(node('span', fixture.away?.name || 'Trasferta', 'min-w-0 text-right text-xs font-semibold text-slate-800'));
        article.append(meta, teams);
        list.append(article);
      }
      return;
    }
    if (!state.md16.length) {
      list.append(node('p', 'Il calendario della giornata non è ancora disponibile. Riprova quando saranno configurati gli orari delle partite.', 'text-xs text-slate-500 bg-slate-50 rounded-xl p-3'));
      return;
    }
    for (const match of state.md16) {
      const row = node('div', '', 'flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3');
      row.append(node('span', match.home + ' – ' + match.away, 'text-xs font-semibold text-slate-800'));
      row.append(node('span', match.time || 'Orario da definire', 'text-[11px] text-slate-500 whitespace-nowrap'));
      list.append(row);
    }
  }

  function renderBadgeBoard() {
    const board = $('badge-board');
    const dayLabel = $('badge-day');
    if (!board || !dayLabel) return;
    dayLabel.textContent = state.md + 'ª';
    const summary = R.badgeSummary(state.md16, state.volante, state.md);
    const { exactV, exactC, bonusV, bonusC, volanteV, volanteC, recoveryV, recoveryC, winner } = summary;

    const cards = [
      {name:'En Plein',icon:'🎯',desc:'Centra almeno un risultato esatto nella giornata.',unlocked:exactV||exactC,detail:exactV||exactC?'Risultato esatto centrato da '+(exactV&&exactC?'entrambi':exactV?names.v:names.c)+'.':'Serve almeno un esito esatto.'},
      {name:'Re dei Marcatori',icon:'👑',desc:'Guida i punti bonus marcatori verificati.',unlocked:bonusV+bonusC>0,detail:'Bonus marcatori · Valerio +'+bonusV+' pt · Clarissa +'+bonusC+' pt.'},
      {name:'Volante d’Oro',icon:'⚡',desc:'Pronostica correttamente il segno 1X2 con il Volante.',unlocked:volanteV+volanteC>0,detail:'Punti Volante · Valerio +'+volanteV+' pt · Clarissa +'+volanteC+' pt.'},
      {name:'Rimontone',icon:'📈',desc:'Recupera almeno 10 punti sull’avversario.',unlocked:recoveryV>=10||recoveryC>=10,detail:'Recupero verificabile · Valerio +'+recoveryV+' pt · Clarissa +'+recoveryC+' pt.'},
      {name:'Derby King',icon:'🏆',desc:'Vinci la giornata corrente.',unlocked:!!winner,detail:winner?'Vincitore provvisorio: '+winner+'.':'Si assegna quando tutti i risultati sono disponibili.'}
    ];
    board.replaceChildren();
    for (const card of cards) {
      const article=node('article','','relative overflow-hidden rounded-2xl border p-4 shadow-sm '+(card.unlocked?'border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50 to-white':'border-slate-200 bg-slate-100/80'));
      const head=node('div','','flex items-start gap-3');
      head.append(node('div',card.icon,'flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-2xl'));
      const body=node('div','','min-w-0 flex-1');
      body.append(node('h3',card.name,'text-sm font-extrabold text-slate-800'));
      body.append(node('p',card.desc,'mt-0.5 text-[11px] text-slate-500'));
      body.append(node('span',card.unlocked?'Sbloccato':'Bloccato','mt-2 inline-flex rounded-full px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide '+(card.unlocked?'bg-amber-200 text-amber-950':'bg-slate-200 text-slate-600')));
      body.append(node('p',card.detail,'mt-2 text-[11px] leading-relaxed text-slate-600'));
      head.append(body);article.append(head);board.append(article);
    }
  }

  function resolveChampionWelcome() {
    const cup = state.supercoppa || {};
    const verifiedLazio = cup.winner?.r === 'Lazio' && cup.esito90?.r === '2' &&
      cup.scarto90?.r === '-1' && cup.extra?.r === 'No';
    const cupChampion = cup.champion || (verifiedLazio ? 'Lazio' : null);
    if (cupChampion) return {
      key:'supercoppa',label:'SUPERCOPPA · 2026',competition:'Supercoppa Italiana',
      champion:String(cupChampion).toUpperCase(),
      subtitle:cupChampion==='Lazio'?'Vincitrice · Inter 1–2 Lazio':'Vincitore della Supercoppa',
      date:cup.closedAt?'22 dicembre 2026':'Titolo assegnato · 22 dicembre 2026',
      message:cup.closedAt?'Una vittoria da ricordare. La coppa entra nella storia del Derby di Casa.':'La Lazio è la vincitrice della Supercoppa. Entra nel Derby per festeggiare il titolo.'
    };
    const playedDays=Number(state.baseStandings?.playedDays||0);
    if(playedDays>=19){
      const v=Number(state.baseStandings.valerioPts||0),c=Number(state.baseStandings.clarissaPts||0);
      if(v!==c){const champion=v>c?names.v:names.c;return {
        key:'andata',label:'CAMPIONI · GIRONE D’ANDATA',
        competition:'Serie A · Campione del girone d’andata',
        champion:champion.toUpperCase(),
        subtitle:'Campione del girone d’andata · '+Math.max(v,c)+' punti',
        date:'Stagione 2026/27',
        message:'Il primo traguardo della stagione è stato conquistato. Il Derby di Casa celebra il suo campione.'
      };}
    }
    return null;
  }

  function dismissChampionWelcome() {
    const overlay = $('champion-welcome');
    if (!overlay || overlay.classList.contains('hidden')) return;
    const award = overlay.dataset.award || 'champion';
    const champion = $('champion-welcome-title').textContent;
    sessionStorage.setItem('derby-champion-welcome-seen:' + award + ':' + champion, '1');
    overlay.classList.add('hidden');
    const target = championWelcomeReturnFocus;
    championWelcomeReturnFocus = null;
    if (target?.isConnected && !target.closest('.hidden') && target.getClientRects().length) {
      target.focus({ preventScroll: true });
    } else {
      document.querySelector('.derby-nav button[aria-current="page"]')?.focus({ preventScroll: true });
    }
  }

  document.addEventListener('keydown', event => {
    const overlay = $('champion-welcome');
    if (!overlay || overlay.classList.contains('hidden')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      dismissChampionWelcome();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...overlay.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )].filter(element => element.getClientRects().length);
    if (!focusable.length) {
      event.preventDefault();
      overlay.focus({ preventScroll: true });
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  });

  function showChampionWelcomeIfNeeded() {
    const award=resolveChampionWelcome(),overlay=$('champion-welcome');
    if(!overlay||!award)return;
    const key='derby-champion-welcome-seen:'+award.key+':'+award.champion;
    if(sessionStorage.getItem(key)==='1')return;
    const crest=$('champion-welcome-crest');
    if(crest){
      const cup=award.key==='supercoppa',fallback=$('champion-welcome-crest-fallback');
      crest.style.display='';
      if(fallback)fallback.hidden=true;
      crest.onerror=cup?()=>{crest.style.display='none';if(fallback)fallback.hidden=false;}:null;
      crest.src=cup?'https://media.api-sports.io/football/teams/487.png':'./icon-192.png';
      crest.alt=cup?'Stemma della S.S. Lazio':'Logo Il Derby di Casa';
    }
    $('champion-welcome-label').textContent=award.label;
    $('champion-welcome-competition').textContent=award.competition;
    $('champion-welcome-title').textContent=award.champion;
    $('champion-welcome-subtitle').textContent=award.subtitle;
    $('champion-welcome-date').textContent=award.date;
    $('champion-welcome-message').textContent=award.message;
    championWelcomeReturnFocus = document.querySelector('.derby-nav button[aria-current="page"]') || document.activeElement;
    overlay.dataset.award=award.key;
    overlay.classList.remove('hidden');
    $('champion-welcome-enter').focus({preventScroll:true});
  }

  function renderOnboarding() {
    const slide = onboardingSlides[onboardingStep];
    $('onboarding-kicker').textContent = slide.kicker;
    $('onboarding-title').textContent = slide.title;
    $('onboarding-copy').textContent = slide.copy;
    $('onboarding-step').textContent = (onboardingStep + 1) + ' di 4';
    $('onboarding-art').replaceChildren();
    const art = document.createElement('div');
    art.className = 'text-center';
    const icon = document.createElement('div');
    icon.className = 'text-5xl';
    icon.textContent = slide.art;
    const caption = document.createElement('div');
    caption.className = 'mt-4 text-sm font-extrabold tracking-[.12em] text-sky-100';
    caption.textContent = slide.caption;
    art.append(icon, caption);
    $('onboarding-art').append(art);
    $('onboarding-back').disabled = onboardingStep === 0;
    $('onboarding-back').style.visibility = onboardingStep === 0 ? 'hidden' : 'visible';
    $('onboarding-next').textContent = onboardingStep === 3 ? 'Entra nel Derby' : 'Avanti';
    [...$('onboarding-progress').children].forEach((item, index) => {
      item.classList.toggle('bg-sky-400', index <= onboardingStep);
      item.classList.toggle('bg-white/20', index > onboardingStep);
    });
  }

  function openOnboarding({ after = false } = {}) {
    onboardingStep = 0;
    onboardingOpensCelebration = after;
    onboardingReturnFocus = document.activeElement;
    renderOnboarding();
    const dialog = $('onboarding');
    dialog.hidden = false;
    dialog.style.display = 'flex';
    dialog.style.visibility = 'visible';
    dialog.style.pointerEvents = 'auto';
    dialog.classList.remove('hidden');
    dialog.focus({ preventScroll: true });
    $('onboarding-next').focus({ preventScroll: true });
  }

  function closeOnboarding() {
    const dialog = $('onboarding');
    dialog.classList.add('hidden');
    dialog.style.display = 'none';
    dialog.style.visibility = 'hidden';
    dialog.style.pointerEvents = 'none';
    dialog.hidden = true;
    const shouldCelebrate = onboardingOpensCelebration;
    onboardingOpensCelebration = false;
    const returnTarget = onboardingReturnFocus;
    onboardingReturnFocus = null;
    if (shouldCelebrate) showChampionWelcomeIfNeeded();
    else if (returnTarget?.isConnected && !returnTarget.closest('.hidden')) returnTarget.focus({ preventScroll: true });
    else $('open-onboarding')?.focus({ preventScroll: true });
  }

  $('onboarding-next').addEventListener('click', () => {
    if (onboardingStep < onboardingSlides.length - 1) {
      onboardingStep += 1;
      renderOnboarding();
      $('onboarding-next').focus({ preventScroll: true });
    } else closeOnboarding();
  });
  $('onboarding-back').addEventListener('click', () => {
    if (onboardingStep > 0) onboardingStep -= 1;
    renderOnboarding();
    $('onboarding-back').focus({ preventScroll: true });
  });
  $('onboarding-skip').addEventListener('click', closeOnboarding);
  $('open-onboarding').addEventListener('click', () => openOnboarding());

  $('onboarding').addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOnboarding();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...$('onboarding').querySelectorAll('button:not([disabled])')].filter(element => element.getClientRects().length);
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function showCupView(view) {
    const views={hub:'cup-view-hub',supercoppa:'cup-view-supercoppa',italia:'cup-view-italia'};
    Object.entries(views).forEach(([key,id])=>$(id).classList.toggle('hidden',key!==view));
    if(view==='supercoppa')renderCup();
    window.scrollTo({top:0,behavior:'auto'});
  }
  window.showCupView=showCupView;

  async function saveStateNow() {
    if(await client.sync('save'))notify('Modifiche salvate.');
  }
  window.saveStateNow=saveStateNow;

  async function closeSupercoppa() {
    const button=$('sc-close-btn');
    if(state.supercoppa?.closedAt)return;
    if(!closeCompetitionArmed){
      closeCompetitionArmed=true;
      button.textContent='Conferma chiusura definitiva';
      button.classList.add('bg-amber-200');
      clearTimeout(closeCompetitionTimer);
      closeCompetitionTimer=setTimeout(()=>{
        closeCompetitionArmed=false;
        if(!state.supercoppa?.closedAt){button.textContent='Chiudi competizione';button.classList.remove('bg-amber-200');}
      },5000);
      return;
    }
    closeCompetitionArmed=false;
    clearTimeout(closeCompetitionTimer);
    button.disabled=true;button.textContent='Chiusura in corso…';
    try{
      if(client.dirty && !(await client.sync('save')))throw new Error('Prima salva le modifiche locali.');
      const closure=await client.closeCompetition();
      if(!closure?.success||!closure.closedAt)throw new Error('Il server non ha confermato la chiusura.');
      const loaded=await client.sync('reload');
      if(!loaded||!state.supercoppa?.closedAt)throw new Error('Chiusura ricevuta, ma non verificata rileggendo il Cloud.');
      renderCup();
      notify(closure.alreadyClosed?'Supercoppa già chiusa: stato Cloud verificato.':'Supercoppa chiusa: pronostici bloccati.'); 
    }catch(error){
      if(error.status===409){await client.sync('reload');}
      notify(error.message||'Non è stato possibile chiudere la competizione. Riprova.');
    }finally{
      button.disabled=false;
      if(!state.supercoppa?.closedAt){button.textContent='Chiudi competizione';button.classList.remove('bg-amber-200');}
    }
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


  // Progressive migration of legacy inline handlers to delegated DOM actions.
  document.addEventListener('click', event => {
    const trigger = event.target instanceof Element
      ? event.target.closest('[data-derby-action]')
      : null;
    if (!trigger) return;
    const actions = {
      schedina: () => switchTab('schedina'),
      supercoppa: () => { switchTab('coppe'); showCupView('supercoppa'); },
      save: () => saveStateNow(),
      'cup-supercoppa': () => showCupView('supercoppa'),
      'cup-italia': () => showCupView('italia'),
      'cup-hub': () => showCupView('hub'),
      badge: () => switchTab('badge'),
      regole: () => switchTab('regole')
    };
    const action = actions[trigger.dataset.derbyAction];
    if (action) action();
  });

  $('volante-submit').onclick = async () => {
    const who = $('volante-player').value;
    const matchId = $('volante-match').value, pick = $('volante-pick').value;
    if (!matchId) return notify('Al momento non ci sono partite disponibili per il Pronostico Volante.');
    $('volante-submit').disabled = true;
    try {
      if (client.dirty && !(await client.sync('save'))) throw new Error('Prima sincronizza le modifiche locali e riprova.');
      const result = await client.useVolante(who, matchId, pick);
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
    if (!Object.keys(patch).length) return notify('Inserisci almeno un dato da correggere.');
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
    renderSerieA();
    renderBadgeBoard();
    renderLiveActions();
    $('app-shell').dispatchEvent(new CustomEvent('derby:state', {
      detail: { baseStandings: { ...state.baseStandings } }
    }));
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
  $('sc-close-btn').onclick = closeSupercoppa;
  $('football-refresh-btn').onclick = () => refreshFootballResults();
  $('seriea-refresh-btn').onclick = () => refreshFootballResults();
  $('historic-albo-active-day-open').onclick = showActiveDayReadOnly;
  $('albo-detail-close').onclick = () => $('albo-detail').classList.add('hidden');
  $('champion-welcome-enter').onclick = () => {
    dismissChampionWelcome();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    $('app-shell').querySelector('main')?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };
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
    if (client.active) status('error', 'Connessione assente. Le modifiche non ancora sincronizzate possono essere conservate su questo dispositivo. Al ritorno della connessione verrà tentata la sincronizzazione. Verifica l’esito del salvataggio.');
  });
  if (client.token) enter();
  function registerPwaUpdates() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:' || client.demoTime) return;

    const banner = $('pwa-update-banner');
    const updateButton = $('pwa-update-now');
    const laterButton = $('pwa-update-later');
    let registration = null;
    let hadController = Boolean(navigator.serviceWorker.controller);

    const showUpdate = () => {
      if (banner) banner.hidden = false;
    };
    const checkForUpdate = () => {
      if (!registration || document.visibilityState !== 'visible') return;
      registration.update().catch(() => {});
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) showUpdate();
      hadController = true;
    });

    updateButton?.addEventListener('click', () => {
      if (client.dirty) {
        notify('Prima salva le modifiche su questo dispositivo, poi aggiorna l’app.');
        return;
      }
      if (!navigator.onLine) {
        notify('Per aggiornare l’app, collegati a Internet.');
        return;
      }
      location.reload();
    });
    laterButton?.addEventListener('click', () => {
      if (banner) banner.hidden = true;
    });

    navigator.serviceWorker.register('./service-worker.js').then(reg => {
      registration = reg;
      if (reg.waiting && hadController) showUpdate();
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && hadController) showUpdate();
        });
      });
      checkForUpdate();
      document.addEventListener('visibilitychange', checkForUpdate);
      window.addEventListener('focus', checkForUpdate);
    }).catch(() => {
      console.warn('Installazione offline non disponibile.');
    });
  }

  registerPwaUpdates();
})();
