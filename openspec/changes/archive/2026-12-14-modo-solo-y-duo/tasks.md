# Tasks: modo-solo-y-duo

## Wave A (Parallel Disjoint Modules)
- [x] 1.1 Write failing unit tests in `tests/duo-core.test.js` for `DUO_CODE_ALPHABET`, `generateDuoInviteCode`, `normalizeDuoCode`, `validateDuoCodeFormat`, `validateDuoInviteRecord`, `shouldShowOnboarding`, `shouldShowDuoUI`, and `resolveDuoDisplaySlots`.
- [x] 1.2 Implement UMD `duo-core.js`; verify `node --check duo-core.js && node --test tests/duo-core.test.js` passes.

- [x] 2.1 Create idempotent `supabase/migrations/20261215_modo_solo_y_duo.sql` and `docs/duo-setup.md` with migration steps and Facu & Alma linking SQL.

- [x] 3.1 Update `tests/sw-cache.test.js` and `sw.js` to bump `CACHE_NAME` to `"gym-rutina-v33"` and include `"./duo-core.js"` while keeping `/api/*` cache bypass intact.

## Wave B (Sequential after Wave A)
- [x] 4.1 Write failing integration/unit tests in `tests/duo-endpoints.test.js` covering `/api/duo/status`, `/api/duo/onboarding`, `/api/duo/invite`, `/api/duo/join`, `/api/duo/unlink`, `/api/state` partner workout isolation vs nutrition privacy + unlink `403`, and `server.js` routing.
- [x] 4.2 Implement `api/duo/*.js`, `functions/api/duo/*.js`, update `api/state.js` and `server.js`; verify `node --test tests/duo-endpoints.test.js` and backend tests pass.

## Wave C (Sequential after Wave B)
- [x] 5.1 Update `tests/smoke.test.js` (`gym-rutina-v33`, `duo-core.js`, `#onboarding-modal`, account duo section, zero emojis/gradients) and `tests/hardening-regression.test.js` (dynamic duo slots, Solo visibility, legacy `facu_trained`/`alma_trained` history compatibility).
- [x] 5.2 Update `build.js`, `index.html`, `styles.css`, and `script.js`; verify `node --check script.js && node --check duo-core.js && npm test && npm run build` pass 100%.
