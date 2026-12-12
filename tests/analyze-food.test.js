'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

const handlerModule = require('../api/analyze-food');
const { createAnalyzeFoodHandler } = handlerModule;

function createMockReq({ method = 'POST', body, rawChunks, headers = {} } = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.headers = headers;
  if (body !== undefined) {
    req.body = body;
  } else if (rawChunks !== undefined) {
    queueMicrotask(() => {
      for (const chunk of rawChunks) {
        req.emit('data', chunk);
      }
      req.emit('end');
    });
  } else {
    req.body = {};
  }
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

const VALID_BASE64 = Buffer.from('fake-jpeg-image-bytes').toString('base64');
const VALID_DATA_URL = `data:image/png;base64,${Buffer.from('fake-png-bytes').toString('base64')}`;

const SAMPLE_AI_JSON = JSON.stringify({
  mealName: 'Pollo con arroz',
  items: [
    {
      name: 'Pechuga de pollo a la plancha',
      estimatedGrams: 150,
      calories: 248,
      protein: 46.5,
      carbs: 0,
      fat: 5.4,
      fiber: 0,
    },
    {
      name: 'Arroz blanco cocido',
      estimatedGrams: 180,
      calories: 234,
      protein: 4.9,
      carbs: 50.8,
      fat: 0.5,
      fiber: 0.7,
    },
  ],
  confidence: 'alta',
  briefNote: 'Comida alta en proteínas y carbohidratos complejos.',
});

test('exports both default handler function and createAnalyzeFoodHandler factory', () => {
  assert.equal(typeof handlerModule, 'function');
  assert.equal(typeof createAnalyzeFoodHandler, 'function');
});

test('OPTIONS returns 204 with CORS headers', async () => {
  const handler = createAnalyzeFoodHandler({ env: {} });
  const req = createMockReq({ method: 'OPTIONS' });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 204);
  assert.equal(res.getHeader('access-control-allow-origin'), '*');
  assert.equal(
    res.getHeader('access-control-allow-headers'),
    'Content-Type, Authorization, apikey',
  );
  assert.equal(res.getHeader('access-control-allow-methods'), 'POST, OPTIONS');
  assert.equal(res.body, '');
});

test('rejects non-POST methods with 405', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const req = createMockReq({ method });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 405);
    assert.deepEqual(res.json(), { error: 'Método no permitido' });
  }
});

test('rejects malformed JSON stream with 400', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  const req = createMockReq({ method: 'POST', rawChunks: ['{not-valid-json'] });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 400);
  assert.ok(res.json().error);
});

test('rejects missing or invalid image payloads with 400', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  const invalidPayloads = [
    {},
    { image: '' },
    { image: '   ' },
    { image: 12345 },
    { image: 'not-valid-base64!!!' },
    { image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' },
    { image: 'data:text/plain;base64,SGVsbG8=' },
    { image: 'data:image/png;base64,' },
  ];

  for (const body of invalidPayloads) {
    const req = createMockReq({ method: 'POST', body });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.json(), { error: 'Imagen inválida o faltante' });
  }
});

test('rejects raw request body exceeding 6 MB with 413', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  const oversizedChunk = Buffer.alloc(6 * 1024 * 1024 + 10, 'a');
  const req = createMockReq({ method: 'POST', rawChunks: [oversizedChunk] });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 413);
  assert.deepEqual(res.json(), { error: 'Imagen demasiado pesada' });
});

test('rejects decoded base64 image exceeding 4.5 MB with 413', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  const oversizedBytes = Buffer.alloc(Math.ceil(4.5 * 1024 * 1024) + 3, 1);
  const req = createMockReq({
    method: 'POST',
    body: { image: oversizedBytes.toString('base64') },
  });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 413);
  assert.deepEqual(res.json(), { error: 'Imagen demasiado pesada' });
});

test('returns 503 when neither GEMINI_API_KEY nor OPENROUTER_API_KEY is configured', async () => {
  const handler = createAnalyzeFoodHandler({ env: {} });
  const req = createMockReq({ method: 'POST', body: { image: VALID_BASE64 } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 503);
  assert.deepEqual(res.json(), {
    error: 'Servicio de análisis nutricional no configurado (falta API key)',
  });
});

test('calls Gemini Vision API as primary provider and returns normalized 200 response', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [{ text: SAMPLE_AI_JSON }],
              },
            },
          ],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({
    fetchImpl,
    env: { GEMINI_API_KEY: 'gem-secret', GEMINI_MODEL: 'gemini-2.5-flash' },
  });

  const rawBody = JSON.stringify({
    image: VALID_DATA_URL,
    userNote: 'Sin aceite agregado',
  });
  const req = createMockReq({ method: 'POST', rawChunks: [rawBody] });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const json = res.json();
  assert.equal(json.provider, 'gemini');
  assert.equal(json.mealName, 'Pollo con arroz');
  assert.equal(json.items.length, 2);
  assert.equal(json.totals.calories, 482);
  assert.equal(json.confidence, 'alta');

  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=gem-secret',
  );
  const sentBody = JSON.parse(calls[0].options.body);
  assert.equal(sentBody.generationConfig.responseMimeType, 'application/json');
  assert.equal(sentBody.generationConfig.temperature, 0.2);
  const parts = sentBody.contents[0].parts;
  const inlinePart = parts.find((p) => p.inline_data);
  const textPart = parts.find((p) => typeof p.text === 'string');
  assert.equal(inlinePart.inline_data.mime_type, 'image/png');
  assert.equal(inlinePart.inline_data.data, Buffer.from('fake-png-bytes').toString('base64'));
  assert.match(textPart.text, /Sin aceite agregado/);
});

test('falls back to OpenRouter when Gemini returns 429 and returns 200', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('generativelanguage.googleapis.com')) {
      return {
        ok: false,
        status: 429,
        async text() {
          return 'Too Many Requests';
        },
      };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [
            {
              message: {
                content: SAMPLE_AI_JSON,
              },
            },
          ],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({
    fetchImpl,
    env: {
      GEMINI_API_KEY: 'gem-secret',
      OPENROUTER_API_KEY: 'or-secret',
    },
  });

  const req = createMockReq({
    method: 'POST',
    body: { image: VALID_BASE64 },
  });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const json = res.json();
  assert.equal(json.provider, 'openrouter');
  assert.equal(json.items.length, 2);

  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer or-secret');
  const orBody = JSON.parse(calls[1].options.body);
  assert.equal(orBody.model, 'nvidia/nemotron-3.5-super-vl:free');
  const imageContent = orBody.messages[0].content.find((c) => c.type === 'image_url');
  assert.equal(imageContent.image_url.url, `data:image/jpeg;base64,${VALID_BASE64}`);
});

test('returns 422 NO_FOOD_DETECTED without falling back when Gemini detects no food', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ noFood: true, items: [] }) }],
              },
            },
          ],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({
    fetchImpl,
    env: {
      GEMINI_API_KEY: 'gem-secret',
      OPENROUTER_API_KEY: 'or-secret',
    },
  });

  const req = createMockReq({ method: 'POST', body: { image: VALID_BASE64 } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 422);
  assert.deepEqual(res.json(), {
    error: 'No se detectó ningún alimento en el análisis.',
    errorCode: 'NO_FOOD_DETECTED',
  });
  assert.equal(calls.length, 1);
});

test('returns 502 INVALID_AI_RESPONSE when both Gemini and OpenRouter yield invalid output', async () => {
  const fetchImpl = async (url) => {
    if (url.includes('generativelanguage.googleapis.com')) {
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            candidates: [{ content: { parts: [{ text: 'not valid json' }] } }],
          };
        },
      };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [{ message: { content: '{"foo": "bar"}' } }],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({
    fetchImpl,
    env: {
      GEMINI_API_KEY: 'gem-secret',
      OPENROUTER_API_KEY: 'or-secret',
    },
  });

  const req = createMockReq({ method: 'POST', body: { image: VALID_BASE64 } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 502);
  assert.deepEqual(res.json(), {
    error: 'La respuesta del análisis no tiene un formato válido.',
    errorCode: 'INVALID_AI_RESPONSE',
  });
});

test('rejects pre-parsed oversized req.body object exceeding 6 MB with 413', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  const oversizedObject = {
    image: VALID_BASE64,
    userNote: 'x'.repeat(6 * 1024 * 1024 + 100),
  };
  const req = createMockReq({ method: 'POST', body: oversizedObject });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 413);
  assert.deepEqual(res.json(), { error: 'Imagen demasiado pesada' });
});

test('parseImagePayload rejects oversized base64 string before allocating decoded Buffer', () => {
  assert.equal(typeof handlerModule.parseImagePayload, 'function');
  const maxImageBytes = Math.floor(4.5 * 1024 * 1024);
  const overLimitLen = Math.ceil((maxImageBytes * 4) / 3) + 8;
  const alignedOverLimitLen = overLimitLen + ((4 - (overLimitLen % 4)) % 4);
  const hugeBase64 = 'A'.repeat(alignedOverLimitLen);

  const originalBufferFrom = Buffer.from;
  let bufferFromCalled = false;
  Buffer.from = function (...args) {
    bufferFromCalled = true;
    return originalBufferFrom.apply(this, args);
  };
  try {
    const result = handlerModule.parseImagePayload(hugeBase64);
    assert.deepEqual(result, { tooLarge: true });
    assert.equal(bufferFromCalled, false);
  } finally {
    Buffer.from = originalBufferFrom;
  }
});

test('aborts stalled Gemini and OpenRouter fetch calls via AbortController timeout', async () => {
  const abortedUrls = [];
  const fetchImpl = (url, options) =>
    new Promise((resolve, reject) => {
      assert.ok(options && options.signal, 'Expected AbortSignal passed to fetchImpl');
      options.signal.addEventListener('abort', () => {
        abortedUrls.push(url);
        const err = new Error('The operation was aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });

  const handler = createAnalyzeFoodHandler({
    fetchImpl,
    timeoutMs: 25,
    env: {
      GEMINI_API_KEY: 'gem-secret',
      OPENROUTER_API_KEY: 'or-secret',
    },
  });

  const req = createMockReq({ method: 'POST', body: { image: VALID_BASE64 } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 502);
  assert.equal(abortedUrls.length, 2);
  assert.ok(abortedUrls[0].includes('generativelanguage.googleapis.com'));
  assert.ok(abortedUrls[1].includes('openrouter.ai'));
});
