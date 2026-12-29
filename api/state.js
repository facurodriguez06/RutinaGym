const { createSupabaseRestClient, hasSupabaseConfig, supabaseFetch } = require("./_supabase");
const { extractBearerToken, setCorsHeaders, sendJson, verifyRequestAuth } = require("./_auth");

const CORS_METHODS = "GET, POST, PUT, DELETE, OPTIONS";

function jsonBody(req) {
  if (typeof req?.json === "function") return req.json();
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

function extractPartnerId(req, body) {
  let queryPartnerId = "";
  if (req?.query && req.query.partner_id !== undefined && req.query.partner_id !== null) {
    queryPartnerId = String(req.query.partner_id).trim();
  } else if (req?.url) {
    try {
      const url = new URL(req.url, "http://localhost");
      queryPartnerId = String(url.searchParams.get("partner_id") || "").trim();
    } catch (_) {
      queryPartnerId = "";
    }
  }

  const bodyPartnerId =
    body && typeof body === "object" && !Array.isArray(body) && body.partner_id !== undefined && body.partner_id !== null
      ? String(body.partner_id).trim()
      : "";

  if (queryPartnerId && bodyPartnerId && queryPartnerId !== bodyPartnerId) {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No podés modificar datos de otro usuario.",
    };
  }

  return { ok: true, partnerId: queryPartnerId || bodyPartnerId };
}

async function verifyProfileIsActive({ supabaseFetchImpl, userId, isSelf = false }) {
  let rows;
  try {
    rows = await supabaseFetchImpl(
      `profiles?id=eq.${encodeURIComponent(userId)}&select=id,status&limit=1`,
    );
  } catch (_) {
    return {
      ok: false,
      status: 503,
      errorCode: "DUO_LINK_VERIFICATION_FAILED",
      error: "No se pudo verificar el vínculo Dúo.",
    };
  }

  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const profile = list.find((row) => row && typeof row === "object");
  if (!profile) {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No tenés permiso para acceder a los datos de este usuario.",
    };
  }

  const status = String(profile.status || "").trim().toLowerCase();
  if (status === "suspended") {
    return {
      ok: false,
      status: 403,
      errorCode: "ACCOUNT_SUSPENDED",
      error: isSelf ? "Tu cuenta fue suspendida." : "La cuenta de tu compañero está suspendida.",
    };
  }
  if (status !== "active") {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No tenés permiso para acceder a los datos de este usuario.",
    };
  }

  return { ok: true };
}

async function verifyActiveDuoPartner({ supabaseFetchImpl, authUid, partnerId, authProfile = null }) {
  if (!authUid || !partnerId || partnerId === authUid) {
    return { ok: true, activePartnerId: null };
  }

  const encodedAuth = encodeURIComponent(authUid);
  const encodedPartner = encodeURIComponent(partnerId);
  let rows;
  try {
    rows = await supabaseFetchImpl(
      `duo_links?status=eq.active&or=(and(user_a.eq.${encodedAuth},user_b.eq.${encodedPartner}),and(user_a.eq.${encodedPartner},user_b.eq.${encodedAuth}))&select=id,user_a,user_b,status&limit=1`,
    );
  } catch (_) {
    return {
      ok: false,
      status: 503,
      errorCode: "DUO_LINK_VERIFICATION_FAILED",
      error: "No se pudo verificar el vínculo Dúo.",
    };
  }

  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const linked = list.some((row) => {
    if (!row || typeof row !== "object") return false;
    if (row.status && String(row.status).trim().toLowerCase() !== "active") return false;
    const a = String(row.user_a || "").trim();
    const b = String(row.user_b || "").trim();
    return (a === authUid && b === partnerId) || (a === partnerId && b === authUid);
  });

  if (!linked) {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No tenés permiso para acceder a los datos de este usuario.",
    };
  }

  if (authProfile && authProfile.status !== undefined && authProfile.status !== null) {
    const selfStatus = String(authProfile.status).trim().toLowerCase();
    if (selfStatus === "suspended") {
      return {
        ok: false,
        status: 403,
        errorCode: "ACCOUNT_SUSPENDED",
        error: "Tu cuenta fue suspendida.",
      };
    }
    if (selfStatus !== "active") {
      return {
        ok: false,
        status: 403,
        errorCode: "FORBIDDEN_USER_SCOPE",
        error: "No tenés permiso para acceder a los datos de este usuario.",
      };
    }
  } else {
    const selfCheck = await verifyProfileIsActive({ supabaseFetchImpl, userId: authUid, isSelf: true });
    if (!selfCheck.ok) return selfCheck;
  }

  const partnerCheck = await verifyProfileIsActive({ supabaseFetchImpl, userId: partnerId, isSelf: false });
  if (!partnerCheck.ok) return partnerCheck;

  return { ok: true, activePartnerId: partnerId };
}

function isAllowedRowUserId(candidate, allowedSet) {
  if (!candidate) return true;
  return allowedSet.has(candidate);
}

function scopeProfileRecord(record, authUid, { hasActiveDuoLink = false } = {}) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { ok: true, value: record };
  }
  const rawId = record.id !== undefined && record.id !== null ? String(record.id).trim() : "";
  if (rawId && rawId !== authUid) {
    return {
      ok: false,
      status: 403,
      errorCode: "FORBIDDEN_USER_SCOPE",
      error: "No podés modificar datos de otro usuario.",
    };
  }
  if (
    hasActiveDuoLink &&
    record.training_mode !== undefined &&
    record.training_mode !== null &&
    String(record.training_mode).trim().toLowerCase() === "solo"
  ) {
    return {
      ok: false,
      status: 409,
      errorCode: "DUO_ACTIVE_UNLINK_FIRST",
      error: "Primero tenés que desvincular tu Dúo activo para volver a modo Solo.",
    };
  }
  const { role: _role, status: _status, ...safeFields } = record;
  return { ok: true, value: { ...safeFields, id: authUid } };
}

function scopeUserRows(rowsOrSingle, authUid, { allowedUserIds, stampIfMissing = true } = {}) {
  if (!rowsOrSingle) return { ok: true, value: rowsOrSingle };

  const allowedSet = new Set(
    Array.isArray(allowedUserIds) && allowedUserIds.length > 0 ? allowedUserIds : [authUid],
  );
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
    if (
      !isAllowedRowUserId(rawUid, allowedSet) ||
      !isAllowedRowUserId(rawAuthUid, allowedSet) ||
      (rawUid && rawAuthUid && rawUid !== rawAuthUid)
    ) {
      return {
        ok: false,
        status: 403,
        errorCode: "FORBIDDEN_USER_SCOPE",
        error: "No podés modificar datos de otro usuario.",
      };
    }
    const targetUid = rawUid || rawAuthUid || authUid;
    if (stampIfMissing || row.user_id !== undefined || row.auth_user_id !== undefined) {
      scoped.push({ ...row, user_id: targetUid, auth_user_id: targetUid });
    } else {
      scoped.push(row);
    }
  }

  return { ok: true, value: isArray ? scoped : scoped[0] };
}

function validateAndScopePayload(payload, authUid, { hasActiveDuoLink = false } = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { ok: true, payload };
  }

  const next = { ...payload };
  delete next.partner_id;

  if (payload.profile !== undefined) {
    if (Array.isArray(payload.profile)) {
      const scopedProfiles = [];
      for (const item of payload.profile) {
        const res = scopeProfileRecord(item, authUid, { hasActiveDuoLink });
        if (!res.ok) return res;
        scopedProfiles.push(res.value);
      }
      next.profile = scopedProfiles;
    } else {
      const res = scopeProfileRecord(payload.profile, authUid, { hasActiveDuoLink });
      if (!res.ok) return res;
      next.profile = res.value;
    }
  }

  // Partner access is strictly READ-ONLY (GET only). POST/PUT writes are ALWAYS authUid-only.
  const workoutAllowedIds = [authUid];
  for (const key of ["routines", "training_history", "gamification", "water_state"]) {
    if (payload[key] !== undefined) {
      const res = scopeUserRows(payload[key], authUid, {
        allowedUserIds: workoutAllowedIds,
        stampIfMissing: true,
      });
      if (!res.ok) return res;
      next[key] = res.value;
    }
  }

  for (const key of ["nutrition_goals", "nutrition_meals"]) {
    if (payload[key] !== undefined) {
      const res = scopeUserRows(payload[key], authUid, {
        allowedUserIds: [authUid],
        stampIfMissing: true,
      });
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

async function verifyPkTableOwnership({
  supabaseFetchImpl,
  tableName,
  rows,
  authUid,
  allowedUserIds,
  optional = false,
}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: true };
  }
  const allowedSet = new Set(
    Array.isArray(allowedUserIds) && allowedUserIds.length > 0 ? allowedUserIds : [authUid],
  );
  const targetOwnerById = new Map();
  for (const row of rows) {
    if (!row || row.id === undefined || row.id === null) continue;
    const id = String(row.id).trim();
    if (!id) continue;
    const rowUid = row.user_id !== undefined && row.user_id !== null ? String(row.user_id).trim() : authUid;
    targetOwnerById.set(id, rowUid || authUid);
  }
  const ids = Array.from(targetOwnerById.keys());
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
    const rowId = row.id !== undefined && row.id !== null ? String(row.id).trim() : "";
    const targetUid = targetOwnerById.get(rowId) || authUid;
    if (ownerUid && (!allowedSet.has(ownerUid) || ownerUid !== targetUid)) {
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
  const workoutAllowedIds = [authUid];
  const routineCheck = await verifyPkTableOwnership({
    supabaseFetchImpl,
    tableName: "routines",
    rows: payload.routines,
    authUid,
    allowedUserIds: workoutAllowedIds,
    optional: false,
  });
  if (!routineCheck.ok) return routineCheck;

  const mealCheck = await verifyPkTableOwnership({
    supabaseFetchImpl,
    tableName: "nutrition_meals",
    rows: payload.nutrition_meals,
    authUid,
    allowedUserIds: [authUid],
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
    const rows = payload.routines.map(({ deleted_at, ...routine }) => routine);
    results.push(upsertTable(fetchFn, "routines?on_conflict=id", rows));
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

async function hasActiveDuoLinkForUser({ supabaseFetchImpl, authUid }) {
  const encodedAuth = encodeURIComponent(authUid);
  let rows;
  try {
    rows = await supabaseFetchImpl(
      `duo_links?status=eq.active&or=(user_a.eq.${encodedAuth},user_b.eq.${encodedAuth})&select=id,user_a,user_b,status&limit=1`,
    );
  } catch (_) {
    return {
      ok: false,
      status: 503,
      errorCode: "DUO_LINK_VERIFICATION_FAILED",
      error: "No se pudo verificar el vínculo Dúo.",
    };
  }
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const hasLink = list.some((row) => {
    if (!row || typeof row !== "object") return false;
    if (row.status && String(row.status).trim().toLowerCase() !== "active") return false;
    const a = String(row.user_a || "").trim();
    const b = String(row.user_b || "").trim();
    return Boolean(a && b && a !== b && (a === authUid || b === authUid));
  });
  return { ok: true, hasLink };
}

function payloadRequestsSoloMode(payload) {
  if (!payload || typeof payload !== "object" || payload.profile === undefined) return false;
  const profiles = Array.isArray(payload.profile) ? payload.profile : [payload.profile];
  return profiles.some(
    (p) =>
      p &&
      typeof p === "object" &&
      p.training_mode !== undefined &&
      p.training_mode !== null &&
      String(p.training_mode).trim().toLowerCase() === "solo",
  );
}

async function resolveAuthorizedPartnerScope({ req, body, authUid, authProfile = null, supabaseFetchImpl }) {
  if (!authUid) {
    return { ok: true, activePartnerId: null };
  }
  const partnerExtract = extractPartnerId(req, body);
  if (!partnerExtract.ok) {
    return partnerExtract;
  }
  return verifyActiveDuoPartner({
    supabaseFetchImpl,
    authUid,
    partnerId: partnerExtract.partnerId,
    authProfile,
  });
}

async function enforceAuthenticatedStateScope({ req, body, payload, authUid, authProfile = null, supabaseFetchImpl }) {
  if (!authUid) {
    return { ok: true, payload };
  }
  const partnerScope = await resolveAuthorizedPartnerScope({
    req,
    body,
    authUid,
    authProfile,
    supabaseFetchImpl,
  });
  if (!partnerScope.ok) return partnerScope;

  let hasActiveDuoLink = Boolean(partnerScope.activePartnerId);
  if (!hasActiveDuoLink && payloadRequestsSoloMode(payload)) {
    const linkCheck = await hasActiveDuoLinkForUser({ supabaseFetchImpl, authUid });
    if (!linkCheck.ok) return linkCheck;
    hasActiveDuoLink = linkCheck.hasLink;
  }

  const scoped = validateAndScopePayload(payload, authUid, { hasActiveDuoLink });
  if (!scoped.ok) return scoped;

  const ownership = await verifyPayloadExistingOwnership({
    supabaseFetchImpl,
    payload: scoped.payload,
    authUid,
  });
  if (!ownership.ok) return ownership;

  return { ok: true, payload: scoped.payload };
}

function createStateHandler({
  supabaseFetchImpl = supabaseFetch,
  hasSupabaseConfigImpl = hasSupabaseConfig,
  authImpl = verifyRequestAuth,
  requireAuth = false,
  supabaseWriteImpl = supabaseFetchImpl,
  env,
} = {}) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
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
    const auth = await authImpl(req, { env: resolvedEnv, requireAuth: requireAuth || method === "DELETE" });
    if (!auth.ok) {
      return sendJson(
        res,
        auth.status,
        { errorCode: auth.errorCode, error: auth.error },
        req,
        CORS_METHODS,
      );
    }

    const authUid = !auth.bypass && auth.user?.id ? String(auth.user.id) : null;
    if (!authUid && (requireAuth || method === "DELETE")) {
      return sendJson(res, 401, { errorCode: "AUTH_REQUIRED", error: "Iniciá sesión para continuar." }, req, CORS_METHODS);
    }

    if (!hasSupabaseConfigImpl()) {
      return sendJson(res, 500, { error: "Supabase server config missing" }, req, CORS_METHODS);
    }

    if (method === "DELETE") {
      const parameters = new URL(req.url, "http://localhost").searchParams;
      const routineId = parameters.get("routine_id") || "";
      if (parameters.has("partner_id")) {
        return sendJson(res, 403, { errorCode: "FORBIDDEN_USER_SCOPE", error: "Solo podés eliminar rutinas propias." }, req, CORS_METHODS);
      }
      if (!/^[a-zA-Z0-9_-]{1,200}$/.test(routineId)) {
        return sendJson(res, 400, { errorCode: "INVALID_ROUTINE_ID", error: "Identificador de rutina inválido." }, req, CORS_METHODS);
      }
      const filters = new URLSearchParams({ id: `eq.${routineId}`, user_id: `eq.${authUid}`, is_base: "eq.false" });
      try {
        const rows = await supabaseWriteImpl(`routines?${filters}`, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ deleted_at: new Date().toISOString(), is_active: false }),
        });
        if (!Array.isArray(rows) || !rows.length) {
          return sendJson(res, 404, { error: "Rutina no disponible." }, req, CORS_METHODS);
        }
        return sendJson(res, 200, { ok: true, deletedRoutineId: routineId }, req, CORS_METHODS);
      } catch (_) {
        return sendJson(res, 502, { error: "No se pudo eliminar la rutina." }, req, CORS_METHODS);
      }
    }

    if (method === "GET") {
      try {
        const partnerScope = await resolveAuthorizedPartnerScope({
          req,
          body: null,
          authUid,
          authProfile: auth.profile || null,
          supabaseFetchImpl,
        });
        if (!partnerScope.ok) {
          return sendJson(
            res,
            partnerScope.status,
            { errorCode: partnerScope.errorCode, error: partnerScope.error },
            req,
            CORS_METHODS,
          );
        }

        const privateUidFilter = authUid ? `user_id=eq.${encodeURIComponent(authUid)}&` : "";
        const workoutUidFilter = authUid
          ? partnerScope.activePartnerId
            ? `user_id=in.(${encodePostgrestInList([authUid, partnerScope.activePartnerId])})&`
            : privateUidFilter
          : "";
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
          supabaseFetchImpl(`routines?${workoutUidFilter}select=*&order=is_base.desc,created_at.asc`),
          supabaseFetchImpl(`training_history?${workoutUidFilter}select=*&date_key=neq.weightsState&order=date_key.desc&limit=120`),
          supabaseFetchImpl(`gamification?${workoutUidFilter}select=*`),
          supabaseFetchImpl(`water_state?${workoutUidFilter}select=*`),
          fetchOptionalTable(supabaseFetchImpl, `nutrition_goals?${privateUidFilter}select=*`),
          fetchOptionalTable(
            supabaseFetchImpl,
            `nutrition_meals?${privateUidFilter}select=*&order=updated_at.desc&limit=200`,
          ),
        ]);

        return sendJson(res, 200, {
          profiles: profiles || [],
          routines: (routines || []).filter(routine => !routine.deleted_at),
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

        const scopeCheck = await enforceAuthenticatedStateScope({
          req,
          body,
          payload,
          authUid,
          authProfile: auth.profile || null,
          supabaseFetchImpl,
        });
        if (!scopeCheck.ok) {
          return sendJson(
            res,
            scopeCheck.status,
            { errorCode: scopeCheck.errorCode, error: scopeCheck.error },
            req,
            CORS_METHODS,
          );
        }
        payload = scopeCheck.payload;

        const coreResults = buildCoreUpserts(supabaseWriteImpl, payload);
        const nutritionResults = buildNutritionUpserts(supabaseWriteImpl, payload);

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

        const scopeCheck = await enforceAuthenticatedStateScope({
          req,
          body,
          payload,
          authUid,
          authProfile: auth.profile || null,
          supabaseFetchImpl,
        });
        if (!scopeCheck.ok) {
          return sendJson(
            res,
            scopeCheck.status,
            { errorCode: scopeCheck.errorCode, error: scopeCheck.error },
            req,
            CORS_METHODS,
          );
        }
        payload = scopeCheck.payload;

        console.log("[PUT] payload keys:", Object.keys(payload));
        console.log("[PUT] routines count:", payload.routines?.length);
        console.log("[PUT] routine_days count:", payload.routine_days?.length);
        console.log("[PUT] routine_exercises count:", payload.routine_exercises?.length);

        const coreResults = buildCoreUpserts(supabaseWriteImpl, payload);
        const nutritionResults = buildNutritionUpserts(supabaseWriteImpl, payload);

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

function createConfiguredStateHandler(env) {
  return (req, res) => {
    const service = createSupabaseRestClient(env);
    const caller = createSupabaseRestClient(env, { token: extractBearerToken(req).token });
    return createStateHandler({
      supabaseFetchImpl: service.supabaseFetch,
      hasSupabaseConfigImpl: service.hasSupabaseConfig,
      supabaseWriteImpl: caller.supabaseFetch,
      requireAuth: true,
      env,
    })(req, res);
  };
}

const handler = (req, res) => createConfiguredStateHandler(process.env)(req, res);
handler.createStateHandler = createStateHandler;
handler.createConfiguredStateHandler = createConfiguredStateHandler;

module.exports = handler;
