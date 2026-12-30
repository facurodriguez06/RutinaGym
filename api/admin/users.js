"use strict";

const { verifyRequestAuth, readJsonBody, sendJson, setCorsHeaders } = require("../_auth");
const {
  USERS_COLLECTION_METHODS,
  USERS_ITEM_METHODS,
  MAX_BODY_BYTES,
  executeAdminUsers,
} = require("./_admin");

function createAdminUsersHandler({ env, fetchImpl, authImpl, isItem = false } = {}) {
  const methods = isItem ? USERS_ITEM_METHODS : USERS_COLLECTION_METHODS;
  return async function adminUsersHandler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const method = (req.method || "GET").toUpperCase();
    const bodyPromise = method === "PATCH"
      ? readJsonBody(req, MAX_BODY_BYTES, { destroyOnLimit: false })
      : null;
    bodyPromise?.catch(() => {});

    const result = await executeAdminUsers(req, {
      env: env || process.env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => bodyPromise,
      isItem,
    });

    if (result.status === 204) {
      res.statusCode = 204;
      setCorsHeaders(res, req, methods);
      return res.end();
    }
    return sendJson(res, result.status, result.body, req, methods);
  };
}

const handler = createAdminUsersHandler();
handler.createAdminUsersHandler = createAdminUsersHandler;
module.exports = handler;
