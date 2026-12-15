# duo Specification

## Purpose

TBD - created by archiving change modo-solo-y-duo. Update Purpose after archive.

## Requirements

### Requirement: Solo/Dúo Database Schema, Atomic Pairing & RLS Isolation
`supabase/migrations/20261215_modo_solo_y_duo.sql` MUST define `onboarding_completed boolean NOT NULL DEFAULT false` on `public.profiles`, `public.duo_links` (enforcing `user_a <> user_b`, one `'active'` link per user, and `ON DELETE CASCADE`), `public.duo_invites` (`ON DELETE CASCADE`/`SET NULL`), atomic `join_duo_with_code(p_code, p_joining_user_id)` (`service_role` only), and strict RLS policies preventing access to unrelated users' links, invites, `role`, or private nutrition records.

#### Scenario: Partner deleted account cascades cleanly
- **WHEN** a user inside an active `duo_links` relationship deletes their account
- **THEN** `ON DELETE CASCADE` removes their links/invites cleanly without corrupting the former partner's history or routines

### Requirement: Authenticated Duo APIs & Fail-Closed Partner Workout Sync
`api/duo/` and `functions/api/duo/` (plus `server.js`) MUST expose `GET /api/duo/status`, `POST /api/duo/onboarding`, `POST /api/duo/invite`, `POST /api/duo/join`, and `POST /api/duo/unlink` enforcing active JWT auth (`verifyRequestAuth(..., { requireAuth: true })`). `/api/state` MAY expose workout tables (`routines`, `training_history`, `gamification`, `water_state`) for an actively linked partner (`status = 'active'`) while rejecting unlinked or unlinked-after-`unlink` requests (`403`) and keeping `nutrition_meals`/`nutrition_goals` strictly private to `auth.uid()`.

#### Scenario: Unlinking immediately revokes partner access and preserves history
- **WHEN** either partner calls `POST /api/duo/unlink`
- **THEN** both profiles return to `training_mode = 'solo'`, all training/nutrition history stays intact, and subsequent partner `/api/state` requests return HTTP `403`

### Requirement: Onboarding, Clean Solo UI, Dynamic Partner Switch & Legacy Compatibility
`duo-core.js`, `index.html`, `styles.css`, and `script.js` MUST present a 1-step onboarding modal when `onboarding_completed === false`, hide all partner switches/badges in Solo or unlinked Duo mode, display real `display_name` and `accent_color` for any active Duo, preserve historical `facu_trained` / `alma_trained` rendering, and provide Solo/Dúo switching and confirmed unlink inside `#account-settings-modal` in Flat Precision style (Lucide icons, zero emojis, zero violet/cyan gradients).

#### Scenario: Solo mode keeps UI clean without partner clutter
- **WHEN** an authenticated user is in `training_mode = 'solo'` or unlinked `duo`
- **THEN** header/view partner toggles and Facu/Alma badges remain hidden while workout, water, stats, and nutrition flows work normally
