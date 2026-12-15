import {
  resolveCorsHeaders,
  jsonResponse,
  readJsonBody,
  handlePagesCorsOrMethod,
  authenticateDuoContext,
  executeDuoInvite,
} from "./_shared.js";

const CORS_METHODS = "POST, OPTIONS";

export function createPagesDuoInviteHandler({ fetchImpl, authImpl, randomFn, nowFn } = {}) {
  return async function handlePost(request, env = {}) {
    const early = handlePagesCorsOrMethod(request, "POST", CORS_METHODS);
    if (early) return early;

    const ctx = await authenticateDuoContext(request, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return jsonResponse(ctx.status, ctx.body, request, CORS_METHODS);
    }

    try {
      await readJsonBody(request);
    } catch (error) {
      return jsonResponse(error.status || 400, { error: error.message || "JSON inválido" }, request, CORS_METHODS);
    }

    const nowMs = typeof nowFn === "function" ? nowFn() : Date.now();
    const result = await executeDuoInvite(ctx, { randomFn, nowMs });
    return jsonResponse(result.status, result.body, request, CORS_METHODS);
  };
}

const defaultPostHandler = createPagesDuoInviteHandler();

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
