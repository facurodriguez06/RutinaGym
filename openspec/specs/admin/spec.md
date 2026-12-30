# Especificación: Administración (`invite_codes` y estados de cuenta)

## Requisitos

### Control de acceso fail-closed
- Todos los endpoints `/api/admin/*` DEBEN responder:
  - `401` si falta el header `Authorization: Bearer <jwt>` o el JWT es inválido/expirado.
  - `403` si el perfil del usuario no está en estado `'active'` (`suspended` / `pending`).
  - `403` si el usuario activo no tiene `role === 'admin'`.
  - `200`/`201` únicamente para un usuario con `role === 'admin'` y `status === 'active'`.
- Los handlers bajo `functions/api/admin/` y `api/admin/_admin.js` NO DEBEN usar `Buffer` ni importar `api/_auth.js`.

### Gestión de códigos de invitación (`/api/admin/invite-codes`)
- `GET /api/admin/invite-codes`: lista hasta 200 códigos ordenados por `created_at` descendente con filtros opcionales `status` (`all`, `active`, `revoked`, `expired`, `exhausted`) y búsqueda `q` (por código o etiqueta).
- `POST /api/admin/invite-codes`: valida `count` (`1..20`), `label` (`<= 80` chars, sin HTML ni control chars), `maxUses` (`1..1000`) y expiración opcional (`expiresInDays` `1..365` o `expiresAt` ISO futuro hasta 365 días). Genera códigos `VIGOR-XXXX-XXXX` con entropía criptográfica (`crypto.getRandomValues`) y sin sesgo de módulo.
- `PATCH /api/admin/invite-codes/:code`: acepta exclusivamente `{ revoked: boolean }`. Devuelve `404` si el código no existe.

### Gestión de estados de cuenta (`/api/admin/users`)
- `GET /api/admin/users`: devuelve hasta 200 perfiles con campos no sensibles (`id`, `displayName`, `role`, `status`, `trainingMode`, `createdAt`, `updatedAt`).
- `PATCH /api/admin/users/:id`: acepta exclusivamente `{ status: 'active' | 'suspended' }`. Rechaza cualquier intento de modificar `role` u otros campos.
- DEBE rechazar con `409 SELF_STATUS_CHANGE_FORBIDDEN` cualquier cambio de estado sobre la propia cuenta del admin autenticado.
- DEBE rechazar con `409 ADMIN_PROTECTED` cualquier intento de suspender una cuenta con `role === 'admin'`.

### Diagnóstico seguro de IA
- Ante error HTTP, timeout, error de red, respuesta vacía o JSON/esquema inválido en Gemini u OpenRouter, `api/routines/_ai.js` DEBE emitir `console.warn` estructurado con únicamente `{ provider, mode, reason, status }`, sin API keys, prompts, notas del usuario ni cuerpo de respuesta.
- DEBE mantener intacto el reembolso de cuota (`PATCH status='failed'` con `status=eq.pending`).

### Frontend (`#view-admin`)
- Oculto por defecto para usuarios no admin; `navigateTo('admin')` redirige a `routine` si no es admin.
- Cumple *Flat Precision*: Lucide icons, cero emojis, cero `bg-gradient`, paridad claro/oscuro, `390x844` sin overflow horizontal.
- Exige confirmación explícita antes de suspender una cuenta.
- `clearLocalAccountState()` limpia caches, selecciones, DOM y oculta los controles admin.
