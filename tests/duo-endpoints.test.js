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
  if (status === 204 || status === 205 || status === 304) {
    return new Response(null, { status });
  }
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
const USER_C = '33333333-3333-4333-8333-333333333333';

function makeAuthMock(uid = USER_A) {
  return async () => ({
    ok: true,
    bypass: false,
    user: { id: uid, email: `${uid}@test.com` },
    profile: { id: uid, display_name: 'Usuario', status: 'active', training_mode: 'solo' },
  });
}

// ============================================================================
// 1. Auth enforcement (401 / 403), OPTIONS CORS, and 405 across all /api/duo/*
// ============================================================================

test('all CJS and ESM /api/duo/* endpoints enforce requireAuth=true (401/403), OPTIONS CORS, and 405', async () => {
  const cjsSpecs = [
    { mod: '../api/duo/status', factory: 'createDuoStatusHandler', method: 'GET', path: '/api/duo/status' },
    { mod: '../api/duo/onboarding', factory: 'createDuoOnboardingHandler', method: 'POST', path: '/api/duo/onboarding', body: { training_mode: 'solo' } },
    { mod: '../api/duo/invite', factory: 'createDuoInviteHandler', method: 'POST', path: '/api/duo/invite', body: {} },
    { mod: '../api/duo/join', factory: 'createDuoJoinHandler', method: 'POST', path: '/api/duo/join', body: { code: 'DUO-AB23' } },
    { mod: '../api/duo/unlink', factory: 'createDuoUnlinkHandler', method: 'POST', path: '/api/duo/unlink', body: {} },
  ];

  const esmSpecs = [
    { mod: '../functions/api/duo/status.js', factory: 'createPagesDuoStatusHandler', method: 'GET', path: '/api/duo/status' },
    { mod: '../functions/api/duo/onboarding.js', factory: 'createPagesDuoOnboardingHandler', method: 'POST', path: '/api/duo/onboarding', body: { training_mode: 'solo' } },
    { mod: '../functions/api/duo/invite.js', factory: 'createPagesDuoInviteHandler', method: 'POST', path: '/api/duo/invite', body: {} },
    { mod: '../functions/api/duo/join.js', factory: 'createPagesDuoJoinHandler', method: 'POST', path: '/api/duo/join', body: { code: 'DUO-AB23' } },
    { mod: '../functions/api/duo/unlink.js', factory: 'createPagesDuoUnlinkHandler', method: 'POST', path: '/api/duo/unlink', body: {} },
  ];

  const suspendedAuth = async () => ({
    ok: false,
    status: 403,
    errorCode: 'ACCOUNT_SUSPENDED',
    error: 'Tu cuenta fue suspendida.',
  });

  for (const spec of cjsSpecs) {
    const mod = require(spec.mod);
    const handler = mod[spec.factory]({
      env: { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
      fetchImpl: async () => { throw new Error('must not fetch'); },
    });

    // Unauthenticated -> 401 even if AUTH_REQUIRED=false
    const unauthRes = createMockRes();
    await handler(createMockReq({ method: spec.method, url: spec.path, body: spec.body }), unauthRes);
    assert.equal(unauthRes.statusCode, 401, `${spec.path} CJS unauth must return 401`);
    assert.equal(unauthRes.json().errorCode, 'AUTH_REQUIRED');

    // OPTIONS CORS
    const optRes = createMockRes();
    await handler(createMockReq({ method: 'OPTIONS', url: spec.path, headers: { origin: 'capacitor://localhost' } }), optRes);
    assert.equal(optRes.statusCode, 204);
    assert.equal(optRes.getHeader('access-control-allow-origin'), 'capacitor://localhost');

    // Wrong HTTP method -> 405
    const wrongMethod = spec.method === 'GET' ? 'POST' : 'GET';
    const wrongRes = createMockRes();
    await handler(createMockReq({ method: wrongMethod, url: spec.path }), wrongRes);
    assert.equal(wrongRes.statusCode, 405, `${spec.path} CJS wrong method must return 405`);

    // Suspended -> 403
    const suspHandler = mod[spec.factory]({
      env: SUPABASE_ENV,
      authImpl: suspendedAuth,
      fetchImpl: async () => { throw new Error('must not fetch'); },
    });
    const suspRes = createMockRes();
    await suspHandler(createMockReq({
      method: spec.method,
      url: spec.path,
      headers: { authorization: 'Bearer jwt' },
      body: spec.body,
    }), suspRes);
    assert.equal(suspRes.statusCode, 403, `${spec.path} CJS suspended must return 403`);
    assert.equal(suspRes.json().errorCode, 'ACCOUNT_SUSPENDED');
  }

  for (const spec of esmSpecs) {
    const mod = await import(spec.mod);
    const handler = mod[spec.factory]({
      fetchImpl: async () => { throw new Error('must not fetch'); },
    });

    const unauthRes = await handler(
      new Request(`https://vigorgym.pages.dev${spec.path}`, {
        method: spec.method,
        ...(spec.body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(spec.body) } : {}),
      }),
      { ...SUPABASE_ENV, AUTH_REQUIRED: 'false' },
    );
    assert.equal(unauthRes.status, 401, `${spec.path} ESM unauth must return 401`);
    assert.equal((await unauthRes.json()).errorCode, 'AUTH_REQUIRED');

    const optRes = await handler(
      new Request(`https://vigorgym.pages.dev${spec.path}`, {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost' },
      }),
      SUPABASE_ENV,
    );
    assert.equal(optRes.status, 204);
    assert.equal(optRes.headers.get('Access-Control-Allow-Origin'), 'http://localhost');

    const wrongMethod = spec.method === 'GET' ? 'POST' : 'GET';
    const wrongRes = await handler(
      new Request(`https://vigorgym.pages.dev${spec.path}`, { method: wrongMethod }),
      SUPABASE_ENV,
    );
    assert.equal(wrongRes.status, 405, `${spec.path} ESM wrong method must return 405`);

    const suspHandler = mod[spec.factory]({
      authImpl: suspendedAuth,
      fetchImpl: async () => { throw new Error('must not fetch'); },
    });
    const suspRes = await suspHandler(
      new Request(`https://vigorgym.pages.dev${spec.path}`, {
        method: spec.method,
        headers: { Authorization: 'Bearer jwt', ...(spec.body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
        ...(spec.body !== undefined ? { body: JSON.stringify(spec.body) } : {}),
      }),
      SUPABASE_ENV,
    );
    assert.equal(suspRes.status, 403, `${spec.path} ESM suspended must return 403`);
  }
});

// ============================================================================
// 2. GET /api/duo/status (CJS & ESM)
// ============================================================================

test('GET /api/duo/status returns training_mode, onboarding_completed, safe partner summary, and pending_invite', async () => {
  const { createDuoStatusHandler } = require('../api/duo/status');
  const { createPagesDuoStatusHandler } = await import('../functions/api/duo/status.js');

  const futureIso = new Date(Date.now() + 3600_000).toISOString();

  // Case A: Unlinked user with pending invite & pending onboarding
  const unlinkedFetch = async (url) => {
    if (url.includes('/rest/v1/profiles') && url.includes(USER_A)) {
      return jsonFetchRes(200, [{ id: USER_A, training_mode: 'solo', onboarding_completed: false }]);
    }
    if (url.includes('/rest/v1/duo_links')) {
      return jsonFetchRes(200, []);
    }
    if (url.includes('/rest/v1/duo_invites')) {
      return jsonFetchRes(200, [{ code: 'DUO-AB23', expires_at: futureIso, revoked: false, used_at: null }]);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const cjsUnlinked = createDuoStatusHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: unlinkedFetch,
  });
  const resA = createMockRes();
  await cjsUnlinked(createMockReq({ method: 'GET', headers: { authorization: 'Bearer jwt-a' } }), resA);
  assert.equal(resA.statusCode, 200);
  assert.deepEqual(resA.json(), {
    training_mode: 'solo',
    onboarding_completed: false,
    has_active_link: false,
    partner: null,
    pending_invite: { code: 'DUO-AB23', expires_at: futureIso },
  });

  // Case B: Actively linked user -> strips role/status/email from partner
  const linkedFetch = async (url) => {
    if (url.includes('/rest/v1/profiles') && url.includes(USER_A)) {
      return jsonFetchRes(200, [{ id: USER_A, training_mode: 'duo', onboarding_completed: true }]);
    }
    if (url.includes('/rest/v1/duo_links')) {
      return jsonFetchRes(200, [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }]);
    }
    if (url.includes('/rest/v1/profiles') && url.includes(USER_B)) {
      return jsonFetchRes(200, [{
        id: USER_B,
        display_name: 'Alma',
        accent_color: '#ec4899',
        weight_unit: 'kg',
        training_mode: 'duo',
        role: 'admin',
        status: 'active',
        email: 'alma@secret.com',
      }]);
    }
    if (url.includes('/rest/v1/duo_invites')) {
      return jsonFetchRes(200, []);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const cjsLinked = createDuoStatusHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: linkedFetch,
  });
  const resB = createMockRes();
  await cjsLinked(createMockReq({ method: 'GET', headers: { authorization: 'Bearer jwt-a' } }), resB);
  assert.equal(resB.statusCode, 200);
  const bodyB = resB.json();
  assert.equal(bodyB.training_mode, 'duo');
  assert.equal(bodyB.onboarding_completed, true);
  assert.equal(bodyB.has_active_link, true);
  assert.equal(bodyB.pending_invite, null);
  assert.deepEqual(bodyB.partner, {
    id: USER_B,
    display_name: 'Alma',
    accent_color: '#ec4899',
    weight_unit: 'kg',
    training_mode: 'duo',
  });
  assert.equal('role' in bodyB.partner, false);
  assert.equal('status' in bodyB.partner, false);
  assert.equal('email' in bodyB.partner, false);

  // ESM parity
  const esmLinked = createPagesDuoStatusHandler({
    authImpl: makeAuthMock(USER_A),
    fetchImpl: linkedFetch,
  });
  const esmRes = await esmLinked(new Request('https://vigorgym.pages.dev/api/duo/status', {
    method: 'GET',
    headers: { Authorization: 'Bearer jwt-a' },
  }), SUPABASE_ENV);
  assert.equal(esmRes.status, 200);
  const esmBody = await esmRes.json();
  assert.deepEqual(esmBody, bodyB);
});

// ============================================================================
// 3. POST /api/duo/onboarding (CJS & ESM)
// ============================================================================

test('POST /api/duo/onboarding validates mode, blocks solo when actively linked (409), and persists onboarding', async () => {
  const { createDuoOnboardingHandler } = require('../api/duo/onboarding');
  const { createPagesDuoOnboardingHandler } = await import('../functions/api/duo/onboarding.js');

  // Invalid mode -> 400
  const invalidHandler = createDuoOnboardingHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: async () => { throw new Error('must not fetch'); },
  });
  const badRes = createMockRes();
  await invalidHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: { training_mode: 'trio' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);

  // Actively linked -> solo rejected with 409 DUO_ACTIVE_UNLINK_FIRST
  let profilePatched = false;
  const linkedHandler = createDuoOnboardingHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: async (url, opts) => {
      if (url.includes('/rest/v1/duo_links')) {
        return jsonFetchRes(200, [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }]);
      }
      if (url.includes('/rest/v1/profiles') && (opts?.method === 'POST' || opts?.method === 'PATCH')) {
        profilePatched = true;
      }
      return jsonFetchRes(200, []);
    },
  });
  const conflictRes = createMockRes();
  await linkedHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: { training_mode: 'solo' },
  }), conflictRes);
  assert.equal(conflictRes.statusCode, 409);
  assert.equal(conflictRes.json().errorCode, 'DUO_ACTIVE_UNLINK_FIRST');
  assert.equal(profilePatched, false);

  // Unlinked -> updates training_mode & onboarding_completed = true (CJS & ESM)
  const calls = [];
  const okFetch = async (url, opts) => {
    calls.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.includes('/rest/v1/duo_links')) {
      return jsonFetchRes(200, []);
    }
    if (url.includes('/rest/v1/profiles')) {
      return jsonFetchRes(200, [{ id: USER_A, training_mode: 'duo', onboarding_completed: true }]);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const okHandler = createDuoOnboardingHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: okFetch,
  });
  const okRes = createMockRes();
  await okHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-a' },
    body: { training_mode: 'duo' },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  assert.deepEqual(okRes.json(), { ok: true, training_mode: 'duo', onboarding_completed: true });
  assert.ok(calls.some((c) => c.url.includes('/rest/v1/profiles') && c.body.training_mode === 'duo' && c.body.onboarding_completed === true));

  const esmHandler = createPagesDuoOnboardingHandler({
    authImpl: makeAuthMock(USER_A),
    fetchImpl: okFetch,
  });
  const esmRes = await esmHandler(new Request('https://vigorgym.pages.dev/api/duo/onboarding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-a' },
    body: JSON.stringify({ training_mode: 'solo' }),
  }), SUPABASE_ENV);
  assert.equal(esmRes.status, 200);
  assert.deepEqual(await esmRes.json(), { ok: true, training_mode: 'solo', onboarding_completed: true });
});

// ============================================================================
// 4. POST /api/duo/invite (CJS & ESM)
// ============================================================================

test('POST /api/duo/invite rejects already-linked (409), revokes prior pending invites, and creates DUO-XXXX (201)', async () => {
  const { createDuoInviteHandler } = require('../api/duo/invite');
  const { createPagesDuoInviteHandler } = await import('../functions/api/duo/invite.js');
  const DuoCore = require('../duo-core');

  // Actively linked -> 409 DUO_ALREADY_LINKED
  const linkedHandler = createDuoInviteHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: async (url) => {
      if (url.includes('/rest/v1/duo_links')) {
        return jsonFetchRes(200, [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }]);
      }
      throw new Error(`Must not create invite when linked: ${url}`);
    },
  });
  const linkedRes = createMockRes();
  await linkedHandler(createMockReq({ method: 'POST', headers: { authorization: 'Bearer jwt-a' }, body: {} }), linkedRes);
  assert.equal(linkedRes.statusCode, 409);
  assert.equal(linkedRes.json().errorCode, 'DUO_ALREADY_LINKED');

  // Unlinked -> revokes prior pending & inserts new invite with 24h TTL
  const ops = [];
  const beforeMs = Date.now();
  const okFetch = async (url, opts) => {
    ops.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.includes('/rest/v1/duo_links')) {
      return jsonFetchRes(200, []);
    }
    if (url.includes('/rest/v1/duo_invites') && opts?.method === 'PATCH') {
      return jsonFetchRes(204, null);
    }
    if (url.includes('/rest/v1/duo_invites') && opts?.method === 'POST') {
      const payload = JSON.parse(opts.body);
      return jsonFetchRes(201, [payload]);
    }
    throw new Error(`Unexpected URL: ${url} (${opts?.method})`);
  };

  const cjsHandler = createDuoInviteHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: okFetch,
  });
  const okRes = createMockRes();
  await cjsHandler(createMockReq({ method: 'POST', headers: { authorization: 'Bearer jwt-a' }, body: {} }), okRes);
  assert.equal(okRes.statusCode, 201);
  const body = okRes.json();
  assert.equal(body.ok, true);
  assert.equal(DuoCore.validateDuoCodeFormat(body.code).ok, true);
  const ttlMs = Date.parse(body.expires_at) - beforeMs;
  assert.ok(ttlMs >= 23.9 * 3600_000 && ttlMs <= 24.1 * 3600_000, `Expected ~24h TTL, got ${ttlMs}ms`);

  const revokePatch = ops.find((o) => o.method === 'PATCH' && o.url.includes('/rest/v1/duo_invites'));
  assert.ok(revokePatch, 'Must revoke previous pending invites');
  assert.equal(revokePatch.body.revoked, true);
  assert.ok(revokePatch.url.includes(`creator_user_id=eq.${USER_A}`));

  const insertPost = ops.find((o) => o.method === 'POST' && o.url.includes('/rest/v1/duo_invites'));
  assert.ok(insertPost);
  assert.equal(insertPost.body.creator_user_id, USER_A);
  assert.equal(insertPost.body.code, body.code);

  // ESM parity
  const esmHandler = createPagesDuoInviteHandler({
    authImpl: makeAuthMock(USER_A),
    fetchImpl: okFetch,
  });
  const esmRes = await esmHandler(new Request('https://vigorgym.pages.dev/api/duo/invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-a' },
    body: '{}',
  }), SUPABASE_ENV);
  assert.equal(esmRes.status, 201);
  const esmBody = await esmRes.json();
  assert.equal(esmBody.ok, true);
  assert.equal(DuoCore.validateDuoCodeFormat(esmBody.code).ok, true);
});

// ============================================================================
// 5. POST /api/duo/join (CJS & ESM)
// ============================================================================

test('POST /api/duo/join validates format (400), maps RPC errors (404/400/409), and returns partner on 200', async () => {
  const { createDuoJoinHandler } = require('../api/duo/join');
  const { createPagesDuoJoinHandler } = await import('../functions/api/duo/join.js');

  // Invalid format -> 400 without RPC
  const badFormatHandler = createDuoJoinHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_B),
    fetchImpl: async () => { throw new Error('must not call RPC'); },
  });
  const badRes = createMockRes();
  await badFormatHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-b' },
    body: { code: 'DUO-01IO' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(badRes.json().errorCode, 'INVALID_DUO_CODE');

  // RPC error code mapping
  const errorCases = [
    { errorCode: 'DUO_INVITE_NOT_FOUND', expectedStatus: 404 },
    { errorCode: 'DUO_INVITE_EXPIRED', expectedStatus: 400 },
    { errorCode: 'DUO_INVITE_REVOKED', expectedStatus: 400 },
    { errorCode: 'DUO_SELF_LINK', expectedStatus: 400 },
    { errorCode: 'DUO_INVITE_USED', expectedStatus: 409 },
    { errorCode: 'DUO_ALREADY_LINKED', expectedStatus: 409 },
  ];

  for (const c of errorCases) {
    const errHandler = createDuoJoinHandler({
      env: SUPABASE_ENV,
      authImpl: makeAuthMock(USER_B),
      fetchImpl: async (url) => {
        assert.ok(url.includes('/rest/v1/rpc/join_duo_with_code'));
        return jsonFetchRes(200, { ok: false, errorCode: c.errorCode, error: 'Error' });
      },
    });
    const res = createMockRes();
    await errHandler(createMockReq({
      method: 'POST',
      headers: { authorization: 'Bearer jwt-b' },
      body: { code: 'ab23' },
    }), res);
    assert.equal(res.statusCode, c.expectedStatus, `${c.errorCode} should map to ${c.expectedStatus}`);
    assert.equal(res.json().errorCode, c.errorCode);
  }

  // Success -> normalizes code, calls RPC with p_code + p_joining_user_id, returns 200 with safe partner
  let rpcPayload = null;
  const okFetch = async (url, opts) => {
    if (url.includes('/rest/v1/rpc/join_duo_with_code')) {
      rpcPayload = JSON.parse(opts.body);
      return jsonFetchRes(200, {
        ok: true,
        link_id: 'link-999',
        user_a: USER_A,
        user_b: USER_B,
      });
    }
    if (url.includes('/rest/v1/profiles') && url.includes(USER_A)) {
      return jsonFetchRes(200, [{
        id: USER_A,
        display_name: 'Facu',
        accent_color: '#10b981',
        weight_unit: 'kg',
        training_mode: 'duo',
        role: 'admin',
        status: 'active',
        email: 'facu@secret.com',
      }]);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const okHandler = createDuoJoinHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_B),
    fetchImpl: okFetch,
  });
  const okRes = createMockRes();
  await okHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-b' },
    body: { code: ' duoab23 ' },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  assert.deepEqual(rpcPayload, { p_code: 'DUO-AB23', p_joining_user_id: USER_B });
  const okBody = okRes.json();
  assert.deepEqual(okBody, {
    ok: true,
    link_id: 'link-999',
    training_mode: 'duo',
    onboarding_completed: true,
    partner: {
      id: USER_A,
      display_name: 'Facu',
      accent_color: '#10b981',
      weight_unit: 'kg',
      training_mode: 'duo',
    },
  });
  assert.equal('role' in okBody.partner, false);
  assert.equal('status' in okBody.partner, false);
  assert.equal('email' in okBody.partner, false);

  // ESM parity
  const esmHandler = createPagesDuoJoinHandler({
    authImpl: makeAuthMock(USER_B),
    fetchImpl: okFetch,
  });
  const esmRes = await esmHandler(new Request('https://vigorgym.pages.dev/api/duo/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-b' },
    body: JSON.stringify({ code: 'AB23' }),
  }), SUPABASE_ENV);
  assert.equal(esmRes.status, 200);
  assert.deepEqual(await esmRes.json(), okBody);
});

// ============================================================================
// 6. POST /api/duo/unlink (CJS & ESM)
// ============================================================================

test('POST /api/duo/unlink marks active link unlinked with unlinked_at and sets both profiles to solo without touching history/nutrition', async () => {
  const { createDuoUnlinkHandler } = require('../api/duo/unlink');
  const { createPagesDuoUnlinkHandler } = await import('../functions/api/duo/unlink.js');

  const ops = [];
  const unlinkFetch = async (url, opts) => {
    ops.push({ url, method: opts?.method, body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.includes('/rest/v1/duo_links') && (!opts?.method || opts.method === 'GET')) {
      return jsonFetchRes(200, [{ id: 'link-77', user_a: USER_A, user_b: USER_B, status: 'active' }]);
    }
    if (url.includes('/rest/v1/duo_links') && opts?.method === 'PATCH') {
      return jsonFetchRes(204, null);
    }
    if (url.includes('/rest/v1/profiles') && opts?.method === 'PATCH') {
      return jsonFetchRes(204, null);
    }
    throw new Error(`Unexpected URL: ${url} (${opts?.method})`);
  };

  const cjsHandler = createDuoUnlinkHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_A),
    fetchImpl: unlinkFetch,
  });
  const res = createMockRes();
  await cjsHandler(createMockReq({ method: 'POST', headers: { authorization: 'Bearer jwt-a' }, body: {} }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
  assert.equal(res.json().training_mode, 'solo');

  const linkPatch = ops.find((o) => o.method === 'PATCH' && o.url.includes('/rest/v1/duo_links'));
  assert.ok(linkPatch, 'Must patch duo_links');
  assert.equal(linkPatch.body.status, 'unlinked');
  assert.ok(Date.parse(linkPatch.body.unlinked_at) > 0, 'Must set unlinked_at timestamp');

  const profilePatches = ops.filter((o) => o.method === 'PATCH' && o.url.includes('/rest/v1/profiles'));
  assert.ok(profilePatches.length >= 1, 'Must update profiles to solo');
  const touchedBoth = profilePatches.some((p) => p.url.includes(USER_A) && p.url.includes(USER_B) && p.body.training_mode === 'solo') ||
    (profilePatches.some((p) => p.url.includes(USER_A) && p.body.training_mode === 'solo') &&
     profilePatches.some((p) => p.url.includes(USER_B) && p.body.training_mode === 'solo'));
  assert.equal(touchedBoth, true, 'Must set both USER_A and USER_B profiles to solo');

  // Must NEVER touch history or nutrition tables
  assert.equal(ops.some((o) => /training_history|routines|nutrition_meals|nutrition_goals|gamification|water_state/.test(o.url)), false);

  // ESM parity
  ops.length = 0;
  const esmHandler = createPagesDuoUnlinkHandler({
    authImpl: makeAuthMock(USER_B),
    fetchImpl: unlinkFetch,
  });
  const esmRes = await esmHandler(new Request('https://vigorgym.pages.dev/api/duo/unlink', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-b' },
    body: '{}',
  }), SUPABASE_ENV);
  assert.equal(esmRes.status, 200);
  const esmBody = await esmRes.json();
  assert.equal(esmBody.ok, true);
  assert.equal(esmBody.training_mode, 'solo');
});

// ============================================================================
// 7. /api/state Solo vs Duo Partner Scoping & Nutrition Privacy
// ============================================================================

test('api/state rejects unlinked third-party partner_id (403) and fails closed on duo_links DB error (503)', async () => {
  const { createStateHandler } = require('../api/state');

  // Unlinked third-party partner_id -> 403 on GET, POST, PUT
  let dataTableTouched = false;
  const unlinkedHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path, opts) => {
      if (path.startsWith('duo_links?')) {
        return [];
      }
      dataTableTouched = true;
      return opts?.method === 'POST' ? null : [];
    },
  });

  const getRes = createMockRes();
  await unlinkedHandler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_C}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), getRes);
  assert.equal(getRes.statusCode, 403);
  assert.equal(getRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(dataTableTouched, false);

  const postRes = createMockRes();
  await unlinkedHandler(createMockReq({
    method: 'POST',
    url: `/api/state?partner_id=${USER_C}`,
    headers: { authorization: 'Bearer jwt-a' },
    body: { action: 'save', payload: { training_history: [{ user_id: USER_C, date_key: '2026-12-15' }] } },
  }), postRes);
  assert.equal(postRes.statusCode, 403);
  assert.equal(postRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(dataTableTouched, false);

  const putRes = createMockRes();
  await unlinkedHandler(createMockReq({
    method: 'PUT',
    url: `/api/state?partner_id=${USER_C}`,
    headers: { authorization: 'Bearer jwt-a' },
    body: { payload: { routines: [{ id: 'r1', user_id: USER_C, name: 'Test' }] } },
  }), putRes);
  assert.equal(putRes.statusCode, 403);
  assert.equal(putRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
  assert.equal(dataTableTouched, false);

  // DB failure verifying duo_links -> 503 fail closed
  const dbFailHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path) => {
      if (path.startsWith('duo_links?')) {
        throw new Error('DB connection lost');
      }
      throw new Error(`Must not query ${path}`);
    },
  });
  const failRes = createMockRes();
  await dbFailHandler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), failRes);
  assert.equal(failRes.statusCode, 503);
});

test('api/state scopes GET workout tables to [uid, partnerId] while keeping profile and nutrition strictly uid-only', async () => {
  const { createStateHandler } = require('../api/state');

  const queried = [];
  const handler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path) => {
      queried.push(path);
      if (path.startsWith('duo_links?')) {
        return [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }];
      }
      if (path.startsWith(`profiles?id=eq.${USER_B}`) && path.includes('select=id,status')) {
        return [{ id: USER_B, status: 'active' }];
      }
      if (path.startsWith(`profiles?id=eq.${USER_A}`) && path.includes('select=id,status')) {
        return [{ id: USER_A, status: 'active' }];
      }
      return [];
    },
  });

  const res = createMockRes();
  await handler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), res);
  assert.equal(res.statusCode, 200);

  // Workout tables scoped to both USER_A and USER_B
  for (const table of ['routines', 'training_history', 'gamification', 'water_state']) {
    const q = queried.find((p) => p.startsWith(`${table}?`));
    assert.ok(q, `Expected query for ${table}`);
    assert.ok(q.includes(USER_A) && q.includes(USER_B), `${table} must include both ${USER_A} and ${USER_B}: ${q}`);
    assert.ok(q.includes('user_id=in.'), `${table} must use user_id=in.(...) filter: ${q}`);
  }

  // Profile & nutrition strictly USER_A only in response queries
  const profQ = queried.find((p) => p.startsWith('profiles?') && p.includes('select=*'));
  assert.ok(profQ && profQ.startsWith(`profiles?id=eq.${USER_A}`));
  assert.equal(profQ.includes(USER_B), false, 'profiles must NOT include partnerId');

  for (const privTable of ['nutrition_goals', 'nutrition_meals']) {
    const q = queried.find((p) => p.startsWith(`${privTable}?`));
    assert.ok(q.startsWith(`${privTable}?user_id=eq.${USER_A}`), `${privTable} must stay strictly user_id=eq.${USER_A}`);
    assert.equal(q.includes(USER_B), false, `${privTable} must NOT include partnerId`);
  }
});

test('api/state rejects suspended or missing partner (403) and partner status DB failure (503)', async () => {
  const { createStateHandler } = require('../api/state');

  // Suspended partner -> 403
  const suspendedPartnerHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path) => {
      if (path.startsWith('duo_links?')) {
        return [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }];
      }
      if (path.startsWith(`profiles?id=eq.${USER_B}`) && path.includes('select=id,status')) {
        return [{ id: USER_B, status: 'suspended' }];
      }
      throw new Error(`Must not query data table: ${path}`);
    },
  });
  const suspRes = createMockRes();
  await suspendedPartnerHandler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), suspRes);
  assert.equal(suspRes.statusCode, 403);

  // Missing partner profile -> 403
  const missingPartnerHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path) => {
      if (path.startsWith('duo_links?')) {
        return [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }];
      }
      if (path.startsWith(`profiles?id=eq.${USER_B}`) && path.includes('select=id,status')) {
        return [];
      }
      throw new Error(`Must not query data table: ${path}`);
    },
  });
  const missingRes = createMockRes();
  await missingPartnerHandler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), missingRes);
  assert.equal(missingRes.statusCode, 403);

  // DB error checking partner status -> 503 fail closed
  const dbFailHandler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path) => {
      if (path.startsWith('duo_links?')) {
        return [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }];
      }
      if (path.startsWith(`profiles?id=eq.${USER_B}`)) {
        throw new Error('DB timeout');
      }
      throw new Error(`Must not query data table: ${path}`);
    },
  });
  const failRes = createMockRes();
  await dbFailHandler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), failRes);
  assert.equal(failRes.statusCode, 503);
});

test('api/state enforces READ-ONLY partner access on POST/PUT (403), blocks training_mode=solo while linked (409), and revokes GET after unlink', async () => {
  const { createStateHandler } = require('../api/state');

  let activeLinkExists = true;
  let writeAttempted = false;
  const writes = [];
  const existingRoutines = [
    { id: 'routine-a', user_id: USER_A },
    { id: 'routine-b', user_id: USER_B },
    { id: 'routine-c', user_id: USER_C },
  ];

  const handler = createStateHandler({
    hasSupabaseConfigImpl: () => true,
    authImpl: makeAuthMock(USER_A),
    supabaseFetchImpl: async (path, opts) => {
      if (!opts || !opts.method || opts.method === 'GET') {
        if (path.startsWith('duo_links?')) {
          return activeLinkExists
            ? [{ id: 'link-1', user_a: USER_A, user_b: USER_B, status: 'active' }]
            : [];
        }
        if (path.startsWith(`profiles?id=eq.${USER_B}`) && path.includes('select=id,status')) {
          return [{ id: USER_B, status: 'active' }];
        }
        if (path.startsWith('routines?')) {
          return existingRoutines.filter((r) => path.includes(r.id));
        }
        return [];
      }
      writeAttempted = true;
      writes.push({ path, body: JSON.parse(opts.body) });
      return null;
    },
  });

  // 1. Self writes (with active partner_id on query) succeed ONLY for USER_A rows
  const okRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        routines: [{ id: 'routine-a', user_id: USER_A, name: 'My Push' }],
        training_history: [{ user_id: USER_A, date_key: '2026-12-15', facu_trained: true }],
        gamification: { user_id: USER_A, points: 40 },
        water_state: { user_id: USER_A, current_water_ml: 1200 },
        nutrition_meals: [{ id: 'meal-a', user_id: USER_A, meal_name: 'Pollo' }],
      },
    },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  const rWrite = writes.find((w) => w.path.startsWith('routines'));
  assert.equal(rWrite.body[0].user_id, USER_A);
  assert.equal(rWrite.body[0].auth_user_id, USER_A);

  // 2. Partner workout writes (POST & PUT), partner nutrition/profile, and third-party writes MUST ALL BE REJECTED (403)
  const forbiddenPayloads = [
    { routines: [{ id: 'routine-b', user_id: USER_B, name: 'Overwrite Partner' }] },
    { training_history: [{ user_id: USER_B, date_key: '2026-12-15', deleted: true }] },
    { gamification: { user_id: USER_B, points: 0 } },
    { water_state: { user_id: USER_B, current_water_ml: 0 } },
    { nutrition_meals: [{ id: 'm-b', user_id: USER_B, meal_name: 'Private' }] },
    { nutrition_goals: [{ user_id: USER_B, calories_goal: 2000 }] },
    { profile: { id: USER_B, display_name: 'Tampered' } },
    { routines: [{ id: 'routine-c', user_id: USER_C, name: 'Third Party' }] },
    { routines: [{ id: 'routine-b', user_id: USER_A, name: 'Steal Partner Routine' }] },
  ];

  for (const method of ['POST', 'PUT']) {
    for (const badPayload of forbiddenPayloads) {
      writeAttempted = false;
      const badRes = createMockRes();
      await handler(createMockReq({
        method,
        url: `/api/state?partner_id=${USER_B}`,
        headers: { authorization: 'Bearer jwt-a' },
        body: method === 'POST' ? { action: 'save', payload: badPayload } : { payload: badPayload },
      }), badRes);
      assert.equal(badRes.statusCode, 403, `${method} must reject ${JSON.stringify(badPayload)} with 403`);
      assert.equal(badRes.json().errorCode, 'FORBIDDEN_USER_SCOPE');
      assert.equal(writeAttempted, false);
    }
  }

  // 3. Overwriting own profile training_mode='solo' while an active duo_links row exists -> 409
  writeAttempted = false;
  const soloConflictRes = createMockRes();
  await handler(createMockReq({
    method: 'POST',
    url: '/api/state',
    headers: { authorization: 'Bearer jwt-a' },
    body: {
      action: 'save',
      payload: {
        profile: { id: USER_A, display_name: 'Facu', training_mode: 'solo' },
      },
    },
  }), soloConflictRes);
  assert.equal(soloConflictRes.statusCode, 409);
  assert.equal(soloConflictRes.json().errorCode, 'DUO_ACTIVE_UNLINK_FIRST');
  assert.equal(writeAttempted, false);

  // 4. Simulate unlink -> subsequent GET /api/state?partner_id=USER_B fails closed with 403
  activeLinkExists = false;
  writeAttempted = false;
  const postUnlinkGet = createMockRes();
  await handler(createMockReq({
    method: 'GET',
    url: `/api/state?partner_id=${USER_B}`,
    headers: { authorization: 'Bearer jwt-a' },
  }), postUnlinkGet);
  assert.equal(postUnlinkGet.statusCode, 403);
  assert.equal(postUnlinkGet.json().errorCode, 'FORBIDDEN_USER_SCOPE');
});

test('POST /api/duo/invite uses CSPRNG (never Math.random by default) and /api/duo/join enforces per-user rate limit (429) & ACCOUNT_SUSPENDED (403)', async () => {
  const { createDuoInviteHandler } = require('../api/duo/invite');
  const { createPagesDuoInviteHandler } = await import('../functions/api/duo/invite.js');
  const { createDuoJoinHandler } = require('../api/duo/join');
  const { createPagesDuoJoinHandler } = await import('../functions/api/duo/join.js');
  const cjsShared = require('../api/duo/_shared');
  const esmShared = await import('../functions/api/duo/_shared.js');

  // 1. CSPRNG check: Math.random must NOT be called when randomFn is omitted
  const origRandom = Math.random;
  let mathRandomCalled = false;
  Math.random = () => {
    mathRandomCalled = true;
    return 0.5;
  };
  try {
    const inviteFetch = async (url, opts) => {
      if (url.includes('/rest/v1/duo_links')) return jsonFetchRes(200, []);
      if (url.includes('/rest/v1/duo_invites') && opts?.method === 'PATCH') return jsonFetchRes(204, null);
      if (url.includes('/rest/v1/duo_invites') && opts?.method === 'POST') {
        return jsonFetchRes(201, [JSON.parse(opts.body)]);
      }
      throw new Error(`Unexpected URL: ${url}`);
    };
    const cjsInv = createDuoInviteHandler({ env: SUPABASE_ENV, authImpl: makeAuthMock(USER_A), fetchImpl: inviteFetch });
    const cjsInvRes = createMockRes();
    await cjsInv(createMockReq({ method: 'POST', headers: { authorization: 'Bearer jwt-a' }, body: {} }), cjsInvRes);
    assert.equal(cjsInvRes.statusCode, 201);
    assert.equal(mathRandomCalled, false, 'CJS executeDuoInvite must not use Math.random');

    const esmInv = createPagesDuoInviteHandler({ authImpl: makeAuthMock(USER_A), fetchImpl: inviteFetch });
    const esmInvRes = await esmInv(new Request('https://vigorgym.pages.dev/api/duo/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-a' },
      body: '{}',
    }), SUPABASE_ENV);
    assert.equal(esmInvRes.status, 201);
    assert.equal(mathRandomCalled, false, 'ESM executeDuoInvite must not use Math.random');
  } finally {
    Math.random = origRandom;
  }

  // 2. ACCOUNT_SUSPENDED from RPC maps to 403
  const suspFetch = async () => jsonFetchRes(200, {
    ok: false,
    errorCode: 'ACCOUNT_SUSPENDED',
    error: 'Una de las cuentas está suspendida.',
  });
  const cjsSuspJoin = createDuoJoinHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_C),
    fetchImpl: suspFetch,
    rateLimiter: cjsShared.createDuoJoinRateLimiter({ maxAttempts: 10, windowMs: 15 * 60 * 1000 }),
  });
  const suspJoinRes = createMockRes();
  await cjsSuspJoin(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-c' },
    body: { code: 'DUO-AB23' },
  }), suspJoinRes);
  assert.equal(suspJoinRes.statusCode, 403);
  assert.equal(suspJoinRes.json().errorCode, 'ACCOUNT_SUSPENDED');

  // 3. Per-user sliding window rate limiter -> 429 DUO_RATE_LIMITED after maxAttempts
  const cjsLimiter = cjsShared.createDuoJoinRateLimiter({ maxAttempts: 10, windowMs: 15 * 60 * 1000 });
  const cjsRateHandler = createDuoJoinHandler({
    env: SUPABASE_ENV,
    authImpl: makeAuthMock(USER_C),
    fetchImpl: async () => jsonFetchRes(200, { ok: false, errorCode: 'DUO_INVITE_NOT_FOUND', error: 'No encontrado' }),
    rateLimiter: cjsLimiter,
  });

  for (let i = 0; i < 10; i += 1) {
    const r = createMockRes();
    await cjsRateHandler(createMockReq({
      method: 'POST',
      headers: { authorization: 'Bearer jwt-c' },
      body: { code: 'DUO-AB23' },
    }), r);
    assert.equal(r.statusCode, 404, `Attempt ${i + 1} should not be rate limited yet`);
  }

  const limitedRes = createMockRes();
  await cjsRateHandler(createMockReq({
    method: 'POST',
    headers: { authorization: 'Bearer jwt-c' },
    body: { code: 'DUO-AB23' },
  }), limitedRes);
  assert.equal(limitedRes.statusCode, 429);
  assert.equal(limitedRes.json().errorCode, 'DUO_RATE_LIMITED');

  // ESM rate limiter parity
  const esmLimiter = esmShared.createDuoJoinRateLimiter({ maxAttempts: 10, windowMs: 15 * 60 * 1000 });
  const esmRateHandler = createPagesDuoJoinHandler({
    authImpl: makeAuthMock(USER_C),
    fetchImpl: async () => jsonFetchRes(200, { ok: false, errorCode: 'DUO_INVITE_NOT_FOUND', error: 'No encontrado' }),
    rateLimiter: esmLimiter,
  });
  for (let i = 0; i < 10; i += 1) {
    const r = await esmRateHandler(new Request('https://vigorgym.pages.dev/api/duo/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-c' },
      body: JSON.stringify({ code: 'DUO-AB23' }),
    }), SUPABASE_ENV);
    assert.equal(r.status, 404);
  }
  const esmLimitedRes = await esmRateHandler(new Request('https://vigorgym.pages.dev/api/duo/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer jwt-c' },
    body: JSON.stringify({ code: 'DUO-AB23' }),
  }), SUPABASE_ENV);
  assert.equal(esmLimitedRes.status, 429);
  assert.equal((await esmLimitedRes.json()).errorCode, 'DUO_RATE_LIMITED');
});

// ============================================================================
// 8. server.js routing for all 5 /api/duo/* endpoints + static block
// ============================================================================

test('server.js routes all 5 /api/duo/* endpoints (including OPTIONS) and blocks /api/duo/*.js static access', async () => {
  const { createRequestHandler } = require('../server');
  const handler = createRequestHandler();

  const routes = [
    { method: 'GET', path: '/api/duo/status' },
    { method: 'POST', path: '/api/duo/onboarding' },
    { method: 'POST', path: '/api/duo/invite' },
    { method: 'POST', path: '/api/duo/join' },
    { method: 'POST', path: '/api/duo/unlink' },
  ];

  for (const r of routes) {
    const optReq = createMockReq({
      method: 'OPTIONS',
      url: r.path,
      headers: { host: 'localhost:3000', origin: 'capacitor://localhost' },
    });
    const optRes = createMockRes();
    await new Promise((resolve) => {
      const origEnd = optRes.end.bind(optRes);
      optRes.end = (chunk) => { origEnd(chunk); resolve(); };
      handler(optReq, optRes);
    });
    assert.equal(optRes.statusCode, 204, `OPTIONS ${r.path} must return 204`);
    assert.equal(optRes.getHeader('access-control-allow-origin'), 'capacitor://localhost');

    const unauthReq = createMockReq({
      method: r.method,
      url: r.path,
      headers: { host: 'localhost:3000' },
      ...(r.method === 'POST' ? { body: {} } : {}),
    });
    const unauthRes = createMockRes();
    await new Promise((resolve) => {
      const origEnd = unauthRes.end.bind(unauthRes);
      unauthRes.end = (chunk) => { origEnd(chunk); resolve(); };
      handler(unauthReq, unauthRes);
    });
    assert.equal(unauthRes.statusCode, 401, `${r.method} ${r.path} without auth must return 401`);
  }

  for (const blockedPath of ['/api/duo/_shared.js', '/api/duo/status.js', '/api/duo/join.js']) {
    const blockedReq = createMockReq({
      method: 'GET',
      url: blockedPath,
      headers: { host: 'localhost:3000' },
    });
    const blockedRes = createMockRes();
    handler(blockedReq, blockedRes);
    assert.equal(blockedRes.statusCode, 404, `Expected 404 for static ${blockedPath}`);
  }
});
