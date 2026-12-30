import ai from "../../../api/routines/_ai.js";
import { readJsonBody, jsonResponse, resolveCorsHeaders, verifyRequestAuth } from "../_auth.js";

export function createPagesGenerateRoutineHandler({ fetchImpl, authImpl, timeoutMs = ai.FETCH_TIMEOUT_MS } = {}) {
  return async function onGenerateRoutineRequest({ request, env = {} }) {
    const result = await ai.executeGenerateRoutine(request, {
      env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => readJsonBody(request, ai.MAX_BODY_BYTES),
      timeoutMs,
    });
    if (result.status === 204) {
      return new Response(null, { status: 204, headers: resolveCorsHeaders(request, ai.CORS_METHODS) });
    }
    const response = jsonResponse(result.status, result.body, request, ai.CORS_METHODS);
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
}

const defaultHandler = createPagesGenerateRoutineHandler();

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: resolveCorsHeaders(context?.request, ai.CORS_METHODS) });
}

export async function onRequestPost(context) {
  return defaultHandler(context);
}

export async function onRequest(context) {
  return jsonResponse(405, { error: "Método no permitido" }, context?.request, ai.CORS_METHODS);
}
