import {
  resolveCorsHeaders,
  jsonResponse,
  readJsonBody,
  handlePagesCorsOrMethod,
  authenticateDuoContext,
  executeDuoJoin,
} from "./_shared.js";

const CORS_METHODS = "POST, OPTIONS";

export function createPagesDuoJoinHandler({ fetchImpl, authImpl, rateLimiter } = {}) {
  return async function handlePost(request, env = {}) {
    const early = handlePagesCorsOrMethod(request, "POST", CORS_METHODS);
    if (early) return early;

    const ctx = await authenticateDuoContext(request, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return jsonResponse(ctx.status, ctx.body, request, CORS_METHODS);
    }

    let body;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      return jsonResponse(error.status || 400, { error: error.message || "JSON inválido" }, request, CORS_METHODS);
    }

    const result = await executeDuoJoin(ctx, body, rateLimiter !== undefined ? { rateLimiter } : undefined);
    return jsonResponse(result.status, result.body, request, CORS_METHODS);
  };
}

const defaultPostHandler = createPagesDuoJoinHandler();

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: resolveCorsHeaders(context?.request, CORS_METHODS),
  });
}

export async function onRequestPost(context) {
  return defaultPostHandler(context.request, context.env || {});
}

export async function onRequest(context) {
  return jsonResponse(405, { error: "Método no permitido" }, context?.request, CORS_METHODS);
}
