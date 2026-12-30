import admin from "../../../api/admin/_admin.js";
import { readJsonBody, jsonResponse, resolveCorsHeaders, verifyRequestAuth } from "../_auth.js";

export function createPagesAdminUsersHandler({ fetchImpl, authImpl, isItem = false } = {}) {
  const methods = isItem ? admin.USERS_ITEM_METHODS : admin.USERS_COLLECTION_METHODS;
  return async function onAdminUsersRequest({ request, env = {} }) {
    const result = await admin.executeAdminUsers(request, {
      env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => readJsonBody(request, admin.MAX_BODY_BYTES),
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

export const onRequest = createPagesAdminUsersHandler();
