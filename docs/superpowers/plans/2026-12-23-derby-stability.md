# Il Derby di Casa — Piano di stabilizzazione pre-distribuzione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Rendere la PWA stabile e affidabile per una futura distribuzione senza alterare dati o servizi Supabase di produzione.

**Architecture:** Conservare il runtime attuale finché il runtime modulare non è completo. Integrare progressivamente `rules.js`, `sync.js` e `app.js`, con test di caratterizzazione e un solo percorso attivo alla volta. Le modifiche vengono proposte in PR verso `integration/unificazione-codex`; `main` resta protetto fino al collaudo.

**Tech Stack:** HTML, CSS, JavaScript vanilla, PWA/service worker, Supabase Edge Functions (Deno), Node.js test runner, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-derby-stability.md`

## Global Constraints

- Non committare direttamente su `main`.
- Nessun deploy Supabase o modifica ai dati di produzione.
- Nessuna migrazione SQL in questa fase.
- Mantenere `legacyCalcMatch` come regola attiva per non cambiare i punti storici.
- Mantenere `rules.js` e gli asset effettivamente richiesti nel precache PWA.
- Nessuna integrazione API-Football finché runtime, sync, sessioni e test iPhone non sono stabili.
- API-Football, quando autorizzata, deve rispettare cache condivisa server-side, 10 minuti minimi tra aggiornamenti e massimo 80 richieste globali/giorno.

## Review Focus

- Stato cloud assente, incompleto o non valido: non deve sovrascrivere una bozza locale valida.
- Due dispositivi che salvano contemporaneamente: modifiche indipendenti devono fondersi; conflitti sullo stesso campo devono essere espliciti.
- Sessione scaduta/offline durante un salvataggio: nessuna perdita silenziosa.
- Pronostico Volante duplicato o oltre il limite di due utilizzi: il server deve rifiutare l'operazione.
- Correzione amministrativa priva di motivazione o audit record: deve essere rifiutata.

---

### Task 1: Riallineamento main → integrazione senza perdere Codex

**Files:**
- Modify: `index.html`
- Modify: `service-worker.js`
- Modify: `tests/browser.cjs`
- Modify: `tests/champion-welcome.test.cjs`
- Modify: `tests/historical-albo.test.cjs`
- Modify: `tests/supercoppa-close-flow.test.cjs`
- Add: `champion-stadium.svg`
- Add: `backups/2026-12-23-albo-g16-fireworks-release.md`

**Interfaces:**
- Preserve: `rules.js` loaded before the current inline runtime.
- Preserve: the integration-only Supercoppa artwork and award-specific styling.
- Add: generic champion stadium artwork and fireworks without replacing the Supercoppa-specific artwork.

- [ ] **Step 1: Update regression tests first** for stadium, fireworks, G16, and PWA cache v39.
- [ ] **Step 2: Run the integration workflow** and confirm the new assertions fail for the missing stadium/fireworks/cache asset, not for syntax errors.
- [ ] **Step 3: Merge the frontend assets and styles** while preserving integration-only Supercoppa selectors and `rules.js`.
- [ ] **Step 4: Update the service worker** to v39 and precache both `rules.js` and `champion-stadium.svg`.
- [ ] **Step 5: Run all checks**: JavaScript syntax, `node --test --test-isolation=none tests/*.test.cjs`, Playwright browser test, Deno competition test, Edge Function type-check.
- [ ] **Step 6: Review and open PR** to `integration/unificazione-codex`; do not merge until all checks pass.

### Task 2: Runtime modulare e interfaccia completa

**Files:**
- Modify: `index.html`
- Modify: `app.js`
- Modify: `sync.js`
- Modify: `service-worker.js`
- Test: `tests/codex-runtime-boundary.test.cjs`
- Test: `tests/frontend-integrity.test.cjs`
- Add: `tests/runtime-bootstrap.test.cjs`

**Interfaces:**
- `DerbyRules` remains the shared scoring interface.
- `DerbySync.Client` is the single cloud/session synchronization owner.
- `app.js` owns the modular UI bootstrap and rendering.
- The inline legacy runtime must not run in parallel with the modular runtime.

- [ ] **Step 1: Add failing bootstrap tests** asserting module load order, one initialization path, and presence of every required DOM ID.
- [ ] **Step 2: Run the new tests** and verify the failure identifies missing UI/module wiring.
- [ ] **Step 3: Add the missing panels and controls** (currently 22 IDs referenced by `app.js` are absent) with semantic labels, accessible focus and hidden-by-default behavior where appropriate.
- [ ] **Step 4: Wire `sync.js` and `app.js`** after `rules.js`, and disable the inline legacy bootstrap only after equivalent flows are covered.
- [ ] **Step 5: Run all tests and browser smoke**; confirm no duplicate event listeners, saves or polling loops.

### Task 3: Sincronizzazione e resilienza offline

**Files:**
- Modify: `sync.js`
- Test: `tests/sync-merge.test.cjs`
- Test: `tests/sync-session.test.cjs`
- Test: `tests/sync-offline.test.cjs`

- [ ] **Step 1: Add failing tests** for independent field merge, same-field conflict, malformed remote state, offline draft persistence, 401 expiry, 409/423 conflict blocking and queued saves.
- [ ] **Step 2: Verify each test fails for the expected reason.**
- [ ] **Step 3: Implement only the minimal synchronization fix** supported by the failing tests.
- [ ] **Step 4: Verify RED→GREEN and run the complete Node suite.**
- [ ] **Step 5: Browser-test two simulated clients** editing independent and conflicting fields.

### Task 4: Pronostico Volante e audit correzioni amministrative

**Files:**
- Modify: `app.js`
- Modify: `sync.js`
- Modify: `supabase/functions/derby-auth/index.ts`
- Test: `tests/volante.test.cjs`
- Test: `tests/day-close-volante.test.cjs`
- Test: `supabase/functions/derby-auth/competition_test.ts`
- Add: focused UI/browser tests for both features.

- [ ] **Step 1: Add failing UI/API contract tests** for two uses per participant/day and +1 for correct final 1X2.
- [ ] **Step 2: Add failing audit tests** asserting old value, new value, reason and timestamp are stored and preserved on subsequent saves.
- [ ] **Step 3: Connect UI to existing server actions** without bypassing server-side validation.
- [ ] **Step 4: Run Node, Deno and Playwright suites** against test fixtures only.

### Task 5: Sicurezza, sessioni e preparazione rilascio

**Files:**
- Review: `sync.js`
- Review: `supabase/functions/derby-auth/index.ts`
- Review: `.github/workflows/integration-checks.yml`
- Modify only with tests: auth/session and browser test files.

- [ ] **Step 1: Test expired, invalid, participant and admin sessions.**
- [ ] **Step 2: Verify secrets are server-only and public client config rejects secret keys.**
- [ ] **Step 3: Verify request origin, role checks, payload validation and concurrent writes.**
- [ ] **Step 4: Verify PWA update, reduced motion, accessibility and iPhone viewport/zoom behavior.**
- [ ] **Step 5: Produce a backup manifest and rollback instructions; validate artifact integrity.**

### Task 6: API-Football (deferred gate)

**Files:** to be defined only after Tasks 1–5 are accepted.

- [ ] **Step 1:** design shared server cache and atomic quota counter.
- [ ] **Step 2:** add tests for concurrent calls, 10-minute refresh floor, daily reset and global 80-request ceiling.
- [ ] **Step 3:** keep API key in server secrets only and test provider outages/rate limits.
- [ ] **Step 4:** ship behind a disabled feature flag until verified.

## Verification Commands

```bash
find . -type f \( -name '*.js' -o -name '*.cjs' \) -not -path './.git/*' -print0 | xargs -0 -r -n1 node --check
node --test --test-isolation=none tests/*.test.cjs
node tests/browser.cjs
deno test --no-lock supabase/functions/derby-auth/competition_test.ts
deno check --no-lock supabase/functions/derby-auth/index.ts
```

## Definition of Done

- All six tasks have test evidence and code review.
- No production Supabase deployment or data mutation occurred during development.
- Browser, Node and Deno checks pass in CI.
- The runtime has a single bootstrap and a single synchronization owner.
- Volante and admin corrections pass end-to-end tests.
- iPhone verification and rollback evidence are recorded.
- API-Football remains disabled until its global quota/cache tests pass.
