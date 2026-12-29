'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createRequestHandler } = require('../server');
const stateHandler = require('../api/state');

const SELF = '11111111-1111-4111-8111-111111111111';
const PARTNER = '22222222-2222-4222-8222-222222222222';
const PARTNER_EXERCISE = 'custom-22222222-2222-4222-8222-222222222222';
const ROOT = '/api/exercises/custom';
const ENV = {
  SUPABASE_URL: 'https://test.supabase.co',
  SUPABASE_ANON_KEY: 'test-anon',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service',
  AUTH_REQUIRED: 'false',
};
const DATA = {
  name: 'Remo propio',
  muscleGroup: 'espalda',
  equipment: 'mancuernas',
  movementPattern: 'traccion',
  defaultSets: 4,
  defaultReps: '8-12',
  defaultRestSec: 90,
};
const BLOCK = {
  exerciseId: PARTNER_EXERCISE,
  exerciseName: 'Ejercicio guardado',
  name: 'Nombre histórico',
  sets: 3,
  reps: '8-12',
  restSec: 120,
  targetWeight: 20,
  notes: 'Pausa breve',
  order: 0,
  legacyField: true,
};

function mockDatabase() {
  const exercises = [{
    id: PARTNER_EXERCISE,
    user_id: PARTNER,
    name: 'Ejercicio de la pareja',
    muscle_group: 'espalda',
    equipment: 'polea',
    archived: false,
  }, {
    id: 'custom-11111111-1111-4111-8111-111111111111',
    user_id: SELF,
    name: 'Archivado',
    muscle_group: 'espalda',
    equipment: 'polea',
    archived: true,
  }];
  const routines = [
    { id: 'own-routine', user_id: SELF, is_base: false, data: [{ exercises: [BLOCK] }] },
    { id: 'other-routine', user_id: PARTNER, is_base: false, data: [{ exercises: [BLOCK] }] },
    { id: 'base-routine', user_id: SELF, is_base: true, data: [] },
  ];
  const calls = [];
  const routineWrites = [];
  const history = [];
  const fetchImpl = async (rawUrl, options = {}) => {
    const url = new URL(rawUrl);
    const auth = new Headers(options.headers).get('authorization');
    const method = options.method || 'GET';
    if (url.pathname === '/auth/v1/user') {
      assert.match(auth, /^Bearer (own|suspended)-jwt$/);
      return Response.json({ id: auth === 'Bearer suspended-jwt' ? PARTNER : SELF });
    }
    if (url.pathname === '/rest/v1/profiles') {
      const suspended = url.searchParams.get('id') === 'eq.' + PARTNER;
      return Response.json([{ id: suspended ? PARTNER : SELF, status: suspended ? 'suspended' : 'active' }]);
    }
    if (url.pathname === '/rest/v1/training_history') {
      if (method === 'POST') {
        history.push(...JSON.parse(options.body));
        return new Response(null, { status: 204 });
      }
      return Response.json(history);
    }
    if (url.pathname === '/rest/v1/routines') {
      if (method !== 'GET') routineWrites.push({ auth, method });
      if (method === 'GET') {
        return Response.json(routines.filter(row => url.searchParams.get('user_id') === 'eq.' + row.user_id));
      }
      if (method === 'POST') {
        const [updated] = JSON.parse(options.body);
        Object.assign(routines.find(row => row.id === updated.id), updated);
        return new Response(null, { status: 204 });
      }
      if (method === 'PATCH') {
        const index = routines.findIndex(row => (
          url.searchParams.get('id') === 'eq.' + row.id &&
          url.searchParams.get('user_id') === 'eq.' + row.user_id &&
          url.searchParams.get('is_base') === 'eq.' + row.is_base
        ));
        if (index < 0) return Response.json([]);
        assert.ok(JSON.parse(options.body).deleted_at);
        Object.assign(routines[index], JSON.parse(options.body));
        return Response.json([routines[index]]);
      }
    }
    if (url.pathname !== '/rest/v1/custom_exercises') return Response.json([]);
    calls.push({ url, method, auth });
    assert.equal(auth, 'Bearer own-jwt');
    if (method === 'POST') {
      const row = { archived: false, ...JSON.parse(options.body) };
      assert.equal(row.user_id, SELF);
      assert.doesNotMatch(row.notes ?? '', /\r/);
      if (row.name === 'Límite alcanzado') return Response.json({ code: 'VCR01' }, { status: 400 });
      exercises.push(row);
      return Response.json([row], { status: 201 });
    }
    assert.equal(url.searchParams.get('user_id'), 'eq.' + SELF);
    const id = url.searchParams.get('id');
    const rows = exercises.filter(row => (
      row.user_id === SELF &&
      (!id || id === 'eq.' + row.id) &&
      (!url.searchParams.has('archived') || row.archived === false)
    ));
    if (method === 'PATCH') {
      const patch = JSON.parse(options.body);
      assert.doesNotMatch(patch.notes ?? '', /\r/);
      rows.forEach(row => Object.assign(row, patch));
    }
    if (method === 'DELETE') rows.forEach(row => exercises.splice(exercises.indexOf(row), 1));
    return Response.json(rows);
  };
  return { fetchImpl, calls, routines, routineWrites };
}

function nodeResponse() {
  const headers = new Headers();
  let resolve;
  const response = new Promise(done => { resolve = done; });
  return {
    response,
    res: {
      statusCode: 200,
      setHeader: (key, value) => headers.set(key, value),
      end(body) { resolve(new Response(body || null, { status: this.statusCode, headers })); },
    },
  };
}

function asNode(handler) {
  return async (url, options = {}) => {
    const { res, response } = nodeResponse();
    await handler({ url, method: options.method, headers: new Headers(options.headers), body: options.body }, res);
    return response;
  };
}

function setMockEnv(t) {
  const originals = Object.fromEntries(Object.keys(ENV).map(key => [key, process.env[key]]));
  Object.assign(process.env, ENV);
  t.after(() => {
    for (const [key, value] of Object.entries(originals)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test('custom exercises CRUD requires JWT and isolates owner on Node, Vercel, and Pages', async t => {
  const vercel = require('../api/exercises/custom');
  const vercelItem = require('../api/exercises/custom/[id]');
  const pages = await import('../functions/api/exercises/custom.js');
  const pagesItem = await import('../functions/api/exercises/custom/[id].js');
  setMockEnv(t);

  for (const [name, ask] of [
    ['Node', asNode(createRequestHandler())],
    ['Vercel', asNode((req, res) => (req.url.split('?')[0] === ROOT ? vercel : vercelItem)(req, res))],
    ['Pages', (url, options) => (url.split('?')[0] === ROOT ? pages : pagesItem).onRequest({
      request: new Request('https://app.example' + url, options),
      env: ENV,
    })],
  ]) {
    await t.test(name, async st => {
      const db = mockDatabase();
      st.mock.method(globalThis, 'fetch', db.fetchImpl);
      const auth = { Authorization: 'Bearer own-jwt' };
      const get = (url = ROOT) => ask(url, { headers: auth });
      const post = body => ask(ROOT, { method: 'POST', headers: auth, body: JSON.stringify(body) });
      const modify = (method, id, body) => ask(ROOT + '/' + id, {
        method,
        headers: auth,
        body: body && JSON.stringify(body),
      });

      assert.equal((await ask(ROOT)).status, 401);
      assert.equal((await ask(ROOT, { headers: { Authorization: 'Bearer suspended-jwt' } })).status, 403);
      const options = await ask(ROOT, { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost' } });
      assert.equal(options.status, 204);
      assert.equal(options.headers.get('access-control-allow-origin'), 'capacitor://localhost');
      assert.equal(db.calls.length, 0);
      assert.deepEqual((await (await get()).json()).exercises, []);
      assert.equal((await (await get(ROOT + '?includeArchived=true')).json()).exercises.length, 1);

      for (const patch of [
        { defaultSets: 21 }, { defaultReps: '12-8' }, { defaultRestSec: 10 },
        { name: '<img src=x>' }, { notes: 'https://example.com' }, { user_id: PARTNER },
      ]) {
        assert.equal((await post({ ...DATA, ...patch })).status, 400);
      }
      assert.equal((await post({ ...DATA, notes: 'x'.repeat(9000) })).status, 413);
      assert.equal((await post({ ...DATA, name: 'Límite alcanzado' })).status, 409);

      const created = await post({ ...DATA, notes: 'Primera\r\nSegunda\rTercera' });
      assert.equal(created.status, 201);
      const { exercise } = await created.json();
      assert.match(exercise.id, /^custom-[0-9a-f-]{36}$/);
      assert.equal(exercise.source, 'custom');
      assert.equal(exercise.defaultReps, '8-12');
      assert.equal(exercise.notes, 'Primera\nSegunda\nTercera');
      const patched = await modify('PATCH', exercise.id, { defaultRestSec: 120, notes: 'Nueva\r\nNota\rFinal' });
      assert.equal(patched.status, 200);
      const { exercise: updatedExercise } = await patched.json();
      assert.equal(updatedExercise.defaultRestSec, 120);
      assert.equal(updatedExercise.notes, 'Nueva\nNota\nFinal');
      assert.equal((await modify('PATCH', PARTNER_EXERCISE, { name: 'No permitido' })).status, 404);
      assert.equal((await modify('DELETE', PARTNER_EXERCISE)).status, 404);
      const savedBlock = { ...BLOCK, exerciseId: exercise.id, exerciseName: exercise.name };
      db.routines[0].data[0].exercises = [savedBlock];
      assert.equal((await modify('DELETE', exercise.id)).status, 200);
      assert.deepEqual((await (await get()).json()).exercises, []);
      assert.deepEqual(db.routines[0].data[0].exercises[0], savedBlock);
    });
  }
});

test('state preserves routine JSON and only deletes non-base routines owned by the caller', async () => {
  const db = mockDatabase();
  const handler = stateHandler.createStateHandler({
    requireAuth: true,
    hasSupabaseConfigImpl: () => true,
    authImpl: async req => req.headers.has('authorization')
      ? { ok: true, user: { id: SELF } }
      : { ok: false, status: 401 },
    supabaseFetchImpl: async (path, options) => {
      const response = await db.fetchImpl('https://test.supabase.co/rest/v1/' + path, options);
      return response.status === 204 ? null : response.json();
    },
  });
  const ask = asNode(handler);
  const auth = { Authorization: 'Bearer own-jwt' };
  assert.equal((await ask('/api/state')).status, 401);
  const routine = { id: 'own-routine', data: [{ exercises: [BLOCK, { name: 'Legado', series: 3 }] }] };
  const update = await ask('/api/state', { method: 'PUT', headers: auth, body: { routines: [routine] } });
  assert.equal(update.status, 200);
  assert.deepEqual((await (await ask('/api/state', { headers: auth })).json()).routines[0].data, routine.data);

  for (const [id, expected] of [['other-routine', 404], ['base-routine', 404], ['own-routine', 200]]) {
    const result = await ask('/api/state?routine_id=' + id, { method: 'DELETE', headers: auth });
    assert.equal(result.status, expected);
  }
  assert.deepEqual(db.routines.map(row => row.id), ['own-routine', 'other-routine', 'base-routine']);
  assert.ok(db.routines[0].deleted_at);
  assert.deepEqual(db.routines[0].data, routine.data);

  const stale = await ask('/api/state', {
    method: 'PUT',
    headers: auth,
    body: { routines: [{ ...routine, deleted_at: null }] },
  });
  assert.equal(stale.status, 200);
  const state = await ask('/api/state', { headers: auth });
  assert.deepEqual((await state.json()).routines.map(row => row.id), ['base-routine']);
});

test('live state adapters require JWT, preserve workout snapshots and use RLS on writes', async t => {
  const pages = await import('../functions/api/state.js');
  setMockEnv(t);
  const snapshot = { facu: { '0-0-0': { exerciseId: PARTNER_EXERCISE, exerciseName: 'Nombre guardado', routineId: 'own-routine' } } };

  for (const [name, ask] of [
    ['Node', asNode(createRequestHandler())],
    ['Vercel', asNode(stateHandler)],
    ['Pages', (url, options) => pages.onRequest({
      request: new Request('https://app.example' + url, options),
      env: ENV,
    })],
  ]) {
    await t.test(name, async st => {
      const db = mockDatabase();
      st.mock.method(globalThis, 'fetch', db.fetchImpl);
      const url = '/api/state';
      const auth = { Authorization: 'Bearer own-jwt', 'Content-Type': 'application/json' };
      assert.equal((await ask(url)).status, 401);
      assert.equal((await ask(url, { headers: { Authorization: 'Bearer suspended-jwt' } })).status, 403);

      const response = await ask(url, {
        method: 'PUT',
        headers: auth,
        body: JSON.stringify({
          routines: [{ id: 'own-routine', data: [{ exercises: [BLOCK] }] }],
          training_history: [{ date_key: '2026-12-29', facu_trained: true, exercise_snapshots: snapshot }],
        }),
      });
      assert.equal(response.status, 200);
      const state = await ask(url, { headers: auth });
      assert.equal(state.headers.get('cache-control'), 'no-store');
      const data = await state.json();
      assert.deepEqual(data.routines[0].data[0].exercises, [BLOCK]);
      assert.equal(data.training_history[0].facu_trained, true);
      assert.deepEqual(data.training_history[0].exercise_snapshots, snapshot);

      const query = url + '?routine_id=own-routine';
      assert.equal((await ask(query + '&partner_id=' + PARTNER, { method: 'DELETE', headers: auth })).status, 403);
      assert.equal((await ask(query, { method: 'DELETE', headers: auth })).status, 200);
      assert.equal((await ask(query, { method: 'DELETE', headers: auth })).status, 200);
      assert.deepEqual(db.routineWrites.map(write => write.auth), Array(3).fill('Bearer own-jwt'));
      const after = await (await ask(url, { headers: auth })).json();
      assert.deepEqual(after.routines.map(row => row.id), ['base-routine']);
      assert.deepEqual(after.training_history[0].exercise_snapshots, snapshot);
    });
  }
});
