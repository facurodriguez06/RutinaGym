# Configuración de Modo Solo, Modo Dúo y Onboarding

Guía paso a paso para aplicar la migración SQL de **Modo Solo / Dúo** en Supabase y vincular de forma limpia a Facu y Alma como el primer dúo activo.

---

## 1. Requisitos previos

1. Haber ejecutado previamente las migraciones base:
   - [`supabase/migrations/20261212_nutrition_tables.sql`](../supabase/migrations/20261212_nutrition_tables.sql)
   - [`supabase/migrations/20261214_multiusuario_auth_rls.sql`](../supabase/migrations/20261214_multiusuario_auth_rls.sql)
2. Mantener `SUPABASE_SERVICE_ROLE_KEY` exclusivamente en el backend (`/api/*`, `functions/api/*`, `server.js`), nunca en el bundle cliente (`www/`).

---

## 2. Aplicar la migración SQL en Supabase

1. Abre el **SQL Editor** en tu proyecto de Supabase.
2. Copia y ejecuta el contenido completo de [`supabase/migrations/20261215_modo_solo_y_duo.sql`](../supabase/migrations/20261215_modo_solo_y_duo.sql).

La migración es **100% idempotente** y configura:

- **`public.profiles.onboarding_completed`**: columna `boolean NOT NULL DEFAULT false` editable por el usuario dueño (manteniendo `role` y `status` bloqueados).
- **`public.duo_links`**: vínculos entre dos usuarios (`user_a <> user_b`, `ON DELETE CASCADE`), garantizando mediante índices parciales y el trigger `enforce_single_active_duo_link()` que ningún usuario tenga más de un vínculo `'active'` simultáneo.
- **`public.duo_invites`**: códigos de invitación Dúo con expiración, uso único y revocación.
- **`public.join_duo_with_code(p_code, p_joining_user_id)`**: función RPC atómica (`SECURITY DEFINER`, restringida a `service_role`) que bloquea la invitación `FOR UPDATE`, valida estado/expiración/auto-vínculo/disponibilidad, crea el vínculo `'active'` y actualiza ambos perfiles a `training_mode = 'duo'` y `onboarding_completed = true`.
- **RLS estricta**:
  - `duo_links` y `duo_invites` solo permiten lectura al usuario participante o creador y bloquean escrituras directas desde clientes.
  - `public.get_active_duo_partner_summary()` expone únicamente `(id, display_name, accent_color, weight_unit, training_mode)` del compañero activo (nunca `role`, `status`, email ni nutrición).
  - Políticas `SELECT` de solo lectura para el compañero activo en `routines`, `training_history`, `gamification` y `water_state`.
  - `nutrition_goals` y `nutrition_meals` permanecen estrictamente privadas para `auth.uid()`.

---

## 3. Vincular a Facu y Alma como primer Dúo activo

1. Verifica en **Authentication → Users** (o consultando `auth.users`) los UUIDs reales de Facu y Alma.
   - Si ya reclamaste sus cuentas con sus UUIDs históricos, corresponden a `'197ab9a4-e3e6-40d3-8b61-55b3da6c1085'` (Facu) y `'197ab9a4-e3e6-40d3-8b61-55b3da6c108a'` (Alma).
   - Si se registraron con otros UUIDs, reemplaza los valores en la transacción antes de ejecutarla.
2. Ejecuta en el **SQL Editor** de Supabase:

```sql
BEGIN;
  INSERT INTO public.duo_links (user_a, user_b, status)
  SELECT
    '197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid,
    '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid,
    'active'
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.duo_links dl
    WHERE dl.status = 'active'
      AND (
        dl.user_a IN ('197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid, '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid)
        OR dl.user_b IN ('197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid, '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid)
      )
  );

  UPDATE public.profiles
  SET training_mode = 'duo',
      onboarding_completed = true,
      display_name = COALESCE(NULLIF(display_name, ''), 'Facu'),
      updated_at = now()
  WHERE id = '197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid;

  UPDATE public.profiles
  SET training_mode = 'duo',
      onboarding_completed = true,
      display_name = COALESCE(NULLIF(display_name, ''), 'Alma'),
      updated_at = now()
  WHERE id = '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid;
COMMIT;
```

3. Verifica el resultado en el **SQL Editor**:

```sql
SELECT dl.id, dl.user_a, dl.user_b, dl.status, dl.created_at
FROM public.duo_links dl
WHERE dl.status = 'active';

SELECT id, display_name, training_mode, onboarding_completed, role, status
FROM public.profiles
WHERE id IN (
  '197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid,
  '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid
);
```
