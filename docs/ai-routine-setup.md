# Generador de Rutinas con IA (Fase 4)

## Migración en Supabase

Aplicar [20261230_generador_rutinas_ia.sql](../supabase/migrations/20261230_generador_rutinas_ia.sql) sobre la base de autenticación y catálogo (Fase 3).

La tabla `public.ai_routine_generations` registra cada intento de generación o refinamiento con RLS por propietario y verificación de `profiles.status = 'active'`.

- **Cuota diaria**: máximo 10 solicitudes no fallidas en una ventana móvil de 24 horas por usuario (`ERRCODE = 'VAI01'`).
- **Sin actualización ni borrado directo**: `authenticated` solo tiene `SELECT` e `INSERT` (columnas acotadas) para impedir evadir el límite diario. Solo el backend con `SUPABASE_SERVICE_ROLE_KEY` transiciona `pending -> completed | failed`. Al eliminar la cuenta, `ON DELETE CASCADE` borra los registros automáticamente.
- **Reembolso ante fallo total**: si Gemini y OpenRouter fallan o devuelven una respuesta inválida, el backend actualiza `status = 'failed'` para liberar el cupo.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `GEMINI_API_KEY` | Proveedor primario (`generativelanguage.googleapis.com`). |
| `GEMINI_MODEL` | Opcional. Por defecto `gemini-2.5-flash`. |
| `OPENROUTER_API_KEY` | Fallback automático opcional si Gemini devuelve error HTTP, timeout o JSON inválido. |
| `OPENROUTER_MODEL` | Opcional. Por defecto `nvidia/nemotron-3.5-super-vl:free`. |
| `SUPABASE_URL` | URL del proyecto Supabase (`gyocrhodtttlmgkszpeh`). |
| `SUPABASE_ANON_KEY` | Recomendada en entorno de build/frontend (`config.js`). En producción (`vigorgym.pages.dev`) ya está configurada. Si falta localmente en `.env`, los endpoints backend hacen fallback seguro a `SUPABASE_SERVICE_ROLE_KEY` como header `apikey` manteniendo `Authorization: Bearer <jwt>` para respetar RLS; solo se requiere en `.env` local para probar login/sesión desde `npm start`. |

## Endpoint

`POST /api/routines/generate` (disponible en `server.js`, `api/routines/generate.js` y `functions/api/routines/generate.js`).

- Requiere `Authorization: Bearer <jwt>` activo (`requireAuth: true`, incluso si `AUTH_REQUIRED=false`).
- Respuestas sin caché (`Cache-Control: no-store`).
- Modos soportados: `"generate"` y `"refine"`.
- Fundamenta cada ejercicio contra `CatalogCore.BASE_EXERCISES` y los `custom_exercises` activos del usuario autenticado (leídos con su propio JWT).
- Errores principales: `400` (payload inválido), `401` (`AUTH_REQUIRED`/`INVALID_TOKEN`), `403` (`ACCOUNT_SUSPENDED`), `413` (>32 KB), `429` (`AI_ROUTINE_RATE_LIMIT`), `502` (`INVALID_AI_RESPONSE` / `AI_PROVIDER_UNAVAILABLE`), `503` (`AI_CONFIG_MISSING`).

## Integración con Fase 3

El borrador devuelto usa el esquema compatible con `CatalogCore.validateRoutineBlock` y `RoutineBuilder.validateDraft`. Desde `#ai-routine-view` el usuario puede:

1. **Refinar** la propuesta mediante `mode: "refine"`.
2. **Editar en Constructor** (`openRoutineBuilderDraft(draft)` en `#routine-workbench`).
3. **Guardar y activar** directamente con `source: "ai"`.
