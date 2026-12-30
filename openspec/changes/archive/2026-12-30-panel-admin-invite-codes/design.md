# Diseño

## Contexto
En `gyocrhodtttlmgkszpeh`, `public.is_admin()` ya es `SECURITY DEFINER` con `EXECUTE` revocado a `anon` y verifica `role = 'admin' AND status = 'active'` para `auth.uid()`. Las políticas RLS de `invite_codes` ya permiten CRUD a admins autenticados, mientras que `profiles` mantiene RLS owner-only y protege `role`/`status` vía trigger para `service_role`.

## Decisiones
- **`admin-core.js` (UMD puro)**: sin `Buffer` ni builtins de Node. Usa `globalThis.crypto.getRandomValues` con alfabeto no ambiguo de 32 caracteres (`byte & 31`, cero sesgo de módulo) para producir códigos `VIGOR-XXXX-XXXX` (40 bits de entropía).
- **Triple adaptador runtime-agnostic (`api/admin/_admin.js`)**: no importa `api/_auth.js` ni usa `Buffer`. Extrae el Bearer JWT localmente y delega `authImpl`, `fetchImpl` y `readBody`.
  - `invite_codes`: se consulta/inserta/actualiza usando el JWT del admin autenticado para que RLS `is_admin()` actúe como defensa en profundidad.
  - `profiles`: se consulta/actualiza con `SUPABASE_SERVICE_ROLE_KEY` solo después de validar admin activo en servidor, exponiendo únicamente campos no sensibles y rechazando cualquier modificación que no sea `status`.
- **Protecciones de cuenta**:
  - Bloquea auto-modificación (`SELF_STATUS_CHANGE_FORBIDDEN`, `409`).
  - Bloquea suspensión de cuentas administradoras (`ADMIN_PROTECTED`, `409`).
  - Soporta transiciones `pending → active`, `pending → suspended`, `active → suspended`, `suspended → active`.
- **Diagnóstico seguro en `api/routines/_ai.js`**: `logAiProviderFailure` emite solo `{ provider, mode, reason, status }` (`http_error`, `timeout`, `network_error`, `empty_response`, `invalid_json`, `schema_invalid`) sin claves, prompts, notas ni cuerpo de respuesta.
- **UI Flat Precision (`#view-admin`)**: dos pestañas (`Códigos de invitación` y `Cuentas`), paridad claro/oscuro, sin emojis ni gradientes, renderizado seguro vía DOM APIs, confirmación inline antes de suspender, y wipe total en `clearLocalAccountState()`.
