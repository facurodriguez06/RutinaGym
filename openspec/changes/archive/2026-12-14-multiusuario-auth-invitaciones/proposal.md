# Proposal: multiusuario-auth-invitaciones

## Why
Currently Vigor stores and syncs training, hydration, and nutrition state without per-user Supabase Auth JWT verification or Row Level Security (RLS). Any client with the public anon key could access shared tables, there is no invite-only signup gate, and there is no Play Store–compliant account & cascade deletion flow or per-user visual theme/accent customization.

## What Changes
- **Database & RLS (`supabase/migrations/20261214_multiusuario_auth_rls.sql`)**: Idempotent SQL migration creating `public.profiles`, `public.invite_codes`, atomic `public.consume_invite_code`, `user_id ... ON DELETE CASCADE` foreign keys across training/nutrition tables, strict `auth.uid()` RLS policies, and a documented non-destructive legacy claim/backfill script for Facu & Alma.
- **Pure Auth & Theme Core (`auth-core.js`)**: UMD module for invite code validation, curated accent presets (6 harmonic flat-precision swatches including emerald and sage green `#5F7A61`, zero violet/cyan gradients), theme CSS variable mapping, JWT expiry/header helpers, Capacitor-safe CORS checks, and local storage cleanup on sign-out/account deletion.
- **Service Worker Cache Isolation (`sw.js`)**: Never cache `/api/*`, non-GET, or Supabase auth/rest requests; cache `auth-core.js`; bump `CACHE_NAME` to `"gym-rutina-v32"`.
- **Backend JWT Middleware & Endpoints (`api/_auth.js`, `api/auth/*`, `functions/api/auth/*`, `api/state.js`, `api/analyze-food.js`, `api/barcode-food.js`, `server.js`)**: `verifyRequestAuth` rejecting invalid/missing tokens (`401`) or suspended accounts (`403`), atomic `POST /api/auth/register-invite`, authenticated `DELETE /api/auth/account`, per-user `user_id` scoping on `/api/state`, Capacitor CORS headers (`capacitor://localhost`, `http://localhost`, `https://localhost`), and `AUTH_REQUIRED=false` compatibility default preserving all existing tests.
- **Frontend Auth, Privacy & Account Settings (`index.html`, `script.js`, `styles.css`, `build.js`)**: Clean login/invite-register gate, Spanish Privacy Policy modal, account settings modal (theme mode, 6 accent swatches synced to `profiles`, logout, and confirmed account deletion), `.env.example`, and `docs/auth-setup.md`.

## Rollback Plan
Changes live in isolated feature branch `feat/multiusuario-auth-invitaciones` inside `../wt-multiusuario-auth-invitaciones`; reverting the merge commit restores pre-auth behavior cleanly. Native `ios/App/VigorWidgets` and `android/` targets are untouched.
