import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const wwwDir = path.resolve(__dirname, "..", "www");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const TEST_UID = "11111111-1111-4111-8111-111111111111";
const CUSTOM_ID = "custom-99999999-9999-4999-8999-999999999999";
const TEST_TOKEN = "e2e-valid-jwt-token";

const GENERATED_ROUTINE = {
  name: "Fuerza E2E 2 días",
  rationale: "Rutina determinista para verificación E2E.",
  source: "ai",
  days: [
    {
      day: "Día 1",
      title: "Empuje",
      exercises: [
        {
          exerciseId: "press-banca-barra",
          exerciseName: "Press de banca con barra",
          name: "Press de banca con barra",
          muscleGroup: "pecho",
          muscles: { primary: ["chest"], secondary: ["triceps", "shoulders"] },
          sets: 3,
          reps: "8-10",
          restSec: 90,
          targetWeight: null,
          notes: "Controlar excéntrica",
          order: 0,
        },
      ],
    },
    {
      day: "Día 2",
      title: "Pierna",
      exercises: [
        {
          exerciseId: "sentadilla-libre-barra",
          exerciseName: "Sentadilla libre con barra",
          name: "Sentadilla libre con barra",
          muscleGroup: "pierna_gluteo",
          muscles: { primary: ["quads"], secondary: ["abs"] },
          sets: 3,
          reps: "6-8",
          restSec: 120,
          targetWeight: null,
          notes: "Firme",
          order: 0,
        },
      ],
    },
  ],
};

const REFINED_ROUTINE = {
  ...GENERATED_ROUTINE,
  name: "Fuerza E2E Refinada",
  rationale: "Ajustada tras refinamiento E2E.",
};

let server;
let baseUrl;

function startStaticServer() {
  return new Promise((resolve) => {
    server = http.createServer((req, res) => {
      const urlPath = new URL(req.url, "http://127.0.0.1").pathname;
      const target = urlPath === "/" ? "/index.html" : urlPath;
      const fullPath = path.resolve(wwwDir, "." + target);
      if (!fullPath.startsWith(wwwDir + path.sep) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
}

async function setupSeededPage(page, { role = "user" } = {}) {
  const pageErrors = [];
  const consoleErrors = [];
  const notFoundAssets = [];
  const apiAuthHeaders = {};
  const adminInvites = [
    {
      code: "VIGOR-INIT-0001",
      label: "Inicial",
      maxUses: 2,
      usesCount: 0,
      expiresAt: null,
      revoked: false,
      status: "active",
      createdAt: "2026-12-29T10:00:00Z",
    },
  ];
  const adminUsers = [
    { id: TEST_UID, displayName: "Nico", role, status: "active", trainingMode: "solo", createdAt: "2026-12-01T10:00:00Z" },
    { id: "22222222-2222-4222-8222-222222222222", displayName: "Lucia", role: "user", status: "active", trainingMode: "solo", createdAt: "2026-12-10T10:00:00Z" },
    { id: "33333333-3333-4333-8333-333333333333", displayName: "Martin", role: "user", status: "pending", trainingMode: "solo", createdAt: "2026-12-20T10:00:00Z" },
  ];
  let directGeminiCalls = 0;

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() === 404 && res.url().startsWith(baseUrl) && !new URL(res.url()).pathname.startsWith("/api/")) {
      notFoundAssets.push(res.url());
    }
  });

  await page.route("https://generativelanguage.googleapis.com/**", (route) => {
    directGeminiCalls += 1;
    route.abort();
  });

  await page.route("https://api.open-meteo.com/**", (route) => {
    route.fulfill({ json: { current_weather: { temperature: 22, weathercode: 0 } } });
  });

  // Mock Supabase Auth & REST cleanly
  await page.route("https://*.supabase.co/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/auth/v1/user")) {
      return route.fulfill({ json: { id: TEST_UID, email: "e2e@vigor.test" } });
    }
    if (url.pathname.includes("/rest/v1/profiles")) {
      return route.fulfill({
        json: [{
          id: TEST_UID,
          display_name: "Nico",
          role,
          status: "active",
          training_mode: "solo",
          onboarding_completed: true,
          theme_mode: "dark",
          accent_color: "#10b981",
          weight_unit: "kg",
        }],
      });
    }
    return route.fulfill({ json: [] });
  });

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const auth = route.request().headers()["authorization"] || "";
    apiAuthHeaders[url.pathname] = auth;

    if (url.pathname === "/api/duo/status") {
      return route.fulfill({
        json: {
          training_mode: "solo",
          onboarding_completed: true,
          has_active_link: false,
          partner: null,
          pending_invite: null,
        },
      });
    }
    if (url.pathname === "/api/state") {
      if (route.request().method() === "GET") {
        return route.fulfill({
          json: {
            profiles: [{ id: TEST_UID, display_name: "Nico", training_mode: "solo", onboarding_completed: true }],
            routines: [],
            routine_days: [],
            routine_exercises: [],
            training_history: [],
            gamification: [],
            water_state: [],
            nutrition_goals: [],
            nutrition_meals: [],
          },
        });
      }
      return route.fulfill({ json: { ok: true } });
    }
    if (url.pathname === "/api/exercises/custom") {
      return route.fulfill({ json: { exercises: [] } });
    }
    if (url.pathname === "/api/barcode-food") {
      return route.fulfill({ status: 404, json: { errorCode: "PRODUCT_NOT_FOUND", error: "No encontrado" } });
    }
    if (url.pathname === "/api/analyze-food") {
      return route.fulfill({
        json: {
          mealName: "Pollo",
          items: [{ name: "Pechuga", estimatedGrams: 100, calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 }],
          totals: { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
          confidence: "alta",
          briefNote: "Ok",
          provider: "gemini",
        },
      });
    }
    if (url.pathname === "/api/routines/generate") {
      const body = JSON.parse(route.request().postData() || "{}");
      const routine = body.mode === "refine" ? REFINED_ROUTINE : GENERATED_ROUTINE;
      return route.fulfill({ json: { routine, provider: "gemini" } });
    }
    if (url.pathname === "/api/admin/invite-codes") {
      if (role !== "admin") {
        return route.fulfill({ status: 403, json: { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." } });
      }
      if (route.request().method() === "GET") {
        return route.fulfill({ json: { invites: adminInvites } });
      }
      if (route.request().method() === "POST") {
        const body = JSON.parse(route.request().postData() || "{}");
        const created = {
          code: "VIGOR-TEST-E2E1",
          label: body.label || "",
          maxUses: body.maxUses || 1,
          usesCount: 0,
          expiresAt: null,
          revoked: false,
          status: "active",
          createdAt: "2026-12-30T12:00:00Z",
        };
        adminInvites.unshift(created);
        return route.fulfill({ status: 201, json: { invites: [created] } });
      }
    }
    if (url.pathname.startsWith("/api/admin/invite-codes/")) {
      if (role !== "admin") {
        return route.fulfill({ status: 403, json: { errorCode: "ADMIN_REQUIRED", error: "Forbidden" } });
      }
      const code = decodeURIComponent(url.pathname.split("/").at(-1) || "");
      const body = JSON.parse(route.request().postData() || "{}");
      const target = adminInvites.find((i) => i.code === code);
      if (!target) return route.fulfill({ status: 404, json: { error: "Not found" } });
      target.revoked = Boolean(body.revoked);
      target.status = target.revoked ? "revoked" : "active";
      return route.fulfill({ json: { invite: target } });
    }
    if (url.pathname === "/api/admin/users") {
      if (role !== "admin") {
        return route.fulfill({ status: 403, json: { errorCode: "ADMIN_REQUIRED", error: "Forbidden" } });
      }
      return route.fulfill({ json: { users: adminUsers } });
    }
    if (url.pathname.startsWith("/api/admin/users/")) {
      if (role !== "admin") {
        return route.fulfill({ status: 403, json: { errorCode: "ADMIN_REQUIRED", error: "Forbidden" } });
      }
      const uid = decodeURIComponent(url.pathname.split("/").at(-1) || "");
      const body = JSON.parse(route.request().postData() || "{}");
      const target = adminUsers.find((u) => u.id === uid);
      if (!target) return route.fulfill({ status: 404, json: { error: "Not found" } });
      target.status = body.status;
      return route.fulfill({ json: { user: target } });
    }
    return route.fulfill({ json: {} });
  });

  // Override config.js so browser stays strictly offline/mocked without real Supabase keys
  await page.route("**/config.js", (route) => {
    route.fulfill({
      contentType: "application/javascript",
      body: `window.__SUPABASE_URL__ = "https://mock.supabase.co"; window.__SUPABASE_ANON_KEY__ = "mock-anon"; window.__AUTH_REQUIRED__ = true;`,
    });
  });

  await page.addInitScript(({ uid, token, role }) => {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem(
      "vigor_auth_session",
      JSON.stringify({ access_token: token, refresh_token: "e2e-refresh", expires_at: expiresAt, user: { id: uid, email: "e2e@vigor.test" } }),
    );
    localStorage.setItem(
      "vigor_user_profile",
      JSON.stringify({ id: uid, display_name: "Nico", role, status: "active", training_mode: "solo", onboarding_completed: true, theme_mode: "dark", accent_color: "#10b981", weight_unit: "kg" }),
    );
    localStorage.setItem(
      "vigor_duo_state",
      JSON.stringify({ training_mode: "solo", onboarding_completed: true, has_active_link: false, partner: null, pending_invite: null }),
    );
    localStorage.setItem("gymTheme", "dark");
    localStorage.setItem("gymActiveUser", "facu");
    localStorage.setItem("vigor_who_trains_today", "facu");
  }, { uid: TEST_UID, token: TEST_TOKEN, role });

  // Always auto-accept confirm dialogs used by save/delete flows
  page.on("dialog", (d) => d.accept());

  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);

  return {
    pageErrors,
    consoleErrors,
    notFoundAssets,
    apiAuthHeaders,
    getDirectGeminiCalls: () => directGeminiCalls,
  };
}

test.beforeAll(async () => {
  await startStaticServer();
});

test.afterAll(async () => {
  if (server) await new Promise((r) => server.close(r));
});

test("Flow 1 (Phase 4): generate -> refine -> open in Builder -> save with source='ai'", async ({ page }) => {
  const diag = await setupSeededPage(page);

  await page.evaluate(() => window.navigateTo("ai-routine"));
  await expect(page.locator("#ai-routine-view")).toBeVisible();

  await page.locator("#btn-generate-ai-routine").click();
  await expect(page.locator("#ai-routine-preview")).toBeVisible();
  await expect(page.locator("#ai-preview-name")).toHaveText("Fuerza E2E 2 días");

  await page.locator("#ai-refine-input").fill("Renombrar y ajustar volumen");
  await page.locator("#btn-refine-ai-routine").click();
  await expect(page.locator("#ai-preview-name")).toHaveText("Fuerza E2E Refinada");

  await page.getByRole("button", { name: /Editar en Constructor/i }).click();
  await expect(page.locator("#routine-workbench")).toBeVisible();

  await page.locator("#routine-workbench").getByRole("button", { name: /Guardar y activar/i }).click();
  await expect(page.locator("#routines-list-container")).toContainText("Fuerza E2E Refinada");

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("gymRoutinesList") || "[]"));
  const saved = stored.find((r) => r.name === "Fuerza E2E Refinada");
  expect(saved).toBeTruthy();
  expect(saved.source).toBe("ai");

  expect(diag.apiAuthHeaders["/api/routines/generate"]).toBe(`Bearer ${TEST_TOKEN}`);
  expect(diag.getDirectGeminiCalls()).toBe(0);
  expect(diag.pageErrors).toEqual([]);
  expect(diag.notFoundAssets).toEqual([]);
});

test("Flow 2 & 4 (Phase 5): progression panel matches ProgressionCore, survives deleted custom/routine, and wipes on logout", async ({ page }) => {
  const diag = await setupSeededPage(page);

  const comparison = await page.evaluate((customId) => {
    routinesList = [
      { id: "r-deleted", name: "Rutina borrada", deleted_at: "2026-12-20T00:00:00Z", isBase: false, data: [] },
    ];
    trainingHistory = {
      "2026-12-01": {
        facu: true,
        weights: { "0-0-0": { facu: "60" }, "0-1-0": { facu: "30" } },
        reps: { "0-0-0": { facu: "10" }, "0-1-0": { facu: "10" } },
        completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
        exerciseSnapshots: {
          facu: {
            "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r-deleted" },
            "0-1-0": { exerciseId: customId, exerciseName: "Remo viejo", routineId: "r-deleted" },
          },
        },
      },
      "2026-12-10": {
        facu: true,
        weights: { "0-0-0": { facu: "70" }, "0-1-0": { facu: "35" } },
        reps: { "0-0-0": { facu: "10" }, "0-1-0": { facu: "10" } },
        completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
        exerciseSnapshots: {
          facu: {
            "0-0-0": { exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", routineId: "r-deleted" },
            "0-1-0": { exerciseId: customId, exerciseName: "Remo renombrado", routineId: "r-deleted" },
          },
        },
      },
    };
    window.navigateTo("stats");
    const summary = window.ProgressionCore.buildProgressionSummary(trainingHistory, {
      slot: "facu",
      catalogExercises: window.CatalogCore.BASE_EXERCISES,
      customExercises: [],
      routines: routinesList,
    });
    return summary;
  }, CUSTOM_ID);

  await expect(page.locator("#progression-analytics-panel")).toBeVisible();
  await expect(page.locator("#progression-detail-content")).toBeVisible();

  // Select bench press and compare exact DOM values vs ProgressionCore
  await page.locator("#progression-exercise-select").selectOption("press-banca-barra");
  const bench = comparison.byId["press-banca-barra"];
  await expect(page.locator("#progression-kpi-weight")).toHaveText(`${bench.prs.bestWeight.value} kg`);
  await expect(page.locator("#progression-kpi-e1rm")).toHaveText(`${bench.prs.bestEstimated1RM.value} kg`);
  await expect(page.locator("#progression-kpi-volume")).toHaveText(`${bench.prs.bestVolume.value} kg`);
  await expect(page.locator("#progression-sessions-list li")).toHaveCount(2);

  // Switch to deleted/renamed custom exercise
  await page.locator("#progression-exercise-select").selectOption(CUSTOM_ID);
  const custom = comparison.byId[CUSTOM_ID];
  await expect(page.locator("#progression-exercise-meta")).toContainText("eliminado");
  await expect(page.locator("#progression-kpi-weight")).toHaveText(`${custom.prs.bestWeight.value} kg`);

  // Flow 4: logout wipe clears both aiRoutineDraft and progression selection/DOM
  await page.evaluate(() => {
    aiRoutineDraft = { name: "Borrador privado", days: [] };
    clearLocalAccountState();
  });
  const afterWipe = await page.evaluate(() => ({
    aiDraft: aiRoutineDraft,
    selectedProg: selectedProgressionExerciseId,
    progDetailHidden: document.getElementById("progression-detail-content")?.classList.contains("hidden"),
    aiPreviewHidden: document.getElementById("ai-routine-preview")?.classList.contains("hidden"),
  }));
  expect(afterWipe.aiDraft).toBeNull();
  expect(afterWipe.selectedProg).toBe("");
  expect(afterWipe.progDetailHidden).toBe(true);
  expect(afterWipe.aiPreviewHidden).toBe(true);
  expect(diag.pageErrors).toEqual([]);
});

test("Flow 3 & 5: Bearer headers across all 5 endpoints, zero direct Gemini, dark/light mobile 390x844 with zero overflow", async ({ page }) => {
  const diag = await setupSeededPage(page);

  // Explicitly exercise all 5 protected endpoints through page fetch with app auth headers
  const pathsChecked = await page.evaluate(async () => {
    const hdrs = typeof getApiAuthHeaders === "function" ? getApiAuthHeaders() : {};
    const reqs = [
      fetch("/api/state", { headers: hdrs }),
      fetch("/api/exercises/custom", { headers: hdrs }),
      fetch("/api/barcode-food?code=7790040119000", { headers: hdrs }),
      fetch("/api/analyze-food", { method: "POST", headers: { "Content-Type": "application/json", ...hdrs }, body: JSON.stringify({ mode: "text", text: "pollo" }) }),
      fetch("/api/routines/generate", { method: "POST", headers: { "Content-Type": "application/json", ...hdrs }, body: JSON.stringify({ goal: "fuerza", level: "intermedio", daysPerWeek: 3 }) }),
    ];
    await Promise.all(reqs);
    return Object.keys(hdrs);
  });
  expect(pathsChecked).toContain("Authorization");
  for (const ep of ["/api/state", "/api/exercises/custom", "/api/barcode-food", "/api/analyze-food", "/api/routines/generate"]) {
    expect(diag.apiAuthHeaders[ep]).toBe(`Bearer ${TEST_TOKEN}`);
  }
  expect(diag.getDirectGeminiCalls()).toBe(0);

  // Mobile 390x844 overflow check in dark & light themes across main views
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => applyUserThemePreferences({ theme_mode: t, accent_color: "#10b981" }), theme);
    for (const view of ["routine", "ai-routine", "stats"]) {
      await page.evaluate((v) => window.navigateTo(v), view);
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth, `${theme} / ${view} horizontal overflow`).toBeLessThanOrEqual(overflow.innerWidth + 1);
    }
  }

  expect(diag.pageErrors).toEqual([]);
  expect(diag.notFoundAssets).toEqual([]);
  const unexpectedConsole = diag.consoleErrors.filter((m) => !/404 \(Not Found\)/.test(m));
  expect(unexpectedConsole).toEqual([]);
});

test("Flow 6 (Phase 6): non-admin hides Admin Panel and redirects cleanly with zero /api/admin calls", async ({ page }) => {
  const diag = await setupSeededPage(page, { role: "user" });

  await expect(page.locator("#sidebar-admin-btn")).toBeHidden();
  await expect(page.locator("#account-open-admin-btn")).toBeHidden();

  await page.evaluate(() => window.navigateTo("admin"));
  await expect(page.locator("#view-admin")).toBeHidden();
  await expect(page.locator("#routine-view")).toBeVisible();

  const adminCalls = Object.keys(diag.apiAuthHeaders).filter((p) => p.startsWith("/api/admin/"));
  expect(adminCalls).toEqual([]);
  expect(diag.pageErrors).toEqual([]);
  expect(diag.notFoundAssets).toEqual([]);
});

test("Flow 7 (Phase 6): admin creates/copies/revokes invite code, approves/suspends user with confirmation, clears state on logout, mobile 390x844", async ({ page }) => {
  const diag = await setupSeededPage(page, { role: "admin" });

  // Mock clipboard write safely
  await page.evaluate(() => {
    window.__copiedText = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (txt) => { window.__copiedText = txt; } },
    });
  });

  await expect(page.locator("#sidebar-admin-btn")).toBeAttached();
  await page.evaluate(() => window.navigateTo("admin"));
  await expect(page.locator("#view-admin")).toBeVisible();
  await expect(page.locator("#admin-invites-list")).toContainText("VIGOR-INIT-0001");

  // Create invite code & copy it
  await page.locator("#admin-invite-label").fill("Beta E2E");
  await page.locator("#btn-admin-create-invites").click();
  await expect(page.locator("#admin-created-codes-box")).toBeVisible();
  await expect(page.locator("#admin-created-codes-list")).toContainText("VIGOR-TEST-E2E1");
  await page.locator("#admin-created-codes-list button").first().click();
  const copied = await page.evaluate(() => window.__copiedText);
  expect(copied).toBe("VIGOR-TEST-E2E1");

  // Revoke newly created code
  const createdRow = page.locator("#admin-invites-list .admin-row-card", { hasText: "VIGOR-TEST-E2E1" });
  await createdRow.getByRole("button", { name: "Revocar" }).click();
  await expect(createdRow).toContainText("Revocado");

  // Switch to accounts tab: approve pending & suspend active with explicit inline confirmation
  await page.locator("#admin-tab-users").click();
  await expect(page.locator("#admin-users-list")).toContainText("Martin");
  const martinRow = page.locator("#admin-users-list .admin-row-card", { hasText: "Martin" });
  await martinRow.getByRole("button", { name: "Aprobar" }).click();
  await expect(martinRow).toContainText("Activa");

  const luciaRow = page.locator("#admin-users-list .admin-row-card", { hasText: "Lucia" });
  await luciaRow.getByRole("button", { name: "Suspender" }).click();
  await expect(page.locator("#admin-user-confirm-box")).toBeVisible();
  await page.locator("#btn-admin-confirm-suspend").click();
  await expect(luciaRow).toContainText("Suspendida");

  // Mobile 390x844 overflow check in dark & light themes
  for (const theme of ["dark", "light"]) {
    await page.evaluate((t) => applyUserThemePreferences({ theme_mode: t, accent_color: "#10b981" }), theme);
    await page.waitForTimeout(80);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth, `${theme} / admin horizontal overflow`).toBeLessThanOrEqual(overflow.innerWidth + 1);
  }

  // Verify Bearer headers across all called admin endpoints
  for (const ep of ["/api/admin/invite-codes", "/api/admin/invite-codes/VIGOR-TEST-E2E1", "/api/admin/users", "/api/admin/users/22222222-2222-4222-8222-222222222222", "/api/admin/users/33333333-3333-4333-8333-333333333333"]) {
    expect(diag.apiAuthHeaders[ep]).toBe(`Bearer ${TEST_TOKEN}`);
  }

  // Verify logout cleanup wipes admin caches, DOM, and hides admin controls
  await page.evaluate(() => clearLocalAccountState());
  const wiped = await page.evaluate(() => ({
    invitesLen: document.getElementById("admin-invites-list")?.children.length || 0,
    usersLen: document.getElementById("admin-users-list")?.children.length || 0,
    sidebarHidden: document.getElementById("sidebar-admin-btn")?.classList.contains("hidden"),
    accountHidden: document.getElementById("account-open-admin-btn")?.classList.contains("hidden"),
    viewHidden: document.getElementById("view-admin")?.classList.contains("hidden"),
  }));
  expect(wiped).toEqual({ invitesLen: 0, usersLen: 0, sidebarHidden: true, accountHidden: true, viewHidden: true });

  expect(diag.pageErrors).toEqual([]);
  expect(diag.notFoundAssets).toEqual([]);
  const unexpectedConsole = diag.consoleErrors.filter((m) => !/404 \(Not Found\)/.test(m));
  expect(unexpectedConsole).toEqual([]);
});

test("Flow 8 (Phase 7): Capacitor native routes all /api/* to __CLOUD_API_URL__ and skips sw.js registration", async ({ page }) => {
  const pageErrors = [];
  const notFoundAssets = [];
  const remoteApiCalls = [];
  const localApiCalls = [];
  const CLOUD_ORIGIN = "https://vigorgym.pages.dev";

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("response", (res) => {
    if (res.status() === 404 && res.url().startsWith(baseUrl) && !new URL(res.url()).pathname.startsWith("/api/")) {
      notFoundAssets.push(res.url());
    }
  });

  await page.route("https://api.open-meteo.com/**", (route) => {
    route.fulfill({ json: { current_weather: { temperature: 22, weathercode: 0 } } });
  });

  await page.route("https://mock.supabase.co/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/rest/v1/profiles")) {
      return route.fulfill({
        json: [{
          id: TEST_UID,
          display_name: "Nico",
          role: "admin",
          status: "active",
          training_mode: "solo",
          onboarding_completed: true,
          theme_mode: "dark",
          accent_color: "#10b981",
          weight_unit: "kg",
        }],
      });
    }
    return route.fulfill({ json: [] });
  });

  await page.route(`${baseUrl}/api/**`, (route) => {
    localApiCalls.push(route.request().url());
    return route.fulfill({ status: 404, json: { error: "Unexpected local /api call" } });
  });

  await page.route(`${CLOUD_ORIGIN}/api/**`, (route) => {
    const reqUrl = new URL(route.request().url());
    remoteApiCalls.push({
      path: reqUrl.pathname,
      auth: route.request().headers()["authorization"] || "",
    });
    if (reqUrl.pathname === "/api/duo/status") {
      return route.fulfill({
        json: { training_mode: "solo", onboarding_completed: true, has_active_link: false, partner: null, pending_invite: null },
      });
    }
    if (reqUrl.pathname === "/api/admin/invite-codes") {
      return route.fulfill({ json: { invites: [] } });
    }
    if (reqUrl.pathname === "/api/admin/users") {
      return route.fulfill({ json: { users: [] } });
    }
    if (reqUrl.pathname === "/api/exercises/custom") {
      return route.fulfill({ json: { exercises: [] } });
    }
    return route.fulfill({ json: { ok: true } });
  });

  await page.route("**/capacitor.js", (route) => {
    route.fulfill({
      contentType: "application/javascript",
      body: `window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android" };`,
    });
  });

  await page.route("**/config.js", (route) => {
    route.fulfill({
      contentType: "application/javascript",
      body: `window.__SUPABASE_URL__ = "https://mock.supabase.co"; window.__SUPABASE_ANON_KEY__ = "mock-anon"; window.__CLOUD_API_URL__ = "${CLOUD_ORIGIN}"; window.__AUTH_REQUIRED__ = true;`,
    });
  });

  await page.addInitScript(({ uid, token }) => {
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android" };
    window.__swRegisterCalls = 0;
    try {
      Object.defineProperty(navigator, "serviceWorker", {
        configurable: true,
        value: {
          register: () => {
            window.__swRegisterCalls += 1;
            return Promise.resolve({ scope: "/", update: () => Promise.resolve() });
          },
          ready: Promise.resolve({ active: null }),
          controller: null,
        },
      });
    } catch (_) {}
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem(
      "vigor_auth_session",
      JSON.stringify({ access_token: token, refresh_token: "e2e-refresh", expires_at: expiresAt, user: { id: uid, email: "e2e@vigor.test" } }),
    );
    localStorage.setItem(
      "vigor_user_profile",
      JSON.stringify({ id: uid, display_name: "Nico", role: "admin", status: "active", training_mode: "solo", onboarding_completed: true, theme_mode: "dark", accent_color: "#10b981", weight_unit: "kg" }),
    );
    localStorage.setItem("gymTheme", "dark");
    localStorage.setItem("gymActiveUser", "facu");
    localStorage.setItem("vigor_who_trains_today", "facu");
  }, { uid: TEST_UID, token: TEST_TOKEN });

  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);

  // Trigger app helpers across auth/state/food/barcode/custom/ai/admin endpoints
  const resolved = await page.evaluate(async () => {
    const endpoints = {
      state: getAuthApiEndpoint("/api/state"),
      custom: getAuthApiEndpoint("/api/exercises/custom"),
      generate: getAiRoutineGenerateEndpoint(),
      analyze: getAnalyzeFoodEndpoint(),
      barcode: getBarcodeFoodEndpoint(),
      adminInvites: getAdminApiEndpoint("invite-codes"),
      adminUsers: getAdminApiEndpoint("users"),
      duoStatus: getDuoApiEndpoint("/api/duo/status"),
      register: getAuthApiEndpoint("/api/auth/register-invite"),
      account: getAuthApiEndpoint("/api/auth/account"),
    };
    const hdrs = getApiAuthHeaders();
    await Promise.all([
      fetch(endpoints.state, { headers: hdrs }),
      fetch(endpoints.custom, { headers: hdrs }),
      fetch(endpoints.adminInvites, { headers: hdrs }),
      fetch(endpoints.adminUsers, { headers: hdrs }),
    ]);
    return { endpoints, swCalls: window.__swRegisterCalls };
  });

  expect(resolved.swCalls).toBe(0);
  for (const [name, ep] of Object.entries(resolved.endpoints)) {
    expect(ep, `${name} must resolve to ${CLOUD_ORIGIN}`).toMatch(new RegExp(`^${CLOUD_ORIGIN.replace(/\./g, "\\.")}/api/`));
  }
  expect(localApiCalls).toEqual([]);
  for (const required of ["/api/state", "/api/exercises/custom", "/api/admin/invite-codes", "/api/admin/users"]) {
    const hit = remoteApiCalls.find((c) => c.path === required);
    expect(hit, `Expected remote call to ${required}`).toBeTruthy();
    expect(hit.auth).toBe(`Bearer ${TEST_TOKEN}`);
  }

  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

  // Verify Android hardware Back button handler: z-index priority -> minimized timer never traps -> confirm-modal -> secondary view -> exit
  const backSeq = await page.evaluate(async () => {
    window.openAccountSettingsModal();
    const rescue = document.getElementById("rescue-modal");
    rescue?.classList.remove("hidden");
    const stepRescueFirst = window.__vigorHandleAndroidBack();
    await new Promise((r) => setTimeout(r, 350)); // closeRescueModal fades out for 300ms
    const rescueClosed = rescue?.classList.contains("hidden");
    const accountStillOpen = !document.getElementById("account-settings-modal")?.classList.contains("hidden");

    const stepAccount = window.__vigorHandleAndroidBack();
    const modalClosed = document.getElementById("account-settings-modal")?.classList.contains("hidden");

    // Minimized rest timer (#timer-modal visible, #timer-full hidden, stale dataset.minimized="false") must NOT trap Back
    const tm = document.getElementById("timer-modal");
    const tf = document.getElementById("timer-full");
    tm?.classList.remove("hidden");
    tf?.classList.add("hidden");
    if (tm) tm.dataset.minimized = "false";

    window.navigateTo("stats");
    const stepFromStatsWithMiniTimer = window.__vigorHandleAndroidBack();
    const backOnRoutine = !document.getElementById("routine-view")?.classList.contains("hidden");
    const stepExitWithMiniTimer = window.__vigorHandleAndroidBack();

    tm?.classList.add("hidden");
    tf?.classList.remove("hidden");

    return {
      stepRescueFirst,
      rescueClosed,
      accountStillOpen,
      stepAccount,
      modalClosed,
      stepFromStatsWithMiniTimer,
      backOnRoutine,
      stepExitWithMiniTimer,
    };
  });
  expect(backSeq).toEqual({
    stepRescueFirst: "handled",
    rescueClosed: true,
    accountStillOpen: true,
    stepAccount: "handled",
    modalClosed: true,
    stepFromStatsWithMiniTimer: "handled",
    backOnRoutine: true,
    stepExitWithMiniTimer: "exit",
  });

  expect(pageErrors).toEqual([]);
  expect(notFoundAssets).toEqual([]);
});

test("Flow 9: static privacy.html loads 200 with contact/deletion anchor, back link, dark/light mobile 390x844 zero overflow", async ({ page }) => {
  const pageErrors = [];
  const notFoundAssets = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("response", (res) => {
    if (res.status() === 404) {
      notFoundAssets.push(res.url());
    }
  });

  await page.setViewportSize({ width: 390, height: 844 });
  for (const colorScheme of ["dark", "light"]) {
    await page.emulateMedia({ colorScheme });
    const response = await page.goto(`${baseUrl}/privacy.html`, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `${colorScheme} privacy.html status`).toBe(200);
    await expect(page.locator("body")).toContainText("Alfa Digital");
    await expect(page.locator("body")).toContainText("alfa.digital.arg@gmail.com");
    await expect(page.locator("#eliminacion-de-datos")).toBeVisible();
    await expect(page.locator('a[href="./index.html"]').first()).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth, `${colorScheme} privacy.html horizontal overflow`).toBeLessThanOrEqual(overflow.innerWidth + 1);
  }

  expect(pageErrors).toEqual([]);
  expect(notFoundAssets).toEqual([]);
});
