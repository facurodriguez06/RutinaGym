# Propuesta: Progresión y analítica por `exerciseId` + suite E2E Playwright

## Resumen
Incorporar analítica y progresión por ejercicio (`progression-core.js` + panel Flat Precision en `#view-stats`) usando `training_history.exercise_snapshots`, reforzar el rechazo `403` para perfiles no activos en `_auth.js`, y añadir una batería de verificación de 4 capas incluyendo suite E2E determinista con Playwright (`npm run test:e2e`).

## Objetivos
- Agrupar sesiones y series por `exerciseId` preservando nombres históricos ante ejercicios personalizados renombrados/eliminados o rutinas con `deleted_at`, con fallback seguro para registros legacy.
- Calcular 1RM estimado (Epley 1–12 reps, exacto en 1 rep, `null` para series fuera de rango, peso corporal o por tiempo), PRs (peso, 1RM estimado, volumen por sesión) y tendencia cronológica.
- Endurecer `api/_auth.js` y `functions/api/_auth.js` para rechazar cualquier `profiles.status !== 'active'` con `403` (alineado con RLS).
- Agregar tests unitarios (`Capa A`), de contrato/integración (`Capa B`), E2E con Playwright sobre `www/` (`Capa C`) y smoke autenticado en producción con usuario descartable y cleanup verificado (`Capa D`).

## Base de datos
No requiere migración SQL: `training_history.exercise_snapshots` (`jsonb`) y la lectura de hasta 120 sesiones en `api/state.js` ya están disponibles en producción.

## Fuera de alcance
- Cambios en `android/gradle.properties`, targets nativos de iOS (`VigorWidgets`, `DynamicIsland`) y scripts históricos en raíz.
