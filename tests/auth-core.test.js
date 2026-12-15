'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const AuthCore = require('../auth-core.js');

const createMockStorage = (initial = {}) => {
  const store = new Map(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
};

test('exports UMD API to window.AuthCore in browser environments', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'auth-core.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  assert.equal(typeof sandbox.window.AuthCore, 'object');
  assert.equal(typeof sandbox.window.AuthCore.validateInviteCodeRecord, 'function');
  assert.deepEqual(Array.from(sandbox.window.AuthCore.THEME_MODES), ['dark', 'light']);
});

test('exports THEME_MODES and 6 curated harmonic ACCENT_PRESETS without violet/cyan gradients', () => {
  assert.deepEqual(AuthCore.THEME_MODES, ['dark', 'light']);
  assert.equal(Array.isArray(AuthCore.ACCENT_PRESETS), true);
  assert.equal(AuthCore.ACCENT_PRESETS.length, 6);
  assert.deepEqual(
    AuthCore.ACCENT_PRESETS.map(p => ({ id: p.id, label: p.label, hex: p.hex, hoverHex: p.hoverHex })),
    [
      { id: 'emerald', label: 'Esmeralda', hex: '#10b981', hoverHex: '#059669' },
      { id: 'sage', label: 'Salvia', hex: '#5F7A61', hoverHex: '#4b634d' },
      { id: 'ocean', label: 'Océano', hex: '#0ea5e9', hoverHex: '#0284c7' },
      { id: 'amber', label: 'Ámbar', hex: '#d97706', hoverHex: '#b45309' },
      { id: 'terracotta', label: 'Terracota', hex: '#c2410c', hoverHex: '#9a3412' },
      { id: 'rose', label: 'Carmín', hex: '#be185d', hoverHex: '#9d174d' }
    ]
  );
});

test('ALLOWED_CORS_ORIGINS and isAllowedCorsOrigin allow Capacitor/localhost/Pages/HTTPS and reject untrusted origins', () => {
  assert.ok(AuthCore.ALLOWED_CORS_ORIGINS.includes('capacitor://localhost'));
  assert.ok(AuthCore.ALLOWED_CORS_ORIGINS.includes('http://localhost'));
  assert.ok(AuthCore.ALLOWED_CORS_ORIGINS.includes('https://localhost'));
  assert.ok(AuthCore.ALLOWED_CORS_ORIGINS.includes('ionic://localhost'));

  assert.equal(AuthCore.isAllowedCorsOrigin('capacitor://localhost'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://localhost'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://localhost'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('ionic://localhost'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://localhost:3000'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://127.0.0.1:8788'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://vigorgym.pages.dev'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://preview.vigorgym.pages.dev'), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://vigor.example.com'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://vigor.example.com', ['vigor.example.com']), true);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://rutina-gym.pages.dev'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://attacker.org'), false);

  assert.equal(AuthCore.isAllowedCorsOrigin(''), false);
  assert.equal(AuthCore.isAllowedCorsOrigin(null), false);
  assert.equal(AuthCore.isAllowedCorsOrigin(undefined), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('null'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://example.com'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://localhost.evil.com'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('http://127.0.0.1.evil.com:3000'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('https://evil.com/path'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('capacitor://evil.com'), false);
  assert.equal(AuthCore.isAllowedCorsOrigin('javascript:alert(1)'), false);
});

test('validateInviteCodeFormat normalizes valid codes and rejects malformed inputs', () => {
  assert.deepEqual(AuthCore.validateInviteCodeFormat('  facu-2026_a  '), {
    ok: true,
    code: 'FACU-2026_A'
  });
  assert.deepEqual(AuthCore.validateInviteCodeFormat('ABCD'), {
    ok: true,
    code: 'ABCD'
  });

  for (const invalid of [null, undefined, 1234, '', '   ', 'ABC', 'A'.repeat(33), 'FACU 2026', 'FACU!@#']) {
    const res = AuthCore.validateInviteCodeFormat(invalid);
    assert.equal(res.ok, false);
    assert.equal(res.errorCode, 'INVALID_INVITE_CODE');
    assert.equal(typeof res.message, 'string');
    assert.ok(res.message.length > 0);
  }
});

test('validateInviteCodeRecord validates missing, revoked, expired, exhausted, and active records', () => {
  const now = Date.parse('2026-12-15T12:00:00Z');

  assert.deepEqual(AuthCore.validateInviteCodeRecord(null, now), {
    ok: false,
    errorCode: 'INVITE_NOT_FOUND',
    message: 'Código de invitación inválido.'
  });
  assert.deepEqual(AuthCore.validateInviteCodeRecord('bad', now), {
    ok: false,
    errorCode: 'INVITE_NOT_FOUND',
    message: 'Código de invitación inválido.'
  });

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord({ code: 'VIGOR1', revoked: true, uses_count: 0, max_uses: 1 }, now),
    {
      ok: false,
      errorCode: 'INVITE_REVOKED',
      message: 'Este código de invitación fue revocado.'
    }
  );

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord(
      { code: 'VIGOR1', revoked: false, expires_at: '2026-12-15T12:00:00Z', uses_count: 0, max_uses: 5 },
      now
    ),
    {
      ok: false,
      errorCode: 'INVITE_EXPIRED',
      message: 'Este código de invitación venció.'
    }
  );

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord(
      { code: 'VIGOR1', revoked: false, expires_at: '2026-12-16T12:00:00Z', uses_count: 1, max_uses: 1 },
      now
    ),
    {
      ok: false,
      errorCode: 'INVITE_EXHAUSTED',
      message: 'Este código de invitación alcanzó su límite de usos.'
    }
  );

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord({ code: 'VIGOR1', revoked: false, uses_count: 1 }, now),
    {
      ok: false,
      errorCode: 'INVITE_EXHAUSTED',
      message: 'Este código de invitación alcanzó su límite de usos.'
    }
  );

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord(
      { code: 'vigor-ok', revoked: false, expires_at: '2026-12-20T00:00:00Z', uses_count: 0, max_uses: 3 },
      now
    ),
    {
      ok: true,
      code: 'VIGOR-OK'
    }
  );

  assert.deepEqual(
    AuthCore.validateInviteCodeRecord({ code: 'OPEN2026', revoked: false, expires_at: null, uses_count: 0, max_uses: 2 }, now),
    {
      ok: true,
      code: 'OPEN2026'
    }
  );
});

test('validateProfileTheme defaults mode/accent and matches case-insensitive preset hexes', () => {
  const defaulted = AuthCore.validateProfileTheme({});
  assert.equal(defaulted.theme_mode, 'dark');
  assert.equal(defaulted.accent_color, '#10b981');
  assert.equal(defaulted.preset.id, 'emerald');

  const sage = AuthCore.validateProfileTheme({ theme_mode: 'LIGHT', accent_color: ' #5f7a61 ' });
  assert.equal(sage.theme_mode, 'light');
  assert.equal(sage.accent_color, '#5F7A61');
  assert.equal(sage.preset.id, 'sage');
  assert.equal(sage.preset.hoverHex, '#4b634d');

  const invalid = AuthCore.validateProfileTheme({ theme_mode: 'neon', accent_color: '#ff00ff' });
  assert.equal(invalid.theme_mode, 'dark');
  assert.equal(invalid.accent_color, '#10b981');
  assert.equal(invalid.preset.id, 'emerald');
});

test('normalizeUserProfile safely normalizes valid, partial, and malformed profiles', () => {
  const empty = AuthCore.normalizeUserProfile(null);
  assert.deepEqual(empty, {
    id: '',
    display_name: 'Atleta',
    role: 'user',
    training_mode: 'solo',
    theme_mode: 'dark',
    accent_color: '#10b981',
    weight_unit: 'kg',
    status: 'active'
  });

  const admin = AuthCore.normalizeUserProfile({
    id: '  user-123  ',
    display_name: '  Facu  ',
    role: 'ADMIN',
    training_mode: 'DUO',
    theme_mode: 'light',
    accent_color: '#d97706',
    weight_unit: 'LB',
    status: 'suspended'
  });
  assert.deepEqual(admin, {
    id: 'user-123',
    display_name: 'Facu',
    role: 'admin',
    training_mode: 'duo',
    theme_mode: 'light',
    accent_color: '#d97706',
    weight_unit: 'lb',
    status: 'suspended'
  });

  const invalidFields = AuthCore.normalizeUserProfile({
    id: 'u2',
    display_name: '   ',
    role: 'superadmin',
    training_mode: 'trio',
    weight_unit: 'stones',
    status: 'unknown'
  });
  assert.equal(invalidFields.display_name, 'Atleta');
  assert.equal(invalidFields.role, 'user');
  assert.equal(invalidFields.training_mode, 'solo');
  assert.equal(invalidFields.weight_unit, 'kg');
  assert.equal(invalidFields.status, 'active');
});

test('buildThemeCssVariables maps profile accent to --accent-vigor and --accent-vigor-hover', () => {
  assert.deepEqual(AuthCore.buildThemeCssVariables({ accent_color: '#5f7a61' }), {
    '--accent-vigor': '#5F7A61',
    '--accent-vigor-hover': '#4b634d'
  });
  assert.deepEqual(AuthCore.buildThemeCssVariables({ accent_color: '#C2410C' }), {
    '--accent-vigor': '#c2410c',
    '--accent-vigor-hover': '#9a3412'
  });
  assert.deepEqual(AuthCore.buildThemeCssVariables(null), {
    '--accent-vigor': '#10b981',
    '--accent-vigor-hover': '#059669'
  });
});

test('isSessionExpired handles missing session/token, seconds/ms/ISO expires_at, and 30s skew buffer', () => {
  const now = 1765756800000; // 2025-12-15T00:00:00.000Z

  assert.equal(AuthCore.isSessionExpired(null, now), true);
  assert.equal(AuthCore.isSessionExpired({}, now), true);
  assert.equal(AuthCore.isSessionExpired({ access_token: '   ', expires_at: now + 120000 }, now), true);
  assert.equal(AuthCore.isSessionExpired({ access_token: 'jwt-1' }, now), true);

  // Within 30s clock-skew buffer -> expired
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: now + 30000 }, now),
    true
  );
  // Just past 30s buffer -> active
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: now + 30001 }, now),
    false
  );

  // Unix seconds epoch
  const nowSec = Math.floor(now / 1000);
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: nowSec + 60 }, now),
    false
  );
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: nowSec + 20 }, now),
    true
  );

  // ISO string
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: new Date(now + 120000).toISOString() }, now),
    false
  );
  assert.equal(
    AuthCore.isSessionExpired({ access_token: 'jwt-1', expires_at: 'invalid-date' }, now),
    true
  );
});

test('buildAuthHeaders returns Bearer header for valid token and empty object otherwise', () => {
  assert.deepEqual(AuthCore.buildAuthHeaders('  my.jwt.token  '), {
    Authorization: 'Bearer my.jwt.token'
  });
  assert.deepEqual(AuthCore.buildAuthHeaders(''), {});
  assert.deepEqual(AuthCore.buildAuthHeaders('   '), {});
  assert.deepEqual(AuthCore.buildAuthHeaders(null), {});
  assert.deepEqual(AuthCore.buildAuthHeaders(undefined), {});
  assert.deepEqual(AuthCore.buildAuthHeaders('bad\ntoken'), {});
});

test('sanitizeSensitiveLocalStorageKeys removes sensitive keys/prefixes while preserving non-sensitive keys safely', () => {
  assert.ok(Array.isArray(AuthCore.SENSITIVE_STORAGE_KEYS));
  assert.ok(Array.isArray(AuthCore.SENSITIVE_STORAGE_PREFIXES));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('vigor_auth_session'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('vigor_user_profile'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gym_nutrition_meals_v1'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymNutritionMeals'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymNutritionGoals'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymNutritionActiveUser'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymGeminiApiKey'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymTheme'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('cachedTemp'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_KEYS.includes('gymLastVisitDate'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_PREFIXES.includes('gymCloudMigrated_'));
  assert.ok(AuthCore.SENSITIVE_STORAGE_PREFIXES.includes('gym_profile_'));

  const storage = createMockStorage({
    vigor_auth_session: '{"access_token":"abc"}',
    vigor_user_profile: '{"id":"u1"}',
    gym_nutrition_meals_v1: '[]',
    gym_nutrition_goals_v1: '{}',
    gymNutritionMeals: '[]',
    gymNutritionGoals: '{}',
    gymNutritionActiveUser: 'facu',
    gymGeminiApiKey: 'AIzaSecret',
    cachedTemp: '24',
    gymLastVisitDate: '2026-12-15',
    gymCloudMigrated_u1: 'true',
    gym_profile_facu: '{}',
    gym_training_history: '{}',
    gym_routine_data: '{}',
    gym_gamification_state: '{}',
    gym_water_state: '{}',
    gym_who_trains: 'both',
    gym_history_2026_12_15: 'done',
    gymRoutineSets_routine1: '{}',
    extra_secret_key: 'secret',
    public_app_notice: 'keep-me',
    gymSupabaseUrl: 'https://example.supabase.co',
    gymCloudApiBaseUrl: 'https://api.example.com',
    gymTheme: 'dark'
  });

  AuthCore.sanitizeSensitiveLocalStorageKeys(storage, ['extra_secret_key']);

  assert.equal(storage.getItem('vigor_auth_session'), null);
  assert.equal(storage.getItem('extra_secret_key'), null);
  assert.equal(storage.getItem('vigor_user_profile'), null);
  assert.equal(storage.getItem('gym_nutrition_meals_v1'), null);
  assert.equal(storage.getItem('gym_nutrition_goals_v1'), null);
  assert.equal(storage.getItem('gymNutritionMeals'), null);
  assert.equal(storage.getItem('gymNutritionGoals'), null);
  assert.equal(storage.getItem('gymNutritionActiveUser'), null);
  assert.equal(storage.getItem('gymGeminiApiKey'), null);
  assert.equal(storage.getItem('cachedTemp'), null);
  assert.equal(storage.getItem('gymLastVisitDate'), null);
  assert.equal(storage.getItem('gymCloudMigrated_u1'), null);
  assert.equal(storage.getItem('gym_profile_facu'), null);
  assert.equal(storage.getItem('gym_training_history'), null);
  assert.equal(storage.getItem('gym_routine_data'), null);
  assert.equal(storage.getItem('gym_gamification_state'), null);
  assert.equal(storage.getItem('gym_water_state'), null);
  assert.equal(storage.getItem('gym_who_trains'), null);
  assert.equal(storage.getItem('gym_history_2026_12_15'), null);
  assert.equal(storage.getItem('gymRoutineSets_routine1'), null);
  assert.equal(storage.getItem('gymTheme'), null);
  assert.equal(storage.getItem('public_app_notice'), 'keep-me');
  assert.equal(storage.getItem('gymSupabaseUrl'), 'https://example.supabase.co');
  assert.equal(storage.getItem('gymCloudApiBaseUrl'), 'https://api.example.com');

  // Must not throw on null or broken storage objects
  assert.doesNotThrow(() => AuthCore.sanitizeSensitiveLocalStorageKeys(null));
  assert.doesNotThrow(() => AuthCore.sanitizeSensitiveLocalStorageKeys({
    get length() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); }
  }));
});
