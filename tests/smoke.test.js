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
  for (const file of ["index.html", "script.js", "styles.css", "build.js", "package.json", "nutrition-core.js"]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `Expected ${file} to exist`);
  }
});

test("nutrition-core.js is copied by build.js, cached in sw.js, and loaded before script.js in index.html", () => {
  const buildJs = readFile("build.js");
  assert.match(buildJs, /filesToCopy\s*=\s*\[[\s\S]*['"]nutrition-core\.js['"]/);

  const swJs = readFile("sw.js");
  assert.match(swJs, /['"]\.\/nutrition-core\.js['"]/);

  const indexHtml = readFile("index.html");
  const coreIdx = indexHtml.search(/<script\s+[^>]*src=["']nutrition-core\.js["'][^>]*>/i);
  const scriptIdx = indexHtml.search(/<script\s+[^>]*src=["']script\.js["'][^>]*>/i);
  assert.ok(coreIdx !== -1, "Expected index.html to load nutrition-core.js");
  assert.ok(scriptIdx !== -1, "Expected index.html to load script.js");
  assert.ok(coreIdx < scriptIdx, "Expected nutrition-core.js to load before script.js");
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
});

test("iOS and Android manifests declare camera usage permission", () => {
  const infoPlist = readFile("ios/App/App/Info.plist");
  assert.match(infoPlist, /<key>NSCameraUsageDescription<\/key>/);
  assert.match(infoPlist, /escanear comidas/i);

  const androidManifest = readFile("android/app/src/main/AndroidManifest.xml");
  assert.match(androidManifest, /android\.permission\.CAMERA/);
});
