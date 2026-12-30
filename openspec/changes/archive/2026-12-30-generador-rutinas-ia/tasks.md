# Tareas: generador-rutinas-ia

- [x] 1. Crear migración SQL `supabase/migrations/20261230_generador_rutinas_ia.sql` (y endurecimiento `20261230_generador_rutinas_ia_hardening.sql`) y documentación `docs/ai-routine-setup.md`.
- [x] 2. Implementar `ai-routine-core.js` con TDD estricto (`tests/ai-routine-core.test.js`): validación `generate`/`refine`, selección de catálogo para prompt, prompts en español, grounding estricto por equipamiento y tope de 12 ejercicios/día.
- [x] 3. Implementar backend triple adaptador (`api/routines/_ai.js`, `api/routines/generate.js`, `functions/api/routines/generate.js`, ruta en `server.js`) con TDD estricto (`tests/ai-routine-endpoints.test.js`), sin importar `api/_auth.js`, usando `x-goog-api-key` y `service_role` para transicionar el cupo.
- [x] 4. Actualizar frontend (`index.html`, `styles.css`, `script.js`), `build.js`, `sw.js` (`gym-rutina-v36`), `tests/smoke.test.js` y `tests/sw-cache.test.js` eliminando llamadas directas del navegador a Gemini y limpiando el borrador al cerrar sesión.
- [x] 5. Verificar sintaxis, `npm test` (237/237), `npm run build`, auditoría dual (`worker-ro` + fixes), aplicar migraciones en `gyocrhodtttlmgkszpeh`, verificar RLS/grants y `get_advisors`, archivar OpenSpec, mergear/pushear y verificar deploy en producción.
