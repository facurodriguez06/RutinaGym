# Gemini Project Instructions (`GEMINI.md`)

## Stack & Layout

- **Frontend**: Vanilla JavaScript (`script.js`), HTML (`index.html`), custom CSS (`styles.css`), offline Tailwind (`tailwind.min.js`), Lucide Icons (`lucide.min.js`), Service Worker (`sw.js`).
- **Build & Static Output**: `build.js` copies web assets and generates `config.js` into `www/` (deployed via Cloudflare Pages / Capacitor).
- **Backend / Sync**: Direct Supabase REST API from the client (`config.js` / `script.js`), with optional local Node server (`server.js`) and serverless handler (`api/state.js`, `api/_supabase.js`).
- **Mobile**: Capacitor 8 (`capacitor.config.json`, `android/`, `ios/`).
- **Tests**: Node.js 22 built-in test runner (`tests/*.test.js`).

## Commands

- **Unit Tests**: `npm test` (`node --test`)
- **Build**: `npm run build` (`node build.js`)
- **Syntax Check**: `node --check script.js`
- **Local Dev Server**: `npm start` (`node server.js`)

## Mandatory `/feature` Workflow

All features, bugfixes, and refactors follow the OpenSpec + Superpowers + Git Worktree workflow:

1. **Plan & Worktree (`openspec-worktree-planner`)**: Analyze brownfield code, generate OpenSpec artifacts under `openspec/changes/<change-name>/`, and create an isolated Git worktree at `../wt-<change-name>`.
2. **TDD Implementation (`superpowers-tdd-codex`)**: Execute atomic tasks inside `../wt-<change-name>` following strict Red -> Green -> Refactor with `npm test` and `npm run build`.
3. **Dual Audit (`superpowers-dual-audit`)**: Run Gemini spec verification + OpenRouter `:free` diff quality audit before merging into `main`, archiving the OpenSpec change, and removing the worktree.
