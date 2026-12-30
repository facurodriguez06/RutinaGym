"use strict";

const { verifyRequestAuth, readJsonBody, sendJson, setCorsHeaders } = require("../_auth");
const { CORS_METHODS, MAX_BODY_BYTES, FETCH_TIMEOUT_MS, executeGenerateRoutine } = require("./_ai");

function createGenerateRoutineHandler({ env, fetchImpl, authImpl, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  return async function generateRoutineHandler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    // Attach stream listener synchronously before async JWT lookup.
    const bodyPromise = (req.method || "GET").toUpperCase() === "POST"
      ? readJsonBody(req, MAX_BODY_BYTES, { destroyOnLimit: false })
      : null;
    bodyPromise?.catch(() => {});

    const result = await executeGenerateRoutine(req, {
      env: env || process.env,
      fetchImpl: fetchImpl || globalThis.fetch,
      authImpl: authImpl || verifyRequestAuth,
      readBody: () => bodyPromise,
      timeoutMs,
    });

    if (result.status === 204) {
      res.statusCode = 204;
      setCorsHeaders(res, req, CORS_METHODS);
      return res.end();
    }
    return sendJson(res, result.status, result.body, req, CORS_METHODS);
  };
}

const handler = createGenerateRoutineHandler();
handler.createGenerateRoutineHandler = createGenerateRoutineHandler;
module.exports = handler;
