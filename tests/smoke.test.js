const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function readFile(relPath) {
  return fs.readFileSync(path.join(root, relPath), "utf8");
}

function extractElementById(html, id) {
  const idMatch = new RegExp(`<([a-z0-9-]+)\\b[^>]*\\bid=["']${id}["'][^>]*>`, "i").exec(html);
  if (!idMatch) return "";
  const tag = idMatch[1].toLowerCase();
  const start = idMatch.index;
  const tagRe = new RegExp(`<(\\/)?${tag}\\b[^>]*>`, "gi");
  tagRe.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = tagRe.exec(html))) {
    if (match[1]) {
      depth -= 1;
      if (depth === 0) {
        return html.slice(start, tagRe.lastIndex);
      }
    } else {
      depth += 1;
    }
  }
  return html.slice(start);
}

test("project entry files exist", () => {
  for (const file of ["index.html", "privacy.html", "script.js", "styles.css", "build.js", "package.json", "auth-core.js", "admin-core.js", "duo-core.js", "progression-core.js", "ai-routine-core.js", "nutrition-core.js", "barcode-scanner.js"]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `Expected ${file} to exist`);
  }
});

test("auth-core.js, duo-core.js, nutrition-core.js, and barcode-scanner.js are copied by build.js, cached in sw.js, and loaded before script.js in index.html", () => {
  const buildJs = readFile("build.js");
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]privacy\.html['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]auth-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]admin-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]duo-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]progression-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]ai-routine-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]nutrition-core\.js['"]/);
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]barcode-scanner\.js['"]/);
  assert.match(buildJs, /__SUPABASE_ANON_KEY__/);
  assert.match(buildJs, /__SUPABASE_URL__/);
  assert.match(buildJs, /__AUTH_REQUIRED__/);

  const swJs = readFile("sw.js");
  assert.match(swJs, /CACHE_NAME\s*=\s*["']gym-rutina-v42["']/);
  assert.match(swJs, /['"]\.\/privacy\.html['"]/);
  assert.match(swJs, /['"]\.\/auth-core\.js['"]/);
  assert.match(swJs, /['"]\.\/admin-core\.js['"]/);
  assert.match(swJs, /['"]\.\/duo-core\.js['"]/);
  assert.match(swJs, /['"]\.\/progression-core\.js['"]/);
  assert.match(swJs, /['"]\.\/ai-routine-core\.js['"]/);
  assert.match(swJs, /['"]\.\/nutrition-core\.js['"]/);
  assert.match(swJs, /['"]\.\/barcode-scanner\.js['"]/);

  const indexHtml = readFile("index.html");
  assert.match(indexHtml, /href=["']styles\.css\?v=18["']/i);
  const authIdx = indexHtml.search(/<script\s+[^>]*src=["']auth-core\.js["'][^>]*>/i);
  const adminIdx = indexHtml.search(/<script\s+[^>]*src=["']admin-core\.js["'][^>]*>/i);
  const duoIdx = indexHtml.search(/<script\s+[^>]*src=["']duo-core\.js["'][^>]*>/i);
  const progIdx = indexHtml.search(/<script\s+[^>]*src=["']progression-core\.js["'][^>]*>/i);
  const aiCoreIdx = indexHtml.search(/<script\s+[^>]*src=["']ai-routine-core\.js["'][^>]*>/i);
  const coreIdx = indexHtml.search(/<script\s+[^>]*src=["']nutrition-core\.js["'][^>]*>/i);
  const barcodeIdx = indexHtml.search(/<script\s+[^>]*src=["']barcode-scanner\.js["'][^>]*>/i);
  const scriptIdx = indexHtml.search(/<script\s+[^>]*src=["']script\.js["'][^>]*>/i);
  assert.ok(authIdx !== -1, "Expected index.html to load auth-core.js");
  assert.ok(adminIdx !== -1, "Expected index.html to load admin-core.js");
  assert.ok(duoIdx !== -1, "Expected index.html to load duo-core.js");
  assert.ok(progIdx !== -1, "Expected index.html to load progression-core.js");
  assert.ok(aiCoreIdx !== -1, "Expected index.html to load ai-routine-core.js");
  assert.ok(coreIdx !== -1, "Expected index.html to load nutrition-core.js");
  assert.ok(barcodeIdx !== -1, "Expected index.html to load barcode-scanner.js");
  assert.ok(scriptIdx !== -1, "Expected index.html to load script.js");
  assert.ok(authIdx < scriptIdx && adminIdx < scriptIdx && duoIdx < scriptIdx && progIdx < scriptIdx && aiCoreIdx < scriptIdx && coreIdx < barcodeIdx && barcodeIdx < scriptIdx, "Expected core modules before script.js");
});

test("index.html renders flat precision nutrition view and food scanner modal without emojis or gradients", () => {
  const indexHtml = readFile("index.html");
  assert.match(indexHtml, /navigateTo\(['"]nutrition['"]\)/, "Expected sidebar nav button for nutrition");

  const viewNutrition = extractElementById(indexHtml, "view-nutrition");
  assert.ok(viewNutrition.length > 0, "Expected #view-nutrition in index.html");

  const scannerModal = extractElementById(indexHtml, "food-scanner-modal");
  assert.ok(scannerModal.length > 0, "Expected #food-scanner-modal in index.html");

  assert.match(indexHtml, /id=["']app-content["'][^>]*overflow-hidden[^>]*flex-col/, "Expected #app-content to use overflow-hidden flex-col");
  assert.match(indexHtml, /id=["']main-scroll-container["'][^>]*min-h-0[^>]*overflow-y-auto/, "Expected #main-scroll-container to own vertical scrolling with min-h-0");
  assert.match(viewNutrition, /^<section\b[^>]*\bshrink-0\b/i, "Expected #view-nutrition to use shrink-0 inside flex main container");

  const summaryModal = extractElementById(indexHtml, "workout-summary-modal");
  assert.ok(summaryModal.length > 0, "Expected #workout-summary-modal in index.html");
  assert.match(summaryModal, /100dvh/, "Expected responsive 100dvh height cap on #workout-summary-modal");
  assert.match(summaryModal, /closeWorkoutSummaryModal\(\)/, "Expected close button inside #workout-summary-modal");

  const videoTagMatch = scannerModal.match(/<video\b[^>]*>/i);
  assert.ok(videoTagMatch, "Expected camera <video> element inside #food-scanner-modal");
  assert.match(videoTagMatch[0], /\bplaysinline\b/i, "Expected playsinline on camera <video>");
  assert.match(videoTagMatch[0], /\bmuted\b/i, "Expected muted on camera <video>");

  assert.match(scannerModal, /<input\b[^>]*type=["']file["'][^>]*accept=["']image\/\*["'][^>]*>/i, "Expected gallery file input fallback");
  const galleryInputMatch = scannerModal.match(/<input\b[^>]*id=["']food-gallery-input["'][^>]*>/i);
  assert.ok(galleryInputMatch, "Expected #food-gallery-input inside #food-scanner-modal");
  assert.equal(/\bcapture\s*=/i.test(galleryInputMatch[0]), false, "#food-gallery-input must not force capture='environment'");

  assert.match(scannerModal, /id=["']btn-toggle-food-flash["']/i, "Expected flash toggle button inside #food-scanner-modal");
  assert.match(scannerModal, /scanner-capture-mode|food-scanner-dialog/i, "Expected full-screen scanner dialog container");

  // Multimode capture, zoom, framing guides, text/voice, portion multiplier, addons, density badge
  assert.match(viewNutrition, /openFoodScannerModal\(['"]text['"]\)/, "Expected Describir comida trigger in #view-nutrition");
  assert.match(viewNutrition, /Describir comida/, "Expected Describir comida button label in #view-nutrition");

  assert.match(scannerModal, /setFoodCaptureMode\(['"]plate['"]\)/, "Expected plate mode button");
  assert.match(scannerModal, /setFoodCaptureMode\(['"]barcode['"]\)/, "Expected barcode mode button");
  assert.match(scannerModal, /setFoodCaptureMode\(['"]label['"]\)/, "Expected label mode button");
  assert.match(scannerModal, /id=["']food-zoom-controls["']/i, "Expected zoom controls container");
  assert.match(scannerModal, /id=["']btn-zoom-food-1x["']/i, "Expected 1x zoom button");
  assert.match(scannerModal, /id=["']btn-zoom-food-2x["']/i, "Expected 2x zoom button");
  assert.match(scannerModal, /id=["']food-framing-guide["']/i, "Expected framing guide overlay");
  assert.match(scannerModal, /id=["']food-barcode-guide["']/i, "Expected barcode framing guide overlay");
  assert.match(scannerModal, /id=["']food-manual-barcode-input["']/i, "Expected manual barcode input");
  assert.match(scannerModal, /id=["']btn-switch-to-label-fallback["']/i, "Expected 1-tap switch to label fallback button");

  assert.match(scannerModal, /id=["']food-scanner-text-step["']/i, "Expected #food-scanner-text-step");
  assert.match(scannerModal, /id=["']food-text-description-input["']/i, "Expected #food-text-description-input");
  assert.match(scannerModal, /id=["']btn-voice-food-text["']/i, "Expected #btn-voice-food-text");
  assert.match(scannerModal, /id=["']btn-voice-food-refine["']/i, "Expected #btn-voice-food-refine");
  assert.match(scannerModal, /submitFoodTextDescription\(\)/, "Expected submitFoodTextDescription() action");

  assert.match(scannerModal, /applyScannerPortionMultiplier\(0\.5\)/, "Expected 0.5x portion multiplier pill");
  assert.match(scannerModal, /applyScannerPortionMultiplier\(1\)/, "Expected 1x portion multiplier pill");
  assert.match(scannerModal, /applyScannerPortionMultiplier\(1\.5\)/, "Expected 1.5x portion multiplier pill");
  assert.match(scannerModal, /applyScannerPortionMultiplier\(2\)/, "Expected 2x portion multiplier pill");
  assert.match(scannerModal, /id=["']food-suggested-addons-section["']/i, "Expected #food-suggested-addons-section");
  assert.match(scannerModal, /id=["']food-suggested-addons-list["']/i, "Expected #food-suggested-addons-list");
  assert.match(scannerModal, /id=["']food-review-density-badge["']/i, "Expected #food-review-density-badge");
  assert.match(scannerModal, /id=["']food-label-info-bar["']/i, "Expected #food-label-info-bar");
  assert.match(scannerModal, /applyLabelScaleMode\(['"]serving['"]\)/, "Expected serving scale toggle button");
  assert.match(scannerModal, /applyLabelScaleMode\(['"]per100g['"]\)/, "Expected per100g scale toggle button");

  // Finding #2: mobile shutter deck must keep 3 single-button slots without col-3 2-button overflow
  assert.match(
    scannerModal,
    /<div class="flex items-center gap-2">[\s\S]*id="food-pre-note-input"[\s\S]*min-w-0[\s\S]*openFoodScannerModal\(['"]text['"]\)[\s\S]*<\/div>/,
    "Expected #food-pre-note-input in flex row with min-w-0 beside Describir button",
  );
  const shutterRow = extractElementById(scannerModal, "food-capture-shutter-row");
  assert.ok(shutterRow.length > 0, "Expected #food-capture-shutter-row in #food-scanner-modal");
  assert.match(shutterRow, /triggerFoodGalleryPicker\(\)/, "Expected Galeria button in shutter row");
  assert.match(shutterRow, /id=["']btn-capture-food["']/, "Expected shutter button in shutter row");
  assert.match(shutterRow, /openFoodScannerModal\(['"]manual['"]\)/, "Expected Manual button in shutter row");
  assert.equal(/openFoodScannerModal\(['"]text['"]\)/.test(shutterRow), false, "Shutter row must not put Describir button inside col-3");

  for (const mealType of ["Desayuno", "Almuerzo", "Merienda", "Cena", "Snack"]) {
    assert.match(scannerModal, new RegExp(`>${mealType}<`), `Expected meal type option ${mealType}`);
  }

  const nutritionMarkup = `${viewNutrition}\n${scannerModal}`;
  assert.equal(/\p{Extended_Pictographic}/u.test(nutritionMarkup), false, "Nutrition UI markup must contain zero emojis");
  assert.equal(/bg-gradient/i.test(nutritionMarkup), false, "Nutrition UI markup must contain zero bg-gradient classes");
  assert.equal(/(?:bg-\[#111114\]|bg-\[#18181b\]|border-\[#27272a\])/.test(nutritionMarkup), false, "Nutrition UI markup must use theme-aware slate classes instead of hardcoded dark hex classes");
});

test("script.js wires view-nutrition, camera stream cleanup, 1024px JPEG compression, analyze-food API, and Supabase nutrition sync", () => {
  const scriptJs = readFile("script.js");

  assert.match(scriptJs, /["']view-nutrition["']/);
  assert.match(scriptJs, /navigateTo[\s\S]*view\s*===\s*["']nutrition["']/);
  assert.match(scriptJs, /getUserMedia/);
  assert.match(scriptJs, /getTracks\(\)\.forEach/);
  assert.match(scriptJs, /1024/);
  assert.match(scriptJs, /toDataURL\(\s*["']image\/jpeg["']\s*,\s*0\.78\s*\)/);
  assert.match(scriptJs, /\/api\/analyze-food/);
  assert.match(scriptJs, /nutrition_goals/);
  assert.match(scriptJs, /nutrition_meals/);
  assert.match(scriptJs, /nutrition_meals\?select=\*&order=updated_at\.desc&limit=200/);
  assert.equal(/nutrition_meals\?select=\*&deleted=eq\.false/.test(scriptJs), false, "cloudAdapter.getState must not filter out deleted tombstones");
  assert.match(scriptJs, /String\(str \?\? ""\)/);
  assert.match(scriptJs, /data-action="toggle"/);
  assert.match(scriptJs, /data-action="edit"/);
  assert.match(scriptJs, /data-action="repeat"/);
  assert.match(scriptJs, /data-action="delete"/);
  assert.equal(/onclick="(?:toggleNutritionMealDetails|editNutritionMeal|repeatNutritionMeal|deleteNutritionMeal)\(/.test(scriptJs), false, "Nutrition meal list must use delegated click listeners instead of inline onclick");
  assert.match(scriptJs, /appContent\.classList\.add\(["']flex["']\)/, "Expected #app-content to get flex class when shown");
  assert.match(scriptJs, /foodCameraRequestSeq/);
  assert.match(scriptJs, /toggleFoodCameraFlash/);
  assert.match(scriptJs, /torch:\s*nextState/);
  assert.match(scriptJs, /Canvas no disponible/);
  assert.match(scriptJs, /\/api\/barcode-food/);
  assert.match(scriptJs, /getBarcodeFoodEndpoint/);
  assert.match(scriptJs, /detectBarcodeFromCanvas/);
  assert.match(scriptJs, /applyScannerPortionMultiplier/);
  assert.match(scriptJs, /toggleScannerAddon/);
  assert.match(scriptJs, /classifyMealTypeByHour/);
  assert.match(scriptJs, /setFoodCaptureMode/);
  assert.match(scriptJs, /setFoodCameraZoom/);
  assert.match(scriptJs, /toggleFoodSpeechInput/);
  assert.match(scriptJs, /clearFoodLoadingStages/);
  assert.match(scriptJs, /applyLabelScaleMode/);
  assert.match(scriptJs, /cancelPendingFoodScannerRequests/);
});

test("styles.css preserves white text contrast on solid colored buttons in light mode", () => {
  const stylesCss = readFile("styles.css");
  assert.match(
    stylesCss,
    /html:not\(\.dark\)[\s\S]*\.bg-emerald-500[\s\S]*\.bg-blue-500[\s\S]*\.bg-sky-500[\s\S]*\.bg-pink-500[\s\S]*\.bg-amber-600[\s\S]*#ffffff\s*!important/,
    "Expected light-mode contrast exception keeping #ffffff text on solid colored buttons",
  );
});

test("iOS and Android manifests declare camera usage permission", () => {
  const infoPlist = readFile("ios/App/App/Info.plist");
  assert.match(infoPlist, /<key>NSCameraUsageDescription<\/key>/);
  assert.match(infoPlist, /escanear comidas/i);

  const androidManifest = readFile("android/app/src/main/AndroidManifest.xml");
  assert.match(androidManifest, /android\.permission\.CAMERA/);
});

test("index.html renders flat-precision auth screen, Spanish privacy policy modal, and account settings modal without emojis or gradients", () => {
  const indexHtml = readFile("index.html");
  const sidebar = extractElementById(indexHtml, "sidebar");
  assert.match(sidebar, /openAccountSettingsModal\(\)/, "Expected sidebar trigger for openAccountSettingsModal()");

  const gatekeeper = extractElementById(indexHtml, "who-trains-gatekeeper");
  assert.match(gatekeeper, /openAuthScreen\(\)/, "Expected Mi cuenta / openAuthScreen() trigger on #who-trains-gatekeeper");

  const authScreen = extractElementById(indexHtml, "auth-screen");
  assert.ok(authScreen.length > 0, "Expected #auth-screen in index.html");
  assert.match(authScreen, /id=["']auth-login-email["']/);
  assert.match(authScreen, /id=["']auth-login-password["']/);
  assert.match(authScreen, /submitAuthLogin\(\)/);
  assert.match(authScreen, /id=["']auth-register-name["']/);
  assert.match(authScreen, /id=["']auth-register-email["']/);
  assert.match(authScreen, /id=["']auth-register-password["']/);
  assert.match(authScreen, /id=["']auth-register-invite["']/);
  assert.match(authScreen, /submitInviteRegister\(\)/);
  assert.match(authScreen, /openPrivacyPolicyModal\(\)/);
  assert.match(authScreen, /Política de Privacidad/);

  const privacyModal = extractElementById(indexHtml, "privacy-policy-modal");
  assert.ok(privacyModal.length > 0, "Expected #privacy-policy-modal in index.html");
  assert.match(privacyModal, /cámara/i);
  assert.match(privacyModal, /entrenamiento|nutrici[oó]n/i);
  assert.match(privacyModal, /eliminar|eliminaci[oó]n/i);

  const accountModal = extractElementById(indexHtml, "account-settings-modal");
  assert.ok(accountModal.length > 0, "Expected #account-settings-modal in index.html");
  assert.match(accountModal, /Oscuro/);
  assert.match(accountModal, /Claro/);
  assert.match(accountModal, /id=["']account-accent-swatches["']/);
  assert.match(accountModal, /#5F7A61/i);
  assert.match(accountModal, /logoutAccount\(\)/);
  assert.match(accountModal, /confirmDeleteAccount\(\)/);

  const viewNutrition = extractElementById(indexHtml, "view-nutrition");
  const scannerModal = extractElementById(indexHtml, "food-scanner-modal");
  const cleanSurfaces = `${authScreen}\n${privacyModal}\n${accountModal}\n${viewNutrition}\n${scannerModal}`;
  assert.equal(/\p{Extended_Pictographic}/u.test(cleanSurfaces), false, "Auth, privacy, account, and nutrition UI markup must contain zero emojis");
  assert.equal(/bg-gradient/i.test(cleanSurfaces), false, "Auth, privacy, account, and nutrition UI markup must contain zero bg-gradient classes");
});

test("privacy.html is standalone, factual, clean, and linked from auth screen and account settings modal", () => {
  const privacyHtml = readFile("privacy.html");
  const indexHtml = readFile("index.html");

  assert.ok(privacyHtml.includes("Alfa Digital"), "privacy.html must identify Alfa Digital");
  assert.ok(privacyHtml.includes("alfa.digital.arg@gmail.com"), "privacy.html must include contact email");
  assert.ok(privacyHtml.includes("30 de diciembre de 2026"), "privacy.html must include confirmed update date");
  assert.match(privacyHtml, /id=["']eliminacion-de-datos["']/);
  assert.match(privacyHtml, /href=["']\.\/index\.html["']/);
  assert.equal(/\p{Extended_Pictographic}/u.test(privacyHtml), false, "privacy.html must contain zero emojis");
  assert.equal(/bg-gradient|linear-gradient/i.test(privacyHtml), false, "privacy.html must contain zero gradients");
  assert.equal(/\[[^\]\n]{1,60}\]/.test(privacyHtml), false, "privacy.html must contain zero bracket placeholders");
  assert.equal(/<script\s[^>]*src=/i.test(privacyHtml), false, "privacy.html must not load external scripts");
  assert.equal(/<link\s[^>]*href=["']https?:\/\//i.test(privacyHtml), false, "privacy.html must not load external stylesheets or fonts");
  assert.equal(/fonts\.googleapis\.com/i.test(privacyHtml.split("</head>")[0]), false, "privacy.html must not load Google Fonts in <head>");

  const authScreen = extractElementById(indexHtml, "auth-screen");
  const accountModal = extractElementById(indexHtml, "account-settings-modal");
  const privacyModal = extractElementById(indexHtml, "privacy-policy-modal");
  assert.match(authScreen, /href=["']\.\/privacy\.html["']/);
  assert.match(accountModal, /href=["']\.\/privacy\.html["']/);
  assert.match(privacyModal, /href=["']\.\/privacy\.html#eliminacion-de-datos["']/);
});

test("script.js wires AuthCore, invite registration, account deletion, bearer headers on /api/* calls, and storage sanitization", () => {
  const scriptJs = readFile("script.js");
  assert.match(scriptJs, /AuthCore/);
  assert.match(scriptJs, /\/api\/auth\/register-invite/);
  assert.match(scriptJs, /\/api\/auth\/account/);
  assert.match(scriptJs, /getAuthBearerHeaders/);
  assert.match(scriptJs, /getApiAuthHeaders/);
  assert.match(scriptJs, /Authorization/);
  assert.match(scriptJs, /sanitizeSensitiveLocalStorageKeys/);
  assert.match(scriptJs, /applyUserThemePreferences/);
  assert.match(scriptJs, /clearLocalAccountState/);
});

test("build.js and script.js do not expose service_role JWTs or SUPABASE_SERVICE_ROLE_KEY client fallback", () => {
  const buildJs = readFile("build.js");
  const scriptJs = readFile("script.js");

  for (const [label, src] of [["build.js", buildJs], ["script.js", scriptJs]]) {
    assert.equal(/SUPABASE_SERVICE_ROLE_KEY/.test(src), false, `${label} must not reference SUPABASE_SERVICE_ROLE_KEY`);
    assert.equal(/"role"\s*:\s*"service_role"/.test(src), false, `${label} must not contain raw service_role claim`);

    const jwtMatches = src.match(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) || [];
    for (const jwt of jwtMatches) {
      const payloadSegment = jwt.split(".")[1] || "";
      const decoded = Buffer.from(payloadSegment, "base64url").toString("utf8");
      assert.equal(/"role"\s*:\s*"service_role"/.test(decoded), false, `${label} must not embed a service_role JWT`);
    }
  }

  assert.equal(/SUPABASE_DEFAULT_KEY/.test(scriptJs), false, "script.js must not define hardcoded SUPABASE_DEFAULT_KEY");
});

test("migration locks public.profiles privileged columns and ensures ON DELETE CASCADE on routine child tables", () => {
  const migrationSql = readFile("supabase/migrations/20261214_multiusuario_auth_rls.sql");
  assert.match(migrationSql, /CREATE OR REPLACE FUNCTION public\.protect_profile_privileged_columns\s*\(\)/);
  assert.match(migrationSql, /BEFORE INSERT OR UPDATE ON public\.profiles/);
  assert.match(migrationSql, /REVOKE UPDATE \(role,\s*status\) ON public\.profiles FROM authenticated,\s*anon/);
  assert.match(migrationSql, /routine_days[\s\S]*ON DELETE CASCADE/);
  assert.match(migrationSql, /routine_exercises[\s\S]*ON DELETE CASCADE/);
});

test("catalog migration grants JWT state writes without privileged profile updates", () => {
  const sql = readFile("supabase/migrations/20261229_catalogo_y_constructor.sql");
  assert.match(sql, /GRANT SELECT ON TABLE public\.profiles TO authenticated;/i);

  const profileGrant = sql.match(/GRANT INSERT \(([^)]+)\),\s*UPDATE \(([^)]+)\)\s+ON TABLE public\.profiles TO authenticated;/i);
  assert.ok(profileGrant, "Expected column grants for profile upserts");
  for (const columns of profileGrant.slice(1)) {
    assert.deepEqual(columns.split(",").map(column => column.trim()), [
      "id", "display_name", "training_mode", "theme_mode", "accent_color", "weight_unit",
    ]);
  }

  const stateGrant = sql.match(/GRANT SELECT, INSERT, UPDATE ON TABLE\s+([^;]+?)\s+TO authenticated;/i);
  assert.ok(stateGrant, "Expected table grants for state upserts and the routine tombstone");
  assert.deepEqual(stateGrant[1].split(",").map(table => table.trim()), [
    "public.routines", "public.training_history", "public.gamification",
    "public.water_state", "public.nutrition_goals", "public.nutrition_meals",
  ]);
});

test("index.html renders #onboarding-modal and #account-duo-section inside #account-settings-modal without emojis or gradients", () => {
  const indexHtml = readFile("index.html");

  const onboardingModal = extractElementById(indexHtml, "onboarding-modal");
  assert.ok(onboardingModal.length > 0, "Expected #onboarding-modal in index.html");
  assert.match(onboardingModal, /Cómo entrenás/);
  assert.match(onboardingModal, /completeOnboardingSolo\(\)/);
  assert.match(onboardingModal, /selectOnboardingDuo\(\)/);
  assert.match(onboardingModal, /id=["']onboarding-duo-panel["']/);
  assert.match(onboardingModal, /generateDuoInvite\(/);
  assert.match(onboardingModal, /id=["']duo-invite-code-display["']/);
  assert.match(onboardingModal, /copyDuoInviteCode\(/);
  assert.match(onboardingModal, /id=["']duo-join-code-input["']/);
  assert.match(onboardingModal, /submitOnboardingDuoJoin\(\)/);
  assert.match(onboardingModal, /skipDuoOnboarding\(\)/);

  const accountModal = extractElementById(indexHtml, "account-settings-modal");
  assert.ok(accountModal.length > 0, "Expected #account-settings-modal in index.html");
  const accountDuoSection = extractElementById(accountModal, "account-duo-section");
  assert.ok(accountDuoSection.length > 0, "Expected #account-duo-section inside #account-settings-modal");
  assert.match(accountDuoSection, /switchAccountTrainingMode\(['"]solo['"]\)/);
  assert.match(accountDuoSection, /switchAccountTrainingMode\(['"]duo['"]\)/);
  assert.match(accountDuoSection, /generateDuoInvite\(/);
  assert.match(accountDuoSection, /submitAccountDuoJoin\(\)/);
  assert.match(accountDuoSection, /id=["']account-duo-linked-box["']/);
  assert.match(accountDuoSection, /Desvincular dúo/);
  assert.match(accountDuoSection, /id=["']account-duo-unlink-confirm["']/);
  assert.match(accountDuoSection, /confirmUnlinkDuo\(\)/);

  const duoCleanSurfaces = `${onboardingModal}\n${accountModal}`;
  assert.equal(/\p{Extended_Pictographic}/u.test(duoCleanSurfaces), false, "Onboarding and account modals must contain zero emojis");
  assert.equal(/bg-gradient/i.test(duoCleanSurfaces), false, "Onboarding and account modals must contain zero bg-gradient classes");
});

test("script.js wires DuoCore, /api/duo/* endpoints, partner_id scoping, and dynamic Solo/Duo UI helpers", () => {
  const scriptJs = readFile("script.js");
  assert.match(scriptJs, /DuoCore/);
  assert.match(scriptJs, /\/api\/duo\/status/);
  assert.match(scriptJs, /\/api\/duo\/onboarding/);
  assert.match(scriptJs, /\/api\/duo\/invite/);
  assert.match(scriptJs, /\/api\/duo\/join/);
  assert.match(scriptJs, /\/api\/duo\/unlink/);
  assert.match(scriptJs, /partner_id/);
  assert.match(scriptJs, /applyDuoModeVisibility/);
  assert.match(scriptJs, /resolveActiveDuoSlots/);
  assert.match(scriptJs, /shouldPresentOnboarding/);
});

test("20261215_modo_solo_y_duo.sql checks status = 'active' in is_active_duo_partner and join_duo_with_code", () => {
  const duoSql = readFile("supabase/migrations/20261215_modo_solo_y_duo.sql");
  const isActiveMatch = duoSql.match(/CREATE OR REPLACE FUNCTION public\.is_active_duo_partner[\s\S]*?\$\$;/);
  assert.ok(isActiveMatch, "Expected is_active_duo_partner function in migration");
  assert.match(isActiveMatch[0], /public\.profiles[\s\S]*status\s*=\s*'active'/);

  const joinMatch = duoSql.match(/CREATE OR REPLACE FUNCTION public\.join_duo_with_code[\s\S]*?\$\$;/);
  assert.ok(joinMatch, "Expected join_duo_with_code function in migration");
  assert.match(joinMatch[0], /ACCOUNT_SUSPENDED/);
  assert.match(joinMatch[0], /p_joining_user_id[\s\S]*status\s*=\s*'active'|status\s*=\s*'active'[\s\S]*p_joining_user_id/);
  assert.match(joinMatch[0], /creator_user_id[\s\S]*status\s*=\s*'active'|status\s*=\s*'active'[\s\S]*creator_user_id/);
});

test("styles.css enforces solid #dc2626 bg and #ffffff text on .bg-red-600 in dark and light mode while keeping .bg-red-500/10 soft", () => {
  const stylesCss = readFile("styles.css");
  assert.equal(/\.bg-red-500,\s*\.bg-red-600\b/.test(stylesCss), false, ".bg-red-600 must NOT share the translucent .bg-red-500/10 rule");
  assert.match(stylesCss, /\.bg-red-600[\s\S]*?#dc2626\s*!important[\s\S]*?#ffffff\s*!important/);
});

test("script.js removes duplicate polling setInterval from init() and hydrates duoState before initial cloud sync", () => {
  const scriptJs = readFile("script.js");
  const initMatch = scriptJs.match(/function init\(\)\s*\{[\s\S]*?\n\}/);
  assert.ok(initMatch, "Expected init() in script.js");
  assert.equal(/setInterval\s*\(/.test(initMatch[0]), false, "init() must not start a duplicate polling setInterval");

  const hydrateCallIdx = scriptJs.search(/hydrateDuoStateFromStorage\(\)/);
  const initialSyncIdx = scriptJs.search(/syncFromCloud\(\)\.then\(/);
  assert.ok(hydrateCallIdx !== -1, "Expected hydrateDuoStateFromStorage() call at boot");
  assert.ok(initialSyncIdx !== -1, "Expected initial syncFromCloud().then(...) at boot");
  assert.ok(hydrateCallIdx < initialSyncIdx, "hydrateDuoStateFromStorage() must run before initial syncFromCloud()");
});

test("ai-routine view uses Flat Precision UI, server endpoint, builder draft hook, and secure migration", () => {
  const indexHtml = readFile("index.html");
  const scriptJs = readFile("script.js");
  const sql = readFile("supabase/migrations/20261230_generador_rutinas_ia.sql");

  const aiView = extractElementById(indexHtml, "ai-routine-view");
  assert.ok(aiView.length > 0, "Expected #ai-routine-view in index.html");
  assert.match(aiView, /id=["']ai-routine-form["']/);
  assert.match(aiView, /id=["']ai-routine-preview["']/);
  assert.match(aiView, /id=["']ai-refine-form["']/);
  assert.match(aiView, /openGeneratedRoutineInBuilder\(\)/);
  assert.match(aiView, /saveGeneratedRoutineDirect\(\)/);
  assert.equal(/\p{Extended_Pictographic}/u.test(aiView), false, "#ai-routine-view must contain zero emojis");
  assert.equal(/bg-gradient/i.test(aiView), false, "#ai-routine-view must contain zero bg-gradient classes");

  assert.match(scriptJs, /\/api\/routines\/generate/);
  assert.match(scriptJs, /openRoutineBuilderDraft/);
  assert.equal(/generativelanguage\.googleapis\.com/.test(scriptJs), false, "Browser script.js must not call Gemini directly");

  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /ON DELETE CASCADE/);
  assert.match(sql, /status\s*=\s*'active'/);
  assert.match(sql, /ERRCODE\s*=\s*'VAI01'/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.enforce_ai_routine_rate_limit\(\) FROM PUBLIC, anon, authenticated/);
});

test("post-phase-4 hardening migration fixes advisors and removes legacy Gemini key input", () => {
  const indexHtml = readFile("index.html");
  const scriptJs = readFile("script.js");
  const sql = readFile("supabase/migrations/20261231_hardening_post_fase4.sql");

  assert.equal(/profile-gemini-key/.test(indexHtml), false, "index.html must not render legacy #profile-gemini-key input");
  assert.equal(/profile-gemini-key|gymGeminiApiKey/.test(scriptJs), false, "script.js must not read/write dead gymGeminiApiKey");

  assert.match(sql, /ALTER FUNCTION public\.set_updated_at\(\) SET search_path = ''/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.protect_profile_privileged_columns\(\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.sync_auth_user_id_from_user_id\(\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.enforce_single_active_duo_link\(\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.is_admin\(\) FROM PUBLIC, anon/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.is_admin\(\) TO authenticated/);
  assert.match(sql, /\(select auth\.uid\(\)\)/);
  assert.match(sql, /idx_routine_days_routine_id/);
  assert.match(sql, /idx_routine_exercises_routine_day_id/);
  assert.match(sql, /idx_duo_invites_used_by/);
  assert.match(sql, /idx_invite_codes_created_by/);
});

test("progression analytics panel follows Flat Precision rules and clears state on logout", () => {
  const indexHtml = readFile("index.html");
  const scriptJs = readFile("script.js");
  const panel = extractElementById(indexHtml, "progression-analytics-panel");
  assert.ok(panel.length > 0, "Expected #progression-analytics-panel in index.html");
  assert.match(panel, /1RM estimado/i);
  assert.equal(/\p{Extended_Pictographic}/u.test(panel), false, "#progression-analytics-panel must contain zero emojis");
  assert.equal(/bg-gradient/i.test(panel), false, "#progression-analytics-panel must contain zero bg-gradient classes");
  assert.match(scriptJs, /renderProgressionPanel/);
  assert.match(scriptJs, /selectedProgressionExerciseId\s*=\s*""/);
});

test("admin panel view follows Flat Precision rules, hides by default, and clears state on logout", () => {
  const indexHtml = readFile("index.html");
  const scriptJs = readFile("script.js");
  const adminView = extractElementById(indexHtml, "view-admin");
  assert.ok(adminView.length > 0, "Expected #view-admin in index.html");
  assert.match(indexHtml, /id=["']sidebar-admin-btn["'][^>]*class=["'][^"']*\bhidden\b/);
  assert.match(indexHtml, /id=["']account-open-admin-btn["'][^>]*class=["'][^"']*\bhidden\b/);
  assert.match(adminView, /id=["']admin-create-invite-form["']/);
  assert.match(adminView, /id=["']admin-user-confirm-box["']/);
  assert.equal(/\p{Extended_Pictographic}/u.test(adminView), false, "#view-admin must contain zero emojis");
  assert.equal(/bg-gradient/i.test(adminView), false, "#view-admin must contain zero bg-gradient classes");
  assert.match(scriptJs, /resetAdminPanelState/);
  assert.match(scriptJs, /\/api\/admin\//);
});
