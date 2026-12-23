import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSession, writeAuditLog } from "./lib/authz";
import {
  ACCESS_KEY_MAX_ATTEMPTS,
  ACCOUNT_LOCKOUT_MS,
  hashAccessKey,
  hashToken,
  isValidMobile,
  normalizeMobile,
  normalizeUsername,
  randomHex,
  SESSION_TTL_MS,
  timingSafeEqualStr,
} from "./lib/security";

const GENERIC_LOGIN_ERROR =
  "Invalid credentials or account awaiting Super Admin approval.";

/**
 * Public query for the Request Access dropdown.
 * Returns only non-sensitive active district/region identifiers.
 */
export const listPublicActiveRegions = query({
  args: {},
  handler: async (ctx) => {
    const regions = await ctx.db
      .query("regions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .take(100);

    return regions
      .filter((r) => r.code !== "UNASSIGNED")
      .sort((a, b) => {
        const scoreA =
          (a.customerCount ?? 0) +
          (a.newEnquiryCount ?? 0) +
          (a.contactedEnquiryCount ?? 0) +
          (a.closedEnquiryCount ?? 0);
        const scoreB =
          (b.customerCount ?? 0) +
          (b.newEnquiryCount ?? 0) +
          (b.contactedEnquiryCount ?? 0) +
          (b.closedEnquiryCount ?? 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return a.name.localeCompare(b.name);
      })
      .map((r) => ({
        _id: r._id,
        name: r.name,
        code: r.code,
        description: r.description,
      }));
  },
});

/**
 * Step 1: Manager submits a self-service Request Access application.
 * - Manager chooses their own Secret Access Key (stored only as salted SHA-256 hash).
 * - Account starts as `accessStatus: "pending"`, `isActive: false`.
 * - Super Admin must approve before login is permitted.
 * - Zero SMS, zero chat, zero secret sharing required.
 */
export const requestManagerAccess = mutation({
  args: {
    fullName: v.string(),
    username: v.string(),
    regionId: v.id("regions"),
    accessKey: v.string(),
    mobileNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const username = normalizeUsername(args.username);
    const fullName = args.fullName.trim();
    const rawKey = args.accessKey.trim();

    if (fullName.length < 2) {
      throw new ConvexError("Full name is required.");
    }
    if (!/^[A-Z0-9_-]{4,32}$/.test(username)) {
      throw new ConvexError(
        "Username must be 4–32 uppercase characters (letters, numbers, -, _)."
      );
    }
    if (rawKey.length < 8) {
      throw new ConvexError("Secret Access Key must be at least 8 characters.");
    }

    let mobileNumber: string | undefined = undefined;
    if (args.mobileNumber && args.mobileNumber.trim().length > 0) {
      const normalized = normalizeMobile(args.mobileNumber);
      if (!isValidMobile(normalized)) {
        throw new ConvexError(
          "Mobile number must be valid E.164 format (e.g., +919876543210)."
        );
      }
      mobileNumber = normalized;
    }

    const region = await ctx.db.get("regions", args.regionId);
    if (!region || !region.isActive || region.code === "UNASSIGNED") {
      throw new ConvexError("Please select a valid active district/region.");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .unique();
    if (existing) {
      throw new ConvexError(
        "That username is already registered or awaiting approval."
      );
    }

    const salt = randomHex(16);
    const accessKeyHash = await hashAccessKey(rawKey, salt);
    const now = Date.now();

    const userId = await ctx.db.insert("users", {
      username,
      fullName,
      mobileNumber,
      role: "regional_manager", // Strictly cannot self-assign super_admin
      regionId: args.regionId,
      accessKeyHash,
      accessKeySalt: salt,
      accessStatus: "pending",
      failedAttempts: 0,
      isActive: false,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId,
      action: "manager.access_requested",
      resourceType: "user",
      resourceId: userId,
      regionId: args.regionId,
      metadata: { username, regionCode: region.code },
    });

    return {
      ok: true,
      username,
      status: "pending" as const,
      message: `Access request submitted for ${username}. You can sign in once the Super Admin approves your account.`,
    };
  },
});

/**
 * Step 2: Single-mutation login with Username + Secret Access Key.
 * Time complexity: O(log n) index lookup + constant-time SHA-256 compare.
 * Enforces 5-attempt lockout (15 min) and generic anti-enumeration errors.
 */
export const loginWithAccessKey = mutation({
  args: {
    username: v.string(),
    accessKey: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const username = normalizeUsername(args.username);
    const rawKey = args.accessKey.trim();

    if (!username || !rawKey) {
      return { status: "error" as const, message: GENERIC_LOGIN_ERROR };
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .unique();

    if (
      !user ||
      !user.isActive ||
      user.accessStatus === "pending" ||
      user.accessStatus === "rejected" ||
      !user.accessKeyHash ||
      !user.accessKeySalt
    ) {
      return { status: "error" as const, message: GENERIC_LOGIN_ERROR };
    }

    const now = Date.now();
    if (user.lockedUntil && user.lockedUntil > now) {
      return {
        status: "error" as const,
        message: "LOCKED: Too many failed attempts. Please try again in 15 minutes.",
      };
    }

    const candidateHash = await hashAccessKey(rawKey, user.accessKeySalt);
    if (!timingSafeEqualStr(candidateHash, user.accessKeyHash)) {
      const nextAttempts = (user.failedAttempts ?? 0) + 1;
      const shouldLock = nextAttempts >= ACCESS_KEY_MAX_ATTEMPTS;

      await ctx.db.patch("users", user._id, {
        failedAttempts: shouldLock ? 0 : nextAttempts,
        ...(shouldLock ? { lockedUntil: now + ACCOUNT_LOCKOUT_MS } : {}),
        updatedAt: now,
      });

      await writeAuditLog(ctx, {
        userId: user._id,
        action: shouldLock ? "auth.account_locked" : "auth.login_failed",
        resourceType: "user",
        resourceId: user._id,
        regionId: user.regionId,
        metadata: { attempts: nextAttempts },
      });

      return {
        status: "error" as const,
        message: shouldLock
          ? "LOCKED: Too many failed attempts. Account locked for 15 minutes."
          : GENERIC_LOGIN_ERROR,
      };
    }

    // Enforce district match for Regional Managers (never trust client-selected region)
    if (
      user.role === "regional_manager" &&
      args.regionId &&
      args.regionId !== user.regionId
    ) {
      return {
        status: "error" as const,
        message: "FORBIDDEN: You are not authorized to access the selected district.",
      };
    }

    const effectiveRegionId =
      user.role === "super_admin" ? args.regionId : user.regionId;

    // Success — clear lockout state and issue opaque session token (only hash stored)
    if ((user.failedAttempts ?? 0) > 0 || user.lockedUntil) {
      await ctx.db.patch("users", user._id, {
        failedAttempts: 0,
        lockedUntil: undefined,
        updatedAt: now,
      });
    }

    const rawSessionToken = randomHex(32);
    const tokenHash = await hashToken(rawSessionToken);
    const expiresAt = now + SESSION_TTL_MS;

    const sessionId = await ctx.db.insert("sessions", {
      userId: user._id,
      tokenHash,
      expiresAt,
      createdAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "auth.login_success",
      resourceType: "session",
      resourceId: sessionId,
      regionId: user.regionId,
    });

    return {
      status: "authenticated" as const,
      sessionToken: rawSessionToken,
      expiresAt,
      selectedRegionId: effectiveRegionId,
      user: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        regionId: user.regionId,
      },
    };
  },
});

export const logout = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const tokenHash = await hashToken(args.sessionToken.trim());
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token_hash", (q) => q.eq("tokenHash", tokenHash))
      .unique();

    if (session && session.revokedAt === undefined) {
      await ctx.db.patch("sessions", session._id, { revokedAt: Date.now() });
      await writeAuditLog(ctx, {
        userId: session.userId,
        action: "auth.logout",
        resourceType: "session",
        resourceId: session._id,
      });
    }
    return { ok: true };
  },
});

export const getCurrentSession = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    let resolved;
    try {
      resolved = await requireSession(ctx, args.sessionToken);
    } catch {
      return null;
    }
    const { user, session } = resolved;
    const region = user.regionId
      ? await ctx.db.get("regions", user.regionId)
      : null;

    return {
      user: {
        _id: user._id,
        username: user.username,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        role: user.role,
        regionId: user.regionId,
        regionName: region?.name,
        regionCode: region?.code,
      },
      sessionExpiresAt: session.expiresAt,
    };
  },
});
