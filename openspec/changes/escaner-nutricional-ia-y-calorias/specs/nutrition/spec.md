# Delta Spec: Nutrition Scanner & Daily Tracking

## Requirement 1: Secure Food Analysis Backend (`POST /api/analyze-food`)
- The system MUST expose `POST /api/analyze-food` in `api/analyze-food.js` and `server.js`, accepting `{ image, userNote? }` where `image` is a base64/data-URL JPEG payload.
- The backend SHALL call Gemini Vision (`process.env.GEMINI_API_KEY`, configurable via `process.env.GEMINI_MODEL`) requesting strict JSON output, and MUST fall back to OpenRouter (`process.env.OPENROUTER_API_KEY`, configurable via `process.env.OPENROUTER_MODEL`, default `nvidia/nemotron-3.5-super-vl:free`) when Gemini errors or hits rate limits (HTTP 429).
- The endpoint MUST return validated, normalized JSON containing `mealName`, `items[]` (`name`, `estimatedGrams`, `calories`, `protein`, `carbs`, `fat`), `totals` (`calories`, `protein`, `carbs`, `fat`, `fiber`), `confidence` (`alta` | `media` | `baja`), and `briefNote` in Spanish.
- The endpoint MUST reject non-POST methods (405), missing/invalid images (400), oversized payloads (413), missing provider configuration (503), and non-food images cleanly (422).

### Scenarios
- **Given** a valid compressed food JPEG and optional `userNote`, **When** `POST /api/analyze-food` is called with `GEMINI_API_KEY` configured, **Then** it returns HTTP 200 with normalized `mealName`, `items`, `totals`, `confidence`, and `briefNote`.
- **Given** Gemini fails with HTTP 429 and `OPENROUTER_API_KEY` is configured, **When** `POST /api/analyze-food` is called, **Then** it transparently falls back to OpenRouter and returns HTTP 200 with normalized JSON.
- **Given** an image containing no food (`items: []` or non-food indicator), **When** `POST /api/analyze-food` is called, **Then** it returns HTTP 422 with a clean Spanish error message.

## Requirement 2: Live Embedded Camera Viewfinder & Compression
- The web/Capacitor UI MUST open a live camera viewfinder using `navigator.mediaDevices.getUserMedia` preferring `facingMode: { ideal: 'environment' }`, with `playsInline` and `muted` on `<video>`.
- The viewfinder MUST support camera switching when multiple video inputs exist and a gallery/file upload fallback (`<input type="file" accept="image/*" ...>`) when camera permission is denied or unavailable.
- Client capture MUST resize/compress the image on an HTML `<canvas>` (max dimension `1024px`, JPEG quality `~0.78`) before sending to `/api/analyze-food`.
- The app MUST stop every `MediaStream` track immediately upon frame capture, modal close, or page hide.
- Native manifests (`ios/App/App/Info.plist` and `android/app/src/main/AndroidManifest.xml`) MUST declare camera usage permission.

### Scenarios
- **Given** camera permission is granted, **When** the user taps "Escanear comida", **Then** the rear camera stream renders live inside `#food-scanner-modal`.
- **Given** camera permission is denied or unavailable, **When** the user uses the gallery picker, **Then** the selected image is compressed via `<canvas>` to <= 1024px JPEG and analyzed normally.
- **Given** the camera stream is active, **When** the user captures a photo or closes the modal, **Then** all `MediaStreamTrack` instances have `.stop()` invoked.

## Requirement 3: Interactive Pre-Save Review & Adjustment
- Before persisting a scanned or manual meal, the UI MUST display each detected item (`name`, `estimatedGrams`, `calories`, `protein`, `carbs`, `fat`) and `confidence`.
- Editing an item's `estimatedGrams` MUST proportionally recalculate its `calories`, `protein`, `carbs`, and `fat` and update meal `totals` in real time.
- Users MUST be able to remove detected items, add a manual item, re-analyze with a `userNote`, and select `mealType` (`Desayuno`, `Almuerzo`, `Merienda`, `Cena`, `Snack`).

### Scenarios
- **Given** an analyzed item with 100g and 200 kcal / 20g protein, **When** the user changes `estimatedGrams` to 150, **Then** the item updates to 300 kcal / 30g protein and meal totals update immediately.
- **Given** a reviewed meal, **When** the user adds `userNote` and clicks "Re-analizar", **Then** the backend is called again with the compressed image and `userNote`.

## Requirement 4: Daily Nutrition Tracking & Supabase Persistence
- The UI MUST provide a **Nutrición** navigation item and `#view-nutrition` view styled with the flat precision design system of `styles.css` and `lucide.min.js` icons (zero emojis, zero gradients).
- The view MUST display daily calories consumed vs. configurable daily goal, protein/carbs/fat progress bars, and a date selector for inspecting previous days.
- The meal history list MUST support viewing details, editing, deleting, and one-tap "Repetir comida" onto the active selected date.
- Daily goals and meals MUST persist locally (`localStorage`) and sync with Supabase (`nutrition_goals` and `nutrition_meals` tables, documented in `supabase/migrations/`) via `api/state.js` and `script.js`.

### Scenarios
- **Given** meals saved on `2026-12-12`, **When** the user selects `2026-12-12`, **Then** daily totals and macro bars aggregate all non-deleted meals for that user and date.
- **Given** a meal from a previous day, **When** the user clicks "Repetir comida", **Then** a new meal entry is created on the currently selected date with updated totals and synced.
