"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRequestHandler } = require("../server");
const generateHandler = require("../api/routines/generate");

const SELF = "11111111-1111-4111-8111-111111111111";
const SUSPENDED = "22222222-2222-4222-8222-222222222222";
const CUSTOM_ID = "custom-11111111-1111-4111-8111-111111111111";
const FOREIGN_CUSTOM_ID = "custom-99999999-9999-4999-8999-999999999999";
const GEN_URL = "/api/routines/generate";

const BASE_ENV = {
  SUPABASE_URL: "https://test.supabase.co",
  SUPABASE_ANON_KEY: "test-anon",
  SUPABASE_SERVICE_ROLE_KEY: "test-service",
  AUTH_REQUIRED: "false",
  GEMINI_API_KEY: "gem-test-key",
  GEMINI_MODEL: "gemini-2.5-flash",
  OPENROUTER_API_KEY: "or-test-key",
  OPENROUTER_MODEL: "nvidia/nemotron-3.5-super-vl:free",
};

const VALID_BODY = {
  goal: "hipertrofia",
  level: "intermedio",
  daysPerWeek: 2,
  sessionMinutes: 60,
  equipment: ["barra", "mancuernas"],
  includeCustomExercises: true,
  notes: "Sin dolor",
};

const VALID_AI_ROUTINE = JSON.stringify({
  name: "Hipertrofia 2 días",
  rationale: "Equilibrio entre empuje, tracción y pierna.",
  days: [
    {
      day: "Día 1",
      title: "Empuje y Tracción",
      exercises: [
        { exerciseId: "press-banca-barra", sets: 3, reps: "8-12", restSec: 90, notes: "Controlar" },
        { exerciseId: CUSTOM_ID, sets: 3, reps: "10-12", restSec: 90, notes: "Pausa" },
      ],
    },
    {
      day: "Día 2",
      title: "Pierna",
      exercises: [
        { exerciseId: "sentadilla-libre-barra", sets: 4, reps: "6-8", restSec: 120, notes: "Firme" },
      ],
    },
  ],
});

function setMockEnv(t, overrides = {}) {
  const full = { ...BASE_ENV, ...overrides };
  const prev = new Map();
  for (const [k, v] of Object.entries(full)) {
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

function createMockFetch({
  quotaExceeded = false,
  geminiHandler,
  openrouterHandler,
  includeCustomRow = true,
} = {}) {
  const records = [];
  const calls = { gemini: 0, openrouter: 0, customQuery: null, inserts: [], patches: [] };

  const fetchImpl = async (rawUrl, options = {}) => {
    const url = new URL(rawUrl);
    const method = (options.method || "GET").toUpperCase();
    const auth = new Headers(options.headers).get("authorization") || "";

    if (url.pathname === "/auth/v1/user") {
      if (auth === "Bearer own-jwt") return Response.json({ id: SELF });
      if (auth === "Bearer suspended-jwt") return Response.json({ id: SUSPENDED });
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }

    if (url.pathname === "/rest/v1/profiles") {
      const id = url.searchParams.get("id");
      const isSuspended = id === `eq.${SUSPENDED}`;
      return Response.json([{ id: isSuspended ? SUSPENDED : SELF, status: isSuspended ? "suspended" : "active" }]);
    }

    if (url.pathname === "/rest/v1/custom_exercises") {
      assert.equal(auth, "Bearer own-jwt");
      assert.equal(url.searchParams.get("user_id"), `eq.${SELF}`);
      assert.equal(url.searchParams.get("archived"), "eq.false");
      calls.customQuery = url.toString();
      return Response.json(includeCustomRow ? [{
        id: CUSTOM_ID,
        user_id: SELF,
        name: "Remo landmine propio",
        muscle_group: "espalda",
        equipment: "barra",
        movement_pattern: "traccion",
        notes: "",
        default_sets: 3,
        default_reps: "8-12",
        default_rest_sec: 90,
        archived: false,
      }] : []);
    }

    if (url.pathname === "/rest/v1/ai_routine_generations") {
      if (method === "POST") {
        assert.equal(auth, "Bearer own-jwt");
        const body = JSON.parse(options.body);
        assert.equal(body.user_id, SELF);
        calls.inserts.push(body);
        if (quotaExceeded) {
          return Response.json({ code: "VAI01", message: "Límite diario alcanzado" }, { status: 400 });
        }
        records.push({ ...body, status: "pending" });
        return Response.json([{ ...body, status: "pending" }], { status: 201 });
      }
      if (method === "PATCH") {
        assert.equal(auth, "Bearer test-service");
        assert.equal(url.searchParams.get("status"), "eq.pending");
        assert.equal(url.searchParams.get("user_id"), `eq.${SELF}`);
        const patch = JSON.parse(options.body);
        calls.patches.push({ query: url.search, patch });
        return Response.json([{ id: url.searchParams.get("id")?.replace(/^eq\./, ""), ...patch }]);
      }
    }

    if (url.hostname === "generativelanguage.googleapis.com") {
      calls.gemini += 1;
      assert.equal(url.searchParams.has("key"), false, "Gemini key must be passed in header, not URL");
      assert.equal(new Headers(options.headers).get("x-goog-api-key"), "gem-test-key");
      if (geminiHandler) return geminiHandler(rawUrl, options);
      return Response.json({ candidates: [{ content: { parts: [{ text: VALID_AI_ROUTINE }] } }] });
    }

    if (url.hostname === "openrouter.ai") {
      calls.openrouter += 1;
      if (openrouterHandler) return openrouterHandler(rawUrl, options);
      return Response.json({ choices: [{ message: { content: VALID_AI_ROUTINE } }] });
    }

    return Response.json({ error: "unexpected url: " + rawUrl }, { status: 500 });
  };

  return { fetchImpl, calls, records };
}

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

test("triple adapter parity: OPTIONS, 405, fail-closed auth 401/403, rate limit 429, happy path Gemini", async (t) => {
  const pages = await import("../functions/api/routines/generate.js");
  setMockEnv(t);

  for (const [label, ask] of [
    ["Node", asNode(createRequestHandler())],
    ["Vercel", asNode(generateHandler)],
    ["Pages", (url, opts = {}) => {
      const method = (opts.method || "GET").toUpperCase();
      const request = new Request("https://vigorgym.pages.dev" + url, {
        method,
        headers: opts.headers,
        body: method === "GET" || method === "OPTIONS" ? undefined : (typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body)),
      });
      const context = { request, env: BASE_ENV };
      if (method === "OPTIONS") return pages.onRequestOptions(context);
      if (method === "POST") return pages.onRequestPost(context);
      return pages.onRequest(context);
    }],
  ]) {
    await t.test(label, async (st) => {
      const mock = createMockFetch();
      st.mock.method(globalThis, "fetch", mock.fetchImpl);

      const optRes = await ask(GEN_URL, { method: "OPTIONS", headers: { Origin: "https://vigorgym.pages.dev" } });
      assert.equal(optRes.status, 204);
      assert.equal(optRes.headers.get("access-control-allow-origin"), "https://vigorgym.pages.dev");

      assert.equal((await ask(GEN_URL, { method: "GET" })).status, 405);

      // Fail-closed auth even when AUTH_REQUIRED=false
      assert.equal((await ask(GEN_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: VALID_BODY })).status, 401);
      assert.equal((await ask(GEN_URL, { method: "POST", headers: { Authorization: "Bearer bad", "Content-Type": "application/json" }, body: VALID_BODY })).status, 401);
      assert.equal((await ask(GEN_URL, { method: "POST", headers: { Authorization: "Bearer suspended-jwt", "Content-Type": "application/json" }, body: VALID_BODY })).status, 403);

      // Oversized body > 32 KB -> 413
      const hugeRes = await ask(GEN_URL, {
        method: "POST",
        headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
        body: JSON.stringify({ ...VALID_BODY, notes: "a".repeat(34000) }),
      });
      assert.equal(hugeRes.status, 413);

      // Malformed JSON -> 400
      const badJsonRes = await ask(GEN_URL, {
        method: "POST",
        headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
        body: "{bad",
      });
      assert.equal(badJsonRes.status, 400);

      // Happy path Gemini
      const okRes = await ask(GEN_URL, {
        method: "POST",
        headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
        body: VALID_BODY,
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.headers.get("cache-control"), "no-store");
      const data = await okRes.json();
      assert.equal(data.provider, "gemini");
      assert.equal(data.routine.source, "ai");
      assert.equal(data.routine.days[0].exercises[1].exerciseId, CUSTOM_ID);
      assert.equal(mock.calls.gemini, 1);
      assert.equal(mock.calls.openrouter, 0);
      assert.equal(mock.calls.patches.at(-1).patch.status, "completed");
      assert.equal(mock.calls.patches.at(-1).patch.provider, "gemini");
    });
  }
});

test("rate limit VAI01 returns 429 without invoking AI providers", async (t) => {
  setMockEnv(t);
  const mock = createMockFetch({ quotaExceeded: true });
  t.mock.method(globalThis, "fetch", mock.fetchImpl);

  const res = await asNode(generateHandler)(GEN_URL, {
    method: "POST",
    headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
    body: VALID_BODY,
  });
  assert.equal(res.status, 429);
  const body = await res.json();
  assert.equal(body.errorCode, "AI_ROUTINE_RATE_LIMIT");
  assert.equal(mock.calls.gemini, 0);
  assert.equal(mock.calls.openrouter, 0);
});

test("falls back to OpenRouter on Gemini timeout/429/invalid JSON, and refunds quota on double failure", async (t) => {
  setMockEnv(t);

  // Case 1: Gemini returns 429 -> OpenRouter succeeds
  {
    const mock = createMockFetch({
      geminiHandler: () => Response.json({ error: "rate limited" }, { status: 429 }),
    });
    t.mock.method(globalThis, "fetch", mock.fetchImpl);
    const res = await asNode(generateHandler)(GEN_URL, {
      method: "POST",
      headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
      body: VALID_BODY,
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.provider, "openrouter");
    assert.equal(mock.calls.gemini, 1);
    assert.equal(mock.calls.openrouter, 1);
    assert.equal(mock.calls.patches.at(-1).patch.status, "completed");
  }

  // Case 2: Gemini returns ungrounded foreign custom exercise -> OpenRouter succeeds
  {
    const badRoutine = JSON.stringify({
      name: "Plan",
      days: [{ day: "Día 1", title: "X", exercises: [{ exerciseId: FOREIGN_CUSTOM_ID, sets: 3, reps: "10", restSec: 60 }] }],
    });
    const mock = createMockFetch({
      geminiHandler: () => Response.json({ candidates: [{ content: { parts: [{ text: badRoutine }] } }] }),
    });
    t.mock.method(globalThis, "fetch", mock.fetchImpl);
    const res = await asNode(generateHandler)(GEN_URL, {
      method: "POST",
      headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
      body: VALID_BODY,
    });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).provider, "openrouter");
  }

  // Case 3: Both Gemini and OpenRouter fail -> 502 + refund quota (status: "failed")
  {
    const mock = createMockFetch({
      geminiHandler: () => Response.json({ error: "down" }, { status: 500 }),
      openrouterHandler: () => Response.json({ choices: [{ message: { content: "not json" } }] }),
    });
    t.mock.method(globalThis, "fetch", mock.fetchImpl);
    const res = await asNode(generateHandler)(GEN_URL, {
      method: "POST",
      headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
      body: VALID_BODY,
    });
    assert.equal(res.status, 502);
    assert.equal(mock.calls.patches.at(-1).patch.status, "failed");
  }
});

test("returns 503 when neither GEMINI_API_KEY nor OPENROUTER_API_KEY is configured", async (t) => {
  setMockEnv(t, { GEMINI_API_KEY: "", OPENROUTER_API_KEY: "" });
  const mock = createMockFetch();
  t.mock.method(globalThis, "fetch", mock.fetchImpl);

  const res = await asNode(generateHandler)(GEN_URL, {
    method: "POST",
    headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
    body: VALID_BODY,
  });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).errorCode, "AI_CONFIG_MISSING");
  assert.equal(mock.calls.inserts.length, 0);
});

test("supports refine mode and aborts stalled Gemini call via AbortController timeout", async (t) => {
  setMockEnv(t);
  const customHandler = generateHandler.createGenerateRoutineHandler({ timeoutMs: 25 });
  const mock = createMockFetch({
    geminiHandler: (_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new Error("aborted")));
    }),
  });
  t.mock.method(globalThis, "fetch", mock.fetchImpl);

  const res = await asNode(customHandler)(GEN_URL, {
    method: "POST",
    headers: { Authorization: "Bearer own-jwt", "Content-Type": "application/json" },
    body: {
      mode: "refine",
      instruction: "Cambiar ejercicios de pierna por variantes más cortas",
      previousRoutine: {
        name: "Hipertrofia 2 días",
        data: [
          {
            day: "Día 1",
            title: "Torso",
            exercises: [{ exerciseId: "press-banca-barra", exerciseName: "Press de banca con barra", sets: 3, reps: "8-12", restSec: 90 }],
          },
        ],
      },
    },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.provider, "openrouter");
  assert.equal(mock.calls.inserts[0].mode, "refine");
});

test("api/routines/_ai.js does not import Node api/_auth.js (Cloudflare Pages safe)", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const src = fs.readFileSync(path.join(__dirname, "..", "api", "routines", "_ai.js"), "utf8");
  assert.equal(/require\(["']\.\.\/_auth["']\)/.test(src), false);
  assert.equal(/\bBuffer\b/.test(src), false);
});

test("smoke hardening: migration revokes UPDATE from authenticated and caps input_summary size", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const hardeningSql = fs.readFileSync(
    path.join(__dirname, "..", "supabase", "migrations", "20261230_generador_rutinas_ia_hardening.sql"),
    "utf8",
  );
  assert.match(hardeningSql, /REVOKE UPDATE ON TABLE public\.ai_routine_generations FROM authenticated/);
  assert.match(hardeningSql, /DROP POLICY IF EXISTS ai_routine_generations_update_owner/);
  assert.match(hardeningSql, /pg_column_size\(input_summary\)\s*<=\s*2048/);
});
