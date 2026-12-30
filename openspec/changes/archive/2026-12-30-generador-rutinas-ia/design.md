# Diseño

## Contexto
VIGOR ya cuenta con `CatalogCore`, `RoutineBuilder`, autenticación JWT (`verifyRequestAuth`), `public.custom_exercises` con RLS estricta y patrón de triple adaptador (`server.js`, `api/`, `functions/api/`).

## Decisiones
- **Núcleo puro UMD (`ai-routine-core.js`)**: comparte validación de requests (`generate`/`refine`), armado de catálogo para prompt, prompts en español y normalización/grounding estricto contra `allowedExercises` entre navegador, Node y Cloudflare Pages Workers.
- **Triple adaptador runtime-agnostic (`api/routines/_ai.js`)**: sin `Buffer` ni builtins exclusivos de Node. Usa `globalThis.crypto.randomUUID()`, `fetchImpl` con `AbortController` timeout, JWT del titular para consultar `custom_exercises` e insertar/actualizar su cupo en `ai_routine_generations`.
- **Cuota en Postgres (`public.ai_routine_generations`)**: trigger `BEFORE INSERT` con `FOR NO KEY UPDATE` sobre `public.profiles` (`status = 'active'`), límite de 10 registros no fallidos en las últimas 24 h (`ERRCODE 'VAI01'`) y cota `pg_column_size(input_summary) <= 2048`. Sin `GRANT UPDATE` ni `GRANT DELETE` para `authenticated` (impide evasión de cuota vía Data API); solo el backend con `SUPABASE_SERVICE_ROLE_KEY` transiciona `pending -> completed | failed`, y el borrado de cuenta cascada vía `ON DELETE CASCADE`.
- **Reembolso ante fallo total**: si Gemini y OpenRouter fallan o devuelven salida inválida/no grounded, el slot se marca `status = 'failed'` y el endpoint responde `502`.
- **Frontend Flat Precision**: elimina llamadas directas a `generativelanguage.googleapis.com` desde el navegador, agrega formulario estructurado + preview editable/refinable + integración directa con `openRoutineBuilderDraft(draft)`.
