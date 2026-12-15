(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.AuthCore = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const THEME_MODES = ['dark', 'light'];

  const ACCENT_PRESETS = [
    { id: 'emerald', label: 'Esmeralda', hex: '#10b981', hoverHex: '#059669' },
    { id: 'sage', label: 'Salvia', hex: '#5F7A61', hoverHex: '#4b634d' },
    { id: 'ocean', label: 'Océano', hex: '#0ea5e9', hoverHex: '#0284c7' },
    { id: 'amber', label: 'Ámbar', hex: '#d97706', hoverHex: '#b45309' },
    { id: 'terracotta', label: 'Terracota', hex: '#c2410c', hoverHex: '#9a3412' },
    { id: 'rose', label: 'Carmín', hex: '#be185d', hoverHex: '#9d174d' }
  ];

  const ALLOWED_CORS_ORIGINS = [
    'capacitor://localhost',
    'http://localhost',
    'https://localhost',
    'ionic://localhost',
    'https://vigorgym.pages.dev'
  ];

  const ALLOWED_CORS_PREFIXES = [
    'http://localhost:',
    'http://127.0.0.1:'
  ];

  const SENSITIVE_STORAGE_KEYS = [
    'vigor_auth_session',
    'vigor_user_profile',
    'gym_nutrition_meals_v1',
    'gym_nutrition_goals_v1',
    'gymNutritionMeals',
    'gymNutritionGoals',
    'gymNutritionActiveUser',
    'gymGeminiApiKey',
    'gymTheme',
    'cachedTemp',
    'gymLastVisitDate',
    'gym_training_history',
    'gym_routine_data',
    'gym_gamification_state',
    'gym_water_state',
    'gym_who_trains',
    'gymWhoTrainsToday',
    'gymWhoTrainsPromptDate',
    'gymRoutinesList',
    'gymActiveRoutineId',
    'gymCloudUserId',
    'gymAlmaCloudUserId',
    'gymUserDisplayName',
    'gymTrainingHistory',
    'gymGamification',
    'gymUserProfile',
    'water_tracker_state',
    'vigor_sessionElapsedSeconds',
    'vigor_sessionStartTime',
    'vigor_sessionTimerRunning'
  ];

  const SENSITIVE_STORAGE_PREFIXES = [
    'vigor_auth_',
    'vigor_user_',
    'vigor_first_set_ts_',
    'vigor_last_completed_session_duration_',
    'gym_nutrition_',
    'gym_history_',
    'gym_routine_',
    'gym_training_',
    'gym_profile_',
    'gymCloudMigrated_',
    'gymRoutineSets',
    'gymRoutineWeights',
    'gymRoutineReps'
  ];

  const SESSION_CLOCK_SKEW_MS = 30000;
  const INVITE_CODE_REGEX = /^[A-Za-z0-9_-]{4,32}$/;

  function parseTimestampMs(value, options) {
    const allowSeconds = Boolean(options && options.allowSeconds);
    if (value === null || value === undefined || value === '') return NaN;
    if (value instanceof Date) return value.getTime();
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || value <= 0) return NaN;
      return allowSeconds && value < 1e12 ? value * 1000 : value;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return NaN;
      if (/^\d+(\.\d+)?$/.test(trimmed)) {
        const numeric = Number(trimmed);
        if (!Number.isFinite(numeric) || numeric <= 0) return NaN;
        return allowSeconds && numeric < 1e12 ? numeric * 1000 : numeric;
      }
      return Date.parse(trimmed);
    }
    return NaN;
  }

  function normalizeExtraAllowedHosts(extraAllowedHosts) {
    if (!extraAllowedHosts) return [];
    const rawList = Array.isArray(extraAllowedHosts)
      ? extraAllowedHosts
      : String(extraAllowedHosts).split(',');
    return rawList
      .map(item => String(item || '').trim().toLowerCase().replace(/\/+$/, ''))
      .filter(Boolean);
  }

  function isAllowedCorsOrigin(origin, extraAllowedHosts) {
    if (typeof origin !== 'string' || !origin || /\s/.test(origin)) return false;
    if (ALLOWED_CORS_ORIGINS.includes(origin)) return true;

    let parsed;
    try {
      parsed = new URL(origin);
    } catch (_) {
      return false;
    }

    if (parsed.origin !== origin) return false;
    if (parsed.protocol === 'http:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    }
    if (parsed.protocol === 'https:') {
      const host = parsed.hostname.toLowerCase();
      if (host === 'vigorgym.pages.dev' || host.endsWith('.vigorgym.pages.dev')) {
        return true;
      }
    }

    const extras = normalizeExtraAllowedHosts(extraAllowedHosts);
    if (extras.length > 0) {
      const originLower = origin.toLowerCase();
      const hostLower = parsed.hostname.toLowerCase();
      for (const entry of extras) {
        if (entry.includes('://')) {
          if (originLower === entry) return true;
        } else if (parsed.protocol === 'https:') {
          if (entry.startsWith('*.')) {
            const suffix = entry.slice(1);
            if (hostLower.endsWith(suffix) && hostLower.length > suffix.length) return true;
          } else if (hostLower === entry) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function validateInviteCodeFormat(code) {
    if (typeof code !== 'string') {
      return {
        ok: false,
        errorCode: 'INVALID_INVITE_CODE',
        message: 'El código de invitación es obligatorio.'
      };
    }
    const normalized = code.trim().toUpperCase();
    if (!INVITE_CODE_REGEX.test(normalized)) {
      return {
        ok: false,
        errorCode: 'INVALID_INVITE_CODE',
        message: 'El código de invitación debe tener entre 4 y 32 caracteres válidos.'
      };
    }
    return { ok: true, code: normalized };
  }

  function validateInviteCodeRecord(record, nowMs = Date.now()) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      return {
        ok: false,
        errorCode: 'INVITE_NOT_FOUND',
        message: 'Código de invitación inválido.'
      };
    }

    if (record.revoked === true) {
      return {
        ok: false,
        errorCode: 'INVITE_REVOKED',
        message: 'Este código de invitación fue revocado.'
      };
    }

    if (record.expires_at !== null && record.expires_at !== undefined && record.expires_at !== '') {
      const expiresMs = parseTimestampMs(record.expires_at, { allowSeconds: false });
      if (Number.isFinite(expiresMs) && expiresMs <= nowMs) {
        return {
          ok: false,
          errorCode: 'INVITE_EXPIRED',
          message: 'Este código de invitación venció.'
        };
      }
    }

    const usesCount = Number(record.uses_count || 0);
    const maxUses = Number(record.max_uses ?? 1);
    if (Number.isFinite(usesCount) && Number.isFinite(maxUses) && usesCount >= maxUses) {
      return {
        ok: false,
        errorCode: 'INVITE_EXHAUSTED',
        message: 'Este código de invitación alcanzó su límite de usos.'
      };
    }

    const normalizedCode = typeof record.code === 'string'
      ? record.code.trim().toUpperCase()
      : record.code;

    return { ok: true, code: normalizedCode };
  }

  function validateProfileTheme(input) {
    const src = input && typeof input === 'object' ? input : {};
    const rawMode = typeof src.theme_mode === 'string' ? src.theme_mode.trim().toLowerCase() : '';
    const themeMode = THEME_MODES.includes(rawMode) ? rawMode : 'dark';
    const rawHex = typeof src.accent_color === 'string' ? src.accent_color.trim().toLowerCase() : '';
    const preset = ACCENT_PRESETS.find(item => item.hex.toLowerCase() === rawHex) || ACCENT_PRESETS[0];

    return {
      theme_mode: themeMode,
      accent_color: preset.hex,
      preset: {
        id: preset.id,
        label: preset.label,
        hex: preset.hex,
        hoverHex: preset.hoverHex
      }
    };
  }

  function normalizeUserProfile(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const theme = validateProfileTheme(src);
    const rawRole = typeof src.role === 'string' ? src.role.trim().toLowerCase() : '';
    const rawMode = typeof src.training_mode === 'string' ? src.training_mode.trim().toLowerCase() : '';
    const rawUnit = typeof src.weight_unit === 'string' ? src.weight_unit.trim().toLowerCase() : '';
    const rawStatus = typeof src.status === 'string' ? src.status.trim().toLowerCase() : '';
    const rawName = typeof src.display_name === 'string' ? src.display_name.trim() : '';

    return {
      id: typeof src.id === 'string' ? src.id.trim() : '',
      display_name: rawName || 'Atleta',
      role: rawRole === 'admin' ? 'admin' : 'user',
      training_mode: rawMode === 'duo' ? 'duo' : 'solo',
      theme_mode: theme.theme_mode,
      accent_color: theme.accent_color,
      weight_unit: rawUnit === 'lb' ? 'lb' : 'kg',
      status: rawStatus === 'suspended' ? 'suspended' : 'active'
    };
  }

  function buildThemeCssVariables(profile) {
    const { preset } = validateProfileTheme(profile);
    return {
      '--accent-vigor': preset.hex,
      '--accent-vigor-hover': preset.hoverHex
    };
  }

  function isSessionExpired(session, nowMs = Date.now()) {
    if (!session || typeof session !== 'object') return true;
    const token = typeof session.access_token === 'string' ? session.access_token.trim() : '';
    if (!token) return true;
    const expiresMs = parseTimestampMs(session.expires_at, { allowSeconds: true });
    if (!Number.isFinite(expiresMs)) return true;
    return expiresMs - SESSION_CLOCK_SKEW_MS <= nowMs;
  }

  function buildAuthHeaders(accessToken) {
    if (typeof accessToken !== 'string') return {};
    const token = accessToken.trim();
    if (!token || /[\r\n]/.test(token)) return {};
    return { Authorization: 'Bearer ' + token };
  }

  function sanitizeSensitiveLocalStorageKeys(storage, keysToClear) {
    if (!storage || typeof storage.removeItem !== 'function') return [];

    const exactKeys = new Set(SENSITIVE_STORAGE_KEYS);
    if (Array.isArray(keysToClear)) {
      keysToClear.forEach(key => {
        if (typeof key === 'string' && key) exactKeys.add(key);
      });
    }

    const targets = new Set(exactKeys);
    try {
      if (typeof storage.length === 'number' && typeof storage.key === 'function') {
        const snapshot = [];
        for (let i = 0; i < storage.length; i += 1) {
          const key = storage.key(i);
          if (typeof key === 'string' && key) snapshot.push(key);
        }
        snapshot.forEach(key => {
          if (
            exactKeys.has(key) ||
            SENSITIVE_STORAGE_PREFIXES.some(prefix => key.startsWith(prefix))
          ) {
            targets.add(key);
          }
        });
      }
    } catch (_) {
      // Best-effort enumeration; continue clearing known exact keys.
    }

    const cleared = [];
    targets.forEach(key => {
      try {
        storage.removeItem(key);
        cleared.push(key);
      } catch (_) {
        // Ignore storage errors so sign-out/account deletion cleanup never throws.
      }
    });
    return cleared;
  }

  return {
    THEME_MODES,
    ACCENT_PRESETS,
    ALLOWED_CORS_ORIGINS,
    ALLOWED_CORS_PREFIXES,
    SENSITIVE_STORAGE_KEYS,
    SENSITIVE_STORAGE_PREFIXES,
    isAllowedCorsOrigin,
    validateInviteCodeFormat,
    validateInviteCodeRecord,
    validateProfileTheme,
    normalizeUserProfile,
    buildThemeCssVariables,
    isSessionExpired,
    buildAuthHeaders,
    sanitizeSensitiveLocalStorageKeys
  };
});
