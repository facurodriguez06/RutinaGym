# Delta Specification: nutrition (mejora-escaner-nutricional-pro)

## ADDED / MODIFIED Requirements

### Requirement: Deterministic Macro-Calorie Math Validation (`4P + 4C + 9G`)
`normalizeNutritionAnalysis` MUST validate every item's `calories` against `protein * 4 + carbs * 4 + fat * 9` (default deviation threshold `0.25`, or positive macros with zero calories). When deviation exceeds threshold or calories are non-finite/negative, `calories` MUST be recalculated cleanly from macros, all values clamped to non-negative finite numbers, and meal `totals` recomputed from items.

#### Scenario: Incoherent AI calories corrected automatically
- **WHEN** an analyzed item reports `protein: 30, carbs: 20, fat: 10` (`290` kcal theoretical) with `calories: 900` or `calories: 0`
- **THEN** `normalizeNutritionAnalysis` normalizes item `calories` to `290` and recomputes `totals.calories` accordingly

### Requirement: Suggested Hidden-Calorie Addons & Portion Multipliers
`NutritionCore` SHALL normalize optional `suggestedAddons[]` (`id`, `name`, `estimatedGrams`, `calories`, `protein`, `carbs`, `fat`, `fiber`, `enabled: false`, `base*`) inside `normalizeNutritionAnalysis`, and MUST provide `applyPortionMultiplier(items, multiplier)`, `toggleSuggestedAddon(addons, addonId)`, `mergeActiveAddons(items, addons)`, and `classifyMealTypeByHour(dateOrHour)`.

#### Scenario: Applying global portion multiplier and toggling suggested addon
- **WHEN** the user selects multiplier `1.5` (`1.5x`) and enables an addon (`Aceite de oliva`)
- **THEN** every item scales immutably by `1.5x` from its `baseGrams`/`base*` fields and `mergeActiveAddons` includes enabled addons in live/saved totals without mutating inputs

#### Scenario: Hour-based meal type auto-classification
- **WHEN** `classifyMealTypeByHour` evaluates hours `7`, `13`, `17`, `21`, `2`
- **THEN** it returns `'Desayuno'`, `'Almuerzo'`, `'Merienda'`, `'Cena'`, and `'Snack'` respectively

### Requirement: Free Open Food Facts Barcode Endpoint (`GET /api/barcode-food`)
The system MUST expose `GET /api/barcode-food?code=...` in `api/barcode-food.js`, `functions/api/barcode-food.js`, and `server.js`, validating 8–14 digit barcodes (`400` otherwise), querying Open Food Facts API v2 with a timeout (`AbortController`), normalizing product metadata, serving size (fallback `100g`), and macro-validated nutrition via `normalizeOpenFoodFactsProduct`, returning `200`, `404` (`PRODUCT_NOT_FOUND`), or `502`/`504` on upstream failure.

#### Scenario: Barcode found in Open Food Facts
- **WHEN** `GET /api/barcode-food?code=7790040123456` receives a valid product response from Open Food Facts
- **THEN** it returns HTTP `200` with `mealName`, `items[0]`, `totals`, `confidence: 'alta'`, and `barcode`

#### Scenario: Barcode missing in Open Food Facts
- **WHEN** Open Food Facts returns `status: 0` or HTTP `404`
- **THEN** `/api/barcode-food` returns HTTP `404` with `errorCode: 'PRODUCT_NOT_FOUND'`

### Requirement: Multimode AI Food Endpoint (`plate` | `label` | `text` | `refine`)
`POST /api/analyze-food` (Node and Cloudflare Pages Functions) MUST support `mode: "plate" | "label" | "text" | "refine"`, defaulting to `"plate"`.
- `plate` & `label`: require valid `image`; `plate` instructs visual scale references, Argentine/fitness cooked-weight calibration, and optional `suggestedAddons[]`; `label` extracts nutrition facts per serving/100g (`labelInfo`).
- `text`: requires `text` or `userNote` without requiring `image`, omitting image parts in Gemini/OpenRouter calls.
- `refine`: requires `previousAnalysis` (with `items[]`) and `correction`/`userNote` without requiring `image`, returning updated normalized JSON preserving unaffected items.

#### Scenario: Refining previous analysis via text correction
- **WHEN** `POST /api/analyze-food` receives `{ mode: 'refine', previousAnalysis, correction: 'eran 2 huevos y sin aceite' }`
- **THEN** it calls Gemini/OpenRouter text-only, normalizes and math-validates the returned items, and responds HTTP `200`

### Requirement: Unified Multimode Camera Viewfinder, Barcode Fallback & One-Handed Review UX
`#food-scanner-modal` MUST provide a bottom thumb-reachable mode selector (`Plato`, `Código de barras`, `Etiqueta`), conditional hardware `torch` and `1x`/`2x` zoom controls, `barcode-scanner.js` (native `BarcodeDetector` + pure-JS EAN-13/UPC-A fallback for iOS/Android), staged analysis progress messages, guaranteed camera/timer cleanup, a `"Describir comida"` entry button + `SpeechRecognition` optional voice input, portion multiplier pills (`0.5x`, `1x`, `1.5x`, `2x`), 1-tap `suggestedAddons` toggles, protein density indicator, and `"Corregir con IA"` (`mode: "refine"`), strictly preserving flat precision design (Lucide icons, zero emojis, zero violet/cyan gradients).

#### Scenario: Product not found triggers 1-tap label mode switch
- **WHEN** a scanned barcode returns `PRODUCT_NOT_FOUND`
- **THEN** the UI offers a 1-tap button to switch the live scanner straight to `Etiqueta` mode
