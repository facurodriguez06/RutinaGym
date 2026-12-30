# Tareas

- [ ] 1. Crear `admin-core.js` (UMD puro) con generación segura de códigos, validación de inputs, filtrado y reglas de transición de estado.
- [ ] 2. Crear `api/admin/_admin.js` (sin `Buffer` ni imports de `api/_auth.js`) y triple adaptador: `api/admin/*`, `functions/api/admin/*` y rutas en `server.js`.
- [ ] 3. Añadir logging estructurado seguro en `api/routines/_ai.js` preservando el reembolso `status='failed'`.
- [ ] 4. Integrar Panel Admin (`#view-admin`) en `index.html`, `styles.css` y `script.js` con visibilidad restringida a admin y limpieza en `clearLocalAccountState()`.
- [ ] 5. Registrar `admin-core.js` en `build.js`, `sw.js` (`gym-rutina-v39`) y actualizar tests de smoke/SW.
- [ ] 6. Añadir tests unitarios (`tests/admin-core.test.js`), de contratos y logging seguro (`tests/admin-endpoints.test.js`), y extender E2E (`e2e/vigor.e2e.mjs`).
- [ ] 7. Ejecutar `node --check script.js`, `npm test`, `npm run build`, `npm run test:e2e`, auditar con `worker-ro`, archivar OpenSpec, mergear/pushear a `origin/main` y limpiar worktree/rama.
- [ ] 8. Ejecutar verificación en vivo (Capa D) en `https://vigorgym.pages.dev` (incluyendo `barcode-food` con EAN real) y confirmar `0` filas residuales en Supabase.
