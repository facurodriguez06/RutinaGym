"use strict";

const { validateCustomExercise } = require("../../catalog-core");
const { extractBearerToken } = require("../_auth");

const CUSTOM_EXERCISES_PATH = "/api/exercises/custom";
const COLLECTION_METHODS = "GET, POST, OPTIONS";
const ITEM_METHODS = "PATCH, DELETE, OPTIONS";
const MAX_EXERCISES = 200;
const MAX_BODY_BYTES = 8192;
const CUSTOM_ID = /^custom-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const COLUMNS = {
  name: "name",
  muscleGroup: "muscle_group",
  equipment: "equipment",
  movementPattern: "movement_pattern",
  notes: "notes",
  defaultSets: "default_sets",
  defaultReps: "default_reps",
  defaultRestSec: "default_rest_sec",
};

function serializeExercise(row) {
  return {
    id: row.id,
    source: "custom",
    archived: row.archived,
    ...Object.fromEntries(Object.entries(COLUMNS).map(([key, column]) => [key, row[column]])),
  };
}

function result(status, body) {
  return { status, body };
}

function invalidFields(message = "Los campos del ejercicio son inválidos.") {
  return result(400, { errorCode: "INVALID_EXERCISE", error: message });
}

function upstreamFailure() {
  return result(502, { errorCode: "CUSTOM_EXERCISE_UNAVAILABLE", error: "No se pudo guardar o consultar el ejercicio." });
}

function notFound() {
  return result(404, { errorCode: "CUSTOM_EXERCISE_NOT_FOUND", error: "Ejercicio personalizado no encontrado." });
}

function readRoute(request, isItem) {
  const url = new URL(request.url, "http://localhost");
  const method = (request.method || "GET").toUpperCase();
  const id = isItem ? url.pathname.replace(/\/$/, "").split("/").at(-1) : null;
  return { url, method, id };
}

async function executeCustomExercise(request, { env, fetchImpl, authImpl, readBody, isItem }) {
  const { url, method, id } = readRoute(request, isItem);
  if (method === "OPTIONS") return result(204, null);
  if (!(isItem ? ["PATCH", "DELETE"] : ["GET", "POST"]).includes(method)) {
    return result(405, { error: "Método no permitido" });
  }

  const auth = await authImpl(request, { env, fetchImpl, requireAuth: true });
  if (!auth.ok) return result(auth.status, { errorCode: auth.errorCode, error: auth.error });

  const userId = auth.user?.id;
  const { token } = extractBearerToken(request);
  if (!userId || !token) {
    return result(401, { errorCode: "AUTH_REQUIRED", error: "Iniciá sesión para continuar." });
  }
  if (isItem && !CUSTOM_ID.test(id)) return notFound();

  const supabaseUrl = String(env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const apiKey = String(env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !apiKey) return upstreamFailure();

  const filters = new URLSearchParams({ user_id: `eq.${userId}` });
  if (id) filters.set("id", `eq.${id}`);
  if (method === "GET") {
    filters.set("order", "name.asc,id.asc");
    filters.set("limit", MAX_EXERCISES);
    if (url.searchParams.get("includeArchived") !== "true") filters.set("archived", "eq.false");
  }

  let row;
  if (method === "POST" || method === "PATCH") {
    let input;
    try {
      input = await readBody();
    } catch (error) {
      return result(error.status || 400, { error: error.message || "JSON inválido" });
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) return invalidFields();
    const fields = Object.keys(input);
    if (fields.some(key => !Object.hasOwn(COLUMNS, key))) return invalidFields();

    // Fields are independently validated. PATCH transmits only supplied columns.
    // This keeps concurrent edits to different columns from overwriting each other.
    const validationInput = method === "PATCH"
      ? { name: "Ejercicio", muscleGroup: "core", equipment: "otro", ...input }
      : input;
    if (method === "PATCH" && fields.length === 0) return invalidFields();
    const validation = validateCustomExercise(validationInput);
    if (!validation.ok) return invalidFields(validation.error);
    const selected = method === "PATCH" ? fields : Object.keys(COLUMNS);
    row = Object.fromEntries(selected.map(key => [COLUMNS[key], validation.value[key]]));
    if (method === "POST") {
      row.id = `custom-${globalThis.crypto.randomUUID()}`;
      row.user_id = userId;
    }
  }

  const resource = `${supabaseUrl}/rest/v1/custom_exercises`;
  const target = method === "POST" ? resource : `${resource}?${filters}`;
  try {
    const response = await fetchImpl(target, {
      method,
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        Prefer: "return=representation",
      },
      body: row ? JSON.stringify(row) : undefined,
    });
    const data = await response.json();
    if (data?.code === "VCR01" && method === "POST") {
      return result(409, { errorCode: "CUSTOM_EXERCISE_LIMIT", error: `El límite es de ${MAX_EXERCISES} ejercicios personalizados.` });
    }
    if (response.status === 403) {
      return result(403, { errorCode: "FORBIDDEN_EXERCISE", error: "No tenés permiso para realizar esta operación." });
    }
    if (!response.ok || !Array.isArray(data)) return upstreamFailure();
    const owned = data.filter(row => row?.user_id === userId);
    if (method === "GET") return result(200, { exercises: owned.map(serializeExercise) });
    if (!owned.length) return isItem ? notFound() : upstreamFailure();
    return result(method === "POST" ? 201 : 200, { exercise: serializeExercise(owned[0]) });
  } catch (_) {
    return upstreamFailure();
  }
}

module.exports = {
  CUSTOM_EXERCISES_PATH,
  COLLECTION_METHODS,
  ITEM_METHODS,
  MAX_BODY_BYTES,
  executeCustomExercise,
};
