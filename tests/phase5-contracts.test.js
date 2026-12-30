"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const CatalogCore = require("../catalog-core");
const RoutineBuilder = require("../routine-builder");
const AiRoutineCore = require("../ai-routine-core");
const ProgressionCore = require("../progression-core");

const stateHandler = require("../api/state");
const analyzeFoodHandler = require("../api/analyze-food");
const barcodeFoodHandler = require("../api/barcode-food");
const customExercisesHandler = require("../api/exercises/custom");
const generateRoutineHandler = require("../api/routines/generate");

const ACTIVE_UID = "11111111-1111-4111-8111-111111111111";
const PENDING_UID = "22222222-2222-4222-8222-222222222222";

function asNode(handler) {
  return async (url, { method = "GET", headers = {}, body } = {}) => {
    const reqHeaders = {};
    for (const [k, v] of Object.entries(headers)) reqHeaders[k.toLowerCase()] = v;
    const req = {
      url,
      method,
      headers: reqHeaders,
      body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body)),
      on() {},
      destroy() {},
    };
    const resHeaders = new Headers();
    let resolve;
    const done = new Promise((r) => { resolve = r; });
    const res = {
      statusCode: 200,
      setHeader(k, v) { resHeaders.set(k, v); },
      writeHead(code, hdrs = {}) {
        this.statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) resHeaders.set(k, v);
      },
      end(chunk = "") {
        resolve(new Response(this.statusCode === 204 ? null : chunk, { status: this.statusCode, headers: resHeaders }));
      },
    };
    handler(req, res);
    return done;
  };
}

function setEnv(t, overrides) {
  const prev = new Map();
  for (const [k, v] of Object.entries(overrides)) {
    prev.set(k, process.env[k]);
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  t.after(() => {
    for (const [k, v] of prev.entries()) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test("Phase 3 -> Phase 4 -> Phase 5 contract: AI output validates in RoutineBuilder and snapshots feed ProgressionCore", () => {
  const customEx = {
    id: "custom-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    name: "Prensa unilateral custom",
    muscleGroup: "pierna_gluteo",
    secondaryMuscles: [],
    equipment: "maquina",
    movementPattern: "dominante_rodilla",
    difficulty: "intermedio",
    source: "custom",
    defaultSets: 3,
    defaultReps: "8-12",
    defaultRestSec: 90,
  };
  const allowed = AiRoutineCore.buildCatalogSummaryForPrompt(CatalogCore.BASE_EXERCISES, [customEx], {
    equipment: ["barra", "maquina"],
    includeCustomExercises: true,
  });
  const aiResult = AiRoutineCore.normalizeGeneratedRoutine(
    JSON.stringify({
      name: "Plan Integrado IA",
      rationale: "Contrato entre fases.",
      days: [{
        day: "Día 1",
        title: "Pierna y Empuje",
        exercises: [
          { exerciseId: "press-banca-barra", sets: 3, reps: "8-10", restSec: 90 },
          { exerciseId: customEx.id, sets: 3, reps: "10-12", restSec: 90 },
        ],
      }],
    }),
    allowed,
  );
  assert.equal(aiResult.ok, true);

  const builderResult = RoutineBuilder.validateDraft({
    name: aiResult.data.name,
    source: "ai",
    data: aiResult.data.days,
  });
  assert.equal(builderResult.ok, true);
  assert.equal(builderResult.value.source, "ai");

  const block0 = builderResult.value.data[0].exercises[0];
  const block1 = builderResult.value.data[0].exercises[1];
  const summary = ProgressionCore.buildProgressionSummary(
    {
      "2026-12-28": {
        facu: true,
        weights: { "0-0-0": { facu: "70" }, "0-1-0": { facu: "80" } },
        reps: { "0-0-0": { facu: "8" }, "0-1-0": { facu: "10" } },
        completed_sets: { "0-0-0": { facu: true }, "0-1-0": { facu: true } },
        exerciseSnapshots: {
          facu: {
            "0-0-0": { exerciseId: block0.exerciseId, exerciseName: block0.exerciseName, routineId: "r-ai" },
            "0-1-0": { exerciseId: block1.exerciseId, exerciseName: block1.exerciseName, routineId: "r-ai" },
          },
        },
      },
    },
    { slot: "facu", catalogExercises: CatalogCore.BASE_EXERCISES, customExercises: [] },
  );

  assert.equal(summary.hasData, true);
  assert.equal(summary.byId["press-banca-barra"].prs.bestWeight.value, 70);
  assert.equal(summary.byId[customEx.id].name, customEx.name);
  assert.equal(summary.byId[customEx.id].isDeletedCustom, true);
});

test("AUTH_REQUIRED=true enforces 401 (missing/invalid) and 403 (pending) across all 5 endpoints (Node & Pages)", async (t) => {
  setEnv(t, {
    SUPABASE_URL: "https://test.supabase.co",
    SUPABASE_ANON_KEY: "test-anon",
    SUPABASE_SERVICE_ROLE_KEY: "test-service",
    AUTH_REQUIRED: "true",
    GEMINI_API_KEY: "gem-test",
    OPENROUTER_API_KEY: "",
  });

  const mockFetch = async (rawUrl) => {
    const url = new URL(rawUrl);
    if (url.pathname === "/auth/v1/user") {
      return Response.json({ id: PENDING_UID });
    }
    if (url.pathname === "/rest/v1/profiles") {
      return Response.json([{ id: PENDING_UID, status: "pending" }]);
    }
    return Response.json({ error: "unexpected " + rawUrl }, { status: 500 });
  };

  t.mock.method(globalThis, "fetch", mockFetch);

  const cases = [
    ["state", asNode(stateHandler), "/api/state", "GET", undefined],
    ["analyze-food", asNode(analyzeFoodHandler), "/api/analyze-food", "POST", { mode: "text", text: "pollo" }],
    ["barcode-food", asNode(barcodeFoodHandler), "/api/barcode-food?code=7790040119000", "GET", undefined],
    ["custom-exercises", asNode(customExercisesHandler), "/api/exercises/custom", "GET", undefined],
    ["routines-generate", asNode(generateRoutineHandler), "/api/routines/generate", "POST", { goal: "fuerza", level: "intermedio", daysPerWeek: 3 }],
  ];

  for (const [name, ask, url, method, body] of cases) {
    const noJwt = await ask(url, { method, headers: { "Content-Type": "application/json" }, body });
    assert.equal(noJwt.status, 401, `${name} must return 401 without JWT`);

    const pendingUser = await ask(url, {
      method,
      headers: { Authorization: "Bearer pending-jwt", "Content-Type": "application/json" },
      body,
    });
    assert.equal(pendingUser.status, 403, `${name} must return 403 for pending profile`);
    assert.equal((await pendingUser.json()).errorCode, "ACCOUNT_INACTIVE");
  }

  // Pages _auth parity for pending status
  const pagesAuth = await import("../functions/api/_auth.js");
  const pagesRes = await pagesAuth.verifyRequestAuth(
    new Request("https://vigorgym.pages.dev/api/state", { headers: { Authorization: "Bearer pending-jwt" } }),
    {
      env: {
        SUPABASE_URL: "https://test.supabase.co",
        SUPABASE_ANON_KEY: "test-anon",
        SUPABASE_SERVICE_ROLE_KEY: "test-service",
        AUTH_REQUIRED: "true",
      },
      fetchImpl: mockFetch,
    },
  );
  assert.equal(pagesRes.ok, false);
  assert.equal(pagesRes.status, 403);
  assert.equal(pagesRes.errorCode, "ACCOUNT_INACTIVE");

  // Also assert suspended account returns ACCOUNT_SUSPENDED
  const suspendedRes = await pagesAuth.verifyRequestAuth(
    new Request("https://vigorgym.pages.dev/api/state", { headers: { Authorization: "Bearer suspended-jwt" } }),
    {
      env: {
        SUPABASE_URL: "https://test.supabase.co",
        SUPABASE_ANON_KEY: "test-anon",
        SUPABASE_SERVICE_ROLE_KEY: "test-service",
        AUTH_REQUIRED: "true",
      },
      fetchImpl: async (rawUrl) => {
        if (new URL(rawUrl).pathname === "/auth/v1/user") return Response.json({ id: PENDING_UID });
        return Response.json([{ id: PENDING_UID, status: "suspended" }]);
      },
    },
  );
  assert.equal(suspendedRes.ok, false);
  assert.equal(suspendedRes.status, 403);
  assert.equal(suspendedRes.errorCode, "ACCOUNT_SUSPENDED");
});

test("POST /api/routines/generate without OPENROUTER_API_KEY returns 502 and refunds quota on Gemini failure", async (t) => {
  setEnv(t, {
    SUPABASE_URL: "https://test.supabase.co",
    SUPABASE_ANON_KEY: "test-anon",
    SUPABASE_SERVICE_ROLE_KEY: "test-service",
    AUTH_REQUIRED: "true",
    GEMINI_API_KEY: "gem-test",
    OPENROUTER_API_KEY: "",
  });

  const patches = [];
  t.mock.method(globalThis, "fetch", async (rawUrl, options = {}) => {
    const url = new URL(rawUrl);
    const method = (options.method || "GET").toUpperCase();
    const auth = new Headers(options.headers).get("authorization") || "";

    if (url.pathname === "/auth/v1/user") return Response.json({ id: ACTIVE_UID });
    if (url.pathname === "/rest/v1/profiles") return Response.json([{ id: ACTIVE_UID, status: "active" }]);
    if (url.pathname === "/rest/v1/custom_exercises") return Response.json([]);
    if (url.pathname === "/rest/v1/ai_routine_generations") {
      if (method === "POST") return Response.json([{ ...JSON.parse(options.body), status: "pending" }], { status: 201 });
      if (method === "PATCH") {
        patches.push({ auth, statusFilter: url.searchParams.get("status"), body: JSON.parse(options.body) });
        return Response.json([{ status: "failed" }]);
      }
    }
    if (url.hostname === "generativelanguage.googleapis.com") {
      return Response.json({ error: "quota exhausted" }, { status: 429 });
    }
    if (url.hostname === "openrouter.ai") {
      assert.fail("OpenRouter must not be called when OPENROUTER_API_KEY is unset");
    }
    return Response.json({ error: "unexpected" }, { status: 500 });
  });

  const res = await asNode(generateRoutineHandler)("/api/routines/generate", {
    method: "POST",
    headers: { Authorization: "Bearer active-jwt", "Content-Type": "application/json" },
    body: { goal: "hipertrofia", level: "intermedio", daysPerWeek: 3 },
  });
  assert.equal(res.status, 502);
  assert.equal(patches.length, 1);
  assert.equal(patches[0].auth, "Bearer test-service");
  assert.equal(patches[0].statusFilter, "eq.pending");
  assert.equal(patches[0].body.status, "failed");
});
