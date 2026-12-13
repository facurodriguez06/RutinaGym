const test = require("node:test");
const assert = require("node:assert/strict");

async function loadModule() {
  return import("../functions/api/analyze-food.js");
}

function makeRequest(method, bodyObj, headers = {}) {
  const raw = bodyObj === undefined ? undefined : typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj);
  return new Request("https://vigorgym.pages.dev/api/analyze-food", {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: raw,
  });
}

test("onRequestOptions returns 204 with CORS headers", async () => {
  const mod = await loadModule();
  const res = await mod.onRequestOptions();
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "*");
  assert.match(res.headers.get("Access-Control-Allow-Methods") || "", /POST/);
});

test("onRequest rejects non-POST methods with 405", async () => {
  const mod = await loadModule();
  const res = await mod.onRequest({ request: new Request("https://vigorgym.pages.dev/api/analyze-food", { method: "GET" }) });
  assert.equal(res.status, 405);
  const body = await res.json();
  assert.equal(body.error, "Método no permitido");
});

test("returns 400 on invalid JSON or missing/invalid image", async () => {
  const mod = await loadModule();
  const handler = mod.createPagesAnalyzeFoodHandler();

  const badJsonRes = await handler(makeRequest("POST", "{not-json"), { GEMINI_API_KEY: "g-key" });
  assert.equal(badJsonRes.status, 400);

  const missingImgRes = await handler(makeRequest("POST", { userNote: "sin foto" }), { GEMINI_API_KEY: "g-key" });
  assert.equal(missingImgRes.status, 400);
});

test("returns 413 when body exceeds 6 MB or decoded image exceeds 4.5 MB", async () => {
  const mod = await loadModule();
  const handler = mod.createPagesAnalyzeFoodHandler();

  const bigBodyRes = await handler(
    new Request("https://vigorgym.pages.dev/api/analyze-food", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": String(7 * 1024 * 1024) },
      body: JSON.stringify({ image: "AAAA" }),
    }),
    { GEMINI_API_KEY: "g-key" },
  );
  assert.equal(bigBodyRes.status, 413);

  const hugeBase64 = "A".repeat(6_300_000);
  const bigImgRes = await handler(makeRequest("POST", { image: hugeBase64 }), { GEMINI_API_KEY: "g-key" });
  assert.equal(bigImgRes.status, 413);
});

test("returns 503 when neither GEMINI_API_KEY nor OPENROUTER_API_KEY is configured", async () => {
  const mod = await loadModule();
  const handler = mod.createPagesAnalyzeFoodHandler();
  const res = await handler(makeRequest("POST", { image: "AAAA" }), {});
  assert.equal(res.status, 503);
});

test("calls Gemini Vision primary and returns normalized 200 payload", async () => {
  const mod = await loadModule();
  let calledUrl = "";
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (url) => {
      calledUrl = url;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: "Pollo con arroz",
                      items: [{ name: "Pechuga", estimatedGrams: 150, calories: 248, protein: 46, carbs: 0, fat: 5.4, fiber: 0 }],
                      confidence: "alta",
                      briefNote: "Buen aporte proteico.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const res = await handler(
    makeRequest("POST", { image: "data:image/jpeg;base64,/9j/4AAQ", userNote: "sin piel" }),
    { GEMINI_API_KEY: "gem-secret" },
  );
  assert.equal(res.status, 200);
  assert.match(calledUrl, /generativelanguage\.googleapis\.com/);
  const data = await res.json();
  assert.equal(data.provider, "gemini");
  assert.equal(data.mealName, "Pollo con arroz");
  assert.equal(data.totals.calories, 248);
});

test("falls back to OpenRouter when Gemini returns 429", async () => {
  const mod = await loadModule();
  const calls = [];
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (url) => {
      calls.push(url);
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response("rate limit", { status: 429 });
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  mealName: "Avena con banana",
                  items: [{ name: "Avena", estimatedGrams: 60, calories: 233, protein: 10, carbs: 40, fat: 4, fiber: 6 }],
                  confidence: "media",
                  briefNote: "Desayuno energético.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const res = await handler(
    makeRequest("POST", { image: "AAAA" }),
    { GEMINI_API_KEY: "gem-secret", OPENROUTER_API_KEY: "or-secret" },
  );
  assert.equal(res.status, 200);
  assert.equal(calls.length, 2);
  const data = await res.json();
  assert.equal(data.provider, "openrouter");
  assert.equal(data.mealName, "Avena con banana");
});

test("returns 422 NO_FOOD_DETECTED when image contains no food", async () => {
  const mod = await loadModule();
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify({ noFood: true, items: [] }) }] } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
  });

  const res = await handler(makeRequest("POST", { image: "AAAA" }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(res.status, 422);
  const data = await res.json();
  assert.equal(data.errorCode, "NO_FOOD_DETECTED");
});

test("rejects invalid mode with 400", async () => {
  const mod = await loadModule();
  const handler = mod.createPagesAnalyzeFoodHandler();
  for (const mode of ["video", "", 42, null]) {
    const res = await handler(makeRequest("POST", { mode, image: "AAAA" }), { GEMINI_API_KEY: "g-key" });
    assert.equal(res.status, 400);
  }
});

test('mode "plate" sends upgraded prompt and validates 4P+4C+9G + suggestedAddons', async () => {
  const mod = await loadModule();
  let capturedPrompt = "";
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (_url, options) => {
      const sent = JSON.parse(options.body);
      capturedPrompt = sent.contents[0].parts[0].text;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: "Empanadas con palta",
                      items: [{ name: "Empanada de carne", estimatedGrams: 120, calories: 800, protein: 14, carbs: 28, fat: 12, fiber: 2 }],
                      suggestedAddons: [{ id: "addon-1", name: "Salsa criolla", estimatedGrams: 20, calories: 25, protein: 0.5, carbs: 3, fat: 1.2, fiber: 0.5 }],
                      confidence: "alta",
                      briefNote: "Calibrado.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const res = await handler(makeRequest("POST", { image: "AAAA" }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(res.status, 200);
  const lower = capturedPrompt.toLowerCase();
  for (const kw of ["plato", "cubiertos", "vaso", "mano", "cocid", "milanesa", "empanadas", "suggestedaddons"]) {
    assert.ok(lower.includes(kw), `Missing keyword ${kw}`);
  }
  const data = await res.json();
  assert.equal(data.items[0].calories, 276);
  assert.equal(data.totals.calories, 276);
  assert.equal(data.suggestedAddons.length, 1);
  assert.equal(data.suggestedAddons[0].enabled, false);
});

test('mode "label" requires image, uses OCR label prompt, and returns labelInfo', async () => {
  const mod = await loadModule();
  let capturedParts = null;
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (_url, options) => {
      capturedParts = JSON.parse(options.body).contents[0].parts;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: "Barra proteica",
                      items: [{ name: "Barra proteica", estimatedGrams: 45, calories: 170, protein: 15, carbs: 16, fat: 5, fiber: 3 }],
                      labelInfo: {
                        servingGrams: 45,
                        servingLabel: "1 barra (45 g)",
                        per100g: { calories: 378, protein: 33.3, carbs: 35.6, fat: 11.1, fiber: 6.7 },
                      },
                      confidence: "alta",
                      briefNote: "Lectura OCR.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const missingRes = await handler(makeRequest("POST", { mode: "label" }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(missingRes.status, 400);

  const res = await handler(makeRequest("POST", { mode: "label", image: "AAAA" }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(res.status, 200);
  assert.ok(capturedParts.some((p) => p.inline_data));
  assert.match(capturedParts[0].text.toLowerCase(), /labelinfo/);
  const data = await res.json();
  assert.equal(data.labelInfo.servingGrams, 45);
  assert.equal(data.labelInfo.per100g.protein, 33.3);
});

test('mode "text" works without image and sends text-only payloads to Gemini/OpenRouter', async () => {
  const mod = await loadModule();
  const calls = [];
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      if (url.includes("generativelanguage.googleapis.com")) {
        return new Response("err", { status: 500 });
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  mealName: "Batido proteico",
                  items: [{ name: "Batido", estimatedGrams: 300, calories: 220, protein: 30, carbs: 18, fat: 3, fiber: 2 }],
                  confidence: "alta",
                  briefNote: "Texto analizado.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const emptyRes = await handler(makeRequest("POST", { mode: "text", text: "   " }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(emptyRes.status, 400);

  const res = await handler(
    makeRequest("POST", { mode: "text", text: "Batido de 1 scoop whey con banana" }),
    { GEMINI_API_KEY: "gem-secret", OPENROUTER_API_KEY: "or-secret" },
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.provider, "openrouter");
  assert.equal(calls[0].body.contents[0].parts.some((p) => p.inline_data), false);
  assert.equal(JSON.stringify(calls[1].body.messages[0].content).includes("image_url"), false);
});

test('mode "refine" validates previousAnalysis + correction and sends text-only payload', async () => {
  const mod = await loadModule();
  let capturedBody = null;
  const handler = mod.createPagesAnalyzeFoodHandler({
    fetchImpl: async (_url, options) => {
      capturedBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      mealName: "Carne con ensalada",
                      items: [{ name: "Bife de chorizo", estimatedGrams: 200, calories: 420, protein: 48, carbs: 0, fat: 25, fiber: 0 }],
                      confidence: "alta",
                      briefNote: "Refinado.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });

  const prev = { items: [{ name: "Bife de chorizo", estimatedGrams: 250, calories: 525, protein: 60, carbs: 0, fat: 31, fiber: 0 }] };
  const badRes = await handler(makeRequest("POST", { mode: "refine", previousAnalysis: prev }), { GEMINI_API_KEY: "gem-secret" });
  assert.equal(badRes.status, 400);

  const res = await handler(
    makeRequest("POST", { mode: "refine", previousAnalysis: prev, correction: "eran 200g de bife" }),
    { GEMINI_API_KEY: "gem-secret" },
  );
  assert.equal(res.status, 200);
  assert.equal(capturedBody.contents[0].parts.some((p) => p.inline_data), false);
  assert.match(capturedBody.contents[0].parts[0].text, /eran 200g de bife/);
});
