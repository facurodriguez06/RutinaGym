"use strict";

const { verifyRequestAuth, readJsonBody, sendJson, setCorsHeaders } = require("../_auth");
const {
  INVITES_COLLECTION_METHODS,
  INVITES_ITEM_METHODS,
  MAX_BODY_BYTES,
  executeAdminInvites,
} = require("./_admin");

function createAdminInvitesHandler({ env, fetchImpl, authImpl, isItem = false, randomBytesImpl, nowMs } = {}) {
  const methods = isItem ? INVITES_ITEM_METHODS : INVITES_COLLECTION_METHODS;
  return async function adminInvitesHandler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const method = (req.method || "GET").toUpperCase();
    const needsBody = method === "POST" || method === "PATCH";
    const bodyPromise = needsBody
      ? readJsonBody(req, MAX_BODY_BYTES, { destroyOnLimit: false })
      : null;
    bodyPromise?.catch(() => {});

    const result = await executeAdminInvites(req, {
      env: env || process.env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => bodyPromise,
      isItem,
      randomBytesImpl,
      nowMs,
    });

    if (result.status === 204) {
      res.statusCode = 204;
      setCorsHeaders(res, req, methods);
      return res.end();
    }
    return sendJson(res, result.status, result.body, req, methods);
  };
}

const handler = createAdminInvitesHandler();
handler.createAdminInvitesHandler = createAdminInvitesHandler;
module.exports = handler;
