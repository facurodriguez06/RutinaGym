'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

function createMockReq({ method = 'GET', url = '/', headers = {}, body, query } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = headers;
  if (query !== undefined) req.query = query;
  process.nextTick(() => {
    if (body !== undefined) {
      const serialized = typeof body === 'string' ? body : JSON.stringify(body);
      req.emit('data', serialized);
    }
    req.emit('end');
  });
  return req;
}

function createMockRes() {
  const headers = {};
  let rawBody = '';
  return {
    statusCode: 200,
    headers,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    writeHead(code, hdrs = {}) {
      this.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        this.setHeader(k, v);
      }
    },
    end(chunk = '') {
      if (chunk) rawBody += String(chunk);
      this.body = rawBody;
    },
    json() {
      return rawBody ? JSON.parse(rawBody) : null;
    },
  };
}

function jsonFetchRes(status, data) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const SUPABASE_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon-test-key',
  SUPABASE_SERVICE_ROLE_KEY: 'service-test-key',
};

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';

// ============================================================================
// 1. api/_auth.js (CJS) & functions/api/_auth.js (ESM)
// ============================================================================

test('api/_auth.js resolveCorsHeaders allows Capacitor/localhost/HTTPS, * without origin, and blocks untrusted origins', () => {
  const auth = require('../api/_auth');

  for (const origin of [
    'capacitor://localhost',
    'http://localhost',
    'https://localhost',
    'http://localhost:3000',
    'https://vigorgym.pages.dev',
  ]) {
    const hdrs = auth.resolveCorsHeaders({ headers: { origin } }, 'GET, POST, OPTIONS');
    assert.equal(hdrs['Access-Control-Allow-Origin'], origin);
    assert.equal(hdrs.Vary, 'Origin');
    assert.equal(hdrs['Access-Control-Allow-Headers'], 'Content-Type, Authorization, apikey');
    assert.equal(hdrs['Access-Control-Allow-Methods'], 'GET, POST, OPTIONS');
  }

  const noOrigin = auth.resolveCorsHeaders({}, 'POST, OPTIONS');
  assert.equal(noOrigin['Access-Control-Allow-Origin'], '*');
  assert.equal(noOrigin.Vary, 'Origin');

  const evilOrigin = auth.resolveCorsHeaders({ headers: { origin: 'http://evil.com' } }, 'POST, OPTIONS');
  assert.equal(evilOrigin['Access-Control-Allow-Origin'], undefined);
  assert.equal(evilOrigin.Vary, 'Origin');
});

test('api/_auth.js verifyRequestAuth respects AUTH_REQUIRED=false compatibility and always validates present Bearer tokens', async () => {
  const auth = require('../api/_auth');

  // No header + AUTH_REQUIRED=false -> bypass
  const bypass = await auth.verifyRequestAuth(
    { headers: {} },
    { env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' }, fetchImpl: async () => { throw new Error('must not fetch'); } },
  );
  assert.deepEqual(bypass, { ok: true, bypass: true, user: null, profile: null });

  // No header + AUTH_REQUIRED=true -> 401 AUTH_REQUIRED
  const enforced = await auth.verifyRequestAuth(
    { headers: {} },
    { env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'true' } },
  );
  assert.equal(enforced.ok, false);
  assert.equal(enforced.status, 401);
  assert.equal(enforced.errorCode, 'AUTH_REQUIRED');

  // Invalid Bearer token even with AUTH_REQUIRED=false -> 401 INVALID_TOKEN
  const invalidToken = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer bad.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async (url) => {
        assert.match(url, /\/auth\/v1\/user$/);
        return jsonFetchRes(401, { error: 'invalid' });
      },
    },
  );
  assert.equal(invalidToken.ok, false);
  assert.equal(invalidToken.status, 401);
  assert.equal(invalidToken.errorCode, 'INVALID_TOKEN');

  // Suspended user -> 403 ACCOUNT_SUSPENDED
  const suspended = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer valid.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async (url) => {
        if (url.includes('/auth/v1/user')) {
          return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
        }
        if (url.includes('/rest/v1/profiles')) {
          return jsonFetchRes(200, [{ id: USER_A, display_name: 'Ana', role: 'user', status: 'suspended' }]);
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    },
  );
  assert.equal(suspended.ok, false);
  assert.equal(suspended.status, 403);
  assert.equal(suspended.errorCode, 'ACCOUNT_SUSPENDED');

  // Valid active user -> ok + normalized profile
  const active = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer good.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'true' },
      fetchImpl: async (url) => {
        if (url.includes('/auth/v1/user')) {
          return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
        }
        if (url.includes('/rest/v1/profiles')) {
          return jsonFetchRes(200, [{
            id: USER_A,
            display_name: 'Facu',
            role: 'admin',
            status: 'active',
            theme_mode: 'light',
            accent_color: '#5F7A61',
          }]);
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    },
  );
  assert.equal(active.ok, true);
  assert.equal(active.bypass, false);
  assert.equal(active.user.id, USER_A);
  assert.equal(active.profile.display_name, 'Facu');
  assert.equal(active.profile.accent_color, '#5F7A61');
  assert.equal(active.profile.theme_mode, 'light');

  // Profile query fails with 500 -> fail CLOSED (503 AUTH_PROFILE_UNAVAILABLE)
  const profileHttpFail = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer good.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async (url) => {
        if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
        if (url.includes('/rest/v1/profiles')) return jsonFetchRes(500, { error: 'db down' });
        throw new Error(`Unexpected URL: ${url}`);
      },
    },
  );
  assert.equal(profileHttpFail.ok, false);
  assert.equal(profileHttpFail.status, 503);
  assert.equal(profileHttpFail.errorCode, 'AUTH_PROFILE_UNAVAILABLE');

  // Profile query throws network error -> fail CLOSED (503 AUTH_PROFILE_UNAVAILABLE)
  const profileNetFail = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer good.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async (url) => {
        if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
        throw new Error('network timeout');
      },
    },
  );
  assert.equal(profileNetFail.ok, false);
  assert.equal(profileNetFail.status, 503);
  assert.equal(profileNetFail.errorCode, 'AUTH_PROFILE_UNAVAILABLE');

  // Empty [] profile result on 200 OK -> still allowed (profile not yet created)
  const emptyProfile = await auth.verifyRequestAuth(
    { headers: { authorization: 'Bearer good.jwt.token' } },
    {
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async (url) => {
        if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
        if (url.includes('/rest/v1/profiles')) return jsonFetchRes(200, []);
        throw new Error(`Unexpected URL: ${url}`);
      },
    },
  );
  assert.equal(emptyProfile.ok, true);
  assert.equal(emptyProfile.profile, null);
});

test('functions/api/_auth.js (ESM) parity for resolveCorsHeaders and verifyRequestAuth', async () => {
  const cfAuth = await import('../functions/api/_auth.js');
  const req = new Request('https://vigorgym.pages.dev/api/auth/account', {
    method: 'DELETE',
    headers: {
      Origin: 'capacitor://localhost',
      Authorization: 'Bearer good-token',
    },
  });

  const cors = cfAuth.resolveCorsHeaders(req, 'DELETE, OPTIONS');
  assert.equal(cors['Access-Control-Allow-Origin'], 'capacitor://localhost');

  const authRes = await cfAuth.verifyRequestAuth(req, {
    env: SUPABASE_ENV,
    requireAuth: true,
    fetchImpl: async (url) => {
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
      return jsonFetchRes(200, [{ id: USER_A, status: 'active' }]);
    },
  });
  assert.equal(authRes.ok, true);
  assert.equal(authRes.user.id, USER_A);

  const esmProfileFail = await cfAuth.verifyRequestAuth(req, {
    env: SUPABASE_ENV,
    requireAuth: true,
    fetchImpl: async (url) => {
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
      return jsonFetchRes(503, { error: 'unavailable' });
    },
  });
  assert.equal(esmProfileFail.ok, false);
  assert.equal(esmProfileFail.status, 503);
  assert.equal(esmProfileFail.errorCode, 'AUTH_PROFILE_UNAVAILABLE');
});

// ============================================================================
// 2. POST /api/auth/register-invite (CJS & ESM)
// ============================================================================

test('POST /api/auth/register-invite validates body fields and invite code format', async () => {
  const { createRegisterInviteHandler } = require('../api/auth/register-invite');
  const handler = createRegisterInviteHandler({ env: SUPABASE_ENV, fetchImpl: async () => { throw new Error('must not fetch'); } });

  // OPTIONS with Capacitor origin
  const optReq = createMockReq({ method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } });
  const optRes = createMockRes();
  await handler(optReq, optRes);
  assert.equal(optRes.statusCode, 204);
  assert.equal(optRes.getHeader('access-control-allow-origin'), 'capacitor://localhost');

  // Non-POST
  const getReq = createMockReq({ method: 'GET' });
  const getRes = createMockRes();
  await handler(getReq, getRes);
  assert.equal(getRes.statusCode, 405);

  // Bad email
  const badEmailRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    body: { email: 'not-an-email', password: 'secret123', displayName: 'Ana', inviteCode: 'VIP-2026' },
  }), badEmailRes);
  assert.equal(badEmailRes.statusCode, 400);

  // Short password
  const badPassRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    body: { email: 'ana@test.com', password: '123', displayName: 'Ana', inviteCode: 'VIP-2026' },
  }), badPassRes);
  assert.equal(badPassRes.statusCode, 400);

  // Bad invite code format
  const badCodeRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    body: { email: 'ana@test.com', password: 'password123', displayName: 'Ana', inviteCode: 'A B' },
  }), badCodeRes);
  assert.equal(badCodeRes.statusCode, 400);
  assert.equal(badCodeRes.json().errorCode, 'INVALID_INVITE_CODE');
});

test('POST /api/auth/register-invite rejects nonexistent (400), revoked (403), expired (403), and exhausted (409) codes', async () => {
  const { createRegisterInviteHandler } = require('../api/auth/register-invite');

  const scenarios = [
    { row: null, expectedStatus: 400, expectedCode: 'INVITE_NOT_FOUND' },
    { row: { code: 'REV1', revoked: true, uses_count: 0, max_uses: 1 }, expectedStatus: 403, expectedCode: 'INVITE_REVOKED' },
    { row: { code: 'EXP1', revoked: false, expires_at: '2020-01-01T00:00:00Z', uses_count: 0, max_uses: 1 }, expectedStatus: 403, expectedCode: 'INVITE_EXPIRED' },
    { row: { code: 'EXH1', revoked: false, uses_count: 2, max_uses: 2 }, expectedStatus: 409, expectedCode: 'INVITE_EXHAUSTED' },
  ];

  for (const s of scenarios) {
    const inspectedUrls = [];
    const handler = createRegisterInviteHandler({
      env: SUPABASE_ENV,
      fetchImpl: async (url) => {
        if (url.includes('/rpc/consume_invite_code')) {
          return jsonFetchRes(200, []);
        }
        if (url.includes('/rest/v1/invite_codes')) {
          inspectedUrls.push(url);
          return jsonFetchRes(200, s.row ? [s.row] : []);
        }
        throw new Error(`Unexpected fetch: ${url}`);
      },
    });

    const res = createMockRes();
    await handler(createMockReq({
      method: 'POST',
      body: { email: 'ana@test.com', password: 'password123', displayName: 'Ana', inviteCode: s.row?.code || 'NONE_1' },
    }), res);
    assert.equal(res.statusCode, s.expectedStatus);
    assert.equal(res.json().errorCode, s.expectedCode);
    assert.ok(inspectedUrls.length === 1);
    assert.equal(inspectedUrls[0].includes('code=ilike.'), false, 'Must not use ilike wildcard lookup');
    assert.match(inspectedUrls[0], /code=eq\./);
  }

  // DB failure (>= 500) during consume_invite_code -> 502 UPSTREAM_ERROR (NOT 409 INVITE_EXHAUSTED)
  const dbFailHandler = createRegisterInviteHandler({
    env: SUPABASE_ENV,
    fetchImpl: async (url) => {
      if (url.includes('/rpc/consume_invite_code')) {
        return jsonFetchRes(500, { message: 'db error' });
      }
      throw new Error(`Must not inspect invite after 500 consume error: ${url}`);
    },
  });
  const dbFailRes = createMockRes();
  await dbFailHandler(createMockReq({
    method: 'POST',
    body: { email: 'ana@test.com', password: 'password123', displayName: 'Ana', inviteCode: 'VIP_2026' },
  }), dbFailRes);
  assert.equal(dbFailRes.statusCode, 502);
  assert.equal(dbFailRes.json().errorCode, 'UPSTREAM_ERROR');
});

test('POST /api/auth/register-invite ignores legacyClaimKey hijack, creates user + profile, and rolls back on auth/profile failures', async () => {
  const { createRegisterInviteHandler } = require('../api/auth/register-invite');

  // 1. Auth user creation fails -> release_invite_code is called
  const rollbackCalls = [];
  const failHandler = createRegisterInviteHandler({
    env: SUPABASE_ENV,
    fetchImpl: async (url, opts) => {
      rollbackCalls.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
      if (url.includes('/rpc/consume_invite_code')) {
        return jsonFetchRes(200, [{ code: 'VIP1', max_uses: 1, uses_count: 1, revoked: false }]);
      }
      if (url.includes('/auth/v1/admin/users')) {
        return jsonFetchRes(422, { msg: 'User already registered' });
      }
      if (url.includes('/rpc/release_invite_code')) {
        return jsonFetchRes(200, [{ code: 'VIP1', max_uses: 1, uses_count: 0, revoked: false }]);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const failRes = createMockRes();
  await failHandler(createMockReq({
    method: 'POST',
    body: { email: 'dup@test.com', password: 'password123', displayName: 'Dup', inviteCode: 'vip1' },
  }), failRes);
  assert.equal(failRes.statusCode, 409);
  assert.ok(rollbackCalls.some((c) => c.url.includes('/rpc/release_invite_code') && c.body.p_code === 'VIP1'));

  // 2. Profile upsert fails -> deletes created auth user AND releases invite code
  const profileFailCalls = [];
  const profileFailHandler = createRegisterInviteHandler({
    env: SUPABASE_ENV,
    fetchImpl: async (url, opts) => {
      profileFailCalls.push({ url, method: opts?.method });
      if (url.includes('/rpc/consume_invite_code')) {
        return jsonFetchRes(200, [{ code: 'VIP2', max_uses: 1, uses_count: 1, revoked: false }]);
      }
      if (url.includes('/auth/v1/admin/users') && opts?.method === 'POST') {
        return jsonFetchRes(200, { id: USER_B, email: 'b@test.com' });
      }
      if (url.includes('/rest/v1/profiles?on_conflict=id')) {
        return jsonFetchRes(500, { message: 'profile insert failed' });
      }
      if (url.includes(`/auth/v1/admin/users/${USER_B}`) && opts?.method === 'DELETE') {
        return jsonFetchRes(200, {});
      }
      if (url.includes('/rpc/release_invite_code')) {
        return jsonFetchRes(200, [{ code: 'VIP2', max_uses: 1, uses_count: 0, revoked: false }]);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });
  const profFailRes = createMockRes();
  await profileFailHandler(createMockReq({
    method: 'POST',
    body: { email: 'b@test.com', password: 'password123', displayName: 'B', inviteCode: 'VIP2' },
  }), profFailRes);
  assert.equal(profFailRes.statusCode, 500);
  assert.equal(profFailRes.json().errorCode, 'PROFILE_CREATE_FAILED');
  assert.ok(profileFailCalls.some((c) => c.method === 'DELETE' && c.url.endsWith(`/auth/v1/admin/users/${USER_B}`)));
  assert.ok(profileFailCalls.some((c) => c.url.includes('/rpc/release_invite_code')));

  // 3. Attacker passes legacyClaimKey='facu' -> registration succeeds, claim_legacy_user_data is NEVER called
  const successCalls = [];
  const okHandler = createRegisterInviteHandler({
    env: { ...SUPABASE_ENV, LEGACY_CLAIM_ENABLED: 'true' },
    fetchImpl: async (url, opts) => {
      successCalls.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
      if (url.includes('/rpc/consume_invite_code')) {
        return jsonFetchRes(200, [{ code: 'FACU1', max_uses: 1, uses_count: 1, revoked: false }]);
      }
      if (url.includes('/auth/v1/admin/users')) {
        return jsonFetchRes(200, { id: USER_A, email: 'facu@test.com' });
      }
      if (url.includes('/rest/v1/profiles?on_conflict=id')) {
        return jsonFetchRes(201, [{ id: USER_A, display_name: 'Facu', role: 'user', training_mode: 'solo', status: 'active' }]);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const okRes = createMockRes();
  await okHandler(createMockReq({
    method: 'POST',
    headers: { origin: 'https://vigorgym.pages.dev' },
    body: {
      email: 'Facu@test.com',
      password: 'password123',
      displayName: 'Facu',
      inviteCode: ' facu1 ',
      legacyClaimKey: 'facu',
    },
  }), okRes);

  assert.equal(okRes.statusCode, 201);
  assert.equal(okRes.getHeader('access-control-allow-origin'), 'https://vigorgym.pages.dev');
  const body = okRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.user.id, USER_A);
  assert.equal(body.user.displayName, 'Facu');
  assert.equal(body.profile.role, 'user');
  assert.equal(successCalls.some((c) => c.url.includes('claim_legacy_user_data')), false);
});

test('functions/api/auth/register-invite.js (ESM) ignores legacyClaimKey, uses eq lookup, maps 500 to 502, and registers user with CORS', async () => {
  const mod = await import('../functions/api/auth/register-invite.js');
  const esmCalls = [];
  const handler = mod.createPagesRegisterInviteHandler({
    fetchImpl: async (url) => {
      esmCalls.push(url);
      if (url.includes('/rpc/consume_invite_code')) {
        return jsonFetchRes(200, [{ code: 'CF01', max_uses: 2, uses_count: 1, revoked: false }]);
      }
      if (url.includes('/auth/v1/admin/users')) {
        return jsonFetchRes(200, { id: USER_B, email: 'cf@test.com' });
      }
      if (url.includes('/rest/v1/profiles')) {
        return jsonFetchRes(201, [{ id: USER_B, display_name: 'Alma', role: 'user', status: 'active' }]);
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const res = await handler(new Request('https://vigorgym.pages.dev/api/auth/register-invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'capacitor://localhost' },
    body: JSON.stringify({
      email: 'cf@test.com',
      password: 'password123',
      displayName: 'Alma',
      inviteCode: 'CF01',
      legacyClaimKey: 'alma',
    }),
  }), { ...SUPABASE_ENV, LEGACY_CLAIM_ENABLED: 'true' });

  assert.equal(res.status, 201);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'capacitor://localhost');
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.user.id, USER_B);
  assert.equal(esmCalls.some((u) => u.includes('claim_legacy_user_data')), false);

  // DB error >= 500 -> 502 UPSTREAM_ERROR
  const esmFailHandler = mod.createPagesRegisterInviteHandler({
    fetchImpl: async () => jsonFetchRes(500, { message: 'db down' }),
  });
  const esmFailRes = await esmFailHandler(new Request('https://vigorgym.pages.dev/api/auth/register-invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'cf@test.com', password: 'password123', displayName: 'Alma', inviteCode: 'CF_01' }),
  }), SUPABASE_ENV);
  assert.equal(esmFailRes.status, 502);
  assert.equal((await esmFailRes.json()).errorCode, 'UPSTREAM_ERROR');
});

// ============================================================================
// 3. DELETE /api/auth/account (CJS & ESM)
// ============================================================================

const DUAL_COLUMN_TABLES = [
  'routines',
  'training_history',
  'gamification',
  'water_state',
  'nutrition_goals',
  'nutrition_meals',
];

function isOrphanPreDelete(url, userId) {
  const encoded = encodeURIComponent(userId);
  return DUAL_COLUMN_TABLES.some(
    (table) => url.includes(`/rest/v1/${table}?or=(auth_user_id.eq.${encoded},user_id.eq.${encoded})`),
  );
}

test('DELETE /api/auth/account enforces JWT auth, sweeps dual-column tables, and deletes Supabase auth user', async () => {
  const { createAccountHandler } = require('../api/auth/account');

  // Unauthenticated -> 401 even when AUTH_REQUIRED=false
  const unauthHandler = createAccountHandler({
    env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
    fetchImpl: async () => { throw new Error('must not fetch'); },
  });
  const unauthRes = createMockRes();
  await unauthHandler(createMockReq({ method: 'DELETE' }), unauthRes);
  assert.equal(unauthRes.statusCode, 401);
  assert.equal(unauthRes.json().errorCode, 'AUTH_REQUIRED');

  // Authenticated -> sweeps all 6 dual-column tables (including legacy auth_user_id=NULL via user_id) BEFORE auth delete
  const calls = [];
  const okHandler = createAccountHandler({
    env: SUPABASE_ENV,
    fetchImpl: async (url, opts) => {
      calls.push({ url, method: opts?.method, headers: opts?.headers || {} });
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
      if (url.includes('/rest/v1/profiles')) return jsonFetchRes(200, [{ id: USER_A, status: 'active' }]);
      if (opts?.method === 'DELETE' && isOrphanPreDelete(url, USER_A)) {
        return new Response(null, { status: 204 });
      }
      if (url.includes(`/auth/v1/admin/users/${USER_A}`) && opts?.method === 'DELETE') {
        return jsonFetchRes(200, {});
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const okRes = createMockRes();
  await okHandler(createMockReq({
    method: 'DELETE',
    headers: { authorization: 'Bearer valid-jwt', origin: 'capacitor://localhost' },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.getHeader('access-control-allow-origin'), 'capacitor://localhost');
  assert.deepEqual(okRes.json(), { ok: true, deletedUserId: USER_A });

  const authDeleteIdx = calls.findIndex((c) => c.method === 'DELETE' && c.url.endsWith(`/auth/v1/admin/users/${USER_A}`));
  assert.ok(authDeleteIdx > 0, 'auth user delete must happen after pre-delete sweep');
  for (const table of DUAL_COLUMN_TABLES) {
    const idx = calls.findIndex(
      (c) =>
        c.method === 'DELETE' &&
        c.url.includes(`/rest/v1/${table}?or=(auth_user_id.eq.${USER_A},user_id.eq.${USER_A})`),
    );
    assert.ok(idx >= 0 && idx < authDeleteIdx, `${table} must be swept before deleting auth user`);
    assert.equal(calls[idx].headers.Prefer, 'return=minimal');
  }
});

test('DELETE /api/auth/account aborts with 502 if a dual-column pre-delete fails', async () => {
  const { createAccountHandler } = require('../api/auth/account');
  let authDeleteCalled = false;

  const handler = createAccountHandler({
    env: SUPABASE_ENV,
    fetchImpl: async (url, opts) => {
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_A, email: 'a@test.com' });
      if (url.includes('/rest/v1/profiles')) return jsonFetchRes(200, [{ id: USER_A, status: 'active' }]);
      if (opts?.method === 'DELETE' && url.includes('/rest/v1/gamification?')) {
        return jsonFetchRes(500, { message: 'boom' });
      }
      if (opts?.method === 'DELETE' && isOrphanPreDelete(url, USER_A)) {
        return new Response(null, { status: 204 });
      }
      if (url.includes(`/auth/v1/admin/users/${USER_A}`) && opts?.method === 'DELETE') {
        authDeleteCalled = true;
        return jsonFetchRes(200, {});
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const res = createMockRes();
  await handler(createMockReq({
    method: 'DELETE',
    headers: { authorization: 'Bearer valid-jwt' },
  }), res);
  assert.equal(res.statusCode, 502);
  assert.equal(res.json().errorCode, 'ACCOUNT_DELETE_FAILED');
  assert.equal(authDeleteCalled, false, 'must NOT delete auth user when pre-delete fails');
});

test('functions/api/auth/account.js (ESM) enforces JWT auth, sweeps dual-column tables, and deletes Supabase user', async () => {
  const mod = await import('../functions/api/auth/account.js');
  const calls = [];
  const handler = mod.createPagesAccountHandler({
    fetchImpl: async (url, opts) => {
      calls.push({ url, method: opts?.method, headers: opts?.headers || {} });
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_B, email: 'b@test.com' });
      if (url.includes('/rest/v1/profiles')) return jsonFetchRes(200, [{ id: USER_B, status: 'active' }]);
      if (opts?.method === 'DELETE' && isOrphanPreDelete(url, USER_B)) {
        return new Response(null, { status: 204 });
      }
      if (url.includes(`/auth/v1/admin/users/${USER_B}`) && opts?.method === 'DELETE') {
        return jsonFetchRes(200, {});
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });

  const unauthRes = await handler(new Request('https://vigorgym.pages.dev/api/auth/account', { method: 'DELETE' }), SUPABASE_ENV);
  assert.equal(unauthRes.status, 401);

  const okRes = await handler(new Request('https://vigorgym.pages.dev/api/auth/account', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer valid-jwt', Origin: 'http://localhost' },
  }), SUPABASE_ENV);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('Access-Control-Allow-Origin'), 'http://localhost');
  assert.deepEqual(await okRes.json(), { ok: true, deletedUserId: USER_B });

  const authDeleteIdx = calls.findIndex((c) => c.method === 'DELETE' && c.url.endsWith(`/auth/v1/admin/users/${USER_B}`));
  assert.ok(authDeleteIdx > 0);
  for (const table of DUAL_COLUMN_TABLES) {
    const idx = calls.findIndex(
      (c) =>
        c.method === 'DELETE' &&
        c.url.includes(`/rest/v1/${table}?or=(auth_user_id.eq.${USER_B},user_id.eq.${USER_B})`),
    );
    assert.ok(idx >= 0 && idx < authDeleteIdx, `${table} must be swept before deleting auth user`);
  }

  // Pre-delete error -> 502 without calling auth delete
  let esmAuthDeleteCalled = false;
  const failHandler = mod.createPagesAccountHandler({
    fetchImpl: async (url, opts) => {
      if (url.includes('/auth/v1/user')) return jsonFetchRes(200, { id: USER_B, email: 'b@test.com' });
      if (url.includes('/rest/v1/profiles')) return jsonFetchRes(200, [{ id: USER_B, status: 'active' }]);
      if (opts?.method === 'DELETE' && url.includes('/rest/v1/water_state?')) {
        throw new Error('network error');
      }
      if (opts?.method === 'DELETE' && isOrphanPreDelete(url, USER_B)) {
        return new Response(null, { status: 204 });
      }
      if (url.includes(`/auth/v1/admin/users/${USER_B}`) && opts?.method === 'DELETE') {
        esmAuthDeleteCalled = true;
        return jsonFetchRes(200, {});
      }
      throw new Error(`Unexpected fetch: ${url}`);
    },
  });
  const failRes = await failHandler(new Request('https://vigorgym.pages.dev/api/auth/account', {
    method: 'DELETE',
    headers: { Authorization: 'Bearer valid-jwt' },
  }), SUPABASE_ENV);
  assert.equal(failRes.status, 502);
  assert.equal((await failRes.json()).errorCode, 'ACCOUNT_DELETE_FAILED');
  assert.equal(esmAuthDeleteCalled, false);
});

test('migration 20261231_1_fix_account_delete_orphans.sql locks trigger and RLS without validating legacy FK', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const sql = fs.readFileSync(
    path.join(__dirname, '..', 'supabase', 'migrations', '20261231_1_fix_account_delete_orphans.sql'),
    'utf8',
  );
  assert.match(sql, /SET search_path = ''/);
  assert.match(sql, /ERRCODE = '42501'/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.sync_auth_user_id_from_user_id\(\) FROM PUBLIC, anon, authenticated;/);
  assert.match(sql, /\(select auth\.uid\(\)\)/);
  assert.match(sql, /AND \(auth_user_id = \(select auth\.uid\(\)\)\)/);
  assert.doesNotMatch(sql, /\(auth_user_id IS NULL\)/);
  assert.doesNotMatch(sql, /ALTER\s+TABLE\s+public\.profiles\s+VALIDATE\s+CONSTRAINT/i);
});

// ============================================================================
// 4. /api/state user isolation & suspended rejection
// ============================================================================

test('api/state scopes GET queries strictly to auth.user.id and rejects suspended users (403)', async () => {
  const { createStateHandler } = require('../api/state');

  const queriedPaths = [];
  const handler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: async () => ({
      ok: true,
      bypass: false,
      user: { id: USER_A },
      profile: { id: USER_A, status: 'active' },
    }),
    supabaseFetchImpl: async (path) => {
      queriedPaths.push(path);
      return [];
    },
  });

  const res = createMockRes();
  await handler(createMockReq({ method: 'GET', headers: { authorization: 'Bearer jwt-a' } }), res);
  assert.equal(res.statusCode, 200);
  assert.ok(queriedPaths.some((p) => p.startsWith(`profiles?id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`routines?user_id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`training_history?user_id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`gamification?user_id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`water_state?user_id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`nutrition_goals?user_id=eq.${USER_A}`)));
  assert.ok(queriedPaths.some((p) => p.startsWith(`nutrition_meals?user_id=eq.${USER_A}`)));

  // Suspended user -> 403
  const suspendedHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: async () => ({
      ok: false,
      status: 403,
      errorCode: 'ACCOUNT_SUSPENDED',
      error: 'Tu cuenta fue suspendida.',
    }),
    supabaseFetchImpl: async () => { throw new Error('must not query DB'); },
  });
  const suspRes = createMockRes();
  await suspendedHandler(createMockReq({ method: 'GET', headers: { authorization: 'Bearer jwt-susp' } }), suspRes);
  assert.equal(suspRes.statusCode, 403);
  assert.equal(suspRes.json().errorCode, 'ACCOUNT_SUSPENDED');
});

test('api/state POST rejects cross-user impersonation, legacy aliases, and existing PK overwrites before writing', async () => {
  const { createStateHandler } = require('../api/state');

  let writeAttempted = false;
  const writes = [];
  const existingRoutines = [{ id: 'routine-owned-by-b', user_id: USER_B }];
  const existingMeals = [{ id: 'meal-owned-by-b', user_id: USER_B }];
  const handler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    env: { LEGACY_CLAIM_ENABLED: 'true' },
    authImpl: async () => ({
      ok: true,
      bypass: false,
      user: { id: USER_A },
      profile: { id: USER_A, status: 'active' },
    }),
    supabaseFetchImpl: async (path, opts) => {
      if (!opts || !opts.method || opts.method === 'GET') {
        if (path.startsWith('routines?')) {
          return existingRoutines.filter((r) => path.includes(r.id));
        }
        if (path.startsWith('nutrition_meals?')) {
          return existingMeals.filter((m) => path.includes(m.id));
        }
        return [];
      }
      writeAttempted = true;
      writes.push({ path, body: JSON.parse(opts.body) });
      return null;
    },
  });

  // Cross-user impersonation on nutrition_meals -> 403 without writing
  const impersonateRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        nutrition_meals: [{ id: 'm1', user_id: USER_B, meal_name: 'Robado' }],
      },
    },
  }), impersonateRes);
  assert.equal(impersonateRes.statusCode, 403);
  assert.equal(impersonateRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(writeAttempted, false);

  // Legacy alias 'facu' / 'alma' rejected when authenticated -> 403 without writing
  const legacyAliasRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        gamification: { user_id: 'facu', points: 10 },
      },
    },
  }), legacyAliasRes);
  assert.equal(legacyAliasRes.statusCode, 403);
  assert.equal(legacyAliasRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(writeAttempted, false);

  // Existing routine owned by USER_B -> 403 without writing even if user_id is omitted or stamped USER_A
  const overwriteRoutineRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        routines: [{ id: 'routine-owned-by-b', user_id: USER_A, name: 'Hijacked' }],
      },
    },
  }), overwriteRoutineRes);
  assert.equal(overwriteRoutineRes.statusCode, 403);
  assert.equal(overwriteRoutineRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(writeAttempted, false);

  // Existing nutrition_meal owned by USER_B -> 403 without writing
  const overwriteMealRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        nutrition_meals: [{ id: 'meal-owned-by-b', user_id: USER_A, meal_name: 'Hijacked' }],
      },
    },
  }), overwriteMealRes);
  assert.equal(overwriteMealRes.statusCode, 403);
  assert.equal(overwriteMealRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(writeAttempted, false);

  // Cross-user impersonation on profile.id -> 403 without writing
  const impersonateProfRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        profile: { id: USER_B, display_name: 'Hacked' },
      },
    },
  }), impersonateProfRes);
  assert.equal(impersonateProfRes.statusCode, 403);
  assert.equal(writeAttempted, false);

  // Valid write stamps USER_A, strips role/status from profile, and ignores un-owned routine_days/routine_exercises
  const okRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        profile: { display_name: 'Facu', role: 'admin', status: 'suspended', theme_mode: 'dark' },
        routines: [{ id: `routine-${USER_A}`, name: 'Push' }],
        routine_days: [{ id: 'day-1', routine_id: 'routine-owned-by-b', day_index: 0 }],
        routine_exercises: [{ id: 'ex-1', routine_day_id: 'day-1', name: 'Squat' }],
        gamification: { user_id: USER_A, points: 10 },
        nutrition_meals: [{ id: 'm2', user_id: USER_A, meal_name: 'Avena' }],
      },
    },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  const profWrite = writes.find((w) => w.path.startsWith('profiles'));
  assert.equal(profWrite.body.id, USER_A);
  assert.equal(profWrite.body.role, undefined);
  assert.equal(profWrite.body.status, undefined);
  const routineWrite = writes.find((w) => w.path.startsWith('routines'));
  assert.equal(routineWrite.body[0].user_id, USER_A);
  assert.equal(routineWrite.body[0].auth_user_id, USER_A);
  const mealWrite = writes.find((w) => w.path.startsWith('nutrition_meals'));
  assert.equal(mealWrite.body[0].user_id, USER_A);
  assert.equal(mealWrite.body[0].auth_user_id, USER_A);
  assert.equal(writes.some((w) => w.path.startsWith('routine_days')), false);
  assert.equal(writes.some((w) => w.path.startsWith('routine_exercises')), false);
});

test('api/state POST and PUT reject auth_user_id injection across all tables and stamp auth_user_id=authUid', async () => {
  const { createStateHandler } = require('../api/state');

  let writeAttempted = false;
  const writes = [];
  const handler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: async () => ({
      ok: true,
      bypass: false,
      user: { id: USER_A },
      profile: { id: USER_A, status: 'active' },
    }),
    supabaseFetchImpl: async (path, opts) => {
      if (!opts || !opts.method || opts.method === 'GET') {
        return [];
      }
      writeAttempted = true;
      writes.push({ path, body: JSON.parse(opts.body) });
      return null;
    },
  });

  const spoofPayloads = [
    { name: 'routines', payload: { routines: [{ id: 'r-inj', user_id: USER_A, auth_user_id: USER_B, name: 'Spoof' }] } },
    { name: 'training_history', payload: { training_history: [{ user_id: USER_A, auth_user_id: USER_B, date_key: '2026-12-15' }] } },
    { name: 'gamification', payload: { gamification: { user_id: USER_A, auth_user_id: USER_B, points: 50 } } },
    { name: 'water_state', payload: { water_state: { user_id: USER_A, auth_user_id: USER_B, current_water_ml: 500 } } },
    { name: 'nutrition_goals', payload: { nutrition_goals: [{ user_id: USER_A, auth_user_id: USER_B, calories_goal: 2000 }] } },
    { name: 'nutrition_meals', payload: { nutrition_meals: [{ id: 'm-inj', auth_user_id: USER_B, meal_name: 'Spoof' }] } },
  ];

  for (const method of ['POST', 'PUT']) {
    for (const item of spoofPayloads) {
      writeAttempted = false;
      const res = createMockRes();
      await handler(createMockReq({
        method,
        headers: { authorization: 'Bearer jwt-a' },
        body: method === 'POST' ? { action: 'save', payload: item.payload } : { payload: item.payload },
      }), res);
      assert.equal(res.statusCode, 403, `${method} ${item.name} with spoofed auth_user_id must return 403`);
      assert.equal(res.json().errorCode, 'FORBIDDEN_USER_SCOPE');
      assert.equal(writeAttempted, false, `${method} ${item.name} must not write on auth_user_id injection`);
    }
  }

  // Omitted or matching auth_user_id stamps auth_user_id = USER_A on both POST and PUT
  for (const method of ['POST', 'PUT']) {
    writes.length = 0;
    const validPayload = {
      routines: [{ id: 'r-ok', name: 'Push' }],
      training_history: [{ date_key: '2026-12-15', auth_user_id: USER_A }],
      gamification: { points: 10 },
      water_state: { current_water_ml: 750, auth_user_id: USER_A },
      nutrition_goals: [{ calories_goal: 2100 }],
      nutrition_meals: [{ id: 'm-ok', date_key: '2026-12-15', meal_name: 'Pollo' }],
    };
    const res = createMockRes();
    await handler(createMockReq({
      method,
      headers: { authorization: 'Bearer jwt-a' },
      body: method === 'POST' ? { action: 'save', payload: validPayload } : { payload: validPayload },
    }), res);
    assert.equal(res.statusCode, 200, `${method} valid payload should succeed`);

    const byPrefix = (prefix) => writes.find((w) => w.path.startsWith(prefix))?.body;
    assert.equal(byPrefix('routines')[0].user_id, USER_A);
    assert.equal(byPrefix('routines')[0].auth_user_id, USER_A);
    assert.equal(byPrefix('training_history')[0].user_id, USER_A);
    assert.equal(byPrefix('training_history')[0].auth_user_id, USER_A);
    assert.equal(byPrefix('gamification').user_id, USER_A);
    assert.equal(byPrefix('gamification').auth_user_id, USER_A);
    assert.equal(byPrefix('water_state').user_id, USER_A);
    assert.equal(byPrefix('water_state').auth_user_id, USER_A);
    assert.equal(byPrefix('nutrition_goals')[0].user_id, USER_A);
    assert.equal(byPrefix('nutrition_goals')[0].auth_user_id, USER_A);
    assert.equal(byPrefix('nutrition_meals')[0].user_id, USER_A);
    assert.equal(byPrefix('nutrition_meals')[0].auth_user_id, USER_A);
  }
});

// ============================================================================
// 5. Food endpoints auth enforcement & server.js routing
// ============================================================================

test('analyze-food and barcode-food (CJS & ESM) enforce auth when token present or AUTH_REQUIRED=true', async () => {
  const { createAnalyzeFoodHandler } = require('../api/analyze-food');
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  const cfAnalyzeMod = await import('../functions/api/analyze-food.js');
  const cfBarcodeMod = await import('../functions/api/barcode-food.js');

  const denyAuth = async () => ({
    ok: false,
    status: 403,
    errorCode: 'ACCOUNT_SUSPENDED',
    error: 'Tu cuenta fue suspendida.',
  });

  const cjsAnalyze = createAnalyzeFoodHandler({
    env: { GEMINI_API_KEY: 'g-key' },
    authImpl: denyAuth,
  });
  const aRes = createMockRes();
  await cjsAnalyze(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer bad' },
    body: { mode: 'text', text: 'pollo' },
  }), aRes);
  assert.equal(aRes.statusCode, 403);
  assert.equal(aRes.json().errorCode, 'ACCOUNT_SUSPENDED');

  const cjsBarcode = createBarcodeFoodHandler({
    env: {},
    authImpl: denyAuth,
  });
  const bRes = createMockRes();
  await cjsBarcode(createMockReq({
    method: 'GET',
    url: '/api/barcode-food?code=7790040123456',
    headers: { authorization: 'Bearer bad' },
  }), bRes);
  assert.equal(bRes.statusCode, 403);

  const cfAnalyze = cfAnalyzeMod.createPagesAnalyzeFoodHandler({ authImpl: denyAuth });
  const cfARes = await cfAnalyze(new Request('https://vigorgym.pages.dev/api/analyze-food', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer bad' },
    body: JSON.stringify({ mode: 'text', text: 'pollo' }),
  }), { GEMINI_API_KEY: 'g-key' });
  assert.equal(cfARes.status, 403);

  const cfBarcode = cfBarcodeMod.createPagesBarcodeFoodHandler({ authImpl: denyAuth });
  const cfBRes = await cfBarcode(new Request('https://vigorgym.pages.dev/api/barcode-food?code=7790040123456', {
    method: 'GET',
    headers: { Authorization: 'Bearer bad' },
  }), {});
  assert.equal(cfBRes.status, 403);
});

test('server.js routes /api/auth/register-invite, /api/auth/account, OPTIONS /api/state CORS, and blocks /api/*.js', async () => {
  const { createRequestHandler } = require('../server');
  const handler = createRequestHandler();

  // OPTIONS /api/state with Capacitor origin
  const stateOptReq = createMockReq({
    method: 'OPTIONS',
    url: '/api/state',
    headers: { host: 'localhost:3000', origin: 'capacitor://localhost' },
  });
  const stateOptRes = createMockRes();
  await new Promise((resolve) => {
    const origEnd = stateOptRes.end.bind(stateOptRes);
    stateOptRes.end = (chunk) => { origEnd(chunk); resolve(); };
    handler(stateOptReq, stateOptRes);
  });
  assert.equal(stateOptRes.statusCode, 204);
  assert.equal(stateOptRes.getHeader('access-control-allow-origin'), 'capacitor://localhost');

  // OPTIONS /api/auth/register-invite
  const regOptReq = createMockReq({
    method: 'OPTIONS',
    url: '/api/auth/register-invite',
    headers: { host: 'localhost:3000', origin: 'http://localhost' },
  });
  const regOptRes = createMockRes();
  await new Promise((resolve) => {
    const origEnd = regOptRes.end.bind(regOptRes);
    regOptRes.end = (chunk) => { origEnd(chunk); resolve(); };
    handler(regOptReq, regOptRes);
  });
  assert.equal(regOptRes.statusCode, 204);
  assert.equal(regOptRes.getHeader('access-control-allow-origin'), 'http://localhost');

  // DELETE /api/auth/account without token -> 401
  const delReq = createMockReq({
    method: 'DELETE',
    url: '/api/auth/account',
    headers: { host: 'localhost:3000' },
  });
  const delRes = createMockRes();
  await new Promise((resolve) => {
    const origEnd = delRes.end.bind(delRes);
    delRes.end = (chunk) => { origEnd(chunk); resolve(); };
    handler(delReq, delRes);
  });
  assert.equal(delRes.statusCode, 401);

  // GET /api/_auth.js and sensitive repo prefixes -> 404 static block
  for (const blockedPath of [
    '/api/_auth.js',
    '/supabase/migrations/20261214_multiusuario_auth_rls.sql',
    '/tests/smoke.test.js',
    '/functions/api/_auth.js',
    '/docs/auth-setup.md',
    '/openspec/changes/multiusuario-auth-invitaciones/tasks.md',
  ]) {
    const blockedReq = createMockReq({
      method: 'GET',
      url: blockedPath,
      headers: { host: 'localhost:3000' },
    });
    const blockedRes = createMockRes();
    handler(blockedReq, blockedRes);
    assert.equal(blockedRes.statusCode, 404, `Expected 404 for ${blockedPath}`);
  }

  // Malformed Host/URL -> 400 Bad Request instead of unhandled exception
  const badUrlReq = createMockReq({
    method: 'GET',
    url: '/index.html',
    headers: { host: 'invalid host:3000' },
  });
  const badUrlRes = createMockRes();
  handler(badUrlReq, badUrlRes);
  assert.equal(badUrlRes.statusCode, 400);

  // Generic OPTIONS uses resolveCorsHeaders (rejects evil.com)
  const evilOptReq = createMockReq({
    method: 'OPTIONS',
    url: '/',
    headers: { host: 'localhost:3000', origin: 'https://evil.com' },
  });
  const evilOptRes = createMockRes();
  handler(evilOptReq, evilOptRes);
  assert.equal(evilOptRes.statusCode, 204);
  assert.equal(evilOptRes.getHeader('access-control-allow-origin'), undefined);
});

test('auth CORS helpers support a runtime without process and explicit origins', () => {
  const { readFileSync } = require('node:fs');
  const { createRequire } = require('node:module');
  const { runInNewContext } = require('node:vm');
  const filename = require.resolve('../api/_auth.js');
  const module = { exports: {} };
  runInNewContext(readFileSync(filename, 'utf8'), { module, require: createRequire(filename) });
  const { resolveCorsHeaders, sendJson } = module.exports;
  const extraOrigin = 'https://preview-vigor.example';
  assert.equal(resolveCorsHeaders('https://vigorgym.pages.dev')['Access-Control-Allow-Origin'], 'https://vigorgym.pages.dev');
  assert.equal(resolveCorsHeaders(extraOrigin)['Access-Control-Allow-Origin'], undefined);

  const res = createMockRes();
  sendJson(res, 401, { error: 'Unauthorized' }, extraOrigin, undefined, extraOrigin);
  assert.equal(res.getHeader('access-control-allow-origin'), extraOrigin);
});

test('Pages state forwards its CORS allowlist on preflight and authentication failure', async () => {
  const { onRequest } = await import('../functions/api/state.js');
  const origin = 'https://preview-vigor.example';
  const env = { CORS_ALLOWED_ORIGINS: origin };
  async function request(method, requestOrigin = origin) {
    return onRequest({
      request: new Request('https://vigorgym.pages.dev/api/state', { method, headers: { Origin: requestOrigin } }),
      env,
    });
  }

  for (const [method, status] of [['OPTIONS', 204], ['GET', 401]]) {
    const res = await request(method);
    assert.equal(res.status, status);
    assert.equal(res.headers.get('access-control-allow-origin'), origin);
    assert.equal(res.headers.get('vary'), 'Origin');
  }

  assert.equal((await request('OPTIONS', 'https://other.example')).headers.get('access-control-allow-origin'), null);
});
