(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.AdminCore = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  const INVITE_CODE_PREFIX = "VIGOR";
  const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 chars (no modulo bias with byte & 31)
  const MAX_BATCH_COUNT = 20;
  const MAX_USES_LIMIT = 1000;
  const MAX_EXPIRES_DAYS = 365;
  const MAX_LABEL_LENGTH = 80;
  const ALLOWED_TARGET_STATUSES = Object.freeze(["active", "suspended"]);
  const ALLOWED_INVITE_FILTERS = Object.freeze(["all", "active", "revoked", "expired", "exhausted"]);
  const ALLOWED_USER_FILTERS = Object.freeze(["all", "active", "pending", "suspended", "admin"]);
  const INVITE_CODE_RE = /^[A-Za-z0-9_-]{4,32}$/;
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const UNSAFE_TEXT_RE = /[<>]/;
  const CTRL_CHAR_RE = /[\u0000-\u001f\u007f]/;

  function defaultRandomBytes(length) {
    const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : null;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== "function") {
      throw new Error("Secure Web Crypto API is unavailable.");
    }
    const bytes = new Uint8Array(length);
    cryptoObj.getRandomValues(bytes);
    return bytes;
  }

  function generateSecureInviteCode(options) {
    const opts = options && typeof options === "object" ? options : {};
    const rawPrefix = typeof opts.prefix === "string" ? opts.prefix.trim().toUpperCase() : INVITE_CODE_PREFIX;
    const prefix = /^[A-Z0-9]{2,12}$/.test(rawPrefix) ? rawPrefix : INVITE_CODE_PREFIX;
    const randomBytesImpl = typeof opts.randomBytesImpl === "function" ? opts.randomBytesImpl : defaultRandomBytes;
    const bytes = randomBytesImpl(8);
    if (!bytes || bytes.length < 8) {
      throw new Error("randomBytesImpl must return at least 8 bytes.");
    }
    let partA = "";
    let partB = "";
    for (let i = 0; i < 4; i += 1) {
      partA += INVITE_CODE_ALPHABET[Number(bytes[i]) & 31];
      partB += INVITE_CODE_ALPHABET[Number(bytes[i + 4]) & 31];
    }
    return `${prefix}-${partA}-${partB}`;
  }

  function generateInviteBatch(count, options) {
    const numericCount = Number(count);
    if (!Number.isInteger(numericCount) || numericCount < 1 || numericCount > MAX_BATCH_COUNT) {
      throw new Error(`Batch count must be an integer between 1 and ${MAX_BATCH_COUNT}.`);
    }
    const seen = new Set();
    const codes = [];
    const maxAttempts = numericCount * 10 + 10;
    let attempts = 0;
    while (codes.length < numericCount) {
      attempts += 1;
      if (attempts > maxAttempts) {
        throw new Error("Unable to generate unique invite codes.");
      }
      const code = generateSecureInviteCode(options);
      if (!seen.has(code)) {
        seen.add(code);
        codes.push(code);
      }
    }
    return codes;
  }

  function isValidInviteCodeFormat(code) {
    return typeof code === "string" && INVITE_CODE_RE.test(code.trim());
  }

  function isValidUserId(id) {
    return typeof id === "string" && UUID_RE.test(id.trim());
  }

  function parseTimestampMs(value) {
    if (value === null || value === undefined || value === "") return NaN;
    if (value instanceof Date) return value.getTime();
    if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
    if (typeof value === "string") return Date.parse(value.trim());
    return NaN;
  }

  function computeInviteStatus(record, nowMs = Date.now()) {
    if (!record || typeof record !== "object") return "revoked";
    if (record.revoked === true) return "revoked";
    const expiresRaw = record.expiresAt !== undefined ? record.expiresAt : record.expires_at;
    if (expiresRaw !== null && expiresRaw !== undefined && expiresRaw !== "") {
      const expiresMs = parseTimestampMs(expiresRaw);
      if (Number.isFinite(expiresMs) && expiresMs <= nowMs) return "expired";
    }
    const usesCount = Number(record.usesCount !== undefined ? record.usesCount : record.uses_count || 0);
    const maxUses = Number(record.maxUses !== undefined ? record.maxUses : (record.max_uses ?? 1));
    if (Number.isFinite(usesCount) && Number.isFinite(maxUses) && usesCount >= maxUses) {
      return "exhausted";
    }
    return "active";
  }

  function normalizeAdminInviteRow(row, nowMs = Date.now()) {
    const src = row && typeof row === "object" ? row : {};
    const code = typeof src.code === "string" ? src.code.trim().toUpperCase() : "";
    const label = typeof src.label === "string" ? src.label.trim() : "";
    const maxUsesRaw = src.max_uses !== undefined ? src.max_uses : src.maxUses;
    const usesCountRaw = src.uses_count !== undefined ? src.uses_count : src.usesCount;
    const maxUses = Number.isInteger(Number(maxUsesRaw)) && Number(maxUsesRaw) > 0 ? Number(maxUsesRaw) : 1;
    const usesCount = Number.isInteger(Number(usesCountRaw)) && Number(usesCountRaw) >= 0 ? Number(usesCountRaw) : 0;
    const expiresAt = src.expires_at !== undefined ? src.expires_at : (src.expiresAt ?? null);
    const createdBy = src.created_by !== undefined ? src.created_by : (src.createdBy ?? null);
    const createdAt = src.created_at !== undefined ? src.created_at : (src.createdAt ?? null);
    const revoked = Boolean(src.revoked);
    const normalized = {
      code,
      label,
      maxUses,
      usesCount,
      expiresAt: expiresAt || null,
      revoked,
      createdBy: createdBy || null,
      createdAt: createdAt || null,
    };
    normalized.status = computeInviteStatus(normalized, nowMs);
    return normalized;
  }

  function normalizeAdminProfileRow(row) {
    const src = row && typeof row === "object" ? row : {};
    const rawRole = typeof src.role === "string" ? src.role.trim().toLowerCase() : "";
    const rawStatus = typeof src.status === "string" ? src.status.trim().toLowerCase() : "";
    const rawMode = typeof src.training_mode === "string"
      ? src.training_mode.trim().toLowerCase()
      : (typeof src.trainingMode === "string" ? src.trainingMode.trim().toLowerCase() : "");
    const status = rawStatus === "active"
      ? "active"
      : rawStatus === "suspended"
        ? "suspended"
        : "pending";
    return {
      id: typeof src.id === "string" ? src.id.trim() : "",
      displayName: String(src.display_name ?? src.displayName ?? "").trim() || "Atleta",
      role: rawRole === "admin" ? "admin" : "user",
      status,
      trainingMode: rawMode === "duo" ? "duo" : "solo",
      createdAt: src.created_at ?? src.createdAt ?? null,
      updatedAt: src.updated_at ?? src.updatedAt ?? null,
    };
  }

  function filterInviteCodes(records, options, nowMs = Date.now()) {
    const list = Array.isArray(records) ? records : [];
    const opts = options && typeof options === "object" ? options : {};
    const rawStatus = typeof opts.status === "string" ? opts.status.trim().toLowerCase() : "all";
    const statusFilter = ALLOWED_INVITE_FILTERS.includes(rawStatus) ? rawStatus : "all";
    const query = typeof opts.query === "string" ? opts.query.trim().toLowerCase() : "";

    return list.filter((item) => {
      if (!item || typeof item !== "object") return false;
      const itemStatus = item.status || computeInviteStatus(item, nowMs);
      if (statusFilter !== "all" && itemStatus !== statusFilter) return false;
      if (query) {
        const codeText = String(item.code || "").toLowerCase();
        const labelText = String(item.label || "").toLowerCase();
        if (!codeText.includes(query) && !labelText.includes(query)) return false;
      }
      return true;
    });
  }

  function filterAdminUsers(records, options) {
    const list = Array.isArray(records) ? records : [];
    const opts = options && typeof options === "object" ? options : {};
    const rawStatus = typeof opts.status === "string" ? opts.status.trim().toLowerCase() : "all";
    const statusFilter = ALLOWED_USER_FILTERS.includes(rawStatus) ? rawStatus : "all";
    const query = typeof opts.query === "string" ? opts.query.trim().toLowerCase() : "";

    return list.filter((item) => {
      if (!item || typeof item !== "object") return false;
      if (statusFilter === "admin") {
        if (item.role !== "admin") return false;
      } else if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (query) {
        const nameText = String(item.displayName || "").toLowerCase();
        const idText = String(item.id || "").toLowerCase();
        if (!nameText.includes(query) && !idText.includes(query)) return false;
      }
      return true;
    });
  }

  function failInput(errorCode, error) {
    return { ok: false, errorCode, error };
  }

  function parseBoundedInt(value, min, max) {
    if (typeof value === "number") {
      return Number.isInteger(value) && value >= min && value <= max ? value : null;
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
      const n = Number(value.trim());
      return Number.isInteger(n) && n >= min && n <= max ? n : null;
    }
    return null;
  }

  function validateCreateInviteInput(body, nowMs = Date.now()) {
    if (body === undefined || body === null) {
      return { ok: true, value: { count: 1, label: "", maxUses: 1, expiresAt: null } };
    }
    if (typeof body !== "object" || Array.isArray(body)) {
      return failInput("INVALID_INVITE_INPUT", "Datos inválidos para crear códigos de invitación.");
    }

    const allowedKeys = new Set(["count", "label", "maxUses", "expiresInDays", "expiresAt"]);
    for (const key of Object.keys(body)) {
      if (!allowedKeys.has(key)) {
        return failInput("INVALID_INVITE_INPUT", `Campo no permitido: ${key}.`);
      }
    }

    const count = body.count === undefined || body.count === null || body.count === ""
      ? 1
      : parseBoundedInt(body.count, 1, MAX_BATCH_COUNT);
    if (count === null) {
      return failInput("INVALID_INVITE_INPUT", `La cantidad debe ser un entero entre 1 y ${MAX_BATCH_COUNT}.`);
    }

    let label = "";
    if (body.label !== undefined && body.label !== null) {
      if (typeof body.label !== "string") {
        return failInput("INVALID_INVITE_INPUT", "La etiqueta debe ser texto.");
      }
      label = body.label.trim();
      if (label.length > MAX_LABEL_LENGTH || UNSAFE_TEXT_RE.test(label) || CTRL_CHAR_RE.test(label)) {
        return failInput(
          "INVALID_INVITE_INPUT",
          `La etiqueta debe tener hasta ${MAX_LABEL_LENGTH} caracteres sin etiquetas HTML ni caracteres de control.`,
        );
      }
    }

    const maxUses = body.maxUses === undefined || body.maxUses === null || body.maxUses === ""
      ? 1
      : parseBoundedInt(body.maxUses, 1, MAX_USES_LIMIT);
    if (maxUses === null) {
      return failInput("INVALID_INVITE_INPUT", `El límite de usos debe estar entre 1 y ${MAX_USES_LIMIT}.`);
    }

    const hasExpiresInDays = body.expiresInDays !== undefined && body.expiresInDays !== null && body.expiresInDays !== "";
    const hasExpiresAt = body.expiresAt !== undefined && body.expiresAt !== null && body.expiresAt !== "";
    if (hasExpiresInDays && hasExpiresAt) {
      return failInput("INVALID_INVITE_INPUT", "Indicá expiresInDays o expiresAt, pero no ambos.");
    }

    let expiresAt = null;
    if (hasExpiresInDays) {
      const days = parseBoundedInt(body.expiresInDays, 1, MAX_EXPIRES_DAYS);
      if (days === null) {
        return failInput("INVALID_INVITE_INPUT", `La vigencia debe estar entre 1 y ${MAX_EXPIRES_DAYS} días.`);
      }
      expiresAt = new Date(nowMs + days * 24 * 60 * 60 * 1000).toISOString();
    } else if (hasExpiresAt) {
      if (typeof body.expiresAt !== "string") {
        return failInput("INVALID_INVITE_INPUT", "La fecha de vencimiento debe estar en formato ISO.");
      }
      const parsedMs = Date.parse(body.expiresAt.trim());
      const maxFutureMs = nowMs + MAX_EXPIRES_DAYS * 24 * 60 * 60 * 1000;
      if (!Number.isFinite(parsedMs) || parsedMs <= nowMs || parsedMs > maxFutureMs) {
        return failInput(
          "INVALID_INVITE_INPUT",
          `La fecha de vencimiento debe ser futura y no superar los ${MAX_EXPIRES_DAYS} días.`,
        );
      }
      expiresAt = new Date(parsedMs).toISOString();
    }

    return { ok: true, value: { count, label, maxUses, expiresAt } };
  }

  function validateRevokeInviteInput(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return failInput("INVALID_INVITE_INPUT", "Se esperaba un objeto con { revoked: boolean }.");
    }
    const keys = Object.keys(body);
    if (keys.length !== 1 || keys[0] !== "revoked" || typeof body.revoked !== "boolean") {
      return failInput("INVALID_INVITE_INPUT", "Indicá únicamente { revoked: true | false }.");
    }
    return { ok: true, value: { revoked: body.revoked } };
  }

  function validateUserStatusTransition({ actorUserId, targetUser, nextStatus } = {}) {
    if (!targetUser || typeof targetUser !== "object" || !targetUser.id) {
      return { ok: false, status: 404, errorCode: "USER_NOT_FOUND", error: "Usuario no encontrado." };
    }
    const normalizedNext = typeof nextStatus === "string" ? nextStatus.trim().toLowerCase() : "";
    if (!ALLOWED_TARGET_STATUSES.includes(normalizedNext)) {
      return { ok: false, status: 400, errorCode: "INVALID_STATUS", error: "Estado inválido. Usá 'active' o 'suspended'." };
    }
    const actorId = typeof actorUserId === "string" ? actorUserId.trim().toLowerCase() : "";
    const targetId = String(targetUser.id).trim().toLowerCase();
    if (actorId && actorId === targetId) {
      return {
        ok: false,
        status: 409,
        errorCode: "SELF_STATUS_CHANGE_FORBIDDEN",
        error: "No podés modificar el estado de tu propia cuenta.",
      };
    }
    const targetRole = String(targetUser.role || "user").trim().toLowerCase();
    if (targetRole === "admin" && normalizedNext === "suspended") {
      return {
        ok: false,
        status: 409,
        errorCode: "ADMIN_PROTECTED",
        error: "No se puede suspender una cuenta administradora.",
      };
    }
    const currentStatus = String(targetUser.status || "active").trim().toLowerCase();
    return {
      ok: true,
      status: normalizedNext,
      previousStatus: currentStatus,
      noop: currentStatus === normalizedNext,
    };
  }

  return {
    INVITE_CODE_PREFIX,
    INVITE_CODE_ALPHABET,
    MAX_BATCH_COUNT,
    MAX_USES_LIMIT,
    MAX_EXPIRES_DAYS,
    MAX_LABEL_LENGTH,
    ALLOWED_TARGET_STATUSES,
    ALLOWED_INVITE_FILTERS,
    ALLOWED_USER_FILTERS,
    generateSecureInviteCode,
    generateInviteBatch,
    isValidInviteCodeFormat,
    isValidUserId,
    computeInviteStatus,
    normalizeAdminInviteRow,
    normalizeAdminProfileRow,
    filterInviteCodes,
    filterAdminUsers,
    validateCreateInviteInput,
    validateRevokeInviteInput,
    validateUserStatusTransition,
  };
});
