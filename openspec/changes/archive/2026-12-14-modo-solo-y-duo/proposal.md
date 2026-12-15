# Proposal: modo-solo-y-duo

## Why
After introducing private multi-user authentication and RLS, new users still see hardcoded Facu/Alma switches and lack an onboarding flow to choose **Solo** vs **Dúo** training or pair securely with an arbitrary training partner via short invite codes.

## What Changes
- **SQL Migration & RLS (`supabase/migrations/20261215_modo_solo_y_duo.sql`, `docs/duo-setup.md`)**: Add `onboarding_completed` on `public.profiles`, `public.duo_links` (one active link per user, no self-linking, `ON DELETE CASCADE`), `public.duo_invites` (`DUO-XXXX` without ambiguous `0/O/1/I`, 24h TTL, `ON DELETE CASCADE`/`SET NULL`), atomic `join_duo_with_code(p_code, p_joining_user_id)`, strict RLS + safe partner public summary helper, and commented SQL linking Facu & Alma cleanly.
- **Pure Modular Logic (`duo-core.js`)**: UMD module for code generation/normalization/validation, invite validation, onboarding & Duo UI visibility rules, dynamic partner slot labels/colors (`display_name`, `accent_color`), and legacy Facu/Alma compatibility.
- **Duo Backend Endpoints & `/api/state` Scoping (`api/duo/*`, `functions/api/duo/*`, `api/state.js`, `server.js`)**: Fail-closed JWT endpoints (`GET /api/duo/status`, `POST /api/duo/onboarding`, `POST /api/duo/invite`, `POST /api/duo/join`, `POST /api/duo/unlink`), active-partner workout sync in `/api/state` (strict `403` when unlinked or on partner nutrition), and `sw.js` `gym-rutina-v33` bundling `duo-core.js`.
- **Onboarding & Dynamic Solo/Dúo UI (`index.html`, `styles.css`, `script.js`, `build.js`)**: 1-step onboarding modal (Solo vs Dúo + generate/join/skip), clean Solo mode hiding partner switches, dynamic active Duo UI replacing hardcoded "Facu"/"Alma", **Modo de entrenamiento** section inside `#account-settings-modal` with confirmed unlink, and full Facu/Alma historical compatibility.

## Rollback Plan
Changes live on isolated branch `feat/modo-solo-y-duo` inside `../wt-modo-solo-y-duo`. Reverting the merge commit cleanly restores pre-duo behavior without modifying native iOS/Android targets.
