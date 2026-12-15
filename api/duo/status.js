"use strict";

const {
  handleCorsOrMethod,
  authenticateDuoContext,
  sendJson,
  executeDuoStatus,
} = require("./_shared");

const CORS_METHODS = "GET, OPTIONS";

function createDuoStatusHandler({ fetchImpl, env, authImpl, nowFn } = {}) {
  return async function duoStatusHandler(req, res) {
    if (handleCorsOrMethod(req, res, "GET", CORS_METHODS).handled) return;

    const ctx = await authenticateDuoContext(req, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return sendJson(res, ctx.status, ctx.body, req, CORS_METHODS);
    }

    const nowMs = typeof nowFn === "function" ? nowFn() : Date.now();
    const result = await executeDuoStatus(ctx, nowMs);
    return sendJson(res, result.status, result.body, req, CORS_METHODS);
  };
}

const handler = createDuoStatusHandler();
handler.createDuoStatusHandler = createDuoStatusHandler;

module.exports = handler;
