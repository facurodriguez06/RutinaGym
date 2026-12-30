import AuthCore from "../../auth-core.js";

const DEFAULT_CORS_METHODS = "GET, POST, PUT, DELETE, OPTIONS";
const DEFAULT_MAX_AUTH_BODY_BYTES = 64 * 1024;

function extractOriginHeader(reqOrOrigin) {
  if (typeof reqOrOrigin === "string") {
    return reqOrOrigin.trim();
  }
  if (!reqOrOrigin || typeof reqOrOrigin !== "object") {
    return "";
  }
  const headers = reqOrOrigin.headers;
  if (!headers) {
    return "";
  }
  if (typeof headers.get === "function") {
    return String(headers.get("origin") || "").trim();
  }
  if (typeof headers === "object") {
    return String(headers.origin || headers.Origin || "").trim();
  }
  return "";
}

export function resolveCorsHeaders(reqOrOrigin, methods = DEFAULT_CORS_METHODS, extraAllowedOrigins) {
  const origin = extractOriginHeader(reqOrOrigin);
  const headers = {
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Access-Control-Allow-Methods": methods || DEFAULT_CORS_METHODS,
  };

  if (!origin) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (AuthCore.isAllowedCorsOrigin(origin, extraAllowedOrigins)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

export function jsonResponse(status, body, reqOrOrigin, methods = DEFAULT_CORS_METHODS) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...resolveCorsHeaders(reqOrOrigin, methods),
    },
  });
}

export function extractBearerToken(request) {
  const raw = request?.headers?.get ? String(request.headers.get("authorization") || "").trim() : "";
  if (!raw) return { present: false, valid: false, token: "" };
  const match = raw.match(/^Bearer\s+(\S+)$/i);
  if (!match || !match[1] || /[\r\n]/.test(match[1])) {
    return { present: true, valid: false, token: "" };
  }
  return { present: true, valid: true, token: match[1] };
}

export async function readJsonBody(request, maxBytes = DEFAULT_MAX_AUTH_BODY_BYTES) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    const err = new Error("Payload demasiado grande");
    err.status = 413;
    throw err;
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch (_) {
    const err = new Error("JSON inválido");
    err.status = 400;
    throw err;
  }

  if (new TextEncoder().encode(rawText).length > maxBytes) {
    const err = new Error("Payload demasiado grande");
    err.status = 413;
    throw err;
  }

  if (!rawText.trim()) return {};
  try {
    return JSON.parse(rawText);
  } catch (_) {
    const err = new Error("JSON inválido");
    err.status = 400;
    throw err;
  }
}

export async function verifyRequestAuth(request, { env = {}, fetchImpl, requireAuth = false } = {}) {
  const resolvedEnv = env || {};
  const authEnforced = Boolean(
    requireAuth || String(resolvedEnv.AUTH_REQUIRED || "").trim().toLowerCase() === "true",
  );

  const bearer = extractBearerToken(request);
  if (!bearer.present) {
    if (authEnforced) {
      return {
        ok: false,
        status: 401,
        errorCode: "AUTH_REQUIRED",
        error: "Iniciá sesión para continuar.",
      };
    }
    return { ok: true, bypass: true, user: null, profile: null };
  }

  if (!bearer.valid) {
    return {
      ok: false,
      status: 401,
      errorCode: "INVALID_TOKEN",
      error: "Sesión inválida o expirada.",
    };
  }

  const supabaseUrl = String(resolvedEnv.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const anonKey = String(resolvedEnv.SUPABASE_ANON_KEY || "").trim();
  const serviceKey = String(resolvedEnv.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const authApiKey = anonKey || serviceKey;
  const resolvedFetch = fetchImpl || globalThis.fetch;

  if (!supabaseUrl || !authApiKey || typeof resolvedFetch !== "function") {
    return {
      ok: false,
      status: 500,
      errorCode: "AUTH_CONFIG_MISSING",
      error: "Configuración de autenticación incompleta.",
    };
  }

  let userRes;
  try {
    userRes = await resolvedFetch(`${supabaseUrl}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearer.token}`,
        apikey: authApiKey,
      },
    });
  } catch (_) {
    return {
      ok: false,
      status: 401,
      errorCode: "INVALID_TOKEN",
      error: "Sesión inválida o expirada.",
    };
  }

  if (!userRes || !userRes.ok) {
    return {
      ok: false,
      status: 401,
      errorCode: "INVALID_TOKEN",
      error: "Sesión inválida o expirada.",
    };
  }

  let user;
  try {
    user = await userRes.json();
  } catch (_) {
    user = null;
  }

  if (!user || typeof user !== "object" || !user.id) {
    return {
      ok: false,
      status: 401,
      errorCode: "INVALID_TOKEN",
      error: "Sesión inválida o expirada.",
    };
  }

  let normalizedProfile = null;
  const profileKey = serviceKey || anonKey;
  const profileAuth = serviceKey || bearer.token;
  try {
    const profileUrl = `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,display_name,role,status,theme_mode,accent_color,training_mode,weight_unit`;
    const profileRes = await resolvedFetch(profileUrl, {
      method: "GET",
      headers: {
        apikey: profileKey,
        Authorization: `Bearer ${profileAuth}`,
        Accept: "application/json",
      },
    });

    if (!profileRes) {
      return {
        ok: false,
        status: 503,
        errorCode: "AUTH_PROFILE_UNAVAILABLE",
        error: "No se pudo verificar el estado de la cuenta.",
      };
    }

    if (!profileRes.ok) {
      if (profileRes.status !== 404) {
        return {
          ok: false,
          status: 503,
          errorCode: "AUTH_PROFILE_UNAVAILABLE",
          error: "No se pudo verificar el estado de la cuenta.",
        };
      }
    } else {
      const rows = await profileRes.json().catch(() => null);
      const rawProfile = Array.isArray(rows) ? rows[0] : rows;
      if (rawProfile && typeof rawProfile === "object") {
        const normalizedStatus = String(rawProfile.status || "").trim().toLowerCase();
        if (normalizedStatus === "suspended") {
          return {
            ok: false,
            status: 403,
            errorCode: "ACCOUNT_SUSPENDED",
            error: "Tu cuenta fue suspendida.",
          };
        }
        if (normalizedStatus && normalizedStatus !== "active") {
          return {
            ok: false,
            status: 403,
            errorCode: "ACCOUNT_INACTIVE",
            error: "Tu cuenta no está activa.",
          };
        }
        normalizedProfile = AuthCore.normalizeUserProfile({
          ...rawProfile,
          id: rawProfile.id || user.id,
        });
      }
    }
  } catch (_) {
    return {
      ok: false,
      status: 503,
      errorCode: "AUTH_PROFILE_UNAVAILABLE",
      error: "No se pudo verificar el estado de la cuenta.",
    };
  }

  return {
    ok: true,
    bypass: false,
    user,
    profile: normalizedProfile,
  };
}
