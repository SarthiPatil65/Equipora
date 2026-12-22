import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSuperAdmin, writeAuditLog } from "./lib/authz";

export const listManagers = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
    accessStatus: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("approved"),
        v.literal("rejected")
      )
    ),
  },
  handler: async (ctx, args) => {
    await requireSuperAdmin(ctx, args.sessionToken);

    const users = args.accessStatus
      ? await ctx.db
          .query("users")
          .withIndex("by_access_status", (q) =>
            q.eq("accessStatus", args.accessStatus)
          )
          .take(200)
      : args.regionId
        ? await ctx.db
            .query("users")
            .withIndex("by_region", (q) => q.eq("regionId", args.regionId))
            .take(200)
        : await ctx.db.query("users").take(200);

    // Strip secret hashes & salts from client responses
    return users
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((u) => ({
        _id: u._id,
        username: u.username,
        fullName: u.fullName,
        mobileNumber: u.mobileNumber,
        role: u.role,
        regionId: u.regionId,
        accessStatus: u.accessStatus ?? (u.isActive ? "approved" : "pending"),
        isActive: u.isActive,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      }));
  },
});

export const approveManagerAccess = mutation({
  args: {
    sessionToken: v.string(),
    managerId: v.id("users"),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const manager = await ctx.db.get("users", args.managerId);
    if (!manager) {
      throw new ConvexError("Manager request not found.");
    }
    if (manager.role !== "regional_manager") {
      throw new ConvexError("Only regional manager requests can be approved.");
    }

    const assignedRegionId = args.regionId ?? manager.regionId;
    if (!assignedRegionId) {
      throw new ConvexError("Assign a valid district/region before approving.");
    }
    const region = await ctx.db.get("regions", assignedRegionId);
    if (!region || !region.isActive) {
      throw new ConvexError("Assigned region does not exist or is inactive.");
    }

    await ctx.db.patch("users", args.managerId, {
      regionId: assignedRegionId,
      accessStatus: "approved",
      isActive: true,
      failedAttempts: 0,
      lockedUntil: undefined,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "manager.access_approved",
      resourceType: "user",
      resourceId: args.managerId,
      regionId: assignedRegionId,
      metadata: { username: manager.username, regionCode: region.code },
    });

    return { ok: true };
  },
});

export const rejectManagerAccess = mutation({
  args: {
    sessionToken: v.string(),
    managerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const manager = await ctx.db.get("users", args.managerId);
    if (!manager) {
      throw new ConvexError("Manager request not found.");
    }
    if (manager.role === "super_admin") {
      throw new ConvexError("Cannot reject a Super Admin account.");
    }

    await ctx.db.delete("users", args.managerId);

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "manager.access_rejected",
      resourceType: "user",
      resourceId: args.managerId,
      regionId: manager.regionId,
      metadata: { username: manager.username },
    });

    return { ok: true };
  },
});

export const reassignManagerRegion = mutation({
  args: {
    sessionToken: v.string(),
    managerId: v.id("users"),
    regionId: v.id("regions"),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const manager = await ctx.db.get("users", args.managerId);
    if (!manager || manager.role !== "regional_manager") {
      throw new ConvexError("Regional manager account not found.");
    }

    const region = await ctx.db.get("regions", args.regionId);
    if (!region || !region.isActive) {
      throw new ConvexError("Target region not found or inactive.");
    }

    const previousRegionId = manager.regionId;
    await ctx.db.patch("users", args.managerId, {
      regionId: args.regionId,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "manager.region_reassigned",
      resourceType: "user",
      resourceId: args.managerId,
      regionId: args.regionId,
      metadata: {
        previousRegionId: previousRegionId ?? null,
        newRegionId: args.regionId,
      },
    });

    return { ok: true };
  },
});

export const setManagerActive = mutation({
  args: {
    sessionToken: v.string(),
    managerId: v.id("users"),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const manager = await ctx.db.get("users", args.managerId);
    if (!manager) {
      throw new ConvexError("Manager account not found.");
    }
    if (manager._id === admin._id && !args.isActive) {
      throw new ConvexError("You cannot deactivate your own Super Admin account.");
    }

    const now = Date.now();
    await ctx.db.patch("users", args.managerId, {
      isActive: args.isActive,
      updatedAt: now,
    });

    if (!args.isActive) {
      const sessions = await ctx.db
        .query("sessions")
        .withIndex("by_user", (q) => q.eq("userId", args.managerId))
        .take(50);
      for (const s of sessions) {
        if (s.revokedAt === undefined) {
          await ctx.db.patch("sessions", s._id, { revokedAt: now });
        }
      }
    }

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: args.isActive ? "manager.activated" : "manager.deactivated",
      resourceType: "user",
      resourceId: args.managerId,
      regionId: manager.regionId,
    });

    return { ok: true };
  },
});

export const revokeManagerSessions = mutation({
  args: {
    sessionToken: v.string(),
    managerId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const now = Date.now();
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_user", (q) => q.eq("userId", args.managerId))
      .take(100);

    let revokedCount = 0;
    for (const s of sessions) {
      if (s.revokedAt === undefined) {
        await ctx.db.patch("sessions", s._id, { revokedAt: now });
        revokedCount++;
      }
    }

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "manager.sessions_revoked",
      resourceType: "user",
      resourceId: args.managerId,
      metadata: { revokedCount },
    });

    return { revokedCount };
  },
});
