# Diseño

## Contexto
VIGOR ya guarda `weights`, `completed_sets`, `routine_id` y `exercise_snapshots` en `training_history`, y renderiza gráficos de volumen general dentro de `#view-stats`.

## Decisiones
- **`progression-core.js` (UMD puro)**: reutilizable en Node y navegador sin builtins de Node. Acepta `trainingHistory` tanto en formato mapa por fecha como en arreglo de filas DB.
- **Identidad resiliente**: prioriza `exerciseSnapshots[slot][key].exerciseId` y su `exerciseName` guardado; si la fila es legacy sin snapshot, intenta resolver contra `routines` / `routineData` y `CatalogCore.resolveExerciseByLegacyName`.
- **1RM estimado seguro (Epley)**:
  - `reps === 1` → `peso`.
  - `2 <= reps <= 12` → `round1(peso * (1 + reps / 30))`.
  - `null` si `peso <= 0`, `reps <= 0`, `reps > 12`, no finito/no entero, `equipment === 'peso_corporal'` o repeticiones por tiempo (`"30s"`, `"1 min"`, `"seg"`).
- **Enriquecimiento retrocompatible de snapshots**: `snapshotWorkoutSet()` añade `reps` y `equipment` a nuevos registros sin romper lecturas existentes.
- **Perfiles no activos en `_auth.js`**: `suspended` → `403 ACCOUNT_SUSPENDED`; cualquier otro estado distinto de `active` (ej. `pending`) → `403 ACCOUNT_INACTIVE`.
- **Suite E2E aislada (`npm run test:e2e`)**: `playwright.config.mjs` usa `e2e/*.e2e.mjs` y el Chromium ya cacheado localmente para mantener `npm test` (`node --test`) veloz e independiente.
