import { resolveCorsHeaders, jsonResponse, verifyRequestAuth } from "../_auth.js";

const CORS_METHODS = "DELETE, OPTIONS";
const DUAL_COLUMN_USER_TABLES = [
  "routines",
  "training_history",
  "gamification",
  "water_state",
  "nutrition_goals",
  "nutrition_meals",
];

export function createPagesAccountHandler({ fetchImpl, authImpl } = {}) {
  return async function handleDelete(request, env = {}) {
    const method = (request.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: resolveCorsHeaders(request, CORS_METHODS) });
    }

    if (method !== "DELETE") {
      return jsonResponse(405, { error: "Método no permitido" }, request, CORS_METHODS);
    }

    const resolvedFetch = fetchImpl || globalThis.fetch;
    const auth = await (authImpl || verifyRequestAuth)(request, {
      env,
      fetchImpl: resolvedFetch,
      requireAuth: true,
    });
    if (!auth.ok) {
      return jsonResponse(auth.status, { errorCode: auth.errorCode, error: auth.error }, request, CORS_METHODS);
    }

    const supabaseUrl = String(env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    if (!supabaseUrl || !serviceKey) {
      return jsonResponse(500, { error: "Supabase server config missing" }, request, CORS_METHODS);
    }

    if (typeof resolvedFetch !== "function") {
      return jsonResponse(500, { error: "Fetch API no disponible" }, request, CORS_METHODS);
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
        return jsonResponse(
          502,
          { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
          request,
          CORS_METHODS,
        );
      }

      if (!tableDeleteRes || (!tableDeleteRes.ok && tableDeleteRes.status !== 404)) {
        return jsonResponse(
          502,
          { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
          request,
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
      return jsonResponse(
        502,
        { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
        request,
        CORS_METHODS,
      );
    }

    if (!deleteRes || !deleteRes.ok) {
      const status = deleteRes && deleteRes.status >= 400 && deleteRes.status < 500 ? deleteRes.status : 502;
      return jsonResponse(
        status,
        { errorCode: "ACCOUNT_DELETE_FAILED", error: "No se pudo eliminar la cuenta." },
        request,
        CORS_METHODS,
      );
    }

    return jsonResponse(200, { ok: true, deletedUserId: userId }, request, CORS_METHODS);
  };
}

const defaultDeleteHandler = createPagesAccountHandler();

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: resolveCorsHeaders(context?.request, CORS_METHODS),
  });
}

export async function onRequestDelete(context) {
  return defaultDeleteHandler(context.request, context.env || {});
}

export async function onRequest(context) {
  return jsonResponse(405, { error: "Método no permitido" }, context?.request, CORS_METHODS);
}
