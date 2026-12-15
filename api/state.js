const { hasSupabaseConfig, supabaseFetch } = require("./_supabase");
const { setCorsHeaders, sendJson, verifyRequestAuth } = require("./_auth");

const CORS_METHODS = "GET, POST, PUT, DELETE, OPTIONS";

function jsonBody(req) {
  if (req && req.body !== undefined) {
    if (req.body === null) return Promise.resolve({});
    if (typeof req.body === "string") {
      try {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      } catch (error) {
        return Promise.reject(error);
      }
    }
    if (typeof req.body === "object") {
      return Promise.resolve(req.body);
    }
  }
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function isAllowedRowUserId(candidate, authUid) {
  if (!candidate) return true;
  return candidate === authUid;
}

function scopeProfileRecord(record, authUid) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { ok: true, value: record };
  }
  const rawId = record.id !== undefined && record.id !== null ? String(record.id).trim() : "";
  if (!isAllowedRowUserId(rawId, authUid)) {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No podés modificar datos de otro usuario.",
    };
  }
  const { role: _role, status: _status, ...safeFields } = record;
  return { ok: true, value: { ...safeFields, id: authUid } };
}

function scopeUserRows(rowsOrSingle, authUid, { stampIfMissing = true } = {}) {
  if (!rowsOrSingle) return { ok: true, value: rowsOrSingle };

  const isArray = Array.isArray(rowsOrSingle);
  const items = isArray ? rowsOrSingle : [rowsOrSingle];
  const scoped = [];

  for (const row of items) {
    if (!row || typeof row !== "object") {
      scoped.push(row);
      continue;
    }
    const rawUid = row.user_id !== undefined && row.user_id !== null ? String(row.user_id).trim() : "";
    const rawAuthUid = row.auth_user_id !== undefined && row.auth_user_id !== null ? String(row.auth_user_id).trim() : "";
    if (!isAllowedRowUserId(rawUid, authUid) || !isAllowedRowUserId(rawAuthUid, authUid)) {
      return {
        ok: false,
        status: 403,
        errorCode: "FORBIDDEN_USER_SCOPE",
        error: "No podés modificar datos de otro usuario.",
      };
    }
    if (stampIfMissing || row.user_id !== undefined || row.auth_user_id !== undefined) {
      scoped.push({ ...row, user_id: authUid, auth_user_id: authUid });
    } else {
      scoped.push(row);
    }
  }

  return { ok: true, value: isArray ? scoped : scoped[0] };
}

function validateAndScopePayload(payload, authUid) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: true, payload };
  }

  const next = { ...payload };

  if (payload.profile !== undefined) {
    if (Array.isArray(payload.profile)) {
      const scopedProfiles = [];
      for (const item of payload.profile) {
        const res = scopeProfileRecord(item, authUid);
        if (!res.ok) return res;
        scopedProfiles.push(res.value);
      }
      next.profile = scopedProfiles;
    } else {
      const res = scopeProfileRecord(payload.profile, authUid);
      if (!res.ok) return res;
      next.profile = res.value;
    }
  }

  for (const key of ["routines", "training_history", "gamification", "water_state", "nutrition_goals", "nutrition_meals"]) {
    if (payload[key] !== undefined) {
      const res = scopeUserRows(payload[key], authUid, { stampIfMissing: true });
      if (!res.ok) return res;
      next[key] = res.value;
    }
  }

  // Strip un-owned legacy child table bulk writes when authenticated.
  delete next.routine_days;
  delete next.routine_exercises;

  return { ok: true, payload: next };
}

function encodePostgrestInList(ids) {
  return ids
    .map((id) => encodeURIComponent(JSON.stringify(String(id))))
    .join(",");
}

async function verifyPkTableOwnership({ supabaseFetchImpl, tableName, rows, authUid, optional = false }) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: true };
  }
  const ids = Array.from(
    new Set(
      rows
        .map((row) => (row && row.id !== undefined && row.id !== null ? String(row.id).trim() : ""))
        .filter(Boolean),
    ),
  );
  if (ids.length === 0) {
    return { ok: true };
  }

  let existingRows;
  try {
    existingRows = await supabaseFetchImpl(`${tableName}?id=in.(${encodePostgrestInList(ids)})&select=id,user_id`);
  } catch (error) {
    if (optional && isMissingTableError(error)) {
      return { ok: true };
    }
    throw error;
  }

  const list = Array.isArray(existingRows) ? existingRows : [];
  for (const row of list) {
    if (!row || typeof row !== "object") continue;
    const ownerUid = row.user_id !== undefined && row.user_id !== null ? String(row.user_id).trim() : "";
    if (ownerUid && ownerUid !== authUid) {
      return {
        ok: false,
        status: 403,
        errorCode: "FORBIDDEN_USER_SCOPE",
        error: "No podés modificar datos de otro usuario.",
      };
    }
  }
  return { ok: true };
}

async function verifyPayloadExistingOwnership({ supabaseFetchImpl, payload, authUid }) {
  const routineCheck = await verifyPkTableOwnership({
    supabaseFetchImpl,
    tableName: "routines",
    rows: payload.routines,
    authUid,
    optional: false,
  });
  if (!routineCheck.ok) return routineCheck;

  const mealCheck = await verifyPkTableOwnership({
    supabaseFetchImpl,
    tableName: "nutrition_meals",
    rows: payload.nutrition_meals,
    authUid,
    optional: true,
  });
  if (!mealCheck.ok) return mealCheck;

  return { ok: true };
}

function isMissingTableError(error) {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("404") ||
    msg.includes("PGRST205") ||
    msg.includes("42P01") ||
    /could not find the table/i.test(msg) ||
    /does not exist/i.test(msg)
  );
}

async function fetchOptionalTable(fetchFn, path) {
  try {
    const rows = await fetchFn(path);
    return rows || [];
  } catch (error) {
    console.warn(`[state] Optional table query failed (${path}):`, error?.message || error);
    return [];
  }
}

function upsertTable(fetchFn, path, data) {
  return fetchFn(path, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(data),
  });
}

function buildCoreUpserts(fetchFn, payload) {
  const results = [];
  if (payload.profile) {
    results.push(upsertTable(fetchFn, "profiles?on_conflict=id", payload.profile));
  }
  if (Array.isArray(payload.routines) && payload.routines.length > 0) {
    results.push(upsertTable(fetchFn, "routines?on_conflict=id", payload.routines));
  }
  if (Array.isArray(payload.routine_days) && payload.routine_days.length > 0) {
    results.push(upsertTable(fetchFn, "routine_days?on_conflict=id", payload.routine_days));
  }
  if (Array.isArray(payload.routine_exercises) && payload.routine_exercises.length > 0) {
    results.push(upsertTable(fetchFn, "routine_exercises?on_conflict=id", payload.routine_exercises));
  }
  if (Array.isArray(payload.training_history) && payload.training_history.length > 0) {
    results.push(upsertTable(fetchFn, "training_history?on_conflict=user_id,date_key", payload.training_history));
  }
  if (payload.gamification) {
    results.push(upsertTable(fetchFn, "gamification?on_conflict=user_id", payload.gamification));
  }
  if (payload.water_state) {
    results.push(upsertTable(fetchFn, "water_state?on_conflict=user_id", payload.water_state));
  }
  return results;
}

function buildNutritionUpserts(fetchFn, payload) {
  const results = [];
  if (Array.isArray(payload.nutrition_goals) && payload.nutrition_goals.length > 0) {
    results.push(upsertTable(fetchFn, "nutrition_goals?on_conflict=user_id", payload.nutrition_goals));
  }
  if (Array.isArray(payload.nutrition_meals) && payload.nutrition_meals.length > 0) {
    results.push(upsertTable(fetchFn, "nutrition_meals?on_conflict=id", payload.nutrition_meals));
  }
  return results;
}

function createStateHandler({
  supabaseFetchImpl = supabaseFetch,
  hasSupabaseConfigImpl = hasSupabaseConfig,
  authImpl = verifyRequestAuth,
  env,
} = {}) {
  return async function handler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      setCorsHeaders(res, req, CORS_METHODS);
      res.end();
      return;
    }

    const bodyPromise = method === "POST" || method === "PUT" ? jsonBody(req) : null;
    if (bodyPromise) bodyPromise.catch(() => {});

    const resolvedEnv = env || process.env;
    const auth = await authImpl(req, { env: resolvedEnv });
    if (!auth.ok) {
      return sendJson(
        res,
        auth.status,
        { errorCode: auth.errorCode, error: auth.error },
        req,
        CORS_METHODS,
      );
    }

    if (!hasSupabaseConfigImpl()) {
      return sendJson(res, 500, { error: "Supabase server config missing" }, req, CORS_METHODS);
    }

    const authUid = !auth.bypass && auth.user?.id ? String(auth.user.id) : null;

    if (method === "GET") {
      try {
        const uidFilter = authUid ? `user_id=eq.${encodeURIComponent(authUid)}&` : "";
        const profileFilter = authUid ? `id=eq.${encodeURIComponent(authUid)}&` : "";

        const [
          profiles,
          routines,
          history,
          gamification,
          water,
          nutritionGoals,
          nutritionMeals,
        ] = await Promise.all([
          supabaseFetchImpl(`profiles?${profileFilter}select=*`),
          supabaseFetchImpl(`routines?${uidFilter}select=*&order=is_base.desc,created_at.asc`),
          supabaseFetchImpl(`training_history?${uidFilter}select=*&date_key=neq.weightsState&order=date_key.desc&limit=120`),
          supabaseFetchImpl(`gamification?${uidFilter}select=*`),
          supabaseFetchImpl(`water_state?${uidFilter}select=*`),
          fetchOptionalTable(supabaseFetchImpl, `nutrition_goals?${uidFilter}select=*`),
          fetchOptionalTable(
            supabaseFetchImpl,
            `nutrition_meals?${uidFilter}select=*&order=updated_at.desc&limit=200`,
          ),
        ]);

        return sendJson(res, 200, {
          profiles: profiles || [],
          routines: routines || [],
          routine_days: [],
          routine_exercises: [],
          training_history: history || [],
          gamification: gamification || [],
          water_state: water || [],
          nutrition_goals: nutritionGoals,
          nutrition_meals: nutritionMeals,
        }, req, CORS_METHODS);
      } catch (error) {
        return sendJson(res, 500, { error: error.message }, req, CORS_METHODS);
      }
    }

    if (method === "POST") {
      try {
        const body = await bodyPromise;
        const action = body.action || "save";
        let payload = body.payload || body;

        if (action !== "save" && action !== "migrate") {
          return sendJson(res, 400, { error: "Invalid action" }, req, CORS_METHODS);
        }

        if (authUid) {
          const scoped = validateAndScopePayload(payload, authUid);
          if (!scoped.ok) {
            return sendJson(
              res,
              scoped.status,
              { errorCode: scoped.errorCode, error: scoped.error },
              req,
              CORS_METHODS,
            );
          }
          payload = scoped.payload;

          const ownership = await verifyPayloadExistingOwnership({
            supabaseFetchImpl,
            payload,
            authUid,
          });
          if (!ownership.ok) {
            return sendJson(
              res,
              ownership.status,
              { errorCode: ownership.errorCode, error: ownership.error },
              req,
              CORS_METHODS,
            );
          }
        }

        const coreResults = buildCoreUpserts(supabaseFetchImpl, payload);
        const nutritionResults = buildNutritionUpserts(supabaseFetchImpl, payload);

        const [coreSettled, nutritionSettled] = await Promise.all([
          Promise.allSettled(coreResults),
          Promise.allSettled(nutritionResults),
        ]);

        const coreRejected = coreSettled.filter((item) => item.status === "rejected");
        if (coreRejected.length) {
          return sendJson(res, 500, {
            ok: false,
            error: coreRejected[0].reason?.message || "Cloud save failed",
          }, req, CORS_METHODS);
        }

        let nutritionSaved = 0;
        const nutritionErrors = [];
        for (const item of nutritionSettled) {
          if (item.status === "fulfilled") {
            nutritionSaved += 1;
          } else if (isMissingTableError(item.reason)) {
            console.warn("[POST] Nutrition table missing; skipping upsert:", item.reason?.message);
          } else {
            console.warn("[POST] Nutrition upsert warning:", item.reason?.message);
            nutritionErrors.push(item.reason);
          }
        }

        if (nutritionErrors.length && coreSettled.length === 0) {
          return sendJson(res, 500, {
            ok: false,
            error: nutritionErrors[0]?.message || "Nutrition cloud save failed",
          }, req, CORS_METHODS);
        }

        return sendJson(res, 200, { ok: true, saved: coreSettled.length + nutritionSaved }, req, CORS_METHODS);
      } catch (error) {
        return sendJson(res, 500, { error: error.message }, req, CORS_METHODS);
      }
    }

    if (method === "PUT") {
      try {
        const body = await bodyPromise;
        let payload = body.payload || body;

        if (authUid) {
          const scoped = validateAndScopePayload(payload, authUid);
          if (!scoped.ok) {
            return sendJson(
              res,
              scoped.status,
              { errorCode: scoped.errorCode, error: scoped.error },
              req,
              CORS_METHODS,
            );
          }
          payload = scoped.payload;

          const ownership = await verifyPayloadExistingOwnership({
            supabaseFetchImpl,
            payload,
            authUid,
          });
          if (!ownership.ok) {
            return sendJson(
              res,
              ownership.status,
              { errorCode: ownership.errorCode, error: ownership.error },
              req,
              CORS_METHODS,
            );
          }
        }

        console.log("[PUT] payload keys:", Object.keys(payload));
        console.log("[PUT] routines count:", payload.routines?.length);
        console.log("[PUT] routine_days count:", payload.routine_days?.length);
        console.log("[PUT] routine_exercises count:", payload.routine_exercises?.length);

        const coreResults = buildCoreUpserts(supabaseFetchImpl, payload);
        const nutritionResults = buildNutritionUpserts(supabaseFetchImpl, payload);

        const [coreSettled, nutritionSettled] = await Promise.all([
          Promise.allSettled(coreResults),
          Promise.allSettled(nutritionResults),
        ]);

        const coreRejected = coreSettled.filter((item) => item.status === "rejected");
        if (coreRejected.length) {
          coreRejected.forEach((r) => console.error("[PUT] Rejected:", r.reason?.message));
          return sendJson(res, 500, { ok: false, error: coreRejected[0].reason?.message || "Cloud seed failed" }, req, CORS_METHODS);
        }

        let nutritionSeeded = 0;
        for (const item of nutritionSettled) {
          if (item.status === "fulfilled") {
            nutritionSeeded += 1;
          } else if (isMissingTableError(item.reason)) {
            console.warn("[PUT] Nutrition table missing; skipping upsert:", item.reason?.message);
          } else {
            console.warn("[PUT] Nutrition upsert warning:", item.reason?.message);
          }
        }

        return sendJson(res, 200, { ok: true, seeded: coreSettled.length + nutritionSeeded }, req, CORS_METHODS);
      } catch (error) {
        return sendJson(res, 500, { error: error.message }, req, CORS_METHODS);
      }
    }

    return sendJson(res, 405, { error: "Method not allowed" }, req, CORS_METHODS);
  };
}

const handler = createStateHandler();
handler.createStateHandler = createStateHandler;

module.exports = handler;
