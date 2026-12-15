"use strict";

const crypto = require("crypto");
const DuoCore = require("../../duo-core");
const { resolveCorsHeaders, sendJson, readJsonBody, verifyRequestAuth } = require("../_auth");

const DUO_JOIN_RATE_LIMIT_MAX = 10;
const DUO_JOIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const UINT32_RANGE = 4294967296;

function csprngRandom() {
  return crypto.randomInt(0, UINT32_RANGE) / UINT32_RANGE;
}

function createDuoJoinRateLimiter({
  maxAttempts = DUO_JOIN_RATE_LIMIT_MAX,
  windowMs = DUO_JOIN_RATE_LIMIT_WINDOW_MS,
} = {}) {
  const attemptsByUser = new Map();

  function prune(userId, nowMs) {
    const cutoff = nowMs - windowMs;
    const prev = attemptsByUser.get(userId);
    if (!prev || prev.length === 0) return [];
    const active = prev.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      attemptsByUser.delete(userId);
    } else if (active.length !== prev.length) {
      attemptsByUser.set(userId, active);
    }
    return active;
  }

  return {
    consume(userId, nowMs = Date.now()) {
      const key = String(userId || "").trim();
      if (!key) return { allowed: true, remaining: maxAttempts };
      const active = prune(key, nowMs);
      if (active.length >= maxAttempts) {
        const retryAfterMs = Math.max(0, active[0] + windowMs - nowMs);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.ceil(retryAfterMs / 1000),
        };
      }
      active.push(nowMs);
      attemptsByUser.set(key, active);
      return {
        allowed: true,
        remaining: Math.max(0, maxAttempts - active.length),
      };
    },
    reset() {
      attemptsByUser.clear();
    },
  };
}

const defaultDuoJoinRateLimiter = createDuoJoinRateLimiter();

const JOIN_ERROR_STATUS_MAP = {
  DUO_INVITE_NOT_FOUND: 404,
  DUO_USER_NOT_FOUND: 404,
  ACCOUNT_SUSPENDED: 403,
  DUO_INVITE_USED: 409,
  DUO_ALREADY_LINKED: 409,
  DUO_INVITE_EXPIRED: 400,
  DUO_INVITE_REVOKED: 400,
  DUO_SELF_LINK: 400,
};

function handleCorsOrMethod(req, res, allowedMethod, corsMethods) {
  const method = (req.method || "GET").toUpperCase();
  if (method === "OPTIONS") {
    res.statusCode = 204;
    const headers = resolveCorsHeaders(req, corsMethods);
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.end();
    return { handled: true };
  }
  if (method !== allowedMethod) {
    sendJson(res, 405, { error: "Método no permitido" }, req, corsMethods);
    return { handled: true };
  }
  return { handled: false, method };
}

async function authenticateDuoContext(req, { env, fetchImpl, authImpl } = {}) {
  const resolvedEnv = env || process.env;
  const resolvedFetch = fetchImpl || globalThis.fetch;
  const auth = await (authImpl || verifyRequestAuth)(req, {
    env: resolvedEnv,
    fetchImpl: resolvedFetch,
    requireAuth: true,
  });
  if (!auth.ok) {
    return {
      ok: false,
      status: auth.status,
      body: { errorCode: auth.errorCode, error: auth.error },
    };
  }

  const userId = auth.user?.id ? String(auth.user.id).trim() : "";
  if (!userId) {
    return {
      ok: false,
      status: 401,
      body: { errorCode: "AUTH_REQUIRED", error: "Iniciá sesión para continuar." },
    };
  }

  const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const serviceKey = String(resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!supabaseUrl || !serviceKey) {
    return {
      ok: false,
      status: 500,
      body: { error: "Supabase server config missing" },
    };
  }

  if (typeof resolvedFetch !== "function") {
    return {
      ok: false,
      status: 500,
      body: { error: "Fetch API no disponible" },
    };
  }

  return {
    ok: true,
    userId,
    auth,
    supabaseUrl,
    serviceKey,
    fetchImpl: resolvedFetch,
    serviceHeaders: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  };
}

async function fetchJsonSafe(fetchImpl, url, options) {
  let res;
  try {
    res = await fetchImpl(url, options);
  } catch (_) {
    return { ok: false, networkError: true, status: 502, data: null };
  }
  if (!res) {
    return { ok: false, networkError: true, status: 502, data: null };
  }
  if (res.status === 204) {
    return { ok: res.ok, status: res.status, data: null };
  }
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

async function findActiveDuoLink(ctx) {
  const encodedUid = encodeURIComponent(ctx.userId);
  const url =
    `${ctx.supabaseUrl}/rest/v1/duo_links?status=eq.active` +
    `&or=(user_a.eq.${encodedUid},user_b.eq.${encodedUid})` +
    `&select=id,user_a,user_b,status&limit=1`;

  const res = await fetchJsonSafe(ctx.fetchImpl, url, {
    method: "GET",
    headers: ctx.serviceHeaders,
  });
  if (!res.ok) {
    return {
      ok: false,
      status: 503,
      body: {
        errorCode: "DUO_LINK_VERIFICATION_FAILED",
        error: "No se pudo verificar el vínculo Dúo.",
      },
    };
  }

  const rows = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  const activeLink = rows.find((row) => {
    if (!row || typeof row !== "object") return false;
    if (row.status && String(row.status).trim().toLowerCase() !== "active") return false;
    const a = String(row.user_a || "").trim();
    const b = String(row.user_b || "").trim();
    return Boolean(a && b && a !== b && (a === ctx.userId || b === ctx.userId));
  }) || null;

  const partnerId = activeLink
    ? String(activeLink.user_a).trim() === ctx.userId
      ? String(activeLink.user_b).trim()
      : String(activeLink.user_a).trim()
    : null;

  return { ok: true, link: activeLink, partnerId };
}

async function fetchPartnerSummary(ctx, partnerId) {
  if (!partnerId) return null;
  const url =
    `${ctx.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(partnerId)}` +
    `&select=id,display_name,accent_color,weight_unit,training_mode,status&limit=1`;

  const res = await fetchJsonSafe(ctx.fetchImpl, url, {
    method: "GET",
    headers: ctx.serviceHeaders,
  });
  if (!res.ok) return null;

  const rows = Array.isArray(res.data) ? res.data : res.data ? [res.data] : [];
  const raw = rows[0];
  if (!raw || typeof raw !== "object") return null;
  if (raw.status && String(raw.status).trim().toLowerCase() === "suspended") return null;

  return DuoCore.normalizePartnerSummary({ ...raw, id: raw.id || partnerId });
}

async function executeDuoStatus(ctx, nowMs = Date.now()) {
  const profileUrl =
    `${ctx.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(ctx.userId)}` +
    `&select=id,training_mode,onboarding_completed&limit=1`;

  const [profileRes, linkRes] = await Promise.all([
    fetchJsonSafe(ctx.fetchImpl, profileUrl, { method: "GET", headers: ctx.serviceHeaders }),
    findActiveDuoLink(ctx),
  ]);

  if (!profileRes.ok) {
    return {
      status: 503,
      body: { errorCode: "DUO_STATUS_UNAVAILABLE", error: "No se pudo consultar el estado Dúo." },
    };
  }
  if (!linkRes.ok) {
    return { status: linkRes.status, body: linkRes.body };
  }

  const profileRows = Array.isArray(profileRes.data) ? profileRes.data : profileRes.data ? [profileRes.data] : [];
  const rawProfile = profileRows[0] || ctx.auth.profile || {};
  const trainingMode = String(rawProfile.training_mode || "").trim().toLowerCase() === "duo" ? "duo" : "solo";
  const onboardingCompleted = Boolean(rawProfile.onboarding_completed);

  let partner = null;
  let pendingInvite = null;

  if (linkRes.partnerId) {
    partner = await fetchPartnerSummary(ctx, linkRes.partnerId);
  } else {
    const nowIso = new Date(nowMs).toISOString();
    const inviteUrl =
      `${ctx.supabaseUrl}/rest/v1/duo_invites?creator_user_id=eq.${encodeURIComponent(ctx.userId)}` +
      `&revoked=eq.false&used_at=is.null&expires_at=gt.${encodeURIComponent(nowIso)}` +
      `&select=code,expires_at,revoked,used_by,used_at&order=created_at.desc&limit=1`;

    const inviteRes = await fetchJsonSafe(ctx.fetchImpl, inviteUrl, {
      method: "GET",
      headers: ctx.serviceHeaders,
    });
    if (inviteRes.ok) {
      const invites = Array.isArray(inviteRes.data) ? inviteRes.data : inviteRes.data ? [inviteRes.data] : [];
      const validInvite = invites.find((inv) => {
        if (!inv || typeof inv !== "object") return false;
        if (inv.revoked === true || inv.used_by || inv.used_at) return false;
        const expMs = Date.parse(inv.expires_at);
        return Number.isFinite(expMs) && expMs > nowMs;
      });
      if (validInvite && validInvite.code) {
        pendingInvite = {
          code: validInvite.code,
          expires_at: validInvite.expires_at,
        };
      }
    }
  }

  return {
    status: 200,
    body: {
      training_mode: trainingMode,
      onboarding_completed: onboardingCompleted,
      has_active_link: Boolean(linkRes.link || linkRes.partnerId),
      partner,
      pending_invite: pendingInvite,
    },
  };
}

async function executeDuoOnboarding(ctx, body) {
  const rawMode = body && typeof body === "object" && !Array.isArray(body)
    ? body.training_mode ?? body.trainingMode
    : "";
  const mode = typeof rawMode === "string" ? rawMode.trim().toLowerCase() : "";
  if (mode !== "solo" && mode !== "duo") {
    return {
      status: 400,
      body: {
        errorCode: "INVALID_TRAINING_MODE",
        error: "Modo de entrenamiento inválido. Elegí 'solo' o 'duo'.",
      },
    };
  }

  if (mode === "solo") {
    const linkRes = await findActiveDuoLink(ctx);
    if (!linkRes.ok) {
      return { status: linkRes.status, body: linkRes.body };
    }
    if (linkRes.link) {
      return {
        status: 409,
        body: {
          errorCode: "DUO_ACTIVE_UNLINK_FIRST",
          error: "Primero tenés que desvincular tu Dúo activo para volver a modo Solo.",
        },
      };
    }
  }

  const upsertRes = await fetchJsonSafe(
    ctx.fetchImpl,
    `${ctx.supabaseUrl}/rest/v1/profiles?on_conflict=id`,
    {
      method: "POST",
      headers: {
        ...ctx.serviceHeaders,
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({
        id: ctx.userId,
        training_mode: mode,
        onboarding_completed: true,
      }),
    },
  );

  if (!upsertRes.ok) {
    return {
      status: 502,
      body: {
        errorCode: "DUO_ONBOARDING_FAILED",
        error: "No se pudo guardar el modo de entrenamiento.",
      },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      training_mode: mode,
      onboarding_completed: true,
    },
  };
}

async function executeDuoInvite(ctx, { randomFn, nowMs = Date.now() } = {}) {
  const resolvedRandomFn = typeof randomFn === "function" ? randomFn : csprngRandom;
  const linkRes = await findActiveDuoLink(ctx);
  if (!linkRes.ok) {
    return { status: linkRes.status, body: linkRes.body };
  }
  if (linkRes.link) {
    return {
      status: 409,
      body: {
        errorCode: "DUO_ALREADY_LINKED",
        error: "Ya tenés un vínculo Dúo activo.",
      },
    };
  }

  const revokeUrl =
    `${ctx.supabaseUrl}/rest/v1/duo_invites?creator_user_id=eq.${encodeURIComponent(ctx.userId)}` +
    `&revoked=eq.false&used_at=is.null`;
  const revokeRes = await fetchJsonSafe(ctx.fetchImpl, revokeUrl, {
    method: "PATCH",
    headers: {
      ...ctx.serviceHeaders,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ revoked: true }),
  });

  if (!revokeRes.ok) {
    return {
      status: 502,
      body: {
        errorCode: "DUO_INVITE_FAILED",
        error: "No se pudo preparar el código de invitación Dúo.",
      },
    };
  }

  const expiresAt = new Date(nowMs + DuoCore.DUO_INVITE_TTL_HOURS * 60 * 60 * 1000).toISOString();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = DuoCore.generateDuoInviteCode(resolvedRandomFn);
    const createRes = await fetchJsonSafe(ctx.fetchImpl, `${ctx.supabaseUrl}/rest/v1/duo_invites`, {
      method: "POST",
      headers: {
        ...ctx.serviceHeaders,
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        code,
        creator_user_id: ctx.userId,
        expires_at: expiresAt,
        revoked: false,
      }),
    });

    if (createRes.ok) {
      return {
        status: 201,
        body: {
          ok: true,
          code,
          expires_at: expiresAt,
        },
      };
    }

    if (createRes.status !== 409) {
      break;
    }
  }

  return {
    status: 502,
    body: {
      errorCode: "DUO_INVITE_FAILED",
      error: "No se pudo generar el código de invitación Dúo.",
    },
  };
}

async function executeDuoJoin(
  ctx,
  body,
  { rateLimiter = defaultDuoJoinRateLimiter, nowMs = Date.now() } = {},
) {
  if (rateLimiter && typeof rateLimiter.consume === "function") {
    const rate = rateLimiter.consume(ctx.userId, nowMs);
    if (!rate.allowed) {
      return {
        status: 429,
        body: {
          errorCode: "DUO_RATE_LIMITED",
          error: "Demasiados intentos para unirte a un Dúo. Esperá unos minutos e intentá de nuevo.",
        },
      };
    }
  }

  const rawCode = body && typeof body === "object" && !Array.isArray(body)
    ? body.code ?? body.inviteCode ?? body.invite_code
    : "";
  const validation = DuoCore.validateDuoCodeFormat(rawCode);
  if (!validation.ok) {
    return {
      status: 400,
      body: { errorCode: validation.errorCode, error: validation.message },
    };
  }

  const rpcRes = await fetchJsonSafe(ctx.fetchImpl, `${ctx.supabaseUrl}/rest/v1/rpc/join_duo_with_code`, {
    method: "POST",
    headers: ctx.serviceHeaders,
    body: JSON.stringify({
      p_code: validation.code,
      p_joining_user_id: ctx.userId,
    }),
  });

  if (!rpcRes.ok) {
    return {
      status: 502,
      body: { errorCode: "UPSTREAM_ERROR", error: "No se pudo procesar la vinculación Dúo." },
    };
  }

  const rpcPayload = Array.isArray(rpcRes.data) ? rpcRes.data[0] : rpcRes.data;
  if (!rpcPayload || typeof rpcPayload !== "object") {
    return {
      status: 502,
      body: { errorCode: "UPSTREAM_ERROR", error: "Respuesta inválida al vincular Dúo." },
    };
  }

  if (rpcPayload.ok !== true) {
    const code = rpcPayload.errorCode || "DUO_JOIN_FAILED";
    const status = JOIN_ERROR_STATUS_MAP[code] || 400;
    return {
      status,
      body: {
        errorCode: code,
        error: rpcPayload.error || "No se pudo vincular el Dúo.",
      },
    };
  }

  const partnerId = rpcPayload.user_a && rpcPayload.user_b
    ? String(rpcPayload.user_a).trim() === ctx.userId
      ? String(rpcPayload.user_b).trim()
      : String(rpcPayload.user_a).trim()
    : null;

  const partner = partnerId ? await fetchPartnerSummary(ctx, partnerId) : null;

  return {
    status: 200,
    body: {
      ok: true,
      link_id: rpcPayload.link_id || null,
      training_mode: "duo",
      onboarding_completed: true,
      partner,
    },
  };
}

async function executeDuoUnlink(ctx, nowMs = Date.now()) {
  const linkRes = await findActiveDuoLink(ctx);
  if (!linkRes.ok) {
    return { status: linkRes.status, body: linkRes.body };
  }

  if (linkRes.link) {
    const unlinkedAt = new Date(nowMs).toISOString();
    const linkPatchRes = await fetchJsonSafe(
      ctx.fetchImpl,
      `${ctx.supabaseUrl}/rest/v1/duo_links?id=eq.${encodeURIComponent(linkRes.link.id)}&status=eq.active`,
      {
        method: "PATCH",
        headers: {
          ...ctx.serviceHeaders,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          status: "unlinked",
          unlinked_at: unlinkedAt,
        }),
      },
    );

    if (!linkPatchRes.ok) {
      return {
        status: 502,
        body: { errorCode: "DUO_UNLINK_FAILED", error: "No se pudo desvincular el Dúo." },
      };
    }

    const userIds = Array.from(
      new Set([linkRes.link.user_a, linkRes.link.user_b, ctx.userId].map((v) => String(v || "").trim()).filter(Boolean)),
    );
    const profilesPatchRes = await fetchJsonSafe(
      ctx.fetchImpl,
      `${ctx.supabaseUrl}/rest/v1/profiles?id=in.(${userIds.map((id) => encodeURIComponent(id)).join(",")})`,
      {
        method: "PATCH",
        headers: {
          ...ctx.serviceHeaders,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ training_mode: "solo" }),
      },
    );

    if (!profilesPatchRes.ok) {
      return {
        status: 502,
        body: { errorCode: "DUO_UNLINK_FAILED", error: "No se pudieron actualizar los perfiles." },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        unlinked: true,
        link_id: linkRes.link.id,
        training_mode: "solo",
      },
    };
  }

  const selfPatchRes = await fetchJsonSafe(
    ctx.fetchImpl,
    `${ctx.supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(ctx.userId)}`,
    {
      method: "PATCH",
      headers: {
        ...ctx.serviceHeaders,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ training_mode: "solo" }),
    },
  );

  if (!selfPatchRes.ok) {
    return {
      status: 502,
      body: { errorCode: "DUO_UNLINK_FAILED", error: "No se pudo actualizar el perfil." },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      unlinked: false,
      link_id: null,
      training_mode: "solo",
    },
  };
}

module.exports = {
  DUO_JOIN_RATE_LIMIT_MAX,
  DUO_JOIN_RATE_LIMIT_WINDOW_MS,
  createDuoJoinRateLimiter,
  handleCorsOrMethod,
  authenticateDuoContext,
  readJsonBody,
  sendJson,
  executeDuoStatus,
  executeDuoOnboarding,
  executeDuoInvite,
  executeDuoJoin,
  executeDuoUnlink,
};
