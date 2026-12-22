import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ACCESS_KEY_MAX_ATTEMPTS,
  hashAccessKey,
  hashToken,
  isValidMobile,
  normalizeMobile,
  normalizeUsername,
  randomHex,
  timingSafeEqualStr,
} from "../convex/lib/security.ts";

function resolveRegion(
  user: { role: "super_admin" | "regional_manager"; regionId?: string },
  requestedRegionId?: string
): string | undefined {
  if (user.role === "super_admin") return requestedRegionId;
  if (!user.regionId) {
    throw new Error("FORBIDDEN: Regional Manager has no assigned region.");
  }
  if (requestedRegionId && requestedRegionId !== user.regionId) {
    throw new Error("FORBIDDEN: Cross-region access is not permitted.");
  }
  return user.regionId;
}

function assertOwnership(
  user: { role: "super_admin" | "regional_manager"; regionId?: string },
  resourceRegionId?: string
): void {
  if (user.role === "super_admin") return;
  if (!user.regionId || !resourceRegionId || user.regionId !== resourceRegionId) {
    throw new Error("FORBIDDEN: Resource does not belong to your assigned region.");
  }
}

describe("Request Access Key Security Helpers", () => {
  it("normalizes usernames and mobile numbers", () => {
    assert.equal(normalizeUsername("  mgr-kol-001 "), "MGR-KOL-001");
    assert.equal(normalizeMobile(" +91 98765-43210 "), "+919876543210");
    assert.equal(isValidMobile("+919876543210"), true);
    assert.equal(isValidMobile("+1234"), false);
  });

  it("enforces 5 max attempts before lockout", () => {
    assert.equal(ACCESS_KEY_MAX_ATTEMPTS, 5);
  });

  it("hashes secret access keys with salt and verifies in constant time", async () => {
    const key = "Kolhapur@2026";
    const saltA = randomHex(16);
    const saltB = randomHex(16);

    const hashA = await hashAccessKey(key, saltA);
    const hashA2 = await hashAccessKey(key, saltA);
    const hashB = await hashAccessKey(key, saltB);
    const wrongHash = await hashAccessKey("WrongKey#999", saltA);

    assert.equal(timingSafeEqualStr(hashA, hashA2), true);
    assert.equal(timingSafeEqualStr(hashA, hashB), false);
    assert.equal(timingSafeEqualStr(hashA, wrongHash), false);
    assert.notEqual(hashA, key);
  });

  it("hashes opaque session tokens deterministically", async () => {
    const token = randomHex(32);
    const h1 = await hashToken(token);
    const h2 = await hashToken(token);
    assert.equal(h1, h2);
    assert.notEqual(h1, token);
  });
});

describe("Maharashtra -> District RBAC & Data Isolation", () => {
  const maharashtraAdmin = { role: "super_admin" as const };
  const kolhapurManager = {
    role: "regional_manager" as const,
    regionId: "reg_kolhapur",
  };
  const unassignedManager = { role: "regional_manager" as const };

  it("allows Maharashtra Admin access to Kolhapur, Satara, Sangli", () => {
    assert.equal(resolveRegion(maharashtraAdmin), undefined);
    assert.equal(resolveRegion(maharashtraAdmin, "reg_kolhapur"), "reg_kolhapur");
    assert.equal(resolveRegion(maharashtraAdmin, "reg_satara"), "reg_satara");
    assert.doesNotThrow(() => assertOwnership(maharashtraAdmin, "reg_sangli"));
  });

  it("restricts Kolhapur Manager strictly to Kolhapur", () => {
    assert.equal(resolveRegion(kolhapurManager), "reg_kolhapur");
    assert.equal(resolveRegion(kolhapurManager, "reg_kolhapur"), "reg_kolhapur");
    assert.throws(
      () => resolveRegion(kolhapurManager, "reg_satara"),
      /FORBIDDEN/
    );
  });

  it("blocks cross-district IDOR ownership checks", () => {
    assert.doesNotThrow(() => assertOwnership(kolhapurManager, "reg_kolhapur"));
    assert.throws(
      () => assertOwnership(kolhapurManager, "reg_sangli"),
      /FORBIDDEN/
    );
  });

  it("blocks managers with no assigned district", () => {
    assert.throws(() => resolveRegion(unassignedManager), /FORBIDDEN/);
  });
});
