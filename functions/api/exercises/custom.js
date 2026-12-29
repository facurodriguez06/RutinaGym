import custom from "../../../api/exercises/_custom.js";
import { readJsonBody, jsonResponse, resolveCorsHeaders, verifyRequestAuth } from "../_auth.js";

export function createPagesCustomExercisesHandler({ isItem = false } = {}) {
  const methods = isItem ? custom.ITEM_METHODS : custom.COLLECTION_METHODS;
  return async function onCustomExercisesRequest({ request, env = {} }) {
    const result = await custom.executeCustomExercise(request, {
      env,
      fetchImpl: globalThis.fetch,
      authImpl: verifyRequestAuth,
      readBody: () => readJsonBody(request, custom.MAX_BODY_BYTES),
      isItem,
    });
    if (result.status === 204) {
      return new Response(null, { status: 204, headers: resolveCorsHeaders(request, methods) });
    }
    const response = jsonResponse(result.status, result.body, request, methods);
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
}

export const onRequest = createPagesCustomExercisesHandler();
