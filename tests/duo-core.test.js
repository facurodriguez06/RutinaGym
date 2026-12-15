'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const DuoCore = require('../duo-core.js');

test('exports UMD API to window.DuoCore in browser environments', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'duo-core.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);

  assert.equal(typeof sandbox.window.DuoCore, 'object');
  assert.equal(sandbox.window.DuoCore.DUO_CODE_ALPHABET, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
  assert.equal(sandbox.window.DuoCore.DUO_INVITE_TTL_HOURS, 24);
  assert.equal(typeof sandbox.window.DuoCore.generateDuoInviteCode, 'function');
  assert.equal(typeof sandbox.window.DuoCore.normalizeDuoCode, 'function');
  assert.equal(typeof sandbox.window.DuoCore.validateDuoCodeFormat, 'function');
  assert.equal(typeof sandbox.window.DuoCore.validateDuoInviteRecord, 'function');
  assert.equal(typeof sandbox.window.DuoCore.shouldShowOnboarding, 'function');
  assert.equal(typeof sandbox.window.DuoCore.shouldShowDuoUI, 'function');
  assert.equal(typeof sandbox.window.DuoCore.resolveDuoDisplaySlots, 'function');
  assert.equal(typeof sandbox.window.DuoCore.normalizePartnerSummary, 'function');
});

test('exports DUO_CODE_ALPHABET without ambiguous 0/O/1/I and DUO_INVITE_TTL_HOURS = 24', () => {
  assert.equal(DuoCore.DUO_CODE_ALPHABET, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
  assert.equal(DuoCore.DUO_CODE_ALPHABET.length, 32);
  for (const ambiguous of ['0', 'O', '1', 'I']) {
    assert.equal(DuoCore.DUO_CODE_ALPHABET.includes(ambiguous), false);
  }
  assert.equal(DuoCore.DUO_INVITE_TTL_HOURS, 24);
});

test('generateDuoInviteCode produces DUO-XXXX using only DUO_CODE_ALPHABET', () => {
  assert.equal(DuoCore.generateDuoInviteCode(() => 0), 'DUO-AAAA');
  assert.equal(DuoCore.generateDuoInviteCode(() => 0.999999), 'DUO-9999');

  const seq = [0, 0.25, 0.5, 0.75];
  let idx = 0;
  const deterministic = DuoCore.generateDuoInviteCode(() => seq[idx++]);
  assert.equal(
    deterministic,
    'DUO-' +
      DuoCore.DUO_CODE_ALPHABET[0] +
      DuoCore.DUO_CODE_ALPHABET[8] +
      DuoCore.DUO_CODE_ALPHABET[16] +
      DuoCore.DUO_CODE_ALPHABET[24]
  );

  const regex = /^DUO-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;
  for (let i = 0; i < 100; i += 1) {
    const code = DuoCore.generateDuoInviteCode();
    assert.match(code, regex);
  }
});

test('normalizeDuoCode trims, uppercases, and adds DUO- prefix for 4-char or DUOXXXX inputs', () => {
  assert.equal(DuoCore.normalizeDuoCode('  duo-ab23  '), 'DUO-AB23');
  assert.equal(DuoCore.normalizeDuoCode('ab23'), 'DUO-AB23');
  assert.equal(DuoCore.normalizeDuoCode('  k9mp  '), 'DUO-K9MP');
  assert.equal(DuoCore.normalizeDuoCode('duoab23'), 'DUO-AB23');
  assert.equal(DuoCore.normalizeDuoCode('  DUOXY78 '), 'DUO-XY78');
  assert.equal(DuoCore.normalizeDuoCode('  duo-01io  '), 'DUO-01IO');
  assert.equal(DuoCore.normalizeDuoCode('abc'), 'ABC');
  assert.equal(DuoCore.normalizeDuoCode('   '), '');
  assert.equal(DuoCore.normalizeDuoCode(null), '');
  assert.equal(DuoCore.normalizeDuoCode(undefined), '');
  assert.equal(DuoCore.normalizeDuoCode(1234), '');
});

test('validateDuoCodeFormat accepts valid normalized codes and rejects invalid ones', () => {
  assert.deepEqual(DuoCore.validateDuoCodeFormat('DUO-AB23'), { ok: true, code: 'DUO-AB23' });
  assert.deepEqual(DuoCore.validateDuoCodeFormat('  ab23  '), { ok: true, code: 'DUO-AB23' });
  assert.deepEqual(DuoCore.validateDuoCodeFormat('duoab23'), { ok: true, code: 'DUO-AB23' });

  const invalidCases = [
    '',
    '   ',
    null,
    undefined,
    1234,
    'DUO-0123',
    'DUO-OABC',
    'DUO-1ABC',
    'DUO-IABC',
    '01IO',
    'DUO-ABC',
    'DUO-ABCDE',
    'FOO-AB23',
    'DUO-AB!2'
  ];

  for (const raw of invalidCases) {
    assert.deepEqual(DuoCore.validateDuoCodeFormat(raw), {
      ok: false,
      errorCode: 'INVALID_DUO_CODE',
      message: 'Código de dúo inválido. Usá el formato DUO-XXXX.'
    });
  }
});

test('validateDuoInviteRecord validates missing, revoked, used, expired, self-link, and active invites', () => {
  const nowMs = Date.parse('2026-12-15T12:00:00Z');
  const futureIso = '2026-12-16T12:00:00Z';

  for (const missing of [null, undefined, 'DUO-AB23', 42, []]) {
    assert.deepEqual(DuoCore.validateDuoInviteRecord(missing, 'user-2', nowMs), {
      ok: false,
      errorCode: 'DUO_INVITE_NOT_FOUND',
      message: 'Código de dúo no encontrado.'
    });
  }

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        revoked: true,
        expires_at: futureIso
      },
      'user-2',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_INVITE_REVOKED',
      message: 'Este código de dúo fue revocado.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        used_by: 'user-3',
        expires_at: futureIso
      },
      'user-2',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_INVITE_USED',
      message: 'Este código de dúo ya fue utilizado.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        used_at: '2026-12-15T11:00:00Z',
        expires_at: futureIso
      },
      'user-2',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_INVITE_USED',
      message: 'Este código de dúo ya fue utilizado.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        expires_at: '2026-12-15T12:00:00Z'
      },
      'user-2',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_INVITE_EXPIRED',
      message: 'Este código de dúo venció.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        expires_at: '2026-12-15T11:59:59Z'
      },
      'user-2',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_INVITE_EXPIRED',
      message: 'Este código de dúo venció.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        expires_at: futureIso
      },
      'user-1',
      nowMs
    ),
    {
      ok: false,
      errorCode: 'DUO_SELF_LINK',
      message: 'No podés vincularte con tu propio código.'
    }
  );

  assert.deepEqual(
    DuoCore.validateDuoInviteRecord(
      {
        code: 'DUO-AB23',
        creator_user_id: 'user-1',
        revoked: false,
        used_by: null,
        used_at: null,
        expires_at: futureIso
      },
      'user-2',
      nowMs
    ),
    {
      ok: true,
      code: 'DUO-AB23'
    }
  );
});

test('shouldShowOnboarding returns true only for authenticated session with onboarding_completed === false', () => {
  const validSession = { access_token: 'jwt-token-123' };

  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: false }, validSession), true);
  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: true }, validSession), false);
  assert.equal(DuoCore.shouldShowOnboarding({}, validSession), false);
  assert.equal(DuoCore.shouldShowOnboarding(null, validSession), false);
  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: false }, null), false);
  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: false }, {}), false);
  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: false }, { access_token: '' }), false);
  assert.equal(DuoCore.shouldShowOnboarding({ onboarding_completed: false }, { access_token: '   ' }), false);
});

test('shouldShowDuoUI hides partner UI in solo or unlinked duo and shows in legacy or active duo', () => {
  assert.equal(DuoCore.shouldShowDuoUI({ isLegacyMode: true }), true);
  assert.equal(
    DuoCore.shouldShowDuoUI({ isLegacyMode: true, training_mode: 'solo', partner: null }),
    true
  );

  assert.equal(DuoCore.shouldShowDuoUI({ training_mode: 'solo', partner: { id: 'p1' } }), false);
  assert.equal(DuoCore.shouldShowDuoUI({ training_mode: 'solo', partner: null }), false);
  assert.equal(DuoCore.shouldShowDuoUI({ training_mode: 'duo', partner: null }), false);
  assert.equal(DuoCore.shouldShowDuoUI({ training_mode: 'duo', partner: {} }), false);
  assert.equal(DuoCore.shouldShowDuoUI({ training_mode: 'duo', partner: { id: 'p1' } }), true);
  assert.equal(DuoCore.shouldShowDuoUI(), false);
  assert.equal(DuoCore.shouldShowDuoUI(null), false);
});

test('resolveDuoDisplaySlots resolves legacy Facu/Alma slots and authenticated dynamic slots', () => {
  assert.deepEqual(
    DuoCore.resolveDuoDisplaySlots(
      { id: 'u1', display_name: 'Ana' },
      { id: 'u2', display_name: 'Leo' },
      { isLegacyMode: true }
    ),
    {
      primary: { id: 'facu', key: 'facu', label: 'Facu', accent: '#0ea5e9' },
      secondary: { id: 'alma', key: 'alma', label: 'Alma', accent: '#ec4899' }
    }
  );

  assert.deepEqual(
    DuoCore.resolveDuoDisplaySlots(
      { id: 'u1', display_name: '  Lucas  ', accent_color: '#d97706' },
      { id: 'u2', display_name: '  Sofi ', accent_color: '#be185d' }
    ),
    {
      primary: { id: 'u1', key: 'self', label: 'Lucas', accent: '#d97706' },
      secondary: { id: 'u2', key: 'partner', label: 'Sofi', accent: '#be185d' }
    }
  );

  assert.deepEqual(
    DuoCore.resolveDuoDisplaySlots({}, { id: 'u2' }),
    {
      primary: { id: '', key: 'self', label: 'Yo', accent: '#10b981' },
      secondary: { id: 'u2', key: 'partner', label: 'Compañero', accent: '#0ea5e9' }
    }
  );

  assert.deepEqual(
    DuoCore.resolveDuoDisplaySlots({ id: 'u1', display_name: '   ' }, null),
    {
      primary: { id: 'u1', key: 'self', label: 'Yo', accent: '#10b981' },
      secondary: null
    }
  );
});

test('normalizePartnerSummary strips sensitive fields and preserves only safe public summary keys', () => {
  assert.equal(DuoCore.normalizePartnerSummary(null), null);
  assert.equal(DuoCore.normalizePartnerSummary(undefined), null);
  assert.equal(DuoCore.normalizePartnerSummary('invalid'), null);
  assert.equal(DuoCore.normalizePartnerSummary([]), null);

  const normalized = DuoCore.normalizePartnerSummary({
    id: '  partner-123  ',
    display_name: '  Alma  ',
    accent_color: '#ec4899',
    weight_unit: 'LB',
    training_mode: 'DUO',
    role: 'admin',
    status: 'active',
    email: 'alma@example.com',
    onboarding_completed: true,
    secret_token: 'xyz'
  });

  assert.deepEqual(normalized, {
    id: 'partner-123',
    display_name: 'Alma',
    accent_color: '#ec4899',
    weight_unit: 'lb',
    training_mode: 'duo'
  });
  assert.deepEqual(Object.keys(normalized).sort(), [
    'accent_color',
    'display_name',
    'id',
    'training_mode',
    'weight_unit'
  ]);
  assert.equal('role' in normalized, false);
  assert.equal('status' in normalized, false);
  assert.equal('email' in normalized, false);
});
