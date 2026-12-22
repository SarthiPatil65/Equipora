import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSession, requireSuperAdmin, writeAuditLog } from "./lib/authz";

export const listRegions = query({
  args: {
    sessionToken: v.string(),
    includeInactive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);

    // Regional managers only see their own assigned region
    if (user.role === "regional_manager") {
      if (!user.regionId) return [];
      const region = await ctx.db.get("regions", user.regionId);
      return region ? [region] : [];
    }

    const regions = args.includeInactive
      ? await ctx.db.query("regions").take(200)
      : await ctx.db
          .query("regions")
          .withIndex("by_active", (q) => q.eq("isActive", true))
          .take(200);

    return regions.sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const createRegion = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    code: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const code = args.code.trim().toUpperCase();
    const name = args.name.trim();

    if (!/^[A-Z0-9_-]{2,20}$/.test(code)) {
      throw new ConvexError(
        "Region code must be 2–20 uppercase letters, numbers, hyphens, or underscores."
      );
    }

    const existing = await ctx.db
      .query("regions")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique();

    if (existing) {
      throw new ConvexError(`Region code "${code}" already exists.`);
    }

    const now = Date.now();
    const regionId = await ctx.db.insert("regions", {
      name,
      code,
      description: args.description?.trim(),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "region.created",
      resourceType: "region",
      resourceId: regionId,
      regionId,
      metadata: { name, code },
    });

    return regionId;
  },
});

export const updateRegion = mutation({
  args: {
    sessionToken: v.string(),
    regionId: v.id("regions"),
    name: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const region = await ctx.db.get("regions", args.regionId);
    if (!region) {
      throw new ConvexError("Region not found.");
    }

    await ctx.db.patch("regions", args.regionId, {
      name: args.name.trim(),
      description: args.description?.trim(),
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "region.updated",
      resourceType: "region",
      resourceId: args.regionId,
      regionId: args.regionId,
      metadata: { name: args.name.trim() },
    });

    return { ok: true };
  },
});

export const setRegionActive = mutation({
  args: {
    sessionToken: v.string(),
    regionId: v.id("regions"),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const region = await ctx.db.get("regions", args.regionId);
    if (!region) {
      throw new ConvexError("Region not found.");
    }

    await ctx.db.patch("regions", args.regionId, {
      isActive: args.isActive,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: args.isActive ? "region.activated" : "region.deactivated",
      resourceType: "region",
      resourceId: args.regionId,
      regionId: args.regionId,
    });

    return { ok: true };
  },
});

export const deleteRegion = mutation({
  args: {
    sessionToken: v.string(),
    regionId: v.id("regions"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSuperAdmin(ctx, args.sessionToken);
    const region = await ctx.db.get("regions", args.regionId);
    if (!region) {
      throw new ConvexError("Region not found.");
    }

    const hasManager = await ctx.db
      .query("users")
      .withIndex("by_region", (q) => q.eq("regionId", args.regionId))
      .first();
    if (hasManager) {
      throw new ConvexError(
        "Cannot delete a region with assigned managers. Reassign or remove them first."
      );
    }

    const hasCustomer = await ctx.db
      .query("customers")
      .withIndex("by_region", (q) => q.eq("regionId", args.regionId))
      .first();
    if (hasCustomer) {
      throw new ConvexError(
        "Cannot delete a region with existing customers."
      );
    }

    const hasEnquiry = await ctx.db
      .query("enquiries")
      .withIndex("by_region", (q) => q.eq("regionId", args.regionId))
      .first();
    if (hasEnquiry) {
      throw new ConvexError(
        "Cannot delete a region with existing enquiries."
      );
    }

    await ctx.db.delete("regions", args.regionId);

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "region.deleted",
      resourceType: "region",
      resourceId: args.regionId,
      metadata: { name: region.name, code: region.code },
    });

    return { ok: true };
  },
});
