const { hasSupabaseConfig, supabaseFetch } = require("./_supabase");

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  setCorsHeaders(res);
  res.end(JSON.stringify(body));
}

function jsonBody(req) {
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
} = {}) {
  return async function handler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      setCorsHeaders(res);
      res.end();
      return;
    }

    if (!hasSupabaseConfigImpl()) {
      return sendJson(res, 500, { error: "Supabase server config missing" });
    }

    if (method === "GET") {
      try {
        const [
          profiles,
          routines,
          history,
          gamification,
          water,
          nutritionGoals,
          nutritionMeals,
        ] = await Promise.all([
          supabaseFetchImpl("profiles?select=*"),
          supabaseFetchImpl("routines?select=*&order=is_base.desc,created_at.asc"),
          supabaseFetchImpl("training_history?select=*&date_key=neq.weightsState&order=date_key.desc&limit=120"),
          supabaseFetchImpl("gamification?select=*"),
          supabaseFetchImpl("water_state?select=*"),
          fetchOptionalTable(supabaseFetchImpl, "nutrition_goals?select=*"),
          fetchOptionalTable(
            supabaseFetchImpl,
            "nutrition_meals?select=*&order=updated_at.desc&limit=200",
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
        });
      } catch (error) {
        return sendJson(res, 500, { error: error.message });
      }
    }

    if (method === "POST") {
      try {
        const body = await jsonBody(req);
        const action = body.action || "save";
        const payload = body.payload || body;

        if (action !== "save" && action !== "migrate") {
          return sendJson(res, 400, { error: "Invalid action" });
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
          });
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
          });
        }

        return sendJson(res, 200, { ok: true, saved: coreSettled.length + nutritionSaved });
      } catch (error) {
        return sendJson(res, 500, { error: error.message });
      }
    }

    if (method === "PUT") {
      try {
        const body = await jsonBody(req);
        const payload = body.payload || body;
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
          return sendJson(res, 500, { ok: false, error: coreRejected[0].reason?.message || "Cloud seed failed" });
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

        return sendJson(res, 200, { ok: true, seeded: coreSettled.length + nutritionSeeded });
      } catch (error) {
        return sendJson(res, 500, { error: error.message });
      }
    }

    return sendJson(res, 405, { error: "Method not allowed" });
  };
}

const handler = createStateHandler();
handler.createStateHandler = createStateHandler;

module.exports = handler;
