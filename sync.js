'use strict';

const DerbySync = (() => {
  const R = typeof module !== 'undefined' ? require('./rules.js') : DerbyRules;
  const SESSION = 'derby_di_casa_session_v1';
  const CONFIG = 'derby_di_casa_sb_cfg_v1';
  const storage = {
    read(name, key) {
      try { return window[name].getItem(key); } catch { return null; }
    },
    write(name, key, value) {
      try {
        if (value === null) window[name].removeItem(key);
        else window[name].setItem(key, value);
        return true;
      } catch { return false; }
    }
  };

  function configuration(raw) {
    const url = raw.url.trim().replace(/\/+$/, '');
    const key = raw.key.trim(), room = raw.room.trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !key || !room ||
        key.startsWith('sb_secret_')) {
      throw new Error('Verifica URL HTTPS di Supabase, chiave pubblicabile e stanza.');
    }
    return { url, key, room, autosave: raw.autosave !== false };
  }

  function loadConfig() {
    try {
      const cfg = JSON.parse(storage.read('localStorage', CONFIG));
      // Non riutilizzare la vecchia configurazione del progetto di test:
      // le bozze restano conservate sotto la loro chiave originale.
      if (cfg && cfg.url !== 'https://zpzoneiujrmffibwefwv.supabase.co') {
        return configuration({ ...DEFAULT_CFG, ...cfg });
      }
    } catch { /* Riparti dalla configurazione distribuita con l'app. */ }
    return { ...DEFAULT_CFG };
  }

  // Supabase può cambiare l'ordine delle chiavi JSON.
  function same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
        Array.isArray(a) !== Array.isArray(b)) return false;
    return Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b, k) && same(a[k], b[k]));
  }

  function conflict() {
    return Object.assign(new Error('Modifica in conflitto. Esporta la bozza prima di ricaricare dal cloud.'), { status: 409 });
  }

  // Unisci solo modifiche indipendenti. I dati strutturali di giornata
  // (chiusura, annullamento, calendario) non vanno mai mescolati alla cieca.
  function merge(base, local, remote) {
    if (same(base, remote) || same(local, remote)) return R.clone(local);
    if (same(base, local)) return R.clone(remote);
    const out = R.clone(remote);
    function field(before, mine, theirs, dest, key) {
      if (same(before[key], mine[key])) return;
      if (!same(theirs[key], before[key]) && !same(mine[key], theirs[key])) throw conflict();
      dest[key] = mine[key];
    }
    const group = s => [s.md, s.md16, s.md16Prize, s.albo, s.baseStandings, s.undo];
    const structure = s => [s.md, s.md16.map(m => [m.id, m.home, m.away]), s.albo, s.baseStandings, s.undo];
    if (same(group(base), group(remote))) {
      for (const k of ['md', 'md16', 'md16Prize', 'albo', 'baseStandings', 'undo']) out[k] = R.clone(local[k]);
    } else if (!same(group(local), group(base)) && !same(group(local), group(remote))) {
      if (!same(structure(base), structure(remote)) || !same(structure(base), structure(local))) throw conflict();
      field(base, local, remote, out, 'md16Prize');
      base.md16.forEach((m, i) => {
        for (const k of [...R.predictionKeys, 'rh', 'ra', 'rScorers', 'rOwnGoals']) {
          field(m, local.md16[i], remote.md16[i], out.md16[i], k);
        }
      });
    }
    field(base, local, remote, out, 'supercoppaPrize');
    for (const key of R.cupKeys) {
      for (const who of ['v', 'c', 'r']) {
        field(base.supercoppa[key], local.supercoppa[key], remote.supercoppa[key], out.supercoppa[key], who);
      }
    }
    return out;
  }

  class Client {
    constructor(events) {
      this.events = events;
      this.cfg = loadConfig();
      this.token = storage.read('sessionStorage', SESSION);
      const binding = storage.read('sessionStorage', SESSION + '_room');
      if (binding ? binding !== this.draftKey : this.cfg.url !== DEFAULT_CFG.url || this.cfg.room !== DEFAULT_CFG.room) {
        this.token = null;
      }
      this.active = false;
      this.dirty = false;
      this.blocked = false;
      this.version = 0;
      this.epoch = 0;
      this.busy = false;
      this.timer = null;
      this.request = null;
      this.durable = true;
    }

    get draftKey() { return 'derby_draft_v1:' + JSON.stringify([this.cfg.url, this.cfg.room]); }

    async call(action, payload = {}, tokenOverride = undefined) {
      const headers = { 'Content-Type': 'application/json', apikey: this.cfg.key };
      const publicActions = ['login', 'participant_login', 'admin_login'];
      const bearer = tokenOverride === undefined ? this.token : tokenOverride;
      if (!publicActions.includes(action) && bearer) headers.Authorization = 'Bearer ' + bearer;
      const controller = new AbortController();
      this.request = controller;
      const timer = setTimeout(() => controller.abort(), 15000);
      let response, body;
      try {
        response = await fetch(this.cfg.url + '/functions/v1/derby-auth', {
          method: 'POST', headers, redirect: 'error', signal: controller.signal,
          body: JSON.stringify({ action, room_code: this.cfg.room, ...payload })
        });
        body = await response.text();
      } catch {
        const local = ['127.0.0.1', 'localhost', ''].includes(location.hostname);
        throw new Error(local ? 'Accesso non disponibile da questa origine. Usa il sito autorizzato o apri la demo locale.' :
          'Server non raggiungibile. Controlla la connessione e riprova.');
      } finally {
        clearTimeout(timer);
        if (this.request === controller) this.request = null;
      }
      let result;
      try { result = JSON.parse(body); } catch { /* Errore HTTP o risposta non JSON. */ }
      if (!response.ok || result?.error || result?.success === false || result?.ok === false) {
        const message = response.status === 401 && ['login', 'participant_login', 'admin_login'].includes(action) ? 'Codice non valido. Riprova.' :
          result?.error || 'Errore del server (' + response.status + ').';
        throw Object.assign(new Error(message), { status: response.status });
      }
      if (action === 'save' && response.status === 204) return {};
      if (!result || typeof result !== 'object' || Array.isArray(result)) {
        throw new Error('Risposta del server non valida.');
      }
      if (action === 'get') {
        if (result.data === null) { this.remoteRevision = null; return null; }
        const state = R.validateState(result.data?.data);
        this.remoteRevision = typeof result.data.updated_at === 'string' && result.data.updated_at ? result.data.updated_at : null;
        return state;
      }
      return result;
    }

    async footballFixtures(from, to, round = '') {
      if (!this.active || !this.token) throw new Error('Sessione non attiva. Accedi di nuovo.');
      const controller = new AbortController();
      this.footballRequest?.abort();
      this.footballRequest = controller;
      const requestEpoch = this.epoch;
      const timeout = setTimeout(() => controller.abort(), 90000);
      let response, raw;
      try {
        response = await fetch(this.cfg.url + '/functions/v1/football-data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.cfg.key,
            Authorization: 'Bearer ' + this.token
          },
          redirect: 'error',
          signal: controller.signal,
          body: JSON.stringify(round ? { action: 'fixtures', round } : { action: 'fixtures', from, to })
        });
        raw = await response.text();
      } catch {
        if (requestEpoch !== this.epoch || !this.active) {
          throw new Error('Sessione terminata: richiesta risultati annullata.');
        }
        throw new Error('Servizio risultati non raggiungibile. Le modifiche locali non sono state toccate.');
      } finally {
        clearTimeout(timeout);
        if (this.footballRequest === controller) this.footballRequest = null;
      }
      if (requestEpoch !== this.epoch || !this.active) {
        throw new Error('Sessione terminata: richiesta risultati annullata.');
      }
      let result;
      try { result = JSON.parse(raw); } catch { /* risposta non JSON */ }
      if (!response.ok || result?.error) {
        const message = result?.error || 'Errore del servizio risultati (' + response.status + ').';
        throw Object.assign(new Error(message), {
          status: response.status,
          retryAfter: result?.retry_after_seconds,
          providerStatus: result?.provider_status,
          diagnosticCode: result?.diagnostic_code,
          roundIndexProgress: result?.round_index_progress
        });
      }
      if (!Array.isArray(result?.data?.results)) throw new Error('Risposta del servizio risultati non valida.');
      return result;
    }

    async participantLogin(participant, code) {
      if (!['v', 'c'].includes(participant) || !code) throw new Error('Seleziona il partecipante e inserisci il codice personale.');
      const result = await this.call('participant_login', { participant, code });
      if (typeof result.token !== 'string' || result.participant !== participant) throw new Error('Autenticazione personale non valida.');
      storage.write('sessionStorage', 'derby_participant_' + participant, result.token);
      return result;
    }

    async adminLogin(code) {
      if (!code) throw new Error('Inserisci il codice amministratore.');
      const result = await this.call('admin_login', { code });
      if (typeof result.token !== 'string') throw new Error('Autenticazione amministratore non valida.');
      storage.write('sessionStorage', 'derby_admin_session', result.token);
      return result;
    }

    async useVolante(participant, matchId, pick) {
      if (!this.active || !this.token) throw new Error('Accedi con il codice condiviso prima di registrare il Pronostico Volante.');
      return this.call('use_volante', { participant, match_id: matchId, pick });
    }

    async adminCorrect(matchId, participant, patch, reason) {
      const token = storage.read('sessionStorage', 'derby_admin_session');
      if (!token) throw new Error('Prima autentica l’amministratore.');
      if (!reason || !String(reason).trim()) throw new Error('Il motivo della rettifica è obbligatorio.');
      return this.call('admin_correct', { match_id: matchId, participant, patch, reason: String(reason).trim() }, token);
    }

    async closeCompetition() {
      if (!this.active || !this.token) throw new Error('Sessione non attiva. Accedi di nuovo.');
      return this.call('close_competition', { competition: 'supercoppa' });
    }

    async start(code) {
      if (code !== undefined) {
        const result = await this.call('login', { code });
        if (typeof result.token !== 'string' || !result.token) throw new Error('Sessione non valida.');
        this.token = result.token;
      }
      if (!this.token) throw new Error('Inserisci il codice di accesso.');
      let remote;
      try {
        remote = await this.call('get');
      } catch (error) {
        if (error.status === 401) this.stop();
        throw error;
      }
      const rawDraft = storage.read('localStorage', this.draftKey);
      if (!remote) {
        // Mai inizializzare automaticamente una stanza vuota in produzione:
        // potrebbe essere un progetto/room errato mentre i dati originali
        // sono ancora presenti altrove. Nessuna scrittura viene eseguita.
        if (rawDraft) throw new Error('Archivio cloud vuoto. La bozza locale è conservata su questo dispositivo. Nessun dato è stato inviato.');
        throw new Error('Archivio cloud vuoto. Per proteggere i dati esistenti, l’inizializzazione automatica è disattivata. Verifica progetto e stanza Supabase.');
      }
      this.base = remote;
      this.state = R.clone(remote);
      if (rawDraft) {
        let draft;
        try {
          draft = JSON.parse(rawDraft);
          this.base = R.validateState(draft.base);
          this.state = R.validateState(draft.state);
        } catch {
          throw new Error('La bozza locale è danneggiata. Conserva una copia prima di ripristinare i dati.');
        }
        this.dirty = true;
        this.blocked = !!draft.blocked;
        try {
          this.state = merge(this.base, this.state, remote);
          this.base = remote;
          if (same(this.state, remote)) this.clean();
        } catch { this.blocked = true; }
      }
      storage.write('sessionStorage', SESSION + '_room', this.draftKey);
      storage.write('sessionStorage', SESSION, this.token);
      this.active = true;
      this.events.change(this.state);
      this.status();
      if (this.dirty) this.schedule();
    }

    stop() {
      this.epoch++;
      this.active = false;
      clearTimeout(this.timer);
      this.timer = null;
      this.request?.abort();
      this.footballRequest?.abort();
      this.footballRequest = null;
      this.token = null;
      storage.write('sessionStorage', SESSION, null);
      storage.write('sessionStorage', SESSION + '_room', null);
      storage.write('sessionStorage', 'derby_participant_v', null);
      storage.write('sessionStorage', 'derby_participant_c', null);
      storage.write('sessionStorage', 'derby_admin_session', null);
      this.base = this.state = null;
      this.dirty = this.blocked = this.busy = this.queued = false;
      this.durable = true;
    }

    configure(raw) {
      const next = configuration(raw);
      const reconnect = ['url', 'key', 'room'].some(k => next[k] !== this.cfg[k]);
      if (reconnect && (this.dirty || this.busy)) throw new Error('Completa il salvataggio prima di cambiare stanza.');
      if (!storage.write('localStorage', CONFIG, JSON.stringify(next))) throw new Error('Impostazioni non salvate sul dispositivo.');
      if (reconnect) this.stop(); // Il token non deve viaggiare verso un altro progetto.
      this.cfg = next;
      this.schedule();
      return reconnect;
    }

    status(error = '') {
      let mode = 'ok', message = 'Dati sincronizzati con il cloud.';
      if (this.dirty) {
        mode = 'pending';
        message = this.cfg.autosave ? 'Modifiche in attesa di invio.' : 'Bozza locale. Premi Salva per inviarla al cloud.';
      }
      if (error || this.blocked) {
        mode = 'error';
        message = this.blocked ? conflict().message : error;
      }
      if (!this.durable && this.dirty) {
        mode = 'error';
        message = 'Bozza solo in memoria. Salva o esporta prima di uscire.';
      }
      this.events.status(mode, message);
    }

    persist() {
      this.durable = storage.write('localStorage', this.draftKey, JSON.stringify({
        state: this.state, base: this.base, blocked: this.blocked
      }));
    }

    clean() {
      if (this.dirty) storage.write('localStorage', this.draftKey, null);
      this.dirty = this.blocked = false;
    }

    edit() {
      if (!this.active) return;
      this.version++;
      this.dirty = true;
      this.persist();
      this.status();
      this.schedule();
    }

    schedule() {
      clearTimeout(this.timer);
      this.timer = null;
      if (!this.active || !this.dirty || !this.cfg.autosave || this.blocked) return;
      this.timer = setTimeout(() => {
        this.timer = null;
        this.sync('save');
      }, 800);
    }

    // Un'unica richiesta in volo. Una lettura lenta non deve annullare
    // battute locali. Durante un salvataggio, conserva le modifiche successive.
    async sync(intent = 'poll') {
      if (!this.active) return false;
      if (this.busy) {
        if (intent === 'save') this.queued = true;
        return false;
      }
      const reload = intent === 'reload';
      if (this.blocked && !reload && intent !== 'poll') return false;
      if (intent === 'poll' && this.timer) return false;
      const save = !reload && !this.blocked && this.dirty && (intent === 'save' || this.cfg.autosave);
      if (save || reload) {
        clearTimeout(this.timer);
        this.timer = null;
        this.events.status('busy', save ? 'Salvataggio in corso…' : 'Caricamento in corso…');
      }
      this.busy = true;
      const version = this.version, epoch = this.epoch;
      try {
        const remote = await this.call('get');
        if (epoch !== this.epoch || version !== this.version) return false;
        const expectedRevision = this.remoteRevision;
        if (!remote) throw new Error('Stanza non trovata. Nessun dato inviato.');
        if (this.dirty && !save && !reload) {
          this.status();
          return true;
        }
        const next = save ? merge(this.base, this.state, remote) : remote;
        const changed = !same(this.state, next);
        this.base = remote;
        if (changed) {
          this.state = R.clone(next);
          this.events.change(this.state, true);
        }
        if (save && !same(next, remote)) {
          this.persist();
          await this.call('save', { data: next, ...(expectedRevision ? { expected_updated_at: expectedRevision } : {}) });
          if (epoch !== this.epoch) return false;
          this.base = next;
        }
        if (version === this.version) this.clean();
        else this.persist();
        this.status();
        return !this.dirty;
      } catch (error) {
        if (epoch !== this.epoch) return false;
        if (error.status === 401) {
          this.stop();
          this.events.expire();
          return false;
        }
        if (this.dirty && [409, 423].includes(error.status)) {
          this.blocked = true;
          this.persist();
        }
        this.status(error.message);
        return false;
      } finally {
        if (epoch === this.epoch) {
          this.busy = false;
          if (this.queued) {
            this.queued = false;
            if (this.dirty) this.sync('save');
          }
        }
      }
    }
  }
  return { Client, merge, same };
})();
if (typeof module !== 'undefined') module.exports = DerbySync;
