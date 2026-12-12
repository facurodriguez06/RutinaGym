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
