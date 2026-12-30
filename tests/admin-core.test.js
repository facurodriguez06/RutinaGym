const test = require("node:test");
const assert = require("node:assert/strict");
const AdminCore = require("../admin-core.js");
const AuthCore = require("../auth-core.js");

test("generateSecureInviteCode uses unambiguous 32-char alphabet and passes AuthCore format validation", () => {
  const bytes = new Uint8Array([0, 1, 2, 3, 31, 32, 63, 255]);
  const code = AdminCore.generateSecureInviteCode({ randomBytesImpl: () => bytes });
  assert.match(code, /^VIGOR-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(code, "VIGOR-ABCD-9A99");
  assert.equal(AuthCore.validateInviteCodeFormat(code).ok, true);
  assert.equal(/[01IO]/.test(AdminCore.INVITE_CODE_ALPHABET), false);
  assert.equal(AdminCore.INVITE_CODE_ALPHABET.length, 32);
});

test("generateInviteBatch returns unique codes and retries collisions", () => {
  const seq = [
    new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]),
    new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0]), // collision
    new Uint8Array([1, 1, 1, 1, 1, 1, 1, 1]),
    new Uint8Array([2, 2, 2, 2, 2, 2, 2, 2]),
  ];
  let idx = 0;
  const codes = AdminCore.generateInviteBatch(3, { randomBytesImpl: () => seq[idx++] });
  assert.equal(codes.length, 3);
  assert.equal(new Set(codes).size, 3);
  assert.throws(() => AdminCore.generateInviteBatch(0), /between 1 and 20/);
  assert.throws(() => AdminCore.generateInviteBatch(21), /between 1 and 20/);
});

test("generateInviteBatch produces unique codes with Web Crypto", () => {
  const codes = AdminCore.generateInviteBatch(20);
  assert.equal(codes.length, 20);
  assert.equal(new Set(codes).size, 20);
  for (const code of codes) {
    assert.match(code, /^VIGOR-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  }
});

test("validateCreateInviteInput validates bounds, rejects HTML/control chars and unknown keys", () => {
  const nowMs = Date.parse("2026-12-30T12:00:00.000Z");

  const def = AdminCore.validateCreateInviteInput({}, nowMs);
  assert.equal(def.ok, true);
  assert.deepEqual(def.value, { count: 1, label: "", maxUses: 1, expiresAt: null });

  const ok = AdminCore.validateCreateInviteInput({ count: 5, label: "Beta gym", maxUses: 10, expiresInDays: 30 }, nowMs);
  assert.equal(ok.ok, true);
  assert.equal(ok.value.count, 5);
  assert.equal(ok.value.label, "Beta gym");
  assert.equal(ok.value.maxUses, 10);
  assert.equal(ok.value.expiresAt, "2027-01-29T12:00:00.000Z");

  const okIso = AdminCore.validateCreateInviteInput({ expiresAt: "2027-01-10T12:00:00.000Z" }, nowMs);
  assert.equal(okIso.ok, true);

  assert.equal(AdminCore.validateCreateInviteInput({ count: 21 }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ count: 0 }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ maxUses: 1001 }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ label: "<script>alert(1)</script>" }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ label: "bad\nline" }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ label: "a".repeat(81) }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ expiresInDays: 366 }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ expiresInDays: 5, expiresAt: "2027-01-10T12:00:00.000Z" }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ expiresAt: "2026-12-20T12:00:00.000Z" }, nowMs).ok, false);
  assert.equal(AdminCore.validateCreateInviteInput({ code: "MANUAL" }, nowMs).ok, false);
});

test("validateRevokeInviteInput strictly requires { revoked: boolean }", () => {
  assert.deepEqual(AdminCore.validateRevokeInviteInput({ revoked: true }), { ok: true, value: { revoked: true } });
  assert.deepEqual(AdminCore.validateRevokeInviteInput({ revoked: false }), { ok: true, value: { revoked: false } });
  assert.equal(AdminCore.validateRevokeInviteInput({ revoked: "true" }).ok, false);
  assert.equal(AdminCore.validateRevokeInviteInput({ revoked: true, extra: 1 }).ok, false);
  assert.equal(AdminCore.validateRevokeInviteInput(null).ok, false);
});

test("computeInviteStatus and filterInviteCodes classify active, revoked, expired, and exhausted codes", () => {
  const nowMs = Date.parse("2026-12-30T12:00:00.000Z");
  const rows = [
    AdminCore.normalizeAdminInviteRow({ code: "VIGOR-AAAA-AAAA", label: "Active", max_uses: 2, uses_count: 1, revoked: false, expires_at: "2027-01-10T00:00:00Z" }, nowMs),
    AdminCore.normalizeAdminInviteRow({ code: "VIGOR-BBBB-BBBB", label: "Revoked", max_uses: 2, uses_count: 0, revoked: true }, nowMs),
    AdminCore.normalizeAdminInviteRow({ code: "VIGOR-CCCC-CCCC", label: "Expired", max_uses: 2, uses_count: 0, revoked: false, expires_at: "2026-12-01T00:00:00Z" }, nowMs),
    AdminCore.normalizeAdminInviteRow({ code: "VIGOR-DDDD-DDDD", label: "Exhausted", max_uses: 1, uses_count: 1, revoked: false }, nowMs),
  ];

  assert.deepEqual(rows.map((r) => r.status), ["active", "revoked", "expired", "exhausted"]);
  assert.equal(AdminCore.filterInviteCodes(rows, { status: "active" }, nowMs).length, 1);
  assert.equal(AdminCore.filterInviteCodes(rows, { status: "revoked" }, nowMs).length, 1);
  assert.equal(AdminCore.filterInviteCodes(rows, { status: "expired" }, nowMs).length, 1);
  assert.equal(AdminCore.filterInviteCodes(rows, { status: "exhausted" }, nowMs).length, 1);
  assert.equal(AdminCore.filterInviteCodes(rows, { status: "all", query: "bbbb" }, nowMs).length, 1);
});

test("validateUserStatusTransition enforces transitions, blocks self-change and admin suspension", () => {
  const adminId = "11111111-1111-4111-8111-111111111111";
  const otherAdmin = { id: "22222222-2222-4222-8222-222222222222", role: "admin", status: "active" };
  const userPending = { id: "33333333-3333-4333-8333-333333333333", role: "user", status: "pending" };
  const userActive = { id: "44444444-4444-4444-8444-444444444444", role: "user", status: "active" };
  const userSuspended = { id: "55555555-5555-4555-8555-555555555555", role: "user", status: "suspended" };

  // pending -> active / suspended
  assert.deepEqual(
    AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userPending, nextStatus: "active" }),
    { ok: true, status: "active", previousStatus: "pending", noop: false },
  );
  assert.deepEqual(
    AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userPending, nextStatus: "suspended" }),
    { ok: true, status: "suspended", previousStatus: "pending", noop: false },
  );

  // active <-> suspended
  assert.equal(AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userActive, nextStatus: "suspended" }).ok, true);
  assert.equal(AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userSuspended, nextStatus: "active" }).ok, true);

  // noop
  assert.equal(AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userActive, nextStatus: "active" }).noop, true);

  // invalid target status
  const bad = AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: userActive, nextStatus: "pending" });
  assert.equal(bad.ok, false);
  assert.equal(bad.status, 400);

  // self change forbidden
  const selfRes = AdminCore.validateUserStatusTransition({
    actorUserId: adminId,
    targetUser: { id: adminId, role: "admin", status: "active" },
    nextStatus: "suspended",
  });
  assert.equal(selfRes.ok, false);
  assert.equal(selfRes.status, 409);
  assert.equal(selfRes.errorCode, "SELF_STATUS_CHANGE_FORBIDDEN");

  // suspending another admin forbidden
  const adminRes = AdminCore.validateUserStatusTransition({ actorUserId: adminId, targetUser: otherAdmin, nextStatus: "suspended" });
  assert.equal(adminRes.ok, false);
  assert.equal(adminRes.status, 409);
  assert.equal(adminRes.errorCode, "ADMIN_PROTECTED");
});
