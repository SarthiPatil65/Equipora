import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import {
  hashAccessKey,
  normalizeUsername,
  randomHex,
} from "./lib/security";

/**
 * One-shot cleanup: deletes seeded regions that have zero managers, customers, or enquiries.
 */
export const clearEmptySeededRegions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const regions = await ctx.db.query("regions").take(200);
    let deleted = 0;

    for (const r of regions) {
      const hasManager = await ctx.db
        .query("users")
        .withIndex("by_region", (q) => q.eq("regionId", r._id))
        .first();
      const hasCustomer = await ctx.db
        .query("customers")
        .withIndex("by_region", (q) => q.eq("regionId", r._id))
        .first();
      const hasEnquiry = await ctx.db
        .query("enquiries")
        .withIndex("by_region", (q) => q.eq("regionId", r._id))
        .first();

      if (!hasManager && !hasCustomer && !hasEnquiry) {
        await ctx.db.delete("regions", r._id);
        deleted++;
      }
    }

    return { deleted };
  },
});

export const bootstrapMaharashtra = internalMutation({
  args: {
    superAdminUsername: v.optional(v.string()),
    superAdminAccessKey: v.optional(v.string()),
    superAdminName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    let superAdminUpdated = false;

    // Only create/update Super Admin — do not auto-seed placeholder branches
    if (args.superAdminUsername && args.superAdminAccessKey) {
      const username = normalizeUsername(args.superAdminUsername);
      const salt = randomHex(16);
      const accessKeyHash = await hashAccessKey(
        args.superAdminAccessKey.trim(),
        salt
      );

      const existing = await ctx.db
        .query("users")
        .withIndex("by_username", (q) => q.eq("username", username))
        .unique();

      if (!existing) {
        await ctx.db.insert("users", {
          username,
          fullName: args.superAdminName?.trim() || "Super Admin",
          role: "super_admin",
          accessKeyHash,
          accessKeySalt: salt,
          accessStatus: "approved",
          failedAttempts: 0,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
        superAdminUpdated = true;
      } else {
        await ctx.db.patch("users", existing._id, {
          role: "super_admin",
          accessKeyHash,
          accessKeySalt: salt,
          accessStatus: "approved",
          failedAttempts: 0,
          lockedUntil: undefined,
          isActive: true,
          updatedAt: now,
        });
        superAdminUpdated = true;
      }
    }

    return { superAdminUpdated };
  },
});
