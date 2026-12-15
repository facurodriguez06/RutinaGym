"use strict";

const {
  handleCorsOrMethod,
  authenticateDuoContext,
  readJsonBody,
  sendJson,
  executeDuoOnboarding,
} = require("./_shared");

const CORS_METHODS = "POST, OPTIONS";

function createDuoOnboardingHandler({ fetchImpl, env, authImpl } = {}) {
  return async function duoOnboardingHandler(req, res) {
    if (handleCorsOrMethod(req, res, "POST", CORS_METHODS).handled) return;

    const ctx = await authenticateDuoContext(req, { env, fetchImpl, authImpl });
    if (!ctx.ok) {
      return sendJson(res, ctx.status, ctx.body, req, CORS_METHODS);
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || "JSON inválido" }, req, CORS_METHODS);
    }

    const result = await executeDuoOnboarding(ctx, body);
    return sendJson(res, result.status, result.body, req, CORS_METHODS);
  };
}

const handler = createDuoOnboardingHandler();
handler.createDuoOnboardingHandler = createDuoOnboardingHandler;

module.exports = handler;
