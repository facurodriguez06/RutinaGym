'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');

const handlerModule = require('../api/analyze-food');
const { createAnalyzeFoodHandler } = handlerModule;
const { createRequestHandler, isBlockedStaticPath } = require('../server');
const path = require('node:path');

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

test('rejects invalid mode values with 400', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'g-key' } });
  for (const mode of ['video', 'barcode', '', 123, null]) {
    const req = createMockReq({
      method: 'POST',
      body: { mode, image: VALID_BASE64, text: 'pollo' },
    });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.ok(res.json().error);
  }
});

test('mode "plate" (default) sends upgraded Argentine/fitness prompt and preserves suggestedAddons + 4P+4C+9G math', async () => {
  const sentPrompts = [];
  const fetchImpl = async (_url, options) => {
    const sent = JSON.parse(options.body);
    sentPrompts.push(sent.contents[0].parts[0].text);
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: 'Milanesa con arroz',
                      items: [
                        {
                          name: 'Milanesa de carne al horno',
                          estimatedGrams: 180,
                          calories: 999,
                          protein: 30,
                          carbs: 20,
                          fat: 10,
                          fiber: 1,
                        },
                      ],
                      suggestedAddons: [
                        {
                          id: 'addon-oil',
                          name: 'Aceite de oliva',
                          estimatedGrams: 10,
                          calories: 88,
                          protein: 0,
                          carbs: 0,
                          fat: 10,
                          fiber: 0,
                        },
                      ],
                      confidence: 'alta',
                      briefNote: 'Calibrado en peso cocido.',
                    }),
                  },
                ],
              },
            },
          ],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({ fetchImpl, env: { GEMINI_API_KEY: 'gem-secret' } });
  const req = createMockReq({ method: 'POST', body: { image: VALID_BASE64 } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const prompt = sentPrompts[0].toLowerCase();
  for (const keyword of ['plato', 'cubiertos', 'vaso', 'mano', 'cocid', 'milanesa', 'empanadas', 'pollo', 'huevos', 'palta', 'batido', 'suggestedaddons']) {
    assert.ok(prompt.includes(keyword), `Expected plate prompt to include "${keyword}"`);
  }

  const json = res.json();
  assert.equal(json.items[0].calories, 290);
  assert.equal(json.totals.calories, 290);
  assert.equal(json.suggestedAddons.length, 1);
  assert.equal(json.suggestedAddons[0].name, 'Aceite de oliva');
  assert.equal(json.suggestedAddons[0].enabled, false);
});

test('mode "label" requires image, sends label OCR prompt, and returns labelInfo + validated items', async () => {
  const handlerNoImg = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'gem-secret' } });
  const missingReq = createMockReq({ method: 'POST', body: { mode: 'label' } });
  const missingRes = createMockRes();
  await handlerNoImg(missingReq, missingRes);
  assert.equal(missingRes.statusCode, 400);
  assert.deepEqual(missingRes.json(), { error: 'Imagen inválida o faltante' });

  const sentBodies = [];
  const fetchImpl = async (_url, options) => {
    sentBodies.push(JSON.parse(options.body));
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: 'Whey Protein Isolate',
                      items: [
                        {
                          name: 'Whey Protein (1 scoop)',
                          estimatedGrams: 30,
                          calories: 120,
                          protein: 25,
                          carbs: 2,
                          fat: 1,
                          fiber: 0,
                        },
                      ],
                      labelInfo: {
                        servingGrams: 30,
                        servingLabel: '30 g (1 scoop)',
                        per100g: {
                          calories: 400,
                          protein: 83.3,
                          carbs: 6.7,
                          fat: 3.3,
                          fiber: 0,
                        },
                      },
                      confidence: 'alta',
                      briefNote: 'Valores leídos de tabla nutricional.',
                    }),
                  },
                ],
              },
            },
          ],
        };
      },
    };
  };

  const handler = createAnalyzeFoodHandler({ fetchImpl, env: { GEMINI_API_KEY: 'gem-secret' } });
  const req = createMockReq({ method: 'POST', body: { mode: 'label', image: VALID_DATA_URL } });
  const res = createMockRes();

  await handler(req, res);

  assert.equal(res.statusCode, 200);
  const parts = sentBodies[0].contents[0].parts;
  assert.ok(parts.some((p) => p.inline_data));
  const prompt = parts.find((p) => typeof p.text === 'string').text.toLowerCase();
  assert.ok(prompt.includes('etiqueta') || prompt.includes('tabla nutricional'));
  assert.ok(prompt.includes('100g') || prompt.includes('100 g'));
  assert.ok(prompt.includes('labelinfo'));

  const json = res.json();
  assert.equal(json.provider, 'gemini');
  assert.equal(json.labelInfo.servingGrams, 30);
  assert.equal(json.labelInfo.servingLabel, '30 g (1 scoop)');
  assert.equal(json.labelInfo.per100g.protein, 83.3);
  assert.equal(json.items[0].calories, 120);
});

test('mode "text" validates text/userNote and calls Gemini and OpenRouter text-only without image', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'gem-secret' } });
  for (const badBody of [{ mode: 'text' }, { mode: 'text', text: '   ', userNote: '' }]) {
    const req = createMockReq({ method: 'POST', body: badBody });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.ok(res.json().error);
  }

  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    if (url.includes('generativelanguage.googleapis.com')) {
      return { ok: false, status: 500 };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [{ message: { content: SAMPLE_AI_JSON } }],
        };
      },
    };
  };

  const fallbackHandler = createAnalyzeFoodHandler({
    fetchImpl,
    env: { GEMINI_API_KEY: 'gem-secret', OPENROUTER_API_KEY: 'or-secret' },
  });
  const req = createMockReq({
    method: 'POST',
    body: { mode: 'text', text: '200g de pechuga con 180g de arroz cocido' },
  });
  const res = createMockRes();

  await fallbackHandler(req, res);

  assert.equal(res.statusCode, 200);
  const json = res.json();
  assert.equal(json.provider, 'openrouter');
  assert.equal(json.items.length, 2);
  assert.equal(calls.length, 2);

  // Gemini text-only check
  const geminiParts = calls[0].body.contents[0].parts;
  assert.equal(geminiParts.some((p) => p.inline_data), false);
  assert.match(geminiParts[0].text, /200g de pechuga con 180g de arroz cocido/);

  // OpenRouter text-only check
  const orContent = calls[1].body.messages[0].content;
  assert.equal(JSON.stringify(orContent).includes('image_url'), false);
  assert.match(typeof orContent === 'string' ? orContent : JSON.stringify(orContent), /200g de pechuga con 180g de arroz cocido/);
});

test('mode "refine" validates previousAnalysis & correction and sends text-only refinement prompt', async () => {
  const handler = createAnalyzeFoodHandler({ env: { GEMINI_API_KEY: 'gem-secret' } });
  const prev = {
    mealName: 'Pollo con arroz',
    items: [
      { name: 'Pollo', estimatedGrams: 150, calories: 248, protein: 46.5, carbs: 0, fat: 5.4, fiber: 0 },
      { name: 'Arroz blanco cocido', estimatedGrams: 180, calories: 234, protein: 4.9, carbs: 50.8, fat: 0.5, fiber: 0.7 },
    ],
  };

  const badRefinePayloads = [
    { mode: 'refine', correction: 'sin arroz' },
    { mode: 'refine', previousAnalysis: { items: [] }, correction: 'sin arroz' },
    { mode: 'refine', previousAnalysis: prev },
    { mode: 'refine', previousAnalysis: prev, correction: '   ', userNote: '' },
  ];

  for (const body of badRefinePayloads) {
    const req = createMockReq({ method: 'POST', body });
    const res = createMockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 400);
    assert.ok(res.json().error);
  }

  const sentBodies = [];
  const fetchImpl = async (_url, options) => {
    sentBodies.push(JSON.parse(options.body));
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: 'Pollo con 2 huevos',
                      items: [
                        prev.items[0],
                        { name: 'Huevos revueltos', estimatedGrams: 100, calories: 143, protein: 12.6, carbs: 0.7, fat: 9.5, fiber: 0 },
                      ],
                      confidence: 'alta',
                      briefNote: 'Corregido según indicación.',
                    }),
                  },
                ],
              },
            },
          ],
        };
      },
    };
  };

  const okHandler = createAnalyzeFoodHandler({ fetchImpl, env: { GEMINI_API_KEY: 'gem-secret' } });
  const req = createMockReq({
    method: 'POST',
    body: {
      mode: 'refine',
      previousAnalysis: prev,
      correction: 'cambiá el arroz por 2 huevos revueltos',
    },
  });
  const res = createMockRes();

  await okHandler(req, res);

  assert.equal(res.statusCode, 200);
  const parts = sentBodies[0].contents[0].parts;
  assert.equal(parts.some((p) => p.inline_data), false);
  const prompt = parts[0].text;
  assert.match(prompt, /Arroz blanco cocido/);
  assert.match(prompt, /cambiá el arroz por 2 huevos revueltos/);
  assert.match(prompt.toLowerCase(), /preserv|mantener|no afectados/);
  const json = res.json();
  assert.equal(json.provider, 'gemini');
  assert.equal(json.items.length, 2);
  assert.equal(json.items[0].name, 'Pollo');
});

test('server.js routes GET /api/barcode-food and OPTIONS /api/barcode-food to api/barcode-food handler', async () => {
  const requestHandler = createRequestHandler();

  // OPTIONS /api/barcode-food
  const optReq = createMockReq({ method: 'OPTIONS', headers: { host: 'localhost:3000' } });
  optReq.url = '/api/barcode-food';
  const optRes = createMockRes();
  await requestHandler(optReq, optRes);
  assert.equal(optRes.statusCode, 204);
  assert.equal(optRes.getHeader('access-control-allow-methods'), 'GET, OPTIONS');

  // GET /api/barcode-food?code=abc -> 400 INVALID_BARCODE
  const badReq = createMockReq({ method: 'GET', headers: { host: 'localhost:3000' } });
  badReq.url = '/api/barcode-food?code=abc';
  const badRes = createMockRes();
  await requestHandler(badReq, badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(badRes.json().errorCode, 'INVALID_BARCODE');

  // GET /api/barcode-food?code=7790040123456 with mocked fetch -> 200
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(url, /7790040123456\.json$/);
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          status: 1,
          product: {
            product_name: 'Galletitas de Agua',
            brands: 'Criollitas',
            serving_quantity: 30,
            serving_size: '30 g',
            nutriments: {
              'energy-kcal_serving': 130,
              proteins_serving: 3,
              carbohydrates_serving: 21,
              fat_serving: 3.8,
              fiber_serving: 1,
            },
          },
        };
      },
    };
  };

  try {
    const okReq = createMockReq({ method: 'GET', headers: { host: 'localhost:3000' } });
    okReq.url = '/api/barcode-food?code=7790040123456';
    const okRes = createMockRes();
    await requestHandler(okReq, okRes);
    assert.equal(okRes.statusCode, 200);
    const data = okRes.json();
    assert.equal(data.barcode, '7790040123456');
    assert.equal(data.items[0].estimatedGrams, 30);
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(
    isBlockedStaticPath('/api/barcode-food.js', path.resolve(__dirname, '..', 'api', 'barcode-food.js')),
    true,
  );
});
