import admin from "../../../api/admin/_admin.js";
import { readJsonBody, jsonResponse, resolveCorsHeaders, verifyRequestAuth } from "../_auth.js";

export function createPagesAdminInvitesHandler({ fetchImpl, authImpl, isItem = false, randomBytesImpl, nowMs } = {}) {
  const methods = isItem ? admin.INVITES_ITEM_METHODS : admin.INVITES_COLLECTION_METHODS;
  return async function onAdminInvitesRequest({ request, env = {} }) {
    const result = await admin.executeAdminInvites(request, {
      env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => readJsonBody(request, admin.MAX_BODY_BYTES),
      isItem,
      randomBytesImpl,
      nowMs,
    });
    if (result.status === 204) {
      return new Response(null, { status: 204, headers: resolveCorsHeaders(request, methods) });
    }
    const response = jsonResponse(result.status, result.body, request, methods);
    response.headers.set("Cache-Control", "no-store");
    return response;
  };
}

export const onRequest = createPagesAdminInvitesHandler();
