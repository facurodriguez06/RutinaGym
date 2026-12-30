"use strict";

const AuthCore = require("../auth-core");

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

function resolveCorsHeaders(reqOrOrigin, methods = DEFAULT_CORS_METHODS, extraAllowedOrigins) {
  const origin = extractOriginHeader(reqOrOrigin);
  const extraHosts = extraAllowedOrigins !== undefined
    ? extraAllowedOrigins
    : typeof process !== "undefined" ? process.env?.CORS_ALLOWED_ORIGINS : undefined;
  const headers = {
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Access-Control-Allow-Methods": methods || DEFAULT_CORS_METHODS,
  };

  if (!origin) {
    headers["Access-Control-Allow-Origin"] = "*";
  } else if (AuthCore.isAllowedCorsOrigin(origin, extraHosts)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}

function setCorsHeaders(res, reqOrOrigin, methods = DEFAULT_CORS_METHODS, extraAllowedOrigins) {
  const headers = resolveCorsHeaders(reqOrOrigin, methods, extraAllowedOrigins);
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }
}

function sendJson(res, status, body, reqOrOrigin, methods = DEFAULT_CORS_METHODS, extraAllowedOrigins) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  setCorsHeaders(res, reqOrOrigin, methods, extraAllowedOrigins);
  res.end(JSON.stringify(body));
}

function extractHeaderValue(reqOrRequest, headerName) {
  const headers = reqOrRequest?.headers;
  if (!headers) return "";
  if (typeof headers.get === "function") {
    return String(headers.get(headerName) || "").trim();
  }
  if (typeof headers === "object") {
    const lower = headerName.toLowerCase();
    for (const [k, v] of Object.entries(headers)) {
      if (k.toLowerCase() === lower && v !== undefined && v !== null) {
        return String(v).trim();
      }
    }
  }
  return "";
}

function extractBearerToken(reqOrRequest) {
  const raw = extractHeaderValue(reqOrRequest, "authorization");
  if (!raw) return { present: false, valid: false, token: "" };
  const match = raw.match(/^Bearer\s+(\S+)$/i);
  if (!match || !match[1] || /[\r\n]/.test(match[1])) {
    return { present: true, valid: false, token: "" };
  }
  return { present: true, valid: true, token: match[1] };
}

function readJsonBody(req, maxBytes = DEFAULT_MAX_AUTH_BODY_BYTES, { destroyOnLimit = true } = {}) {
  if (req && req.body !== undefined) {
    if (req.body === null) return Promise.resolve({});
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
        const err = new Error("Payload demasiado grande");
        err.status = 413;
        return Promise.reject(err);
      }
      try {
        return Promise.resolve(req.body.trim() ? JSON.parse(req.body) : {});
      } catch (_) {
        const err = new Error("JSON inválido");
        err.status = 400;
        return Promise.reject(err);
      }
    }
    if (typeof req.body === "object") {
      return Promise.resolve(req.body);
    }
    const err = new Error("JSON inválido");
    err.status = 400;
    return Promise.reject(err);
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        settled = true;
        if (destroyOnLimit && typeof req.destroy === "function") req.destroy();
        const err = new Error("Payload demasiado grande");
        err.status = 413;
        reject(err);
        return;
      }
      chunks.push(buf);
    });

    req.on("end", () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        const err = new Error("JSON inválido");
        err.status = 400;
        reject(err);
      }
    });

    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function verifyRequestAuth(reqOrRequest, { env, fetchImpl, requireAuth = false } = {}) {
  const resolvedEnv = env || (typeof process !== "undefined" ? process.env : {});
  const authEnforced = Boolean(
    requireAuth || String(resolvedEnv.AUTH_REQUIRED || "").trim().toLowerCase() === "true",
  );

  const bearer = extractBearerToken(reqOrRequest);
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

module.exports = {
  resolveCorsHeaders,
  setCorsHeaders,
  sendJson,
  extractBearerToken,
  readJsonBody,
  verifyRequestAuth,
};
