(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.DuoCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const DUO_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const DUO_INVITE_TTL_HOURS = 24;
  const DUO_CODE_LENGTH = 4;

  const DUO_CODE_REGEX = /^DUO-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
  const DUO_BARE_BODY_REGEX = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
  const DUO_COMPACT_REGEX = /^DUO([ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4})$/;

  /**
   * Generate a short human-friendly Duo invite code (`DUO-XXXX`).
   */
  function generateDuoInviteCode(randomFn = Math.random) {
    const rng = typeof randomFn === 'function' ? randomFn : Math.random;
    let body = '';
    for (let i = 0; i < DUO_CODE_LENGTH; i += 1) {
      const sample = Number(rng());
      const bounded = Number.isFinite(sample) ? Math.min(0.999999999999, Math.max(0, sample)) : 0;
      const idx = Math.floor(bounded * DUO_CODE_ALPHABET.length);
      body += DUO_CODE_ALPHABET[idx];
    }
    return 'DUO-' + body;
  }

  /**
   * Trim, uppercase, and normalize `XXXX` or `DUOXXXX` inputs into `DUO-XXXX`.
   */
  function normalizeDuoCode(raw) {
    if (typeof raw !== 'string') return '';
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return '';
    if (DUO_BARE_BODY_REGEX.test(cleaned)) {
      return 'DUO-' + cleaned;
    }
    const compactMatch = DUO_COMPACT_REGEX.exec(cleaned);
    if (compactMatch) {
      return 'DUO-' + compactMatch[1];
    }
    return cleaned;
  }

  /**
   * Normalize and validate a Duo invite code against the unambiguous alphabet.
   */
  function validateDuoCodeFormat(raw) {
    const code = normalizeDuoCode(raw);
    if (!DUO_CODE_REGEX.test(code)) {
      return {
        ok: false,
        errorCode: 'INVALID_DUO_CODE',
        message: 'Código de dúo inválido. Usá el formato DUO-XXXX.'
      };
    }
    return { ok: true, code };
  }

  function parseExpiryMs(expiresAt) {
    if (expiresAt instanceof Date) return expiresAt.getTime();
    if (typeof expiresAt === 'number') return expiresAt;
    if (typeof expiresAt === 'string') return Date.parse(expiresAt);
    return NaN;
  }

  /**
   * Validate an invite database record before joining a Duo link.
   */
  function validateDuoInviteRecord(record, joiningUserId, nowMs = Date.now()) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      return {
        ok: false,
        errorCode: 'DUO_INVITE_NOT_FOUND',
        message: 'Código de dúo no encontrado.'
      };
    }

    if (record.revoked === true) {
      return {
        ok: false,
        errorCode: 'DUO_INVITE_REVOKED',
        message: 'Este código de dúo fue revocado.'
      };
    }

    if (record.used_by || record.used_at) {
      return {
        ok: false,
        errorCode: 'DUO_INVITE_USED',
        message: 'Este código de dúo ya fue utilizado.'
      };
    }

    const expiresMs = parseExpiryMs(record.expires_at);
    if (Number.isFinite(expiresMs) && expiresMs <= nowMs) {
      return {
        ok: false,
        errorCode: 'DUO_INVITE_EXPIRED',
        message: 'Este código de dúo venció.'
      };
    }

    if (joiningUserId && record.creator_user_id === joiningUserId) {
      return {
        ok: false,
        errorCode: 'DUO_SELF_LINK',
        message: 'No podés vincularte con tu propio código.'
      };
    }

    return { ok: true, code: record.code };
  }

  /**
   * Show the 1-step onboarding modal only for authenticated sessions with pending onboarding.
   */
  function shouldShowOnboarding(profile, session) {
    const hasToken = Boolean(
      session &&
      typeof session.access_token === 'string' &&
      session.access_token.trim().length > 0
    );
    return Boolean(hasToken && profile && profile.onboarding_completed === false);
  }

  /**
   * Show Duo partner UI in legacy mode or when authenticated in Duo mode with an active partner.
   */
  function shouldShowDuoUI(options) {
    const opts = options && typeof options === 'object' ? options : {};
    if (opts.isLegacyMode === true) return true;
    return Boolean(opts.training_mode === 'duo' && opts.partner && opts.partner.id);
  }

  function cleanText(value, fallback) {
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  /**
   * Resolve primary/secondary display slots for legacy Facu/Alma or authenticated Duo mode.
   */
  function resolveDuoDisplaySlots(selfProfile, partnerProfile, options) {
    const opts = options && typeof options === 'object' ? options : {};
    if (opts.isLegacyMode === true) {
      return {
        primary: { id: 'facu', key: 'facu', label: 'Facu', accent: '#0ea5e9' },
        secondary: { id: 'alma', key: 'alma', label: 'Alma', accent: '#ec4899' }
      };
    }

    const self = selfProfile && typeof selfProfile === 'object' ? selfProfile : {};
    const partner = partnerProfile && typeof partnerProfile === 'object' ? partnerProfile : null;

    return {
      primary: {
        id: cleanText(self.id, ''),
        key: 'self',
        label: cleanText(self.display_name, 'Yo'),
        accent: cleanText(self.accent_color, '#10b981')
      },
      secondary: partner && partner.id
        ? {
            id: cleanText(partner.id, ''),
            key: 'partner',
            label: cleanText(partner.display_name, 'Compañero'),
            accent: cleanText(partner.accent_color, '#0ea5e9')
          }
        : null
    };
  }

  /**
   * Whitelist only non-sensitive public partner profile fields.
   */
  function normalizePartnerSummary(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const rawUnit = typeof raw.weight_unit === 'string' ? raw.weight_unit.trim().toLowerCase() : '';
    const rawMode = typeof raw.training_mode === 'string' ? raw.training_mode.trim().toLowerCase() : '';

    return {
      id: cleanText(raw.id, ''),
      display_name: cleanText(raw.display_name, 'Compañero'),
      accent_color: cleanText(raw.accent_color, '#0ea5e9'),
      weight_unit: rawUnit === 'lb' ? 'lb' : 'kg',
      training_mode: rawMode === 'duo' ? 'duo' : 'solo'
    };
  }

  return {
    DUO_CODE_ALPHABET,
    DUO_INVITE_TTL_HOURS,
    generateDuoInviteCode,
    normalizeDuoCode,
    validateDuoCodeFormat,
    validateDuoInviteRecord,
    shouldShowOnboarding,
    shouldShowDuoUI,
    resolveDuoDisplaySlots,
    normalizePartnerSummary
  };
});
