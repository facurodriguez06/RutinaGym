# auth Specification

## Purpose

TBD - created by archiving change multiusuario-auth-invitaciones. Update Purpose after archive.

## Requirements

### Requirement: Private Multi-User Database Schema, RLS, and Legacy Claim Migration
The repository MUST provide an idempotent SQL migration `supabase/migrations/20261214_multiusuario_auth_rls.sql` defining `public.profiles` (`id uuid primary key references auth.users(id) on delete cascade`), `public.invite_codes` (`code text primary key`), atomic `public.consume_invite_code(p_code text)`, `ON DELETE CASCADE` `user_id` associations across workout and nutrition tables, strict `auth.uid()` RLS policies preventing cross-user access, and a documented non-destructive claim/backfill section for Facu & Alma historical data.

#### Scenario: Cascade deletion & RLS isolation
- **WHEN** the migration SQL is applied in Supabase
- **THEN** all user-owned tables enforce RLS scoped to `auth.uid()` and cascade-delete on `auth.users` deletion

### Requirement: Invite-Only Registration, JWT Auth Middleware, and Account Deletion
The backend MUST provide `api/_auth.js` (`verifyRequestAuth`, `resolveCorsHeaders`), `POST /api/auth/register-invite` (atomic invite validation for nonexistent, revoked, expired, exhausted codes + Supabase user/profile creation), and `DELETE /api/auth/account` (strict JWT required, deletes Supabase user triggering cascade), across Node serverless (`api/`), `server.js`, and Cloudflare Pages Functions (`functions/api/`). Authenticated `/api/state` requests MUST scope all reads and writes to the authenticated `user.id` and reject `status === 'suspended'` users with HTTP `403`.

#### Scenario: User A cannot access User B data and suspended users get 403
- **WHEN** an authenticated request from User A calls `GET/POST /api/state` or when a suspended user calls any protected endpoint
- **THEN** `/api/state` restricts queries and writes strictly to `auth.user.id` and suspended users receive HTTP `403` (`ACCOUNT_SUSPENDED`)

### Requirement: Service Worker API Cache Exclusion
`sw.js` MUST NEVER read from or write to Cache Storage for `/api/*`, non-GET requests, or Supabase `/auth/v1/*` / `/rest/v1/*` endpoints, preventing cross-account response leaks on shared devices.

#### Scenario: Auth or API request bypasses cache
- **WHEN** `sw.js` intercepts `/api/state`, `/api/auth/account`, or `/auth/v1/token`
- **THEN** it performs a direct network `fetch` without writing to `CACHE_NAME`

### Requirement: Per-User Theme & Play Store Privacy Compliance UI
`auth-core.js`, `index.html`, `styles.css`, and `script.js` MUST render a flat-precision Login/Invite-Register view (zero emojis, zero violet/cyan gradients) with a Privacy Policy modal in Spanish, per-user Dark/Light toggle and 6 curated accent presets (including `#10b981` and sage `#5F7A61`) synced to `profiles`, `Authorization: Bearer <token>` on `/api/*` requests, and confirmed Logout + Delete Account flows wiping local state.

#### Scenario: User logs out or deletes account
- **WHEN** the user confirms "Cerrar sesión" or "Eliminar mi cuenta y datos"
- **THEN** JWT session and sensitive user-scoped `localStorage` keys are wiped via `AuthCore.sanitizeSensitiveLocalStorageKeys`
