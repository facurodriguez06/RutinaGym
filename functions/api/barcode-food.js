import nutritionCore from "../../nutrition-core.js";
import { resolveCorsHeaders, jsonResponse as authJsonResponse, verifyRequestAuth } from "./_auth.js";

const CORS_METHODS = "GET, OPTIONS";

const FETCH_TIMEOUT_MS = 10000;
const BARCODE_RE = /^\d{8,14}$/;
const OPEN_FOOD_FACTS_USER_AGENT = "VigorGym/1.0 (https://vigorgym.pages.dev)";

function jsonResponse(status, body, request) {
  return authJsonResponse(status, body, request, CORS_METHODS);
}

function extractBarcode(request) {
  try {
    const url = new URL(request.url);
    return String(url.searchParams.get("code") || "").trim();
  } catch (_) {
    return "";
  }
}

async function fetchOpenFoodFactsProduct({ fetchImpl, code, timeoutMs }) {
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "GET",
      headers: {
        "User-Agent": OPEN_FOOD_FACTS_USER_AGENT,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response) {
      return {
        ok: false,
        status: 502,
        errorCode: "UPSTREAM_ERROR",
        error: "Error al consultar Open Food Facts.",
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        status: 404,
        errorCode: "PRODUCT_NOT_FOUND",
        error: "Producto no encontrado en Open Food Facts.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        errorCode: "UPSTREAM_ERROR",
        error: "Error al consultar Open Food Facts.",
      };
    }

    try {
      const payload = await response.json();
      return { ok: true, payload };
    } catch (_) {
      return {
        ok: false,
        status: 502,
        errorCode: "UPSTREAM_ERROR",
        error: "Respuesta inválida de Open Food Facts.",
      };
    }
  } catch (error) {
    if (error?.name === "AbortError" || controller.signal.aborted) {
      return {
        ok: false,
        status: 504,
        errorCode: "UPSTREAM_ERROR",
        error: "Tiempo de espera agotado al consultar Open Food Facts.",
      };
    }
    return {
      ok: false,
      status: 502,
      errorCode: "UPSTREAM_ERROR",
      error: "No se pudo conectar con Open Food Facts.",
    };
  } finally {
    clearTimeout(timer);
  }
}

function mapNormalizerResult(normalized) {
  if (normalized?.ok && normalized.data) {
    return { status: 200, body: normalized.data };
  }
  if (normalized?.errorCode === "INVALID_BARCODE") {
    return {
      status: 400,
      body: {
        error: normalized.message || "Código de barras inválido.",
        errorCode: "INVALID_BARCODE",
      },
    };
  }
  if (normalized?.errorCode === "PRODUCT_NOT_FOUND") {
    return {
      status: 404,
      body: {
        error: normalized.message || "Producto no encontrado en Open Food Facts.",
        errorCode: "PRODUCT_NOT_FOUND",
      },
    };
  }
  return {
    status: 502,
    body: {
      error: normalized?.message || "No se pudo procesar el producto de Open Food Facts.",
      errorCode: normalized?.errorCode || "UPSTREAM_ERROR",
    },
  };
}

/**
 * Create a Cloudflare Pages Function request handler for GET /api/barcode-food.
 */
export function createPagesBarcodeFoodHandler({ fetchImpl, normalizer, timeoutMs = FETCH_TIMEOUT_MS, authImpl } = {}) {
  return async function handleGet(request, env = {}) {
    const method = (request.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: resolveCorsHeaders(request, CORS_METHODS) });
    }

    if (method !== "GET") {
      return jsonResponse(405, { error: "Método no permitido" }, request);
    }

    const resolvedFetch = fetchImpl || globalThis.fetch;
    const auth = await (authImpl || verifyRequestAuth)(request, {
      env,
      fetchImpl: resolvedFetch,
    });
    if (!auth.ok) {
      return jsonResponse(auth.status, { errorCode: auth.errorCode, error: auth.error }, request);
    }

    const code = extractBarcode(request);
    if (!BARCODE_RE.test(code)) {
      return jsonResponse(400, {
        error: "Código de barras inválido. Debe tener entre 8 y 14 dígitos.",
        errorCode: "INVALID_BARCODE",
      }, request);
    }

    if (typeof resolvedFetch !== "function") {
      return jsonResponse(500, { error: "Fetch API no disponible" }, request);
    }

    const resolvedNormalizer = normalizer || nutritionCore.normalizeOpenFoodFactsProduct;
    if (typeof resolvedNormalizer !== "function") {
      return jsonResponse(500, {
        error: "Normalizador de producto no disponible.",
        errorCode: "UPSTREAM_ERROR",
      }, request);
    }

    const upstream = await fetchOpenFoodFactsProduct({
      fetchImpl: resolvedFetch,
      code,
      timeoutMs,
    });

    if (!upstream.ok) {
      return jsonResponse(upstream.status, {
        error: upstream.error,
        errorCode: upstream.errorCode,
      }, request);
    }

    const normalized = resolvedNormalizer(upstream.payload, code);
    const mapped = mapNormalizerResult(normalized);
    return jsonResponse(mapped.status, mapped.body, request);
  };
}

const defaultGetHandler = createPagesBarcodeFoodHandler();

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: resolveCorsHeaders(context?.request, CORS_METHODS) });
}

export async function onRequestGet(context) {
  return defaultGetHandler(context.request, context.env || {});
}

export async function onRequest(context) {
  return jsonResponse(405, { error: "Método no permitido" }, context?.request);
}
