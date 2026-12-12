const { normalizeNutritionAnalysis } = require("../nutrition-core");

const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = Math.floor(4.5 * 1024 * 1024);
const FETCH_TIMEOUT_MS = 25000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_OPENROUTER_MODEL = "nvidia/nemotron-3.5-super-vl:free";
const DATA_URL_PREFIX_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  setCorsHeaders(res);
  res.end(JSON.stringify(body));
}

function parseJsonString(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch (_) {
    throw createHttpError(400, "JSON inválido");
  }
}

function readJsonBody(req) {
  if (req.body !== undefined) {
    if (req.body === null) return Promise.resolve({});
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
        return Promise.reject(createHttpError(413, "Imagen demasiado pesada"));
      }
      return Promise.resolve(parseJsonString(req.body));
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.length > MAX_BODY_BYTES) {
        return Promise.reject(createHttpError(413, "Imagen demasiado pesada"));
      }
      return Promise.resolve(parseJsonString(req.body.toString("utf8")));
    }
    if (typeof req.body === "object") {
      if (Buffer.byteLength(JSON.stringify(req.body), "utf8") > MAX_BODY_BYTES) {
        return Promise.reject(createHttpError(413, "Imagen demasiado pesada"));
      }
      return Promise.resolve(req.body);
    }
    return Promise.reject(createHttpError(400, "JSON inválido"));
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        settled = true;
        if (typeof req.destroy === "function") req.destroy();
        reject(createHttpError(413, "Imagen demasiado pesada"));
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        resolve(parseJsonString(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });

    req.on("error", (error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}

function parseImagePayload(image) {
  if (typeof image !== "string") return null;
  const trimmed = image.trim();
  if (!trimmed) return null;

  let mimeType = "image/jpeg";
  let base64Data = "";

  if (/^data:/i.test(trimmed)) {
    const match = trimmed.match(DATA_URL_PREFIX_RE);
    if (!match) return null;
    const subtype = match[1].toLowerCase();
    mimeType = subtype === "jpg" ? "image/jpeg" : `image/${subtype}`;
    base64Data = trimmed.slice(match[0].length).replace(/\s+/g, "");
  } else {
    base64Data = trimmed.replace(/\s+/g, "");
  }

  if (!base64Data || base64Data.length % 4 !== 0 || !BASE64_RE.test(base64Data)) {
    return null;
  }

  const maxBase64Length = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4;
  if (base64Data.length > maxBase64Length) {
    return { tooLarge: true };
  }

  const decodedBytes = Buffer.from(base64Data, "base64").length;
  if (decodedBytes === 0) return null;
  if (decodedBytes > MAX_IMAGE_BYTES) return { tooLarge: true };

  return { mimeType, base64Data };
}

function buildNutritionPrompt(userNote) {
  const basePrompt = [
    "Sos un nutricionista experto. Analizá la imagen de comida y estimá sus alimentos, porciones en gramos y valores nutricionales.",
    "Respondé únicamente con un objeto JSON válido con esta estructura exacta:",
    '{"mealName":"Nombre descriptivo en español","items":[{"name":"Alimento","estimatedGrams":150,"calories":250,"protein":20,"carbs":15,"fat":8,"fiber":3}],"confidence":"alta|media|baja","briefNote":"Nota breve en español"}',
    'Si la imagen no contiene alimentos ni bebidas calóricas visibles, respondé exactamente: {"noFood":true,"items":[]}',
  ].join("\n");

  const cleanNote = typeof userNote === "string" ? userNote.trim().slice(0, 500) : "";
  return cleanNote ? `${basePrompt}\nNota adicional del usuario: ${cleanNote}` : basePrompt;
}

async function callGemini({ fetchImpl, apiKey, model, mimeType, base64Data, prompt, timeoutMs = FETCH_TIMEOUT_MS }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      }),
    });

    if (!response || !response.ok) {
      return { ok: false, reason: "HTTP_ERROR" };
    }

    const payload = await response.json();
    const parts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((part) => (typeof part?.text === "string" ? part.text : "")).join("\n").trim()
      : "";

    return { ok: true, normalized: normalizeNutritionAnalysis(text) };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouter({ fetchImpl, apiKey, model, mimeType, base64Data, prompt, timeoutMs = FETCH_TIMEOUT_MS }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64Data}` },
              },
            ],
          },
        ],
      }),
    });

    if (!response || !response.ok) {
      return { ok: false, reason: "HTTP_ERROR" };
    }

    const payload = await response.json();
    const rawContent = payload?.choices?.[0]?.message?.content;
    const text = typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((block) => (typeof block?.text === "string" ? block.text : "")).join("\n")
        : "";

    return { ok: true, normalized: normalizeNutritionAnalysis(text) };
  } finally {
    clearTimeout(timer);
  }
}

function mapNormalizedFailure(normalized) {
  if (normalized.errorCode === "NO_FOOD_DETECTED") {
    return {
      status: 422,
      body: { error: normalized.message, errorCode: "NO_FOOD_DETECTED" },
    };
  }
  return {
    status: 502,
    body: { error: normalized.message, errorCode: "INVALID_AI_RESPONSE" },
  };
}

/**
 * Create an HTTP handler for POST /api/analyze-food with injectable dependencies.
 */
function createAnalyzeFoodHandler({ fetchImpl, env, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  return async function analyzeFoodHandler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      setCorsHeaders(res);
      res.end();
      return;
    }

    if (method !== "POST") {
      return sendJson(res, 405, { error: "Método no permitido" });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || "JSON inválido" });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return sendJson(res, 400, { error: "Imagen inválida o faltante" });
    }

    const parsedImage = parseImagePayload(body.image);
    if (!parsedImage) {
      return sendJson(res, 400, { error: "Imagen inválida o faltante" });
    }
    if (parsedImage.tooLarge) {
      return sendJson(res, 413, { error: "Imagen demasiado pesada" });
    }

    const resolvedEnv = env || process.env;
    const geminiApiKey = String(resolvedEnv.GEMINI_API_KEY || "").trim();
    const openrouterApiKey = String(resolvedEnv.OPENROUTER_API_KEY || "").trim();

    if (!geminiApiKey && !openrouterApiKey) {
      return sendJson(res, 503, {
        error: "Servicio de análisis nutricional no configurado (falta API key)",
      });
    }

    const resolvedFetch = fetchImpl || globalThis.fetch;
    if (typeof resolvedFetch !== "function") {
      return sendJson(res, 500, { error: "Fetch API no disponible" });
    }

    const prompt = buildNutritionPrompt(body.userNote);
    const geminiModel = String(resolvedEnv.GEMINI_MODEL || "").trim() || DEFAULT_GEMINI_MODEL;
    const openrouterModel = String(resolvedEnv.OPENROUTER_MODEL || "").trim() || DEFAULT_OPENROUTER_MODEL;

    let lastFailure = {
      status: 502,
      body: {
        error: "La respuesta del análisis no tiene un formato válido.",
        errorCode: "INVALID_AI_RESPONSE",
      },
    };

    if (geminiApiKey) {
      try {
        const result = await callGemini({
          fetchImpl: resolvedFetch,
          apiKey: geminiApiKey,
          model: geminiModel,
          mimeType: parsedImage.mimeType,
          base64Data: parsedImage.base64Data,
          prompt,
          timeoutMs,
        });

        if (result.ok) {
          if (result.normalized.ok) {
            return sendJson(res, 200, { ...result.normalized.data, provider: "gemini" });
          }
          if (result.normalized.errorCode === "NO_FOOD_DETECTED") {
            const failure = mapNormalizedFailure(result.normalized);
            return sendJson(res, failure.status, failure.body);
          }
          lastFailure = mapNormalizedFailure(result.normalized);
        }
      } catch (_) {
        // Fall through to OpenRouter if configured.
      }
    }

    if (openrouterApiKey) {
      try {
        const result = await callOpenRouter({
          fetchImpl: resolvedFetch,
          apiKey: openrouterApiKey,
          model: openrouterModel,
          mimeType: parsedImage.mimeType,
          base64Data: parsedImage.base64Data,
          prompt,
          timeoutMs,
        });

        if (result.ok) {
          if (result.normalized.ok) {
            return sendJson(res, 200, { ...result.normalized.data, provider: "openrouter" });
          }
          const failure = mapNormalizedFailure(result.normalized);
          return sendJson(res, failure.status, failure.body);
        }
      } catch (_) {
        // Return 502 below.
      }
    }

    return sendJson(res, lastFailure.status, lastFailure.body);
  };
}

const handler = createAnalyzeFoodHandler();
handler.createAnalyzeFoodHandler = createAnalyzeFoodHandler;
handler.parseImagePayload = parseImagePayload;

module.exports = handler;
