# nutrition Specification

## Purpose

TBD - created by archiving change escaner-nutricional-ia-y-calorias. Update Purpose after archive.

## Requirements

### Requirement: Secure Food Analysis Backend (`POST /api/analyze-food`)
The system SHALL expose `POST /api/analyze-food` in `api/analyze-food.js` and `server.js` using Gemini Vision (`GEMINI_API_KEY`, `GEMINI_MODEL`) with automatic OpenRouter fallback (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL` default `nvidia/nemotron-3.5-super-vl:free`), returning validated JSON (`mealName`, `items[]`, `totals`, `confidence`, `briefNote`) and handling non-POST, oversized, unconfigured, or non-food requests cleanly.

#### Scenario: Gemini Vision primary analysis succeeds
- **WHEN** `POST /api/analyze-food` receives a valid compressed food JPEG and optional `userNote` with `GEMINI_API_KEY` set
- **THEN** it returns HTTP 200 with normalized `mealName`, `items`, `totals`, `confidence`, and `briefNote`

#### Scenario: OpenRouter fallback on Gemini rate limit
- **WHEN** Gemini returns HTTP 429 and `OPENROUTER_API_KEY` is configured
- **THEN** the endpoint falls back to OpenRouter and returns HTTP 200 with normalized JSON

#### Scenario: Image contains no food
- **WHEN** the analyzed image has no food items
- **THEN** the endpoint returns HTTP 422 with `NO_FOOD_DETECTED` and a clean Spanish error message

### Requirement: Live Embedded Camera Viewfinder & Compression
The web and Capacitor UI MUST provide a live rear-camera viewfinder via `getUserMedia` (`playsInline`, `muted`), camera switching, gallery file-picker fallback, client `<canvas>` compression (max `1024px`, JPEG `~0.78`), guaranteed `MediaStream` track cleanup, and native camera permissions.

#### Scenario: Camera capture compresses and releases tracks
- **WHEN** the user captures a frame or closes `#food-scanner-modal`
- **THEN** the frame is resized on `<canvas>` to `<= 1024px` JPEG and every `MediaStreamTrack` is stopped immediately

#### Scenario: Gallery fallback when camera permission is denied
- **WHEN** camera access is denied or unavailable
- **THEN** the user can select a photo from `#food-gallery-input` without `capture="environment"` forcing the camera

### Requirement: Interactive Pre-Save Review & Adjustment
Before saving a meal, the UI MUST display detected items, `confidence`, and `briefNote`, allowing proportional gram recalculation, item deletion, manual item addition, `userNote` re-analysis, and `mealType` selection (`Desayuno`, `Almuerzo`, `Merienda`, `Cena`, `Snack`).

#### Scenario: Editing grams recalculates calories and macros proportionally
- **WHEN** the user edits `estimatedGrams` on an item
- **THEN** `calories`, `protein`, `carbs`, `fat`, and meal `totals` recalculate proportionally in real time

#### Scenario: Re-analyzing with user clarification
- **WHEN** the user enters a `userNote` and taps Re-analizar
- **THEN** the compressed image and `userNote` are sent to `POST /api/analyze-food`

### Requirement: Daily Nutrition Tracking & Supabase Persistence
The app MUST include a flat-precision `#view-nutrition` section (zero emojis, zero gradients) with configurable daily calorie/macro goals, P/C/F progress bars, date selector, meal history (view/edit/delete/"Repetir comida"), `localStorage` offline persistence, and Supabase sync (`nutrition_goals`, `nutrition_meals`).

#### Scenario: Daily summary and one-tap meal repeat
- **WHEN** the user inspects a date or clicks "Repetir comida" on an existing meal
- **THEN** daily calorie and macro progress reflect non-deleted meals for that date and repeating clones the meal onto the selected date and syncs to Supabase
