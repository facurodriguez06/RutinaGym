const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const { createAdminInvitesHandler } = require("../api/admin/invite-codes.js");
const { createAdminUsersHandler } = require("../api/admin/users.js");
const { executeGenerateRoutine } = require("../api/routines/_ai.js");
const { verifyRequestAuth } = require("../api/_auth.js");

const root = path.resolve(__dirname, "..");
const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_ADMIN_ID = "33333333-3333-4333-8333-333333333333";

const ENV = {
  SUPABASE_URL: "https://mock.supabase.co",
  SUPABASE_ANON_KEY: "mock-anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "mock-service-role-key",
  AUTH_REQUIRED: "true",
};

function makeNodeRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: "",
    setHeader(k, v) { headers[k.toLowerCase()] = v; },
    end(chunk = "") { this.body = String(chunk); },
    json() { return this.body ? JSON.parse(this.body) : null; },
  };
}

function makeSupabaseMock({ invites = [], profiles = [], tokenMap = {} } = {}) {
  const inviteStore = invites.map((r) => ({ ...r }));
  const profileStore = profiles.map((r) => ({ ...r }));

  return async function mockFetch(url, opts = {}) {
    const parsed = new URL(url);
    const method = (opts.method || "GET").toUpperCase();
    const authHeader = opts.headers?.Authorization || opts.headers?.authorization || "";
    const bearer = authHeader.replace(/^Bearer\s+/i, "");

    if (parsed.pathname === "/auth/v1/user") {
      const entry = tokenMap[bearer];
      if (!entry) return new Response(JSON.stringify({ message: "invalid" }), { status: 401 });
      return new Response(JSON.stringify({ id: entry.id, email: entry.email }), { status: 200 });
    }

    if (parsed.pathname === "/rest/v1/profiles") {
      const idFilter = (parsed.searchParams.get("id") || "").replace(/^eq\./, "");
      if (method === "GET") {
        const rows = idFilter
          ? profileStore.filter((p) => p.id === idFilter)
          : profileStore;
        return new Response(JSON.stringify(rows), { status: 200 });
      }
      if (method === "PATCH") {
        const body = JSON.parse(opts.body || "{}");
        const target = profileStore.find((p) => p.id === idFilter);
        if (!target) return new Response(JSON.stringify([]), { status: 200 });
        Object.assign(target, body);
        return new Response(JSON.stringify([target]), { status: 200 });
      }
    }

    if (parsed.pathname === "/rest/v1/invite_codes") {
      // Simulate Postgres RLS check: only active admin JWT allowed
      const entry = tokenMap[bearer];
      const caller = entry ? profileStore.find((p) => p.id === entry.id) : null;
      if (!caller || caller.role !== "admin" || caller.status !== "active") {
        return new Response(JSON.stringify({ code: "42501", message: "forbidden" }), { status: 403 });
      }

      if (method === "GET") {
        return new Response(JSON.stringify(inviteStore), { status: 200 });
      }
      if (method === "POST") {
        const rows = JSON.parse(opts.body || "[]");
        const created = rows.map((r) => ({ uses_count: 0, created_at: "2026-12-30T12:00:00Z", ...r }));
        inviteStore.unshift(...created);
        return new Response(JSON.stringify(created), { status: 201 });
      }
      if (method === "PATCH") {
        const codeFilter = (parsed.searchParams.get("code") || "").replace(/^eq\./, "");
        const body = JSON.parse(opts.body || "{}");
        const target = inviteStore.find((i) => i.code === codeFilter);
        if (!target) return new Response(JSON.stringify([]), { status: 200 });
        target.revoked = body.revoked;
        return new Response(JSON.stringify([target]), { status: 200 });
      }
    }

    return new Response(JSON.stringify([]), { status: 404 });
  };
}

function makeFixture() {
  const tokenMap = {
    "jwt-admin": { id: ADMIN_ID, email: "admin@vigor.test" },
    "jwt-user": { id: USER_ID, email: "user@vigor.test" },
    "jwt-pending": { id: "44444444-4444-4444-8444-444444444444", email: "pending@vigor.test" },
    "jwt-suspended": { id: "55555555-5555-4555-8555-555555555555", email: "susp@vigor.test" },
  };
  const profiles = [
    { id: ADMIN_ID, display_name: "Admin", role: "admin", status: "active", training_mode: "solo" },
    { id: OTHER_ADMIN_ID, display_name: "Admin Dos", role: "admin", status: "active", training_mode: "solo" },
    { id: USER_ID, display_name: "Atleta", role: "user", status: "active", training_mode: "solo" },
    { id: "44444444-4444-4444-8444-444444444444", display_name: "Pendiente", role: "user", status: "pending", training_mode: "solo" },
    { id: "55555555-5555-4555-8555-555555555555", display_name: "Suspendido", role: "user", status: "suspended", training_mode: "solo" },
  ];
  const invites = [
    { code: "VIGOR-EXIST-0001", label: "Inicial", max_uses: 1, uses_count: 0, revoked: false, expires_at: null, created_at: "2026-12-29T00:00:00Z" },
  ];
  return { fetchImpl: makeSupabaseMock({ invites, profiles, tokenMap }), invites, profiles };
}

test("functions/api/admin/* and api/admin/_admin.js do not use Buffer or import api/_auth.js", () => {
  const files = [
    "api/admin/_admin.js",
    "functions/api/admin/invite-codes.js",
    "functions/api/admin/invite-codes/[code].js",
    "functions/api/admin/users.js",
    "functions/api/admin/users/[id].js",
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    assert.equal(/\bBuffer\b/.test(src), false, `${rel} must not use Buffer`);
    assert.equal(/api\/_auth|\.\.\/_auth/.test(src.replace(/\.\.\/_auth\.js/g, "")), false, `${rel} must not import api/_auth.js`);
    if (rel === "api/admin/_admin.js") {
      assert.equal(/_auth/.test(src), false, "api/admin/_admin.js must not import _auth");
    }
  }
});

test("Node admin handlers enforce fail-closed auth matrix (401/403/200/201/409/400)", async () => {
  const { fetchImpl } = makeFixture();
  const invHandler = createAdminInvitesHandler({ env: ENV, fetchImpl, authImpl: verifyRequestAuth });
  const invItemHandler = createAdminInvitesHandler({ env: ENV, fetchImpl, authImpl: verifyRequestAuth, isItem: true });
  const usrHandler = createAdminUsersHandler({ env: ENV, fetchImpl, authImpl: verifyRequestAuth });
  const usrItemHandler = createAdminUsersHandler({ env: ENV, fetchImpl, authImpl: verifyRequestAuth, isItem: true });

  const matrix = [
    { name: "no jwt", headers: {}, status: 401 },
    { name: "invalid jwt", headers: { authorization: "Bearer bad-token" }, status: 401 },
    { name: "pending user", headers: { authorization: "Bearer jwt-pending" }, status: 403 },
    { name: "suspended user", headers: { authorization: "Bearer jwt-suspended" }, status: 403 },
    { name: "active non-admin", headers: { authorization: "Bearer jwt-user" }, status: 403 },
  ];

  for (const row of matrix) {
    for (const [label, fn, url, method, body] of [
      ["GET invites", invHandler, "/api/admin/invite-codes", "GET"],
      ["POST invites", invHandler, "/api/admin/invite-codes", "POST", { count: 1 }],
      ["PATCH invite", invItemHandler, "/api/admin/invite-codes/VIGOR-EXIST-0001", "PATCH", { revoked: true }],
      ["GET users", usrHandler, "/api/admin/users", "GET"],
      ["PATCH user", usrItemHandler, `/api/admin/users/${USER_ID}`, "PATCH", { status: "suspended" }],
    ]) {
      const res = makeNodeRes();
      await fn({ method, url, headers: row.headers, body }, res);
      assert.equal(res.statusCode, row.status, `${label} with ${row.name}`);
      assert.equal(res.headers["cache-control"], "no-store");
    }
  }

  // Admin create -> list -> revoke
  let res = makeNodeRes();
  await invHandler({ method: "POST", url: "/api/admin/invite-codes", headers: { authorization: "Bearer jwt-admin" }, body: { count: 2, label: "Grupo", maxUses: 3, expiresInDays: 7 } }, res);
  assert.equal(res.statusCode, 201);
  const created = res.json().invites;
  assert.equal(created.length, 2);

  res = makeNodeRes();
  await invHandler({ method: "GET", url: "/api/admin/invite-codes?status=active&q=Grupo", headers: { authorization: "Bearer jwt-admin" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().invites.length, 2);

  res = makeNodeRes();
  await invItemHandler({ method: "PATCH", url: `/api/admin/invite-codes/${created[0].code}`, headers: { authorization: "Bearer jwt-admin" }, body: { revoked: true } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().invite.revoked, true);

  // Admin users: list, block role edit, block self suspend, block suspending admin, allow suspending user & approving pending
  res = makeNodeRes();
  await usrHandler({ method: "GET", url: "/api/admin/users", headers: { authorization: "Bearer jwt-admin" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().users.length, 5);

  res = makeNodeRes();
  await usrItemHandler({ method: "PATCH", url: `/api/admin/users/${USER_ID}`, headers: { authorization: "Bearer jwt-admin" }, body: { role: "admin", status: "active" } }, res);
  assert.equal(res.statusCode, 400);

  res = makeNodeRes();
  await usrItemHandler({ method: "PATCH", url: `/api/admin/users/${ADMIN_ID}`, headers: { authorization: "Bearer jwt-admin" }, body: { status: "suspended" } }, res);
  assert.equal(res.statusCode, 409);
  assert.equal(res.json().errorCode, "SELF_STATUS_CHANGE_FORBIDDEN");

  res = makeNodeRes();
  await usrItemHandler({ method: "PATCH", url: `/api/admin/users/${OTHER_ADMIN_ID}`, headers: { authorization: "Bearer jwt-admin" }, body: { status: "suspended" } }, res);
  assert.equal(res.statusCode, 409);
  assert.equal(res.json().errorCode, "ADMIN_PROTECTED");

  res = makeNodeRes();
  await usrItemHandler({ method: "PATCH", url: `/api/admin/users/${USER_ID}`, headers: { authorization: "Bearer jwt-admin" }, body: { status: "suspended" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().user.status, "suspended");

  res = makeNodeRes();
  await usrItemHandler({ method: "PATCH", url: "/api/admin/users/44444444-4444-4444-8444-444444444444", headers: { authorization: "Bearer jwt-admin" }, body: { status: "active" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().user.status, "active");
});

test("Cloudflare Pages admin handlers enforce fail-closed auth and return no-store", async () => {
  const { createPagesAdminInvitesHandler } = await import(pathToFileURL(path.join(root, "functions/api/admin/invite-codes.js")).href);
  const { createPagesAdminUsersHandler } = await import(pathToFileURL(path.join(root, "functions/api/admin/users.js")).href);
  const { fetchImpl } = makeFixture();
  const invPages = createPagesAdminInvitesHandler({ fetchImpl });
  const usrPages = createPagesAdminUsersHandler({ fetchImpl });

  const noJwtRes = await invPages({ request: new Request("https://vigorgym.pages.dev/api/admin/invite-codes"), env: ENV });
  assert.equal(noJwtRes.status, 401);
  assert.equal(noJwtRes.headers.get("Cache-Control"), "no-store");

  const nonAdminRes = await usrPages({
    request: new Request("https://vigorgym.pages.dev/api/admin/users", { headers: { authorization: "Bearer jwt-user" } }),
    env: ENV,
  });
  assert.equal(nonAdminRes.status, 403);

  const okRes = await invPages({
    request: new Request("https://vigorgym.pages.dev/api/admin/invite-codes", { headers: { authorization: "Bearer jwt-admin" } }),
    env: ENV,
  });
  assert.equal(okRes.status, 200);
  const json = await okRes.json();
  assert.equal(json.invites.length, 1);
});

test("api/routines/_ai.js logs minimal structured failure metadata without leaking secrets/prompts and refunds quota", async () => {
  const SECRET_KEY = "AIza-SUPER-SECRET-KEY-999";
  const SECRET_NOTE = "limitacion secreta rodilla izquierda";
  const SECRET_RESP = "RAW_AI_BODY_SECRET_TOKEN_123";

  const scenarios = [
    {
      name: "gemini http 429",
      expectedReason: "http_error",
      expectedStatus: 429,
      providerFetch: async () => new Response(SECRET_RESP, { status: 429 }),
    },
    {
      name: "gemini timeout",
      expectedReason: "timeout",
      expectedStatus: null,
      providerFetch: async () => {
        const err = new Error(`aborted ${SECRET_KEY}`);
        err.name = "AbortError";
        throw err;
      },
    },
    {
      name: "gemini invalid json",
      expectedReason: "invalid_json",
      expectedStatus: 200,
      providerFetch: async () => new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: `not-json ${SECRET_RESP}` }] } }],
      }), { status: 200 }),
    },
  ];

  for (const sc of scenarios) {
    const warnings = [];
    const patches = [];
    const fetchImpl = async (url, opts = {}) => {
      const parsed = new URL(url);
      if (parsed.pathname === "/rest/v1/ai_routine_generations") {
        if ((opts.method || "GET") === "POST") return new Response(JSON.stringify([{}]), { status: 201 });
        if (opts.method === "PATCH") {
          patches.push({ search: parsed.search, body: JSON.parse(opts.body || "{}") });
          return new Response(JSON.stringify([{}]), { status: 200 });
        }
      }
      if (parsed.pathname === "/rest/v1/custom_exercises") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return sc.providerFetch(url, opts);
    };

    const req = {
      method: "POST",
      url: "/api/routines/generate",
      headers: { authorization: "Bearer jwt-admin" },
    };

    const res = await executeGenerateRoutine(req, {
      env: {
        SUPABASE_URL: "https://mock.supabase.co",
        SUPABASE_ANON_KEY: "mock-anon",
        SUPABASE_SERVICE_ROLE_KEY: "mock-service",
        GEMINI_API_KEY: SECRET_KEY,
      },
      fetchImpl,
      authImpl: async () => ({ ok: true, user: { id: ADMIN_ID }, profile: { role: "admin", status: "active" } }),
      readBody: async () => ({
        mode: "generate",
        goal: "hipertrofia",
        level: "intermedio",
        daysPerWeek: 3,
        sessionMinutes: 45,
        equipment: ["barra", "mancuernas"],
        notes: SECRET_NOTE,
        includeCustomExercises: false,
      }),
      logger: { warn: (...args) => warnings.push(args.join(" ")) },
    });

    assert.equal(res.status, 502, sc.name);
    assert.equal(patches.length, 1, `${sc.name} must refund slot`);
    assert.match(patches[0].search, /status=eq\.pending/);
    assert.deepEqual(patches[0].body, { status: "failed" });

    assert.equal(warnings.length, 1, `${sc.name} must log one warning`);
    const line = warnings[0];
    assert.equal(line.includes(SECRET_KEY), false, `${sc.name} leaked API key`);
    assert.equal(line.includes(SECRET_NOTE), false, `${sc.name} leaked user note`);
    assert.equal(line.includes(SECRET_RESP), false, `${sc.name} leaked AI response`);
    const jsonPart = JSON.parse(line.slice(line.indexOf("{")));
    assert.deepEqual(jsonPart, {
      provider: "gemini",
      mode: "generate",
      reason: sc.expectedReason,
      status: sc.expectedStatus,
    });
  }
});

test("audit hardening: null/empty profile status fails closed (403), suspend PATCH enforces role=neq.admin, POST retries 23505", async () => {
  // 1. Missing/empty status in _auth.js fails closed with 403 ACCOUNT_INACTIVE
  for (const rawStatus of ["", null, undefined]) {
    const mockFetch = makeSupabaseMock({
      profiles: [{ id: ADMIN_ID, display_name: "NoStatus", role: "admin", status: rawStatus }],
      tokenMap: { "jwt-nostatus": { id: ADMIN_ID, email: "x@vigor.test" } },
    });
    const res = await verifyRequestAuth(
      { headers: { authorization: "Bearer jwt-nostatus" } },
      { env: ENV, fetchImpl: mockFetch, requireAuth: true },
    );
    assert.equal(res.ok, false);
    assert.equal(res.status, 403);
    assert.equal(res.errorCode, "ACCOUNT_INACTIVE");
  }

  // 2. profile: null rejected by admin endpoint (403 ADMIN_REQUIRED)
  const invNoProfile = createAdminInvitesHandler({
    env: ENV,
    fetchImpl: makeSupabaseMock({ profiles: [], tokenMap: { "jwt-noprof": { id: USER_ID, email: "u@vigor.test" } } }),
    authImpl: verifyRequestAuth,
  });
  let res = makeNodeRes();
  await invNoProfile({ method: "GET", url: "/api/admin/invite-codes", headers: { authorization: "Bearer jwt-noprof" } }, res);
  assert.equal(res.statusCode, 403);

  // 3. Suspend PATCH includes role=neq.admin and returns 409 ADMIN_PROTECTED on concurrent promotion
  const seenPatchQueries = [];
  const raceFetch = async (url, opts = {}) => {
    const parsed = new URL(url);
    const method = (opts.method || "GET").toUpperCase();
    if (parsed.pathname === "/auth/v1/user") {
      return new Response(JSON.stringify({ id: ADMIN_ID, email: "admin@vigor.test" }), { status: 200 });
    }
    if (parsed.pathname === "/rest/v1/profiles" && method === "GET") {
      const id = (parsed.searchParams.get("id") || "").replace(/^eq\./, "");
      if (id === ADMIN_ID) return new Response(JSON.stringify([{ id: ADMIN_ID, role: "admin", status: "active" }]), { status: 200 });
      return new Response(JSON.stringify([{ id: USER_ID, role: "user", status: "active" }]), { status: 200 });
    }
    if (parsed.pathname === "/rest/v1/profiles" && method === "PATCH") {
      seenPatchQueries.push(parsed.searchParams.get("role"));
      return new Response(JSON.stringify([]), { status: 200 }); // simulated race: promoted to admin
    }
    return new Response(JSON.stringify([]), { status: 404 });
  };
  const usrRace = createAdminUsersHandler({ env: ENV, fetchImpl: raceFetch, authImpl: verifyRequestAuth, isItem: true });
  res = makeNodeRes();
  await usrRace({ method: "PATCH", url: `/api/admin/users/${USER_ID}`, headers: { authorization: "Bearer jwt-admin" }, body: { status: "suspended" } }, res);
  assert.deepEqual(seenPatchQueries, ["neq.admin"]);
  assert.equal(res.statusCode, 409);
  assert.equal(res.json().errorCode, "ADMIN_PROTECTED");

  // 4. POST invite codes retries on Postgres 23505 collision and succeeds on attempt 2
  let postAttempts = 0;
  const retryFetch = async (url, opts = {}) => {
    const parsed = new URL(url);
    const method = (opts.method || "GET").toUpperCase();
    if (parsed.pathname === "/auth/v1/user") {
      return new Response(JSON.stringify({ id: ADMIN_ID, email: "admin@vigor.test" }), { status: 200 });
    }
    if (parsed.pathname === "/rest/v1/profiles") {
      return new Response(JSON.stringify([{ id: ADMIN_ID, role: "admin", status: "active" }]), { status: 200 });
    }
    if (parsed.pathname === "/rest/v1/invite_codes" && method === "POST") {
      postAttempts += 1;
      if (postAttempts === 1) {
        return new Response(JSON.stringify({ code: "23505", message: "duplicate key" }), { status: 409 });
      }
      const rows = JSON.parse(opts.body || "[]");
      return new Response(JSON.stringify(rows.map((r) => ({ ...r, uses_count: 0, created_at: "2026-12-30T12:00:00Z" }))), { status: 201 });
    }
    return new Response(JSON.stringify([]), { status: 404 });
  };
  const invRetry = createAdminInvitesHandler({ env: ENV, fetchImpl: retryFetch, authImpl: verifyRequestAuth });
  res = makeNodeRes();
  await invRetry({ method: "POST", url: "/api/admin/invite-codes", headers: { authorization: "Bearer jwt-admin" }, body: { count: 1 } }, res);
  assert.equal(postAttempts, 2);
  assert.equal(res.statusCode, 201);
});
