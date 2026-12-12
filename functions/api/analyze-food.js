import nutritionCore from "../../nutrition-core.js";

const { normalizeNutritionAnalysis } = nutritionCore;

const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = Math.floor(4.5 * 1024 * 1024);
const FETCH_TIMEOUT_MS = 25000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_OPENROUTER_MODEL = "nvidia/nemotron-3.5-super-vl:free";
const DATA_URL_PREFIX_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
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

  const padding = base64Data.endsWith("==") ? 2 : base64Data.endsWith("=") ? 1 : 0;
  const decodedBytes = Math.floor((base64Data.length * 3) / 4) - padding;
  if (decodedBytes <= 0) return null;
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

async function callGemini({ fetchImpl, apiKey, model, mimeType, base64Data, prompt, timeoutMs }) {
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

async function callOpenRouter({ fetchImpl, apiKey, model, mimeType, base64Data, prompt, timeoutMs }) {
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
 * Create a Cloudflare Pages Function request handler for POST /api/analyze-food.
 */
export function createPagesAnalyzeFoodHandler({ fetchImpl, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  return async function handlePost(request, env = {}) {
    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: "Imagen demasiado pesada" });
    }

    let rawText;
    try {
      rawText = await request.text();
    } catch (_) {
      return jsonResponse(400, { error: "JSON inválido" });
    }

    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: "Imagen demasiado pesada" });
    }

    let body = {};
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch (_) {
        return jsonResponse(400, { error: "JSON inválido" });
      }
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonResponse(400, { error: "Imagen inválida o faltante" });
    }

    const parsedImage = parseImagePayload(body.image);
    if (!parsedImage) {
      return jsonResponse(400, { error: "Imagen inválida o faltante" });
    }
    if (parsedImage.tooLarge) {
      return jsonResponse(413, { error: "Imagen demasiado pesada" });
    }

    const geminiApiKey = String(env.GEMINI_API_KEY || "").trim();
    const openrouterApiKey = String(env.OPENROUTER_API_KEY || "").trim();

    if (!geminiApiKey && !openrouterApiKey) {
      return jsonResponse(503, {
        error: "Servicio de análisis nutricional no configurado (falta API key)",
      });
    }

    const resolvedFetch = fetchImpl || globalThis.fetch;
    if (typeof resolvedFetch !== "function") {
      return jsonResponse(500, { error: "Fetch API no disponible" });
    }

    const prompt = buildNutritionPrompt(body.userNote);
    const geminiModel = String(env.GEMINI_MODEL || "").trim() || DEFAULT_GEMINI_MODEL;
    const openrouterModel = String(env.OPENROUTER_MODEL || "").trim() || DEFAULT_OPENROUTER_MODEL;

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
            return jsonResponse(200, { ...result.normalized.data, provider: "gemini" });
          }
          if (result.normalized.errorCode === "NO_FOOD_DETECTED") {
            const failure = mapNormalizedFailure(result.normalized);
            return jsonResponse(failure.status, failure.body);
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
            return jsonResponse(200, { ...result.normalized.data, provider: "openrouter" });
          }
          const failure = mapNormalizedFailure(result.normalized);
          return jsonResponse(failure.status, failure.body);
        }
      } catch (_) {
        // Return lastFailure below.
      }
    }

    return jsonResponse(lastFailure.status, lastFailure.body);
  };
}

const defaultPostHandler = createPagesAnalyzeFoodHandler();

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context) {
  return defaultPostHandler(context.request, context.env || {});
}

export async function onRequest() {
  return jsonResponse(405, { error: "Método no permitido" });
}
