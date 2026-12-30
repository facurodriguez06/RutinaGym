# Tareas: progresion-analitica-y-e2e

- [x] 1. Endurecer `api/_auth.js` y `functions/api/_auth.js` para rechazar perfiles no activos (`403 ACCOUNT_INACTIVE`).
- [x] 2. Implementar `progression-core.js` con TDD (`tests/progression-core.test.js` — Capa A).
- [x] 3. Agregar tests de contrato e integración (`tests/phase5-contracts.test.js` — Capa B).
- [x] 4. Integrar `#progression-analytics-panel` en `#view-stats` (`index.html`, `styles.css`, `script.js`), enriquecer `snapshotWorkoutSet`, limpiar estado en `clearLocalAccountState()`, actualizar `build.js`, `sw.js` (`gym-rutina-v38`), `tests/smoke.test.js` y `tests/sw-cache.test.js`.
- [x] 5. Configurar `@playwright/test` + `playwright.config.mjs` + `e2e/vigor.e2e.mjs` (`npm run test:e2e` — Capa C).
- [x] 6. Auditar diff (`worker-ro`), corregir hallazgos, ejecutar `npm test` (247/247), `npm run build`, `npm run test:e2e` (3/3), archivar OpenSpec, mergear/pushear, limpiar worktree/rama y ejecutar verificación en vivo (`Capa D`).
