"use strict";

const { verifyRequestAuth, readJsonBody, sendJson, setCorsHeaders } = require("../_auth");
const {
  COLLECTION_METHODS,
  ITEM_METHODS,
  MAX_BODY_BYTES,
  executeCustomExercise,
} = require("./_custom");

function createCustomExercisesHandler({ isItem = false, env, fetchImpl } = {}) {
  const methods = isItem ? ITEM_METHODS : COLLECTION_METHODS;
  return async function customExercisesHandler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    // Node request streams need consumers before the async JWT lookup.
    const body = ["POST", "PATCH"].includes(req.method)
      ? readJsonBody(req, MAX_BODY_BYTES, { destroyOnLimit: false })
      : null;
    body?.catch(() => {});
    const result = await executeCustomExercise(req, {
      env: env || process.env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: verifyRequestAuth,
      readBody: () => body,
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

const handler = createCustomExercisesHandler();
handler.createCustomExercisesHandler = createCustomExercisesHandler;
module.exports = handler;
