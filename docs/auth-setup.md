# Configuración de Autenticación Multiusuario, RLS e Invitaciones

Guía paso a paso para habilitar Supabase Auth, registro por invitación, Row Level Security (RLS) y migración no destructiva de los datos históricos de Facu y Alma.

---

## 1. Variables de entorno

Configura las siguientes variables en tu entorno local (`.env`), en Cloudflare Pages / Vercel y en tu pipeline de build:

```env
SUPABASE_URL=https://gyocrhodtttlmgkszpeh.supabase.co
SUPABASE_ANON_KEY=tu_anon_key_aqui
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_aqui
AUTH_REQUIRED=false
LEGACY_CLAIM_ENABLED=true
```

> **Seguridad crítica (`SUPABASE_SERVICE_ROLE_KEY`)**:
> - `SUPABASE_SERVICE_ROLE_KEY` **debe mantenerse exclusivamente en el servidor** (funciones serverless `/api/*`, `functions/api/*` y `server.js`).
> - Nunca la incluyas en `config.js`, en variables públicas del cliente ni en el bundle de Capacitor (`www/`).
> - El frontend y la app móvil utilizan `SUPABASE_ANON_KEY` junto con el JWT de sesión del usuario autenticado; RLS se encarga de aislar los datos por usuario.

Durante la transición:
1. Mantén `AUTH_REQUIRED=false` y `LEGACY_CLAIM_ENABLED=true` mientras aplicas la migración SQL y migras las cuentas de Facu y Alma.
2. Una vez completada la migración, cambia `AUTH_REQUIRED=true` (y opcionalmente `LEGACY_CLAIM_ENABLED=false`) en producción.

---

## 2. Aplicar la migración SQL en Supabase

1. Abre el **SQL Editor** en el panel de tu proyecto de Supabase.
2. Ejecuta primero `supabase/migrations/20261212_nutrition_tables.sql` (si aún no fue aplicada).
3. Ejecuta el contenido completo de [`supabase/migrations/20261214_multiusuario_auth_rls.sql`](../supabase/migrations/20261214_multiusuario_auth_rls.sql).

La migración es **100% idempotente** y crea o actualiza:
- `public.profiles` (con preferencias de tema, acento, unidad, modo de entrenamiento, rol y estado).
- `public.invite_codes` y las funciones RPC atómicas `consume_invite_code` / `release_invite_code` (restringidas a `service_role`).
- Columna `auth_user_id` con `ON DELETE CASCADE` hacia `auth.users(id)` (cumplimiento de eliminación total de cuenta para Google Play Store) y trigger de sincronización automática.
- Políticas RLS estrictas por operación (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) usando `auth.uid()`.
- Función auxiliar `public.claim_legacy_user_data(p_legacy_key, p_target_user_id)` para reclamar datos históricos sin pérdidas.

---

## 3. Crear códigos de invitación

Antes de que nuevos usuarios puedan registrarse, crea códigos en `public.invite_codes` desde el **SQL Editor** de Supabase (o mediante un endpoint autenticado como administrador):

```sql
INSERT INTO public.invite_codes (code, label, max_uses, expires_at)
VALUES
  ('VIGOR-FACU', 'Acceso inicial Facu', 1, NULL),
  ('VIGOR-ALMA', 'Acceso inicial Alma', 1, NULL),
  ('VIGOR-BETA-01', 'Invitación beta', 5, now() + interval '30 days')
ON CONFLICT (code) DO NOTHING;
```

Campos útiles:
- `max_uses`: cantidad máxima de registros permitidos con ese código.
- `expires_at`: fecha límite (`NULL` para no expirar).
- `revoked`: cambia a `true` para invalidar un código inmediatamente.

---

## 4. Migrar datos históricos de Facu y Alma (sin pérdida de datos)

1. Registra la cuenta real de **Facu** y la cuenta real de **Alma** en la aplicación usando sus códigos de invitación (por ejemplo `VIGOR-FACU` y `VIGOR-ALMA`).
2. Obtén sus `UUID` reales en **Authentication → Users** dentro del panel de Supabase.
3. Ejecuta la siguiente transacción en el **SQL Editor** reemplazando `<UUID_AUTH_FACU>` y `<UUID_AUTH_ALMA>`:

```sql
BEGIN;
  -- Reclamar historial, rutinas, pesos, hidratación, gamificación y nutrición de Facu
  SELECT public.claim_legacy_user_data('facu', '<UUID_AUTH_FACU>'::uuid);
  SELECT public.claim_legacy_user_data('197ab9a4-e3e6-40d3-8b61-55b3da6c1085', '<UUID_AUTH_FACU>'::uuid);

  -- Reclamar historial, rutinas, pesos, hidratación, gamificación y nutrición de Alma
  SELECT public.claim_legacy_user_data('alma', '<UUID_AUTH_ALMA>'::uuid);
  SELECT public.claim_legacy_user_data('197ab9a4-e3e6-40d3-8b61-55b3da6c108a', '<UUID_AUTH_ALMA>'::uuid);
COMMIT;
```

4. Verifica que los registros de `routines`, `training_history`, `gamification`, `water_state`, `nutrition_goals` y `nutrition_meals` muestren `auth_user_id` asignado a los nuevos UUIDs.
5. Finalmente, actualiza las variables de entorno en producción a `AUTH_REQUIRED=true` y `LEGACY_CLAIM_ENABLED=false`.

---

## 5. Promover un usuario a administrador

Para otorgar permisos de administración (necesarios para gestionar códigos de invitación bajo RLS), ejecuta en el **SQL Editor** de Supabase con el UUID del usuario en `auth.users`:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = 'REEMPLAZAR_CON_UUID_DEL_USUARIO';
```

Para verificar el cambio:

```sql
SELECT id, display_name, role, status
FROM public.profiles
WHERE role = 'admin';
```
