import {
  resolveCorsHeaders,
  jsonResponse,
  handlePagesCorsOrMethod,
  authenticateDuoContext,
  executeDuoStatus,
} from "./_shared.js";

const CORS_METHODS = "GET, OPTIONS";

export function createPagesDuoStatusHandler({ fetchImpl, authImpl, nowFn } = {}) {
  return async function handleGet(request, env = {}) {
    const early = handlePagesCorsOrMethod(request, "GET", CORS_METHODS);
    if (early) return early;

    const ctx = await authenticateDuoContext(request, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return jsonResponse(ctx.status, ctx.body, request, CORS_METHODS);
    }

    const nowMs = typeof nowFn === "function" ? nowFn() : Date.now();
    const result = await executeDuoStatus(ctx, nowMs);
    return jsonResponse(result.status, result.body, request, CORS_METHODS);
  };
}

const defaultGetHandler = createPagesDuoStatusHandler();

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: resolveCorsHeaders(context?.request, CORS_METHODS),
  });
}

export async function onRequestGet(context) {
  return defaultGetHandler(context.request, context.env || {});
}

export async function onRequest(context) {
  return jsonResponse(405, { error: "Método no permitido" }, context?.request, CORS_METHODS);
}
