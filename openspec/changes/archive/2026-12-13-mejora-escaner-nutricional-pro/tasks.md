# Tasks: mejora-escaner-nutricional-pro

## Wave A (Parallel Disjoint Modules)
- [x] 1.1 Write failing unit tests in `tests/nutrition-core.test.js` for `validateItemCalories` (`4P+4C+9G`), `suggestedAddons[]`, `classifyMealTypeByHour`, `applyPortionMultiplier`, `toggleSuggestedAddon`, `mergeActiveAddons`, and `normalizeOpenFoodFactsProduct`. Run `node --test tests/nutrition-core.test.js` (observe Red).
- [x] 1.2 Implement those utilities and extend `normalizeNutritionAnalysis` in `nutrition-core.js`; verify `node --test tests/nutrition-core.test.js` and `npm test` pass (Green + Refactor).

- [x] 2.1 Write failing tests in `tests/barcode-food.test.js` covering `GET /api/barcode-food` validation (`400`, `405`, `OPTIONS`), Open Food Facts `200` hit, `404 PRODUCT_NOT_FOUND`, and `502`/`504` upstream failure for both `api/barcode-food.js` and `functions/api/barcode-food.js`.
- [x] 2.2 Implement `api/barcode-food.js` and `functions/api/barcode-food.js`; verify `node --test tests/barcode-food.test.js` and `npm test` pass.

- [x] 3.1 Write failing tests in `tests/barcode-scanner.test.js` for `isValidEan13`, `isValidUpcA`, synthetic EAN-13 grayscale scanline decoding (`decodeEan13FromGrayscaleRow`), and `detectBarcodeFromCanvas`.
- [x] 3.2 Implement zero-dependency `barcode-scanner.js` (UMD); verify `node --test tests/barcode-scanner.test.js` passes.

## Wave B (Sequential after Wave A)
- [x] 4.1 Write failing tests in `tests/analyze-food.test.js` and `tests/cf-analyze-food.test.js` for `mode: "label"`, `mode: "text"`, `mode: "refine"`, upgraded `plate` prompt hints, `4P+4C+9G` calorie correction, and `GET /api/barcode-food` routing in `server.js`.
- [x] 4.2 Update `api/analyze-food.js`, `functions/api/analyze-food.js`, and `server.js`; verify full `npm test` passes.

## Wave C (Sequential after Wave B)
- [x] 5.1 Update `tests/smoke.test.js` and `tests/hardening-regression.test.js` with failing assertions for `barcode-scanner.js` asset wiring (`build.js`, `sw.js`, `index.html`), multimode camera UI, zoom/torch controls, staged progress messages, `"Describir comida"` + text/voice step, portion multipliers, `suggestedAddons` toggles, and `mode: "refine"` UI wiring.
- [x] 5.2 Implement UI and frontend integration in `index.html`, `styles.css`, `script.js`, `build.js`, and `sw.js` (bump to `gym-rutina-v30` and `styles.css?v=12`, preserving all iOS camera & viewport fixes); verify `node --check script.js && node --check nutrition-core.js && node --check barcode-scanner.js && npm test && npm run build`.
