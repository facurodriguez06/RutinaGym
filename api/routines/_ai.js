"use strict";

const CatalogCore = require("../../catalog-core");
const AiRoutineCore = require("../../ai-routine-core");

function extractBearerToken(reqOrRequest) {
  const headers = reqOrRequest?.headers;
  let raw = "";
  if (headers) {
    if (typeof headers.get === "function") {
      raw = String(headers.get("authorization") || "").trim();
    } else if (typeof headers === "object") {
      for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === "authorization" && v !== undefined && v !== null) {
          raw = String(v).trim();
          break;
        }
      }
    }
  }
  if (!raw) return { present: false, valid: false, token: "" };
  const match = raw.match(/^Bearer\s+(\S+)$/i);
  if (!match || !match[1] || /[\r\n]/.test(match[1])) {
    return { present: true, valid: false, token: "" };
  }
  return { present: true, valid: true, token: match[1] };
}

const GENERATE_ROUTINE_PATH = "/api/routines/generate";
const CORS_METHODS = "POST, OPTIONS";
const MAX_BODY_BYTES = 32 * 1024;
const FETCH_TIMEOUT_MS = 25000;
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_OPENROUTER_MODEL = "nvidia/nemotron-3.5-super-vl:free";

function result(status, body) {
  return { status, body };
}

function mapCustomRow(row) {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group,
    secondaryMuscles: [],
    equipment: row.equipment,
    movementPattern: row.movement_pattern || null,
    notes: row.notes || "",
    defaultSets: row.default_sets || 3,
    defaultReps: row.default_reps || "8-12",
    defaultRestSec: row.default_rest_sec || 90,
    source: "custom",
    archived: Boolean(row.archived),
  };
}

async function fetchUserCustomExercises({ supabaseUrl, apiKey, token, userId, fetchImpl }) {
  const query = new URLSearchParams({
    user_id: `eq.${userId}`,
    archived: "eq.false",
    order: "name.asc,id.asc",
    limit: "200",
  });
  try {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/custom_exercises?${query}`, {
      method: "GET",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });
    if (!res || !res.ok) return [];
    const rows = await res.json().catch(() => []);
    if (!Array.isArray(rows)) return [];
    return rows.filter((row) => row && row.user_id === userId && !row.archived).map(mapCustomRow);
  } catch (_) {
    return [];
  }
}

async function reserveGenerationSlot({ supabaseUrl, apiKey, token, userId, request, fetchImpl }) {
  const id = globalThis.crypto.randomUUID();
  const inputSummary = request.mode === "refine"
    ? { mode: "refine", daysCount: request.previousRoutine.data.length }
    : {
        mode: "generate",
        goal: request.goal,
        level: request.level,
        daysPerWeek: request.daysPerWeek,
        sessionMinutes: request.sessionMinutes,
      };

  try {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/ai_routine_generations`, {
      method: "POST",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        id,
        user_id: userId,
        mode: request.mode,
        input_summary: inputSummary,
      }),
    });

    const data = await res.json().catch(() => null);
    if (data?.code === "VAI01") {
      return {
        ok: false,
        status: 429,
        errorCode: "AI_ROUTINE_RATE_LIMIT",
        error: "Alcanzaste el límite diario de 10 rutinas con IA. Probá nuevamente más tarde.",
      };
    }
    if (res.status === 403 || data?.code === "42501") {
      return {
        ok: false,
        status: 403,
        errorCode: "ACCOUNT_SUSPENDED",
        error: "Tu cuenta no tiene permiso para generar rutinas con IA.",
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: 503,
        errorCode: "AI_QUOTA_UNAVAILABLE",
        error: "No se pudo verificar la cuota diaria de IA. Intentá de nuevo.",
      };
    }
    return { ok: true, id };
  } catch (_) {
    return {
      ok: false,
      status: 503,
      errorCode: "AI_QUOTA_UNAVAILABLE",
      error: "No se pudo verificar la cuota diaria de IA. Intentá de nuevo.",
    };
  }
}

async function updateGenerationSlot({ supabaseUrl, serviceKey, userId, id, status, provider, fetchImpl }) {
  if (!serviceKey) return false;
  try {
    const query = new URLSearchParams({
      id: `eq.${id}`,
      user_id: `eq.${userId}`,
      status: "eq.pending",
    });
    const body = { status };
    if (provider) body.provider = provider;
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/ai_routine_generations?${query}`, {
      method: "PATCH",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res || !res.ok) {
      if (typeof console !== "undefined" && typeof console.warn === "function") {
        console.warn("[ai-routine] Failed to transition generation slot:", res?.status);
      }
      return false;
    }
    return true;
  } catch (_) {
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[ai-routine] Exception while transitioning generation slot");
    }
    return false;
  }
}

function logAiProviderFailure({ provider, mode, reason, status = null }, logger = console) {
  if (!logger || typeof logger.warn !== "function") return;
  const safeMeta = {
    provider: provider === "openrouter" ? "openrouter" : "gemini",
    mode: mode === "refine" ? "refine" : "generate",
    reason: typeof reason === "string" ? reason : "unknown",
    status: Number.isInteger(status) ? status : null,
  };
  logger.warn("[ai-routine] provider_failure", JSON.stringify(safeMeta));
}

function classifyNormalizationFailure(text) {
  const cleaned = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try {
    JSON.parse(cleaned);
    return "schema_invalid";
  } catch (_) {
    return "invalid_json";
  }
}

async function callGeminiText({ fetchImpl, apiKey, model, prompt, timeoutMs }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35,
        },
      }),
    });
    if (!res || !res.ok) {
      return { ok: false, reason: "http_error", status: Number.isInteger(res?.status) ? res.status : null };
    }
    const payload = await res.json().catch(() => null);
    const parts = payload?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join("\n").trim()
      : "";
    return text
      ? { ok: true, text, status: res.status }
      : { ok: false, reason: "empty_response", status: Number.isInteger(res?.status) ? res.status : null };
  } catch (err) {
    const isTimeout = err?.name === "AbortError" || controller.signal.aborted;
    return { ok: false, reason: isTimeout ? "timeout" : "network_error", status: null };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenRouterText({ fetchImpl, apiKey, model, prompt, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.35,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!res || !res.ok) {
      return { ok: false, reason: "http_error", status: Number.isInteger(res?.status) ? res.status : null };
    }
    const payload = await res.json().catch(() => null);
    const rawContent = payload?.choices?.[0]?.message?.content;
    const text = typeof rawContent === "string"
      ? rawContent.trim()
      : Array.isArray(rawContent)
        ? rawContent.map((b) => (typeof b?.text === "string" ? b.text : "")).join("\n").trim()
        : "";
    return text
      ? { ok: true, text, status: res.status }
      : { ok: false, reason: "empty_response", status: Number.isInteger(res?.status) ? res.status : null };
  } catch (err) {
    const isTimeout = err?.name === "AbortError" || controller.signal.aborted;
    return { ok: false, reason: isTimeout ? "timeout" : "network_error", status: null };
  } finally {
    clearTimeout(timer);
  }
}

async function executeGenerateRoutine(request, { env, fetchImpl, authImpl, readBody, timeoutMs = FETCH_TIMEOUT_MS, logger = console }) {
  const method = (request.method || "GET").toUpperCase();
  if (method === "OPTIONS") return result(204, null);
  if (method !== "POST") return result(405, { error: "Método no permitido" });

  const resolvedEnv = env || {};
  const resolvedFetch = fetchImpl || globalThis.fetch;

  const auth = await authImpl(request, { env: resolvedEnv, fetchImpl: resolvedFetch, requireAuth: true });
  if (!auth.ok) return result(auth.status, { errorCode: auth.errorCode, error: auth.error });

  const userId = auth.user?.id;
  const { token } = extractBearerToken(request);
  if (!userId || !token) {
    return result(401, { errorCode: "AUTH_REQUIRED", error: "Iniciá sesión para continuar." });
  }

  let body;
  try {
    body = await readBody();
  } catch (error) {
    return result(error.status || 400, { error: error.message || "JSON inválido" });
  }

  const validated = AiRoutineCore.validateGenerateRequest(body);
  if (!validated.ok) {
    return result(400, { errorCode: validated.errorCode, error: validated.error });
  }

  const geminiApiKey = String(resolvedEnv.GEMINI_API_KEY || "").trim();
  const openrouterApiKey = String(resolvedEnv.OPENROUTER_API_KEY || "").trim();
  if (!geminiApiKey && !openrouterApiKey) {
    return result(503, {
      errorCode: "AI_CONFIG_MISSING",
      error: "Servicio de generación de rutinas no configurado (falta API key).",
    });
  }

  const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const apiKey = String(resolvedEnv.SUPABASE_ANON_KEY || serviceKey).trim();
  if (!supabaseUrl || !apiKey || !serviceKey) {
    return result(503, {
      errorCode: "AI_QUOTA_UNAVAILABLE",
      error: "Configuración de base de datos incompleta.",
    });
  }

  const slot = await reserveGenerationSlot({
    supabaseUrl,
    apiKey,
    token,
    userId,
    request: validated.value,
    fetchImpl: resolvedFetch,
  });
  if (!slot.ok) {
    return result(slot.status, { errorCode: slot.errorCode, error: slot.error });
  }

  const customExercises = validated.value.includeCustomExercises
    ? await fetchUserCustomExercises({ supabaseUrl, apiKey, token, userId, fetchImpl: resolvedFetch })
    : [];
  const promptCatalog = AiRoutineCore.buildCatalogSummaryForPrompt(
    CatalogCore.BASE_EXERCISES,
    customExercises,
    {
      equipment: validated.value.equipment,
      includeCustomExercises: validated.value.includeCustomExercises,
    },
  );
  const prompt = AiRoutineCore.buildRoutineGenerationPrompt(validated.value, promptCatalog);

  const geminiModel = String(resolvedEnv.GEMINI_MODEL || "").trim() || DEFAULT_GEMINI_MODEL;
  const openrouterModel = String(resolvedEnv.OPENROUTER_MODEL || "").trim() || DEFAULT_OPENROUTER_MODEL;

  let lastErrorCode = "AI_PROVIDER_UNAVAILABLE";
  let lastErrorMsg = "No se pudo generar la rutina con IA en este momento. Probá de nuevo.";

  if (geminiApiKey) {
    try {
      const geminiRes = await callGeminiText({
        fetchImpl: resolvedFetch,
        apiKey: geminiApiKey,
        model: geminiModel,
        prompt,
        timeoutMs,
      });
      if (geminiRes.ok) {
        const normalized = AiRoutineCore.normalizeGeneratedRoutine(geminiRes.text, promptCatalog);
        if (normalized.ok) {
          await updateGenerationSlot({
            supabaseUrl,
            serviceKey,
            userId,
            id: slot.id,
            status: "completed",
            provider: "gemini",
            fetchImpl: resolvedFetch,
          });
          return result(200, { routine: normalized.data, provider: "gemini" });
        }
        logAiProviderFailure({
          provider: "gemini",
          mode: validated.value.mode,
          reason: classifyNormalizationFailure(geminiRes.text),
          status: geminiRes.status,
        }, logger);
        lastErrorCode = normalized.errorCode;
        lastErrorMsg = normalized.error;
      } else {
        logAiProviderFailure({
          provider: "gemini",
          mode: validated.value.mode,
          reason: geminiRes.reason,
          status: geminiRes.status,
        }, logger);
      }
    } catch (_) {
      logAiProviderFailure({
        provider: "gemini",
        mode: validated.value.mode,
        reason: "network_error",
        status: null,
      }, logger);
    }
  }

  if (openrouterApiKey) {
    try {
      const orRes = await callOpenRouterText({
        fetchImpl: resolvedFetch,
        apiKey: openrouterApiKey,
        model: openrouterModel,
        prompt,
        timeoutMs,
      });
      if (orRes.ok) {
        const normalized = AiRoutineCore.normalizeGeneratedRoutine(orRes.text, promptCatalog);
        if (normalized.ok) {
          await updateGenerationSlot({
            supabaseUrl,
            serviceKey,
            userId,
            id: slot.id,
            status: "completed",
            provider: "openrouter",
            fetchImpl: resolvedFetch,
          });
          return result(200, { routine: normalized.data, provider: "openrouter" });
        }
        logAiProviderFailure({
          provider: "openrouter",
          mode: validated.value.mode,
          reason: classifyNormalizationFailure(orRes.text),
          status: orRes.status,
        }, logger);
        lastErrorCode = normalized.errorCode;
        lastErrorMsg = normalized.error;
      } else {
        logAiProviderFailure({
          provider: "openrouter",
          mode: validated.value.mode,
          reason: orRes.reason,
          status: orRes.status,
        }, logger);
      }
    } catch (_) {
      logAiProviderFailure({
        provider: "openrouter",
        mode: validated.value.mode,
        reason: "network_error",
        status: null,
      }, logger);
    }
  }

  await updateGenerationSlot({
    supabaseUrl,
    serviceKey,
    userId,
    id: slot.id,
    status: "failed",
    provider: null,
    fetchImpl: resolvedFetch,
  });

  return result(502, { errorCode: lastErrorCode, error: lastErrorMsg });
}

module.exports = {
  GENERATE_ROUTINE_PATH,
  CORS_METHODS,
  MAX_BODY_BYTES,
  FETCH_TIMEOUT_MS,
  executeGenerateRoutine,
};
