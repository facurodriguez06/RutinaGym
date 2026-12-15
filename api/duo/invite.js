"use strict";

const {
  handleCorsOrMethod,
  authenticateDuoContext,
  readJsonBody,
  sendJson,
  executeDuoInvite,
} = require("./_shared");

const CORS_METHODS = "POST, OPTIONS";

function createDuoInviteHandler({ fetchImpl, env, authImpl, randomFn, nowFn } = {}) {
  return async function duoInviteHandler(req, res) {
    if (handleCorsOrMethod(req, res, "POST", CORS_METHODS).handled) return;

    const ctx = await authenticateDuoContext(req, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return sendJson(res, ctx.status, ctx.body, req, CORS_METHODS);
    }

    try {
      await readJsonBody(req);
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || "JSON inválido" }, req, CORS_METHODS);
    }

    const nowMs = typeof nowFn === "function" ? nowFn() : Date.now();
    const result = await executeDuoInvite(ctx, { randomFn, nowMs });
    return sendJson(res, result.status, result.body, req, CORS_METHODS);
  };
}

const handler = createDuoInviteHandler();
handler.createDuoInviteHandler = createDuoInviteHandler;

module.exports = handler;
