# Tasks: `escaner-nutricional-ia-y-calorias`

- [x] 1.1 Create pure nutrition domain & AI normalization module
  - Target files: `tests/nutrition-core.test.js`, `nutrition-core.js`
  - Failing test first: write `tests/nutrition-core.test.js` testing proportional gram recalculation, total aggregation across items and daily dates, AI JSON validation/normalization (markdown-fenced JSON, malformed JSON, empty/non-food responses), and meal CRUD/repeat helpers; run `npm test` to confirm RED.
  - Verification: `node --check nutrition-core.js && npm test`

- [x] 2.1 Implement secure `/api/analyze-food` serverless handler, `server.js` route, and `.env.example`
  - Target files: `tests/analyze-food.test.js`, `api/analyze-food.js`, `server.js`, `.env.example`
  - Failing test first: write `tests/analyze-food.test.js` covering 405/400/413/503/422 responses, Gemini Vision primary call, and OpenRouter fallback on Gemini 429/error; run `npm test` to confirm RED.
  - Verification: `node --check api/analyze-food.js && node --check server.js && npm test`

- [x] 3.1 Add Supabase migration and extend `api/state.js` persistence for `nutrition_goals` and `nutrition_meals`
  - Target files: `tests/nutrition-persistence.test.js`, `supabase/migrations/20261212_nutrition_tables.sql`, `api/state.js`
  - Failing test first: write `tests/nutrition-persistence.test.js` testing GET/POST nutrition state handling and graceful degradation when nutrition tables are absent; run `npm test` to confirm RED.
  - Verification: `node --check api/state.js && npm test`

- [x] 4.1 Implement Nutrition tab, live camera viewfinder, canvas compression, interactive review modal, Supabase client sync, iOS plist update, `build.js` & `sw.js`
  - Target files: `index.html`, `script.js`, `styles.css`, `build.js`, `sw.js`, `ios/App/App/Info.plist`, `tests/smoke.test.js`
  - Failing test first: extend `tests/smoke.test.js` asserting `#view-nutrition`, `#food-scanner-modal`, `navigateTo('nutrition')` wiring, `nutrition-core.js` inclusion in `build.js` & `index.html`, and zero emojis/gradients in nutrition UI; run `npm test` to confirm RED.
  - Verification: `node --check script.js && node --check build.js && npm test && npm run build`
