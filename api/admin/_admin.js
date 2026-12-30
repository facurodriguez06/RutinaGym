"use strict";

const AdminCore = require("../../admin-core.js");

const ADMIN_INVITES_PATH = "/api/admin/invite-codes";
const ADMIN_USERS_PATH = "/api/admin/users";
const INVITES_COLLECTION_METHODS = "GET, POST, OPTIONS";
const INVITES_ITEM_METHODS = "PATCH, OPTIONS";
const USERS_COLLECTION_METHODS = "GET, OPTIONS";
const USERS_ITEM_METHODS = "PATCH, OPTIONS";
const MAX_BODY_BYTES = 8192;
const MAX_ROWS = 200;

function extractBearerToken(reqOrRequest) {
  const headers = reqOrRequest?.headers;
  let raw = "";
  if (headers) {
    if (typeof headers.get === "function") {
      raw = String(headers.get("authorization") || "").trim();
    } else if (typeof headers === "object") {
      for (const [k, v] of Object.entries(headers)) {
        if (k.toLowerCase() === "authorization" && v !== undefined && v !== null) {
          raw = String(v).trim();
          break;
        }
      }
    }
  }
  if (!raw) return { present: false, valid: false, token: "" };
  const match = raw.match(/^Bearer\s+(\S+)$/i);
  if (!match || !match[1] || /[\r\n]/.test(match[1])) {
    return { present: true, valid: false, token: "" };
  }
  return { present: true, valid: true, token: match[1] };
}

function result(status, body) {
  return { status, body };
}

function readRoute(request, isItem) {
  const url = new URL(request.url, "http://localhost");
  const method = (request.method || "GET").toUpperCase();
  let param = null;
  if (isItem) {
    const rawSegment = url.pathname.replace(/\/+$/, "").split("/").at(-1) || "";
    try {
      param = decodeURIComponent(rawSegment).trim();
    } catch (_) {
      param = "";
    }
  }
  return { url, method, param };
}

async function requireAdminAuth(request, { env, fetchImpl, authImpl }) {
  const auth = await authImpl(request, { env, fetchImpl, requireAuth: true });
  if (!auth || !auth.ok) {
    return {
      ok: false,
      status: auth?.status || 401,
      errorCode: auth?.errorCode || "AUTH_REQUIRED",
      error: auth?.error || "Iniciá sesión para continuar.",
    };
  }
  const userId = auth.user?.id;
  const { token } = extractBearerToken(request);
  if (!userId || !token) {
    return {
      ok: false,
      status: 401,
      errorCode: "AUTH_REQUIRED",
      error: "Iniciá sesión para continuar.",
    };
  }
  const profileStatus = String(auth.profile?.status || "").trim().toLowerCase();
  if (profileStatus === "suspended") {
    return {
      ok: false,
      status: 403,
      errorCode: "ACCOUNT_SUSPENDED",
      error: "Tu cuenta fue suspendida.",
    };
  }
  if (profileStatus !== "active") {
    return {
      ok: false,
      status: 403,
      errorCode: "ACCOUNT_INACTIVE",
      error: "Tu cuenta no está activa.",
    };
  }
  if (String(auth.profile?.role || "").trim().toLowerCase() !== "admin") {
    return {
      ok: false,
      status: 403,
      errorCode: "ADMIN_REQUIRED",
      error: "Se requieren permisos de administrador.",
    };
  }
  return { ok: true, userId, token, profile: auth.profile };
}

async function executeAdminInvites(request, { env, fetchImpl, authImpl, readBody, isItem = false, randomBytesImpl, nowMs } = {}) {
  const { url, method, param } = readRoute(request, isItem);
  if (method === "OPTIONS") return result(204, null);
  const allowedMethods = isItem ? ["PATCH"] : ["GET", "POST"];
  if (!allowedMethods.includes(method)) {
    return result(405, { error: "Método no permitido" });
  }

  const resolvedEnv = env || {};
  const resolvedFetch = fetchImpl || globalThis.fetch;
  const currentMs = typeof nowMs === "number" ? nowMs : Date.now();

  const admin = await requireAdminAuth(request, { env: resolvedEnv, fetchImpl: resolvedFetch, authImpl });
  if (!admin.ok) {
    return result(admin.status, { errorCode: admin.errorCode, error: admin.error });
  }

  const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const apiKey = String(resolvedEnv.SUPABASE_ANON_KEY || resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !apiKey) {
    return result(503, { errorCode: "ADMIN_CONFIG_MISSING", error: "Configuración de base de datos incompleta." });
  }

  const resource = `${supabaseUrl}/rest/v1/invite_codes`;
  const headers = {
    apikey: apiKey,
    Authorization: `Bearer ${admin.token}`,
    Accept: "application/json",
  };

  if (method === "GET") {
    const query = new URLSearchParams({
      select: "code,label,created_by,max_uses,uses_count,expires_at,revoked,created_at",
      order: "created_at.desc",
      limit: String(MAX_ROWS),
    });
    try {
      const res = await resolvedFetch(`${resource}?${query}`, { method: "GET", headers });
      if (res?.status === 403) {
        return result(403, { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." });
      }
      const data = await res?.json().catch(() => null);
      if (res?.status === 403 || data?.code === "42501") {
        return result(403, { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." });
      }
      if (!res || !res.ok || !Array.isArray(data)) {
        return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron consultar los códigos de invitación." });
      }
      const normalized = data.map((row) => AdminCore.normalizeAdminInviteRow(row, currentMs));
      const filtered = AdminCore.filterInviteCodes(normalized, {
        status: url.searchParams.get("status") || "all",
        query: url.searchParams.get("q") || "",
      }, currentMs);
      return result(200, { invites: filtered });
    } catch (_) {
      return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron consultar los códigos de invitación." });
    }
  }

  if (method === "POST") {
    let body;
    try {
      body = await readBody();
    } catch (error) {
      return result(error.status || 400, { error: error.message || "JSON inválido" });
    }
    const validation = AdminCore.validateCreateInviteInput(body, currentMs);
    if (!validation.ok) {
      return result(400, { errorCode: validation.errorCode, error: validation.error });
    }
    const maxInsertAttempts = 3;
    for (let attempt = 1; attempt <= maxInsertAttempts; attempt += 1) {
      let codes;
      try {
        codes = AdminCore.generateInviteBatch(validation.value.count, { randomBytesImpl });
      } catch (_) {
        return result(500, { errorCode: "INVITE_GENERATION_FAILED", error: "No se pudieron generar códigos seguros." });
      }

      const rowsToInsert = codes.map((code) => ({
        code,
        label: validation.value.label,
        created_by: admin.userId,
        max_uses: validation.value.maxUses,
        expires_at: validation.value.expiresAt,
        revoked: false,
      }));

      try {
        const res = await resolvedFetch(resource, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify(rowsToInsert),
        });
        const data = await res?.json().catch(() => null);
        if (res?.status === 403 || data?.code === "42501") {
          return result(403, { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." });
        }
        if (res?.status === 409 || data?.code === "23505") {
          if (attempt < maxInsertAttempts) continue;
          return result(409, { errorCode: "INVITE_CODE_CONFLICT", error: "Colisión al crear códigos. Intentá nuevamente." });
        }
        if (!res || !res.ok || !Array.isArray(data)) {
          return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron guardar los códigos de invitación." });
        }
        const invites = data.map((row) => AdminCore.normalizeAdminInviteRow(row, currentMs));
        return result(201, { invites });
      } catch (_) {
        return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron guardar los códigos de invitación." });
      }
    }
    return result(409, { errorCode: "INVITE_CODE_CONFLICT", error: "Colisión al crear códigos. Intentá nuevamente." });
  }

  // PATCH item
  const normalizedCode = typeof param === "string" ? param.toUpperCase() : "";
  if (!AdminCore.isValidInviteCodeFormat(normalizedCode)) {
    return result(400, { errorCode: "INVALID_INVITE_CODE", error: "Código de invitación inválido." });
  }
  let body;
  try {
    body = await readBody();
  } catch (error) {
    return result(error.status || 400, { error: error.message || "JSON inválido" });
  }
  const validation = AdminCore.validateRevokeInviteInput(body);
  if (!validation.ok) {
    return result(400, { errorCode: validation.errorCode, error: validation.error });
  }

  try {
    const query = new URLSearchParams({ code: `eq.${normalizedCode}` });
    const res = await resolvedFetch(`${resource}?${query}`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ revoked: validation.value.revoked }),
    });
    const data = await res?.json().catch(() => null);
    if (res?.status === 403 || data?.code === "42501") {
      return result(403, { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." });
    }
    if (!res || !res.ok || !Array.isArray(data)) {
      return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo actualizar el código de invitación." });
    }
    if (data.length === 0) {
      return result(404, { errorCode: "INVITE_NOT_FOUND", error: "Código de invitación no encontrado." });
    }
    return result(200, { invite: AdminCore.normalizeAdminInviteRow(data[0], currentMs) });
  } catch (_) {
    return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo actualizar el código de invitación." });
  }
}

async function executeAdminUsers(request, { env, fetchImpl, authImpl, readBody, isItem = false } = {}) {
  const { url, method, param } = readRoute(request, isItem);
  if (method === "OPTIONS") return result(204, null);
  const allowedMethods = isItem ? ["PATCH"] : ["GET"];
  if (!allowedMethods.includes(method)) {
    return result(405, { error: "Método no permitido" });
  }

  const resolvedEnv = env || {};
  const resolvedFetch = fetchImpl || globalThis.fetch;

  const admin = await requireAdminAuth(request, { env: resolvedEnv, fetchImpl: resolvedFetch, authImpl });
  if (!admin.ok) {
    return result(admin.status, { errorCode: admin.errorCode, error: admin.error });
  }

  const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !serviceKey) {
    return result(503, {
      errorCode: "ADMIN_CONFIG_MISSING",
      error: "Falta configuración privilegiada en el servidor para gestionar cuentas.",
    });
  }

  const resource = `${supabaseUrl}/rest/v1/profiles`;
  const serviceHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    Accept: "application/json",
  };

  if (method === "GET") {
    const query = new URLSearchParams({
      select: "id,display_name,role,status,training_mode,created_at,updated_at",
      order: "created_at.desc",
      limit: String(MAX_ROWS),
    });
    try {
      const res = await resolvedFetch(`${resource}?${query}`, { method: "GET", headers: serviceHeaders });
      const data = await res?.json().catch(() => null);
      if (res?.status === 403 || data?.code === "42501") {
        return result(403, { errorCode: "ADMIN_REQUIRED", error: "Se requieren permisos de administrador." });
      }
      if (!res || !res.ok || !Array.isArray(data)) {
        return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron consultar las cuentas." });
      }
      const normalized = data.map((row) => AdminCore.normalizeAdminProfileRow(row));
      const filtered = AdminCore.filterAdminUsers(normalized, {
        status: url.searchParams.get("status") || "all",
        query: url.searchParams.get("q") || "",
      });
      return result(200, { users: filtered });
    } catch (_) {
      return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudieron consultar las cuentas." });
    }
  }

  // PATCH item: /api/admin/users/:id
  if (!AdminCore.isValidUserId(param)) {
    return result(400, { errorCode: "INVALID_USER_ID", error: "Identificador de usuario inválido." });
  }
  const targetUserId = param.trim().toLowerCase();

  let body;
  try {
    body = await readBody();
  } catch (error) {
    return result(error.status || 400, { error: error.message || "JSON inválido" });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return result(400, { errorCode: "INVALID_STATUS", error: "Se esperaba { status: 'active' | 'suspended' }." });
  }
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "status" || typeof body.status !== "string") {
    return result(400, { errorCode: "INVALID_STATUS", error: "Solo se permite modificar el campo 'status'." });
  }

  let targetProfile;
  try {
    const query = new URLSearchParams({
      id: `eq.${targetUserId}`,
      select: "id,display_name,role,status,training_mode,created_at,updated_at",
    });
    const fetchTarget = await resolvedFetch(`${resource}?${query}`, { method: "GET", headers: serviceHeaders });
    const rows = await fetchTarget?.json().catch(() => null);
    if (!fetchTarget || !fetchTarget.ok || !Array.isArray(rows)) {
      return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo verificar la cuenta objetivo." });
    }
    targetProfile = rows[0] ? AdminCore.normalizeAdminProfileRow(rows[0]) : null;
  } catch (_) {
    return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo verificar la cuenta objetivo." });
  }

  if (!targetProfile) {
    return result(404, { errorCode: "USER_NOT_FOUND", error: "Usuario no encontrado." });
  }

  const transition = AdminCore.validateUserStatusTransition({
    actorUserId: admin.userId,
    targetUser: targetProfile,
    nextStatus: body.status,
  });
  if (!transition.ok) {
    return result(transition.status, { errorCode: transition.errorCode, error: transition.error });
  }
  if (transition.noop) {
    return result(200, { user: targetProfile });
  }

  try {
    const query = new URLSearchParams({
      id: `eq.${targetUserId}`,
      select: "id,display_name,role,status,training_mode,created_at,updated_at",
    });
    if (transition.status === "suspended") {
      // Guard against concurrent promotion to admin between GET and PATCH.
      query.set("role", "neq.admin");
    }
    const patchRes = await resolvedFetch(`${resource}?${query}`, {
      method: "PATCH",
      headers: {
        ...serviceHeaders,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ status: transition.status }),
    });
    const updated = await patchRes?.json().catch(() => null);
    if (!patchRes || !patchRes.ok || !Array.isArray(updated)) {
      return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo actualizar el estado de la cuenta." });
    }
    if (updated.length === 0) {
      if (transition.status === "suspended") {
        return result(409, {
          errorCode: "ADMIN_PROTECTED",
          error: "No se puede suspender una cuenta administradora.",
        });
      }
      return result(404, { errorCode: "USER_NOT_FOUND", error: "Usuario no encontrado." });
    }
    return result(200, { user: AdminCore.normalizeAdminProfileRow(updated[0]) });
  } catch (_) {
    return result(502, { errorCode: "ADMIN_UPSTREAM_ERROR", error: "No se pudo actualizar el estado de la cuenta." });
  }
}

module.exports = {
  ADMIN_INVITES_PATH,
  ADMIN_USERS_PATH,
  INVITES_COLLECTION_METHODS,
  INVITES_ITEM_METHODS,
  USERS_COLLECTION_METHODS,
  USERS_ITEM_METHODS,
  MAX_BODY_BYTES,
  requireAdminAuth,
  executeAdminInvites,
  executeAdminUsers,
};
