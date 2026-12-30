# Propuesta: Panel Admin (`invite_codes` y estados de cuenta) + diagnóstico seguro de IA

## Resumen
Incorporar un Panel Admin mínimo y seguro en VIGOR para gestionar códigos de invitación (`public.invite_codes`) y el estado operativo de cuentas (`public.profiles`: `active` / `suspended`, incluyendo aprobación desde `pending`), añadir logging estructurado y libre de secretos ante fallos de proveedores de IA en `api/routines/_ai.js`, y cerrar la verificación real en vivo de `GET /api/barcode-food`.

## Objetivos
- Crear `admin-core.js` (UMD puro) para generación segura de códigos (`crypto.getRandomValues`), validación de entradas, cálculo/filtrado de estados y reglas de transición de cuentas (bloqueando auto-suspensión y suspensión de administradores).
- Exponer endpoints admin runtime-agnostic con triple adaptador (`api/admin/*`, `functions/api/admin/*`, `server.js`) sin `Buffer` ni imports transitivos de `api/_auth.js`.
- Enforcer fail-closed estricto: `401` sin JWT o JWT inválido, `403` si el perfil no está activo o no es `admin`, `200`/`201` solo para admin activo (`is_admin()`).
- Integrar el Panel Admin en la UI (`#view-admin`) bajo *Flat Precision*, visible únicamente para administradores y con limpieza completa en `clearLocalAccountState()`.
- Emitir `console.warn` estructurado y no sensible en `api/routines/_ai.js` cuando falle Gemini u OpenRouter, manteniendo intacto el reembolso `status='failed'` (`status=eq.pending`).
- Verificar en 4 capas (unitarias, contratos, E2E Playwright y en vivo en `https://vigorgym.pages.dev`, incluyendo `GET /api/barcode-food` con un EAN real).

## Base de datos
No requiere migración SQL: `public.invite_codes` ya cuenta con todas las columnas (`code`, `label`, `created_by`, `max_uses`, `uses_count`, `expires_at`, `revoked`, `created_at`), índice `idx_invite_codes_created_by` y políticas RLS basadas en `public.is_admin()`. `public.profiles` tiene `CHECK (status IN ('active', 'suspended'))` y `trg_profiles_protect_privileged` que restringe modificaciones de `status`/`role` a `service_role`.

## Fuera de alcance
- Modificar o eliminar cuentas o códigos de invitación reales en producción.
- Cambiar `android/gradle.properties`, targets nativos de iOS (`VigorWidgets`, `DynamicIsland`) o scripts históricos en raíz.
- Configurar `OPENROUTER_API_KEY` en producción.
