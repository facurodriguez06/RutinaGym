'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

function createMockReq({ method = 'GET', url = '/api/barcode-food', headers = {}, query } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.headers = headers;
  if (query !== undefined) req.query = query;
  return req;
}

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: '',
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    end(chunk = '') {
      this.body += chunk ? String(chunk) : '';
    },
    json() {
      return this.body ? JSON.parse(this.body) : null;
    },
  };
}

function createStubNormalizer() {
  return (payload, barcode) => {
    if (!payload || payload.status === 0 || !payload.product) {
      return {
        ok: false,
        errorCode: 'PRODUCT_NOT_FOUND',
        message: 'Producto no encontrado en Open Food Facts.',
      };
    }
    const product = payload.product;
    const item = {
      id: 'item-1',
      name: product.product_name || 'Producto',
      estimatedGrams: 100,
      calories: 250,
      protein: 10,
      carbs: 30,
      fat: 10,
      fiber: 2,
      baseGrams: 100,
      baseCalories: 250,
      baseProtein: 10,
      baseCarbs: 30,
      baseFat: 10,
      baseFiber: 2,
    };
    return {
      ok: true,
      data: {
        barcode,
        brand: product.brands || '',
        servingText: product.serving_size || '100 g',
        servingFallback: !product.serving_size,
        mealName: product.product_name || 'Producto escaneado',
        items: [item],
        totals: { calories: 250, protein: 10, carbs: 30, fat: 10, fiber: 2 },
        confidence: 'alta',
        briefNote: 'Datos nutricionales obtenidos de Open Food Facts.',
        suggestedAddons: [],
      },
    };
  };
}

const SAMPLE_OFF_HIT = {
  status: 1,
  code: '7790040123456',
  product: {
    product_name: 'Galletitas de Avena',
    brands: 'Cerealitas',
    serving_size: '30 g',
    nutriments: {
      'energy-kcal_100g': 420,
      proteins_100g: 8.5,
      carbohydrates_100g: 64,
      fat_100g: 14,
      fiber_100g: 5,
    },
  },
};

function getHeaderCaseInsensitive(headers, name) {
  if (!headers) return undefined;
  if (typeof headers.get === 'function') return headers.get(name);
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return undefined;
}

// ============================================================
// Node / Vercel handler: api/barcode-food.js
// ============================================================

test('api/barcode-food exports default handler and createBarcodeFoodHandler', () => {
  const mod = require('../api/barcode-food');
  assert.equal(typeof mod, 'function');
  assert.equal(typeof mod.createBarcodeFoodHandler, 'function');
});

test('api/barcode-food OPTIONS returns 204 with CORS headers', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  const handler = createBarcodeFoodHandler();
  const req = createMockReq({ method: 'OPTIONS' });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 204);
  assert.equal(res.getHeader('access-control-allow-origin'), '*');
  assert.match(res.getHeader('access-control-allow-methods') || '', /GET/);
  assert.match(res.getHeader('access-control-allow-methods') || '', /OPTIONS/);
  assert.match(res.getHeader('access-control-allow-headers') || '', /Content-Type/);
  assert.equal(res.body, '');
});

test('api/barcode-food rejects non-GET methods with 405', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  const handler = createBarcodeFoodHandler();

  for (const method of ['POST', 'PUT', 'DELETE']) {
    const req = createMockReq({ method, url: '/api/barcode-food?code=7790040123456' });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 405);
    assert.equal(res.json().error, 'Método no permitido');
  }
});

test('api/barcode-food rejects missing or invalid barcode with 400 without fetching', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  let fetchCalled = false;
  const handler = createBarcodeFoodHandler({
    fetchImpl: async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    },
  });

  const invalidUrls = [
    '/api/barcode-food',
    '/api/barcode-food?code=',
    '/api/barcode-food?code=1234567',
    '/api/barcode-food?code=123456789012345',
    '/api/barcode-food?code=7790040abc456',
    '/api/barcode-food?code=12-34-56-78',
  ];

  for (const url of invalidUrls) {
    const req = createMockReq({ method: 'GET', url });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400, `Expected 400 for ${url}`);
    const body = res.json();
    assert.equal(body.errorCode, 'INVALID_BARCODE');
    assert.ok(body.error);
  }
  assert.equal(fetchCalled, false);
});

test('api/barcode-food queries Open Food Facts v2 with User-Agent and AbortSignal and returns normalized 200', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  let capturedUrl = '';
  let capturedOptions = null;

  const handler = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return new Response(JSON.stringify(SAMPLE_OFF_HIT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const req = createMockReq({ method: 'GET', url: '/api/barcode-food?code=%207790040123456%20' });
  const res = createMockRes();
  await handler(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(capturedUrl, 'https://world.openfoodfacts.org/api/v2/product/7790040123456.json');
  assert.ok(capturedOptions?.signal instanceof AbortSignal);
  const ua = getHeaderCaseInsensitive(capturedOptions?.headers, 'User-Agent');
  assert.ok(typeof ua === 'string' && ua.trim().length > 0);

  const data = res.json();
  assert.equal(data.barcode, '7790040123456');
  assert.equal(data.mealName, 'Galletitas de Avena');
  assert.equal(data.brand, 'Cerealitas');
  assert.equal(data.confidence, 'alta');
  assert.ok(Array.isArray(data.items) && data.items.length === 1);
  assert.ok(data.totals && typeof data.totals.calories === 'number');
  assert.deepEqual(data.suggestedAddons, []);
});

test('api/barcode-food returns 404 PRODUCT_NOT_FOUND when OFF status is 0 or HTTP 404', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');

  const statusZeroHandler = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () =>
      new Response(JSON.stringify({ status: 0, code: '7790040999999' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  });
  const resZero = createMockRes();
  await statusZeroHandler(createMockReq({ url: '/api/barcode-food?code=7790040999999' }), resZero);
  assert.equal(resZero.statusCode, 404);
  assert.equal(resZero.json().errorCode, 'PRODUCT_NOT_FOUND');
  assert.ok(resZero.json().error);

  const http404Handler = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => new Response('Not found', { status: 404 }),
  });
  const res404 = createMockRes();
  await http404Handler(createMockReq({ url: '/api/barcode-food?code=12345678' }), res404);
  assert.equal(res404.statusCode, 404);
  assert.equal(res404.json().errorCode, 'PRODUCT_NOT_FOUND');
});

test('api/barcode-food returns 502 on upstream 5xx or network error and 504 on timeout', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');

  const upstream500 = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => new Response('Server error', { status: 503 }),
  });
  const res503 = createMockRes();
  await upstream500(createMockReq({ url: '/api/barcode-food?code=12345678901231' }), res503);
  assert.equal(res503.statusCode, 502);
  assert.equal(res503.json().errorCode, 'UPSTREAM_ERROR');
  assert.ok(res503.json().error);

  const networkFail = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => {
      throw new Error('ECONNRESET');
    },
  });
  const resNet = createMockRes();
  await networkFail(createMockReq({ url: '/api/barcode-food?code=12345678' }), resNet);
  assert.equal(resNet.statusCode, 502);
  assert.equal(resNet.json().errorCode, 'UPSTREAM_ERROR');
  assert.ok(resNet.json().error);

  const invalidJsonFail = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => new Response('{not-json', { status: 200 }),
  });
  const resBadJson = createMockRes();
  await invalidJsonFail(createMockReq({ url: '/api/barcode-food?code=12345678' }), resBadJson);
  assert.equal(resBadJson.statusCode, 502);
  assert.equal(resBadJson.json().errorCode, 'UPSTREAM_ERROR');

  const timeoutHandler = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    timeoutMs: 15,
    fetchImpl: (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      }),
  });
  const resTimeout = createMockRes();
  await timeoutHandler(createMockReq({ url: '/api/barcode-food?code=12345678' }), resTimeout);
  assert.equal(resTimeout.statusCode, 504);
  assert.equal(resTimeout.json().errorCode, 'UPSTREAM_ERROR');
  assert.match(resTimeout.json().error, /espera|tiempo|tard[oó]/i);
});

// ============================================================
// Cloudflare Pages Function: functions/api/barcode-food.js
// ============================================================

async function loadPagesModule() {
  return import('../functions/api/barcode-food.js');
}

test('functions/api/barcode-food exports onRequestOptions, onRequest, and createPagesBarcodeFoodHandler', async () => {
  const mod = await loadPagesModule();
  assert.equal(typeof mod.onRequestOptions, 'function');
  assert.equal(typeof mod.onRequest, 'function');
  assert.equal(typeof mod.createPagesBarcodeFoodHandler, 'function');
});

test('functions/api/barcode-food onRequestOptions returns 204 with CORS headers', async () => {
  const mod = await loadPagesModule();
  const res = await mod.onRequestOptions();
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), '*');
  assert.match(res.headers.get('Access-Control-Allow-Methods') || '', /GET/);
  assert.match(res.headers.get('Access-Control-Allow-Methods') || '', /OPTIONS/);
});

test('functions/api/barcode-food rejects non-GET methods with 405', async () => {
  const mod = await loadPagesModule();
  const res = await mod.onRequest({
    request: new Request('https://vigorgym.pages.dev/api/barcode-food?code=7790040123456', { method: 'POST' }),
  });
  assert.equal(res.status, 405);
  const body = await res.json();
  assert.equal(body.error, 'Método no permitido');

  const handler = mod.createPagesBarcodeFoodHandler();
  const directRes = await handler(
    new Request('https://vigorgym.pages.dev/api/barcode-food?code=7790040123456', { method: 'PUT' }),
  );
  assert.equal(directRes.status, 405);
});

test('functions/api/barcode-food returns 400 on missing or invalid code', async () => {
  const mod = await loadPagesModule();
  let fetchCalled = false;
  const handler = mod.createPagesBarcodeFoodHandler({
    fetchImpl: async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    },
  });

  for (const query of ['', '?code=', '?code=1234567', '?code=123456789012345', '?code=abc12345']) {
    const res = await handler(new Request(`https://vigorgym.pages.dev/api/barcode-food${query}`));
    assert.equal(res.status, 400, `Expected 400 for query "${query}"`);
    const data = await res.json();
    assert.equal(data.errorCode, 'INVALID_BARCODE');
  }
  assert.equal(fetchCalled, false);
});

test('functions/api/barcode-food queries OFF v2 with User-Agent + AbortSignal and returns 200', async () => {
  const mod = await loadPagesModule();
  let capturedUrl = '';
  let capturedOptions = null;

  const handler = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return new Response(JSON.stringify(SAMPLE_OFF_HIT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const res = await handler(new Request('https://vigorgym.pages.dev/api/barcode-food?code=7790040123456'));
  assert.equal(res.status, 200);
  assert.equal(capturedUrl, 'https://world.openfoodfacts.org/api/v2/product/7790040123456.json');
  assert.ok(capturedOptions?.signal instanceof AbortSignal);
  const ua = getHeaderCaseInsensitive(capturedOptions?.headers, 'User-Agent');
  assert.ok(typeof ua === 'string' && ua.trim().length > 0);

  const data = await res.json();
  assert.equal(data.barcode, '7790040123456');
  assert.equal(data.mealName, 'Galletitas de Avena');
  assert.equal(data.confidence, 'alta');
  assert.deepEqual(data.suggestedAddons, []);
});

test('functions/api/barcode-food returns 404 PRODUCT_NOT_FOUND on status 0 or HTTP 404', async () => {
  const mod = await loadPagesModule();

  const statusZeroHandler = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () =>
      new Response(JSON.stringify({ status: 0, code: '7790040999999' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  });
  const resZero = await statusZeroHandler(
    new Request('https://vigorgym.pages.dev/api/barcode-food?code=7790040999999'),
  );
  assert.equal(resZero.status, 404);
  assert.equal((await resZero.json()).errorCode, 'PRODUCT_NOT_FOUND');

  const http404Handler = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => new Response('Not found', { status: 404 }),
  });
  const res404 = await http404Handler(
    new Request('https://vigorgym.pages.dev/api/barcode-food?code=12345678'),
  );
  assert.equal(res404.status, 404);
  assert.equal((await res404.json()).errorCode, 'PRODUCT_NOT_FOUND');
});

test('functions/api/barcode-food returns 502 on upstream error and 504 on timeout', async () => {
  const mod = await loadPagesModule();

  const upstream5xx = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => new Response('Bad gateway', { status: 502 }),
  });
  const res502 = await upstream5xx(new Request('https://vigorgym.pages.dev/api/barcode-food?code=12345678'));
  assert.equal(res502.status, 502);
  assert.equal((await res502.json()).errorCode, 'UPSTREAM_ERROR');

  const networkFail = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async () => {
      throw new Error('Network down');
    },
  });
  const resNet = await networkFail(new Request('https://vigorgym.pages.dev/api/barcode-food?code=12345678'));
  assert.equal(resNet.status, 502);
  assert.equal((await resNet.json()).errorCode, 'UPSTREAM_ERROR');

  const timeoutHandler = mod.createPagesBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    timeoutMs: 15,
    fetchImpl: (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          const err = new Error('The operation was aborted');
          err.name = 'AbortError';
          reject(err);
        });
      }),
  });
  const resTimeout = await timeoutHandler(new Request('https://vigorgym.pages.dev/api/barcode-food?code=12345678'));
  assert.equal(resTimeout.status, 504);
  const timeoutBody = await resTimeout.json();
  assert.equal(timeoutBody.errorCode, 'UPSTREAM_ERROR');
  assert.match(timeoutBody.error, /espera|tiempo|tard[oó]/i);
});

test('api/barcode-food accepts 8-digit and 14-digit boundary barcodes and req.query.code', async () => {
  const { createBarcodeFoodHandler } = require('../api/barcode-food');
  const requestedUrls = [];
  const handler = createBarcodeFoodHandler({
    normalizer: createStubNormalizer(),
    fetchImpl: async (url) => {
      requestedUrls.push(url);
      return new Response(JSON.stringify(SAMPLE_OFF_HIT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const res8 = createMockRes();
  await handler(createMockReq({ url: '/api/barcode-food?code=12345670' }), res8);
  assert.equal(res8.statusCode, 200);

  const res14 = createMockRes();
  await handler(createMockReq({ url: '/api/barcode-food', query: { code: '12345678901231' } }), res14);
  assert.equal(res14.statusCode, 200);

  assert.deepEqual(requestedUrls, [
    'https://world.openfoodfacts.org/api/v2/product/12345670.json',
    'https://world.openfoodfacts.org/api/v2/product/12345678901231.json',
  ]);
});
