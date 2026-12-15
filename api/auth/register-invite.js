"use strict";

const AuthCore = require("../../auth-core");
const { resolveCorsHeaders, sendJson, readJsonBody } = require("../_auth");

const CORS_METHODS = "POST, OPTIONS";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapInviteErrorStatus(errorCode) {
  if (errorCode === "INVITE_REVOKED" || errorCode === "INVITE_EXPIRED") return 403;
  if (errorCode === "INVITE_EXHAUSTED") return 409;
  return 400;
}

function validateRegisterBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, errorCode: "INVALID_BODY", error: "Datos de registro inválidos." };
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { ok: false, status: 400, errorCode: "INVALID_EMAIL", error: "Ingresá un email válido." };
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 6 || password.length > 256) {
    return {
      ok: false,
      status: 400,
      errorCode: "INVALID_PASSWORD",
      error: "La contraseña debe tener al menos 6 caracteres.",
    };
  }

  const rawDisplayName = body.displayName ?? body.display_name;
  const displayName = typeof rawDisplayName === "string" ? rawDisplayName.trim() : "";
  if (!displayName || displayName.length > 60) {
    return {
      ok: false,
      status: 400,
      errorCode: "INVALID_DISPLAY_NAME",
      error: "Ingresá un nombre válido (máximo 60 caracteres).",
    };
  }

  const rawInviteCode = body.inviteCode ?? body.invite_code;
  const codeValidation = AuthCore.validateInviteCodeFormat(rawInviteCode);
  if (!codeValidation.ok) {
    return {
      ok: false,
      status: 400,
      errorCode: codeValidation.errorCode,
      error: codeValidation.message,
    };
  }

  return {
    ok: true,
    email,
    password,
    displayName,
    inviteCode: codeValidation.code,
  };
}

async function inspectInviteStatus({ fetchImpl, supabaseUrl, serviceKey, code }) {
  const cleanCode = String(code || "").trim().toUpperCase();
  try {
    const res = await fetchImpl(
      `${supabaseUrl}/rest/v1/invite_codes?code=eq.${encodeURIComponent(cleanCode)}&select=*&limit=1`,
      {
        method: "GET",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Accept: "application/json",
        },
      },
    );
    if (!res || !res.ok) {
      return {
        status: 502,
        errorCode: "UPSTREAM_ERROR",
        error: "No se pudo validar el código de invitación.",
      };
    }
    const rows = await res.json().catch(() => null);
    const record = Array.isArray(rows) ? rows[0] : rows;
    const check = AuthCore.validateInviteCodeRecord(record || null);
    if (!check.ok) {
      return {
        status: mapInviteErrorStatus(check.errorCode),
        errorCode: check.errorCode,
        error: check.message,
      };
    }
    return {
      status: 409,
      errorCode: "INVITE_EXHAUSTED",
      error: "Este código de invitación alcanzó su límite de usos.",
    };
  } catch (_) {
    return {
      status: 502,
      errorCode: "UPSTREAM_ERROR",
      error: "No se pudo validar el código de invitación.",
    };
  }
}

async function releaseInviteCodeBestEffort({ fetchImpl, supabaseUrl, serviceKey, code }) {
  try {
    const res = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/release_invite_code`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_code: code }),
    });
    if (!res || !res.ok) {
      console.error("[register-invite] Failed to release invite code", code, res?.status);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[register-invite] Error releasing invite code", code, err?.message || err);
    return false;
  }
}

async function executeRegisterInvite({ validated, env, fetchImpl }) {
  const supabaseUrl = String(env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !serviceKey) {
    return { status: 500, body: { error: "Supabase server config missing" } };
  }

  const serviceHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  let consumeRes;
  try {
    consumeRes = await fetchImpl(`${supabaseUrl}/rest/v1/rpc/consume_invite_code`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify({ p_code: validated.inviteCode }),
    });
  } catch (_) {
    return { status: 502, body: { errorCode: "UPSTREAM_ERROR", error: "No se pudo validar el código de invitación." } };
  }

  if (!consumeRes || !consumeRes.ok) {
    return { status: 502, body: { errorCode: "UPSTREAM_ERROR", error: "No se pudo validar el código de invitación." } };
  }

  const consumedPayload = await consumeRes.json().catch(() => null);
  const consumedRow = Array.isArray(consumedPayload) ? consumedPayload[0] : consumedPayload;
  if (!consumedRow) {
    const inspected = await inspectInviteStatus({
      fetchImpl,
      supabaseUrl,
      serviceKey,
      code: validated.inviteCode,
    });
    return { status: inspected.status, body: { errorCode: inspected.errorCode, error: inspected.error } };
  }

  // consume_invite_code increments uses_count prior to RETURNING *; adjust by -1 before checking bounds.
  const preConsumeCheck = AuthCore.validateInviteCodeRecord({
    ...consumedRow,
    uses_count: Math.max(0, Number(consumedRow.uses_count || 1) - 1),
  });
  if (!preConsumeCheck.ok) {
    await releaseInviteCodeBestEffort({ fetchImpl, supabaseUrl, serviceKey, code: validated.inviteCode });
    return {
      status: mapInviteErrorStatus(preConsumeCheck.errorCode),
      body: { errorCode: preConsumeCheck.errorCode, error: preConsumeCheck.message },
    };
  }

  let userRes;
  try {
    userRes = await fetchImpl(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: serviceHeaders,
      body: JSON.stringify({
        email: validated.email,
        password: validated.password,
        email_confirm: true,
        user_metadata: { display_name: validated.displayName },
      }),
    });
  } catch (_) {
    await releaseInviteCodeBestEffort({ fetchImpl, supabaseUrl, serviceKey, code: validated.inviteCode });
    return { status: 502, body: { errorCode: "USER_CREATE_FAILED", error: "No se pudo crear la cuenta." } };
  }

  const userPayload = await userRes.json().catch(() => ({}));
  if (!userRes.ok || !userPayload || !userPayload.id) {
    await releaseInviteCodeBestEffort({ fetchImpl, supabaseUrl, serviceKey, code: validated.inviteCode });
    const rawMsg = String(userPayload?.msg || userPayload?.message || userPayload?.error_description || userPayload?.error || "");
    if (userRes.status === 422 || userRes.status === 409 || /already|exists|registered|duplicate/i.test(rawMsg)) {
      return {
        status: 409,
        body: { errorCode: "EMAIL_ALREADY_EXISTS", error: "Ya existe una cuenta registrada con este email." },
      };
    }
    return {
      status: userRes.status >= 400 && userRes.status < 500 ? userRes.status : 502,
      body: { errorCode: "USER_CREATE_FAILED", error: rawMsg || "No se pudo crear la cuenta." },
    };
  }

  const profileInput = {
    id: userPayload.id,
    display_name: validated.displayName,
    role: "user",
    training_mode: "solo",
    status: "active",
  };

  let profileRes;
  try {
    profileRes = await fetchImpl(`${supabaseUrl}/rest/v1/profiles?on_conflict=id`, {
      method: "POST",
      headers: {
        ...serviceHeaders,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify(profileInput),
    });
  } catch (_) {
    profileRes = null;
  }

  if (!profileRes || !profileRes.ok) {
    try {
      const deleteRes = await fetchImpl(`${supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(userPayload.id)}`, {
        method: "DELETE",
        headers: serviceHeaders,
      });
      if (!deleteRes || !deleteRes.ok) {
        console.error("[register-invite] Compensation failed: could not delete auth user", userPayload.id, deleteRes?.status);
      }
    } catch (err) {
      console.error("[register-invite] Compensation error deleting auth user", userPayload.id, err?.message || err);
    }
    const released = await releaseInviteCodeBestEffort({ fetchImpl, supabaseUrl, serviceKey, code: validated.inviteCode });
    if (!released) {
      console.error("[register-invite] Compensation failed: invite code remains consumed", validated.inviteCode);
    }
    return {
      status: 500,
      body: { errorCode: "PROFILE_CREATE_FAILED", error: "No se pudo crear el perfil de usuario." },
    };
  }

  const profileRows = await profileRes.json().catch(() => null);
  const rawProfile = Array.isArray(profileRows) ? profileRows[0] : profileRows;
  const normalizedProfile = AuthCore.normalizeUserProfile({
    ...(rawProfile && typeof rawProfile === "object" ? rawProfile : profileInput),
    id: userPayload.id,
    display_name: validated.displayName,
  });

  return {
    status: 201,
    body: {
      ok: true,
      user: {
        id: userPayload.id,
        email: userPayload.email || validated.email,
        displayName: validated.displayName,
      },
      profile: normalizedProfile,
    },
  };
}

function createRegisterInviteHandler({ fetchImpl, env } = {}) {
  return async function registerInviteHandler(req, res) {
    const method = (req.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      res.statusCode = 204;
      const headers = resolveCorsHeaders(req, CORS_METHODS);
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      res.end();
      return;
    }

    if (method !== "POST") {
      return sendJson(res, 405, { error: "Método no permitido" }, req, CORS_METHODS);
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      return sendJson(res, error.status || 400, { error: error.message || "JSON inválido" }, req, CORS_METHODS);
    }

    const validated = validateRegisterBody(body);
    if (!validated.ok) {
      return sendJson(
        res,
        validated.status,
        { errorCode: validated.errorCode, error: validated.error },
        req,
        CORS_METHODS,
      );
    }

    const resolvedFetch = fetchImpl || globalThis.fetch;
    if (typeof resolvedFetch !== "function") {
      return sendJson(res, 500, { error: "Fetch API no disponible" }, req, CORS_METHODS);
    }

    const result = await executeRegisterInvite({
      validated,
      env: env || process.env,
      fetchImpl: resolvedFetch,
    });
    return sendJson(res, result.status, result.body, req, CORS_METHODS);
  };
}

const handler = createRegisterInviteHandler();
handler.createRegisterInviteHandler = createRegisterInviteHandler;

module.exports = handler;
