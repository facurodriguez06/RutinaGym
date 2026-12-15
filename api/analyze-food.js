const { normalizeNutritionAnalysis } = require("../nutrition-core");
const { setCorsHeaders, sendJson, verifyRequestAuth } = require("./_auth");

const CORS_METHODS = "POST, OPTIONS";

const MAX_BODY_BYTES = 6 * 1024 * 1024;
const MAX_IMAGE_BYTES = Math.floor(4.5 * 1024 * 1024);
const FETCH_TIMEOUT_MS = 25000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_OPENROUTER_MODEL = "nvidia/nemotron-3.5-super-vl:free";
const DATA_URL_PREFIX_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
const VALID_MODES = new Set(["plate", "label", "text", "refine"]);

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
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

function cleanTextField(value, maxLen) {
  return typeof value === "string" ? value.trim().slice(0, maxLen) : "";
}

function serializePreviousAnalysis(prev) {
  const compact = {
    mealName: typeof prev.mealName === "string" ? prev.mealName : "",
    items: prev.items.map((item) => ({
      name: item?.name || "",
      estimatedGrams: item?.estimatedGrams ?? 0,
      calories: item?.calories ?? 0,
      protein: item?.protein ?? 0,
      carbs: item?.carbs ?? 0,
      fat: item?.fat ?? 0,
      fiber: item?.fiber ?? 0,
    })),
  };
  if (Array.isArray(prev.suggestedAddons) && prev.suggestedAddons.length > 0) {
    compact.suggestedAddons = prev.suggestedAddons.map((addon) => ({
      id: addon?.id || "",
      name: addon?.name || "",
      estimatedGrams: addon?.estimatedGrams ?? 0,
      calories: addon?.calories ?? 0,
      protein: addon?.protein ?? 0,
      carbs: addon?.carbs ?? 0,
      fat: addon?.fat ?? 0,
      fiber: addon?.fiber ?? 0,
      enabled: Boolean(addon?.enabled),
    }));
  }
  return JSON.stringify(compact).slice(0, 6000);
}

function validateAnalyzeRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, error: "Imagen inválida o faltante" };
  }

  const rawMode = body.mode;
  const mode = rawMode === undefined ? "plate" : rawMode;
  if (typeof mode !== "string" || !VALID_MODES.has(mode)) {
    return {
      ok: false,
      status: 400,
      error: "Modo de análisis inválido. Usá plate, label, text o refine.",
    };
  }

  const userNote = cleanTextField(body.userNote, 500);
  const text = cleanTextField(body.text, 1500);
  const correction = cleanTextField(body.correction, 1000);

  if (mode === "plate" || mode === "label") {
    const parsedImage = parseImagePayload(body.image);
    if (!parsedImage) {
      return { ok: false, status: 400, error: "Imagen inválida o faltante" };
    }
    if (parsedImage.tooLarge) {
      return { ok: false, status: 413, error: "Imagen demasiado pesada" };
    }
    return { ok: true, mode, parsedImage, userNote };
  }

  if (mode === "text") {
    if (!text && !userNote) {
      return {
        ok: false,
        status: 400,
        error: "Describí la comida o agregá una nota para analizar",
      };
    }
    return { ok: true, mode, parsedImage: null, text, userNote };
  }

  const prev = body.previousAnalysis;
  const hasValidPrev = Boolean(
    prev &&
      typeof prev === "object" &&
      !Array.isArray(prev) &&
      Array.isArray(prev.items) &&
      prev.items.length > 0,
  );
  if (!hasValidPrev) {
    return {
      ok: false,
      status: 400,
      error: "Falta el análisis previo con alimentos para corregir",
    };
  }
  if (!correction && !userNote) {
    return {
      ok: false,
      status: 400,
      error: "Indicá qué corrección aplicar al análisis",
    };
  }
  return {
    ok: true,
    mode,
    parsedImage: null,
    previousAnalysis: prev,
    correction,
    userNote,
  };
}

function buildNutritionPrompt({ mode = "plate", text = "", userNote = "", previousAnalysis = null, correction = "" }) {
  if (mode === "label") {
    const lines = [
      "Sos un nutricionista experto en lectura OCR de tablas nutricionales e información nutricional de envases.",
      "Leé la etiqueta nutricional de la imagen y extraé con exactitud los valores por porción y por cada 100g (o 100ml si es bebida).",
      "Si el envase muestra valores solo por porción, calculá también per100g proporcionalmente; si muestra solo por 100g, usá la porción indicada o 100g.",
      "Verificá coherencia calórica con 4*proteína + 4*carbohidratos + 9*grasas.",
      "Respondé únicamente con un objeto JSON válido con esta estructura exacta:",
      '{"mealName":"Nombre del producto","items":[{"name":"Producto (1 porción)","estimatedGrams":30,"calories":120,"protein":24,"carbs":2,"fat":1.5,"fiber":0}],"labelInfo":{"servingGrams":30,"servingLabel":"30 g (1 porción)","per100g":{"calories":400,"protein":80,"carbs":6.7,"fat":5,"fiber":0}},"confidence":"alta|media|baja","briefNote":"Nota breve en español"}',
      'Si no se distingue una etiqueta nutricional ni datos nutricionales legibles, respondé exactamente: {"noFood":true,"items":[]}',
    ];
    if (userNote) lines.push(`Nota adicional del usuario: ${userNote}`);
    return lines.join("\n");
  }

  if (mode === "text") {
    const description = [text, userNote].filter(Boolean).join(" — ");
    const lines = [
      "Sos un nutricionista deportivo experto en cocina argentina y nutrición fitness.",
      "Analizá la descripción textual de la comida, estimá pesos realistas en gramos (usando pesos en estado cocido para arroz, pastas, legumbres y carnes cocidas si no se aclara lo contrario) y calculá sus macronutrientes.",
      "Reconocé platos y alimentos habituales (milanesa, empanadas, carne, pollo, huevos, palta, batido de proteína, avena, etc.).",
      "Verificá coherencia calórica con 4*proteína + 4*carbohidratos + 9*grasas e incluí suggestedAddons opcionales si corresponde (aceite de cocción, aderezos, queso).",
      "Respondé únicamente con un objeto JSON válido con esta estructura exacta:",
      '{"mealName":"Nombre descriptivo en español","items":[{"name":"Alimento","estimatedGrams":150,"calories":250,"protein":20,"carbs":15,"fat":8,"fiber":3}],"suggestedAddons":[{"id":"addon-1","name":"Aceite de oliva","estimatedGrams":10,"calories":88,"protein":0,"carbs":0,"fat":10,"fiber":0}],"confidence":"alta|media|baja","briefNote":"Nota breve en español"}',
      'Si el texto no describe ningún alimento ni bebida calórica, respondé exactamente: {"noFood":true,"items":[]}',
      `Descripción de la comida: ${description}`,
    ];
    return lines.join("\n");
  }

  if (mode === "refine") {
    const changeInstruction = [correction, userNote].filter(Boolean).join(" — ");
    const lines = [
      "Sos un nutricionista deportivo experto. Debés corregir un análisis nutricional previo según la indicación del usuario.",
      "Reglas obligatorias:",
      "- Preservar los items no afectados exactamente o sin alteraciones innecesarias.",
      "- Ajustar, reemplazar, agregar o quitar únicamente los alimentos o gramos indicados en la corrección.",
      "- Recalcular calorías y macros coherentemente con 4*proteína + 4*carbohidratos + 9*grasas.",
      "Respondé únicamente con un objeto JSON válido con esta estructura exacta:",
      '{"mealName":"Nombre descriptivo en español","items":[{"name":"Alimento","estimatedGrams":150,"calories":250,"protein":20,"carbs":15,"fat":8,"fiber":3}],"suggestedAddons":[{"id":"addon-1","name":"Aceite de oliva","estimatedGrams":10,"calories":88,"protein":0,"carbs":0,"fat":10,"fiber":0}],"confidence":"alta|media|baja","briefNote":"Nota breve en español"}',
      `Análisis previo: ${serializePreviousAnalysis(previousAnalysis)}`,
      `Corrección del usuario: ${changeInstruction}`,
    ];
    return lines.join("\n");
  }

  const lines = [
    "Sos un nutricionista deportivo experto. Analizá la imagen de comida y estimá sus alimentos, porciones en gramos y valores nutricionales.",
    "Calibración visual y nutricional:",
    "- Usá referencias visuales de escala presentes en la foto (tamaño de plato ~26 cm, cubiertos, vaso o referencia de mano/puño) para estimar gramos reales.",
    "- Calibrá los pesos en estado cocido para arroz, pastas, legumbres y carnes cocidas (no uses peso en crudo salvo que el alimento esté crudo).",
    "- Identificá con precisión comidas argentinas y fitness habituales: milanesa (al horno o frita), empanadas, carne vacuna, pollo, huevos, palta, batido proteico, etc.",
    "- Verificá coherencia calórica con 4*proteína + 4*carbohidratos + 9*grasas.",
    "- Si puede haber calorías ocultas probables (aceite de cocción/oliva, aderezo, queso rallado, manteca), incluilas en suggestedAddons[] (de lo contrario enviá suggestedAddons: []).",
    "Respondé únicamente con un objeto JSON válido con esta estructura exacta:",
    '{"mealName":"Nombre descriptivo en español","items":[{"name":"Alimento","estimatedGrams":150,"calories":250,"protein":20,"carbs":15,"fat":8,"fiber":3}],"suggestedAddons":[{"id":"addon-1","name":"Aceite de oliva","estimatedGrams":10,"calories":88,"protein":0,"carbs":0,"fat":10,"fiber":0}],"confidence":"alta|media|baja","briefNote":"Nota breve en español"}',
    'Si la imagen no contiene alimentos ni bebidas calóricas visibles, respondé exactamente: {"noFood":true,"items":[]}',
  ];
  if (userNote) lines.push(`Nota adicional del usuario: ${userNote}`);
  return lines.join("\n");
}

async function callGemini({ fetchImpl, apiKey, model, mimeType, base64Data, prompt, timeoutMs = FETCH_TIMEOUT_MS }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const parts = [{ text: prompt }];
    if (mimeType && base64Data) {
      parts.push({ inline_data: { mime_type: mimeType, data: base64Data } });
    }

    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts }],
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
    const responseParts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(responseParts)
      ? responseParts.map((part) => (typeof part?.text === "string" ? part.text : "")).join("\n").trim()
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
    const content = mimeType && base64Data
      ? [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: { url: `data:${mimeType};base64,${base64Data}` },
          },
        ]
      : prompt;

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
            content,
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
function createAnalyzeFoodHandler({ fetchImpl, env, timeoutMs = FETCH_TIMEOUT_MS, authImpl } = {}) {
  return async function analyzeFoodHandler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      setCorsHeaders(res, req, CORS_METHODS);
      res.end();
      return;
    }

    if (method !== "POST") {
      return sendJson(res, 405, { error: "Método no permitido" }, req, CORS_METHODS);
    }

    // Attach stream listeners synchronously before awaiting auth so microtask-emitted mock streams are not missed.
    const bodyPromise = readJsonBody(req);
    bodyPromise.catch(() => {});

    const resolvedEnv = env || process.env;
    const resolvedFetch = fetchImpl || globalThis.fetch;
    const auth = await (authImpl || verifyRequestAuth)(req, {
      env: resolvedEnv,
      fetchImpl: resolvedFetch,
    });
    if (!auth.ok) {
      return sendJson(
        res,
        auth.status,
        { errorCode: auth.errorCode, error: auth.error },
        req,
        CORS_METHODS,
      );
    }

    let body;
    try {
      body = await bodyPromise;
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || "JSON inválido" }, req, CORS_METHODS);
    }

    const validated = validateAnalyzeRequest(body);
    if (!validated.ok) {
      return sendJson(res, validated.status, { error: validated.error }, req, CORS_METHODS);
    }

    const geminiApiKey = String(resolvedEnv.GEMINI_API_KEY || "").trim();
    const openrouterApiKey = String(resolvedEnv.OPENROUTER_API_KEY || "").trim();

    if (!geminiApiKey && !openrouterApiKey) {
      return sendJson(res, 503, {
        error: "Servicio de análisis nutricional no configurado (falta API key)",
      }, req, CORS_METHODS);
    }

    if (typeof resolvedFetch !== "function") {
      return sendJson(res, 500, { error: "Fetch API no disponible" }, req, CORS_METHODS);
    }

    const prompt = buildNutritionPrompt(validated);
    const mimeType = validated.parsedImage ? validated.parsedImage.mimeType : null;
    const base64Data = validated.parsedImage ? validated.parsedImage.base64Data : null;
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
          mimeType,
          base64Data,
          prompt,
          timeoutMs,
        });

        if (result.ok) {
          if (result.normalized.ok) {
            return sendJson(res, 200, { ...result.normalized.data, provider: "gemini" }, req, CORS_METHODS);
          }
          if (result.normalized.errorCode === "NO_FOOD_DETECTED") {
            const failure = mapNormalizedFailure(result.normalized);
            return sendJson(res, failure.status, failure.body, req, CORS_METHODS);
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
          mimeType,
          base64Data,
          prompt,
          timeoutMs,
        });

        if (result.ok) {
          if (result.normalized.ok) {
            return sendJson(res, 200, { ...result.normalized.data, provider: "openrouter" }, req, CORS_METHODS);
          }
          const failure = mapNormalizedFailure(result.normalized);
          return sendJson(res, failure.status, failure.body, req, CORS_METHODS);
        }
      } catch (_) {
        // Return 502 below.
      }
    }

    return sendJson(res, lastFailure.status, lastFailure.body, req, CORS_METHODS);
  };
}

const handler = createAnalyzeFoodHandler();
handler.createAnalyzeFoodHandler = createAnalyzeFoodHandler;
handler.parseImagePayload = parseImagePayload;

module.exports = handler;
