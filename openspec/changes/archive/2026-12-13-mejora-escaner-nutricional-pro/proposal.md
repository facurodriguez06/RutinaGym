# Proposal: mejora-escaner-nutricional-pro

## Problem Statement
The current AI food scanner handles single-shot plate photos with basic prompting, lacking barcode lookup (wasting AI quota and losing exact packaged nutrition), dedicated nutrition-label OCR, Argentine/fitness portion calibration, cooked-vs-raw guidance, hidden-calorie add-on suggestions, deterministic `4P + 4C + 9G` calorie math validation, natural-language/voice logging when no photo exists, and one-handed mobile review shortcuts.

## Brownfield Context
- Frontend: `index.html`, `script.js`, `styles.css`, `nutrition-core.js` (UMD), `lucide.min.js`, `sw.js`, `build.js`.
- Backend: Node serverless/local handlers (`api/analyze-food.js`, `server.js`) and Cloudflare Pages Functions (`functions/api/analyze-food.js`).
- Test suite: Node 22 built-in test runner (`tests/*.test.js`, currently 58 passing tests).
- Design constraints: flat precision aesthetic (`styles.css`), Lucide icons only, zero emojis, zero violet/cyan gradients, light+dark compatible, mobile PWA safe-area and single-hand ergonomics, $0 API cost (Gemini Vision free tier, OpenRouter `:free` fallback, Open Food Facts free public API).

## Scope Boundaries
1. **Unified Multimode Live Viewfinder**:
   - Bottom thumb-reachable mode switcher: `Plato`, `Código de barras`, `Etiqueta`.
   - Live EAN-13/UPC-A barcode detection (`BarcodeDetector` native + zero-dependency pure-JS canvas scanline fallback `barcode-scanner.js` for iOS Safari/WebView and Android) querying `GET /api/barcode-food?code=...` (Open Food Facts v2 API), with 1-tap fallback switch to `Etiqueta` on `PRODUCT_NOT_FOUND`.
   - `Etiqueta` mode calling `POST /api/analyze-food` with `mode: "label"` for nutrition-facts extraction (`labelInfo` per serving / per 100g).
   - Viewfinder hardware controls: `torch` flash button (when supported), `1x` / `2x` zoom buttons (when `capabilities.zoom` exists), clean framing guide, staged progress indicator (`Identificando alimentos...` -> `Estimando porciones...` -> `Calculando macros...`), and guaranteed stream/timer cleanup.
2. **AI Calibration, Mathematical Validation & Multimodes**:
   - `nutrition-core.js`: deterministic `4 * protein + 4 * carbs + 9 * fat` calorie sanity check (`validateItemCalories`), `suggestedAddons[]`, `labelInfo`, `classifyMealTypeByHour`, `applyPortionMultiplier`, `toggleSuggestedAddon`, `mergeActiveAddons`, and `normalizeOpenFoodFactsProduct`.
   - `api/analyze-food.js` & `functions/api/analyze-food.js`: support `mode: "plate" | "label" | "text" | "refine"` with upgraded Argentine/fitness cooked-weight system prompt, visual reference scale, `suggestedAddons[]`, and omitted image parts for `text`/`refine`.
   - `api/barcode-food.js`, `functions/api/barcode-food.js`, `server.js`: `GET /api/barcode-food?code=...` Open Food Facts proxy with validation, timeout, and structured errors.
3. **Streamlined Review & Text/Voice UX**:
   - Quick `"Describir comida"` button in `#view-nutrition` alongside `"Escanear comida"` and `"Agregar manual"`.
   - Auto-selected meal type by local hour, global portion multipliers (`0.5x`, `1x`, `1.5x`, `2x`), 1-tap `suggestedAddons` toggles, discrete protein/calorie density badge, and `"Corregir con IA"` (`mode: "refine"`) with optional `SpeechRecognition` voice dictation.
4. **TDD Unit Tests**:
   - Deterministic tests for `4P+4C+9G` math validation, Open Food Facts normalization/not-found/missing-serving cases, hour-based meal classification, portion multipliers, `suggestedAddons` toggles, EAN-13/UPC-A JS decoder & validator, `GET /api/barcode-food`, and `POST /api/analyze-food` (`label`, `text`, `refine`) in Node + Cloudflare handlers.

## Out of Scope
- Paid nutrition databases or paid OCR APIs.
- New Supabase tables/columns (existing `nutrition_meals` JSON `items` array already stores meal items and updated `totals`/`briefNote`).
- Native Swift/Kotlin plugin rewrites (Web/Capacitor WebView handles camera, canvas barcode fallback, and `SpeechRecognition` natively).

## Rollback Plan
Changes live in isolated feature branch `feat/mejora-escaner-nutricional-pro` inside `../wt-mejora-escaner-nutricional-pro`. Reverting the merge commit cleanly restores previous scanner behavior without schema migrations.
