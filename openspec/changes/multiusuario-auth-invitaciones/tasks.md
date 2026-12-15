# Tasks: multiusuario-auth-invitaciones

## Wave A (Parallel Disjoint Modules)
- [x] 1.1 Write failing unit tests in `tests/auth-core.test.js` for `validateInviteCodeRecord`, `validateProfileTheme`, `normalizeUserProfile`, `buildThemeCssVariables`, `isSessionExpired`, `buildAuthHeaders`, `sanitizeSensitiveLocalStorageKeys`, and `isAllowedCorsOrigin`.
- [x] 1.2 Implement UMD `auth-core.js`; verify `node --check auth-core.js && node --test tests/auth-core.test.js` passes.

- [x] 2.1 Create idempotent `supabase/migrations/20261214_multiusuario_auth_rls.sql`, update `.env.example`, and create `docs/auth-setup.md` with env vars, SQL steps, and admin promotion instructions.

- [x] 3.1 Write failing unit tests in `tests/sw-cache.test.js` ensuring `sw.js` never caches `/api/*`, non-GET, or `/auth/v1/*` `/rest/v1/*` URLs while still caching static assets.
- [x] 3.2 Update `sw.js` (`gym-rutina-v32`, `"./auth-core.js"`, bypass rule); verify `node --test tests/sw-cache.test.js` passes.

## Wave B (Sequential after Wave A)
- [x] 4.1 Write failing tests in `tests/auth-endpoints.test.js` for `api/_auth.js` (`401`/`403` suspended/scoping), `POST /api/auth/register-invite`, `DELETE /api/auth/account`, `/api/state` user isolation, Capacitor CORS, and Cloudflare Pages Functions parity.
- [x] 4.2 Implement `api/_auth.js`, `api/auth/register-invite.js`, `api/auth/account.js`, `functions/api/auth/register-invite.js`, `functions/api/auth/account.js`, wire auth scoping into `api/state.js`, `api/analyze-food.js`, `api/barcode-food.js`, `functions/api/analyze-food.js`, `functions/api/barcode-food.js`, and `server.js`; verify full `npm test` passes.

## Wave C (Sequential after Wave B)
- [x] 5.1 Update `tests/smoke.test.js` for `auth-core.js`, `gym-rutina-v32`, `#auth-screen`, `#privacy-policy-modal`, `#account-settings-modal`, accent presets, and zero emojis/gradients.
- [x] 5.2 Implement UI & client integration in `index.html`, `styles.css`, `script.js`, and `build.js`; verify `node --check script.js && node --check auth-core.js && npm test && npm run build` pass 100%.
