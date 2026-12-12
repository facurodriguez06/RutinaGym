"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");

const stateModule = require("../api/state");

function createMockReq(method, body) {
  const req = new EventEmitter();
  req.method = method;
  process.nextTick(() => {
    if (body !== undefined) {
      const serialized = typeof body === "string" ? body : JSON.stringify(body);
      req.emit("data", serialized);
    }
    req.emit("end");
  });
  return req;
}

function createMockRes() {
  const headers = {};
  let rawBody = "";
  return {
    statusCode: 200,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeaders() {
      return headers;
    },
    end(chunk) {
      if (chunk) rawBody += chunk;
    },
    json() {
      return JSON.parse(rawBody || "{}");
    },
  };
}

test("exports handler function and createStateHandler factory", () => {
  assert.equal(typeof stateModule, "function");
  assert.equal(typeof stateModule.createStateHandler, "function");
});

test("OPTIONS returns 204 with CORS headers", async () => {
  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => false,
  });

  const req = createMockReq("OPTIONS");
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 204);
  const headers = res.getHeaders();
  assert.equal(headers["access-control-allow-origin"], "*");
  assert.equal(
    headers["access-control-allow-headers"],
    "Content-Type, Authorization, apikey",
  );
  assert.equal(
    headers["access-control-allow-methods"],
    "GET, POST, PUT, DELETE, OPTIONS",
  );
});

test("GET returns nutrition_goals and nutrition_meals alongside core tables", async () => {
  const calls = [];
  const sampleGoal = {
    user_id: "facu",
    calories_goal: 2400,
    protein_goal: 165,
    carbs_goal: 250,
    fat_goal: 75,
  };
  const sampleMeal = {
    id: "meal_1",
    user_id: "facu",
    date_key: "2026-12-12",
    meal_type: "Almuerzo",
    meal_name: "Pollo con arroz",
    items: [{ id: "i1", name: "Pechuga", estimatedGrams: 180, calories: 297 }],
    totals: { calories: 297, protein: 55.8, carbs: 0, fat: 6.5 },
    confidence: "alta",
    brief_note: "",
    user_note: "",
    deleted: false,
  };

  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path, options) => {
      calls.push({ path, options });
      if (path.startsWith("profiles")) return [{ id: "facu", name: "Facu" }];
      if (path.startsWith("routines")) return [];
      if (path.startsWith("training_history")) return [];
      if (path.startsWith("gamification")) return [];
      if (path.startsWith("water_state")) return [];
      if (path.startsWith("nutrition_goals")) return [sampleGoal];
      if (path.startsWith("nutrition_meals")) return [sampleMeal];
      throw new Error(`Unexpected path: ${path}`);
    },
  });

  const req = createMockReq("GET");
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.deepEqual(body.profiles, [{ id: "facu", name: "Facu" }]);
  assert.deepEqual(body.nutrition_goals, [sampleGoal]);
  assert.deepEqual(body.nutrition_meals, [sampleMeal]);

  const paths = calls.map((c) => c.path);
  assert.ok(paths.includes("nutrition_goals?select=*"));
  assert.ok(
    paths.includes("nutrition_meals?select=*&order=updated_at.desc&limit=200"),
  );
  assert.equal(
    paths.some((p) => p.includes("deleted=eq.false")),
    false,
    "GET must fetch tombstones without deleted=eq.false filter",
  );
});

test("GET preserves deleted meal tombstones for multi-device sync", async () => {
  const tombstone = {
    id: "meal_deleted_1",
    user_id: "facu",
    date_key: "2026-12-12",
    deleted: true,
    updated_at: "2026-12-12T18:00:00.000Z",
  };

  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path) => {
      if (path.startsWith("nutrition_meals")) return [tombstone];
      return [];
    },
  });

  const req = createMockReq("GET");
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json().nutrition_meals, [tombstone]);
});

test("GET degrades gracefully when nutrition tables are missing (404 / PGRST205)", async () => {
  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path) => {
      if (path.startsWith("profiles")) return [{ id: "facu" }];
      if (path.startsWith("routines")) return [{ id: "r1" }];
      if (path.startsWith("training_history")) return [];
      if (path.startsWith("gamification")) return [];
      if (path.startsWith("water_state")) return [];
      if (path.startsWith("nutrition_goals")) {
        throw new Error("Supabase request failed (404)");
      }
      if (path.startsWith("nutrition_meals")) {
        throw new Error(
          JSON.stringify({
            code: "PGRST205",
            message: "Could not find the table 'public.nutrition_meals' in the schema cache",
          }),
        );
      }
      throw new Error(`Unexpected path: ${path}`);
    },
  });

  const req = createMockReq("GET");
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.deepEqual(body.profiles, [{ id: "facu" }]);
  assert.deepEqual(body.routines, [{ id: "r1" }]);
  assert.deepEqual(body.nutrition_goals, []);
  assert.deepEqual(body.nutrition_meals, []);
});

test("GET still fails with 500 when a core table query fails", async () => {
  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path) => {
      if (path.startsWith("profiles")) {
        throw new Error("Core database failure");
      }
      return [];
    },
  });

  const req = createMockReq("GET");
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 500);
  assert.match(res.json().error, /Core database failure/);
});

test("POST upserts nutrition_goals and nutrition_meals alongside existing payload fields", async () => {
  const calls = [];
  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path, options) => {
      calls.push({ path, options });
      return null;
    },
  });

  const payload = {
    training_history: [{ user_id: "facu", date_key: "2026-12-12", exercises: [] }],
    water_state: { user_id: "facu", count: 4 },
    nutrition_goals: [
      {
        user_id: "facu",
        calories_goal: 2300,
        protein_goal: 160,
        carbs_goal: 240,
        fat_goal: 70,
      },
    ],
    nutrition_meals: [
      {
        id: "meal_1",
        user_id: "facu",
        date_key: "2026-12-12",
        meal_type: "Desayuno",
        meal_name: "Avena y huevos",
        items: [],
        totals: { calories: 420 },
        deleted: false,
      },
    ],
  };

  const req = createMockReq("POST", { action: "save", payload });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
  assert.equal(res.json().saved, 4);

  const goalsCall = calls.find((c) => c.path === "nutrition_goals?on_conflict=user_id");
  assert.ok(goalsCall, "Expected upsert call to nutrition_goals?on_conflict=user_id");
  assert.equal(goalsCall.options.method, "POST");
  assert.equal(
    goalsCall.options.headers.Prefer,
    "resolution=merge-duplicates,return=minimal",
  );
  assert.deepEqual(JSON.parse(goalsCall.options.body), payload.nutrition_goals);

  const mealsCall = calls.find((c) => c.path === "nutrition_meals?on_conflict=id");
  assert.ok(mealsCall, "Expected upsert call to nutrition_meals?on_conflict=id");
  assert.equal(mealsCall.options.method, "POST");
  assert.equal(
    mealsCall.options.headers.Prefer,
    "resolution=merge-duplicates,return=minimal",
  );
  assert.deepEqual(JSON.parse(mealsCall.options.body), payload.nutrition_meals);
});

test("POST skips empty nutrition arrays and ignores missing-table errors without breaking workout sync", async () => {
  const calls = [];
  const handler = stateModule.createStateHandler({
    hasSupabaseConfigImpl: () => true,
    supabaseFetchImpl: async (path, options) => {
      calls.push({ path, options });
      if (path.startsWith("nutrition_meals")) {
        throw new Error(
          JSON.stringify({
            code: "PGRST205",
            message: "Could not find the table 'public.nutrition_meals' in the schema cache",
          }),
        );
      }
      return null;
    },
  });

  const payload = {
    training_history: [{ user_id: "facu", date_key: "2026-12-12", exercises: [] }],
    nutrition_goals: [],
    nutrition_meals: [{ id: "meal_1", user_id: "facu", date_key: "2026-12-12" }],
  };

  const req = createMockReq("POST", { action: "save", payload });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
  assert.equal(
    calls.some((c) => c.path.startsWith("nutrition_goals")),
    false,
    "Should not upsert empty nutrition_goals array",
  );
  assert.equal(
    calls.some((c) => c.path.startsWith("training_history")),
    true,
    "Should still save workout training_history",
  );
});
