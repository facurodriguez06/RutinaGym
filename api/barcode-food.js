const nutritionCore = require("../nutrition-core");
const { setCorsHeaders, sendJson, verifyRequestAuth } = require("./_auth");

const CORS_METHODS = "GET, OPTIONS";

const FETCH_TIMEOUT_MS = 10000;
const BARCODE_RE = /^\d{8,14}$/;
const OPEN_FOOD_FACTS_USER_AGENT = "VigorGym/1.0 (https://vigorgym.pages.dev)";

function extractBarcode(req) {
  if (req?.query && req.query.code !== undefined) {
    return String(req.query.code).trim();
  }
  try {
    const url = new URL(req?.url || "/", "http://localhost");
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
 * Create an HTTP handler for GET /api/barcode-food with injectable dependencies.
 */
function createBarcodeFoodHandler({ fetchImpl, normalizer, timeoutMs = FETCH_TIMEOUT_MS, authImpl, env } = {}) {
  return async function barcodeFoodHandler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      setCorsHeaders(res, req, CORS_METHODS);
      res.end();
      return;
    }

    if (method !== "GET") {
      return sendJson(res, 405, { error: "Método no permitido" }, req, CORS_METHODS);
    }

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

    const code = extractBarcode(req);
    if (!BARCODE_RE.test(code)) {
      return sendJson(res, 400, {
        error: "Código de barras inválido. Debe tener entre 8 y 14 dígitos.",
        errorCode: "INVALID_BARCODE",
      }, req, CORS_METHODS);
    }

    if (typeof resolvedFetch !== "function") {
      return sendJson(res, 500, { error: "Fetch API no disponible" }, req, CORS_METHODS);
    }

    const resolvedNormalizer = normalizer || nutritionCore.normalizeOpenFoodFactsProduct;
    if (typeof resolvedNormalizer !== "function") {
      return sendJson(res, 500, {
        error: "Normalizador de producto no disponible.",
        errorCode: "UPSTREAM_ERROR",
      }, req, CORS_METHODS);
    }

    const upstream = await fetchOpenFoodFactsProduct({
      fetchImpl: resolvedFetch,
      code,
      timeoutMs,
    });

    if (!upstream.ok) {
      return sendJson(res, upstream.status, {
        error: upstream.error,
        errorCode: upstream.errorCode,
      }, req, CORS_METHODS);
    }

    const normalized = resolvedNormalizer(upstream.payload, code);
    const mapped = mapNormalizerResult(normalized);
    return sendJson(res, mapped.status, mapped.body, req, CORS_METHODS);
  };
}

const handler = createBarcodeFoodHandler();
handler.createBarcodeFoodHandler = createBarcodeFoodHandler;

module.exports = handler;
