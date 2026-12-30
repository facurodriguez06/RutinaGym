"use strict";

const { resolveCorsHeaders, sendJson, verifyRequestAuth } = require("../_auth");

const CORS_METHODS = "DELETE, OPTIONS";
const DUAL_COLUMN_USER_TABLES = [
  "routines",
  "training_history",
  "gamification",
  "water_state",
  "nutrition_goals",
  "nutrition_meals",
];

function createAccountHandler({ fetchImpl, env, authImpl } = {}) {
  return async function accountHandler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      const headers = resolveCorsHeaders(req, CORS_METHODS);
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      res.end();
      return;
    }

    if (method !== "DELETE") {
      return sendJson(res, 405, { error: "Método no permitido" }, req, CORS_METHODS);
    }

    const resolvedEnv = env || process.env;
    const resolvedFetch = fetchImpl || globalThis.fetch;
    const auth = await (authImpl || verifyRequestAuth)(req, {
      env: resolvedEnv,
      fetchImpl: resolvedFetch,
      requireAuth: true,
    });
    if (!auth.ok) {
      return sendJson(res, auth.status, { errorCode: auth.errorCode, error: auth.error }, req, CORS_METHODS);
    }

    const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const serviceKey = String(resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    if (!supabaseUrl || !serviceKey) {
      return sendJson(res, 500, { error: "Supabase server config missing" }, req, CORS_METHODS);
    }

    if (typeof resolvedFetch !== "function") {
      return sendJson(res, 500, { error: "Fetch API no disponible" }, req, CORS_METHODS);
    }

    const userId = String(auth.user.id);
    const encodedUserId = encodeURIComponent(userId);
    const orphanFilter = `or=(auth_user_id.eq.${encodedUserId},user_id.eq.${encodedUserId})`;
    for (const table of DUAL_COLUMN_USER_TABLES) {
      let tableDeleteRes;
      try {
        tableDeleteRes = await resolvedFetch(`${supabaseUrl}/rest/v1/${table}?${orphanFilter}`, {
          method: "DELETE",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            Prefer: "return=minimal",
          },
        });
      } catch (_) {
        return sendJson(
          res,
          502,
          { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
          req,
          CORS_METHODS,
        );
      }

      if (!tableDeleteRes || (!tableDeleteRes.ok && tableDeleteRes.status !== 404)) {
        return sendJson(
          res,
          502,
          { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
          req,
          CORS_METHODS,
        );
      }
    }

    let deleteRes;
    try {
      deleteRes = await resolvedFetch(`${supabaseUrl}/auth/v1/admin/users/${encodedUserId}`, {
        method: "DELETE",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      });
    } catch (_) {
      return sendJson(
        res,
        502,
        { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
        req,
        CORS_METHODS,
      );
    }

    if (!deleteRes || !deleteRes.ok) {
      const status = deleteRes && deleteRes.status >= 400 && deleteRes.status < 500 ? deleteRes.status : 502;
      return sendJson(
        res,
        status,
        { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
        req,
        CORS_METHODS,
      );
    }

    return sendJson(res, 200, { ok: true, deletedUserId: userId }, req, CORS_METHODS);
  };
}

const handler = createAccountHandler();
handler.createAccountHandler = createAccountHandler;

module.exports = handler;
