import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireSession, writeAuditLog } from "./lib/authz";

export const submitBuyerVerification = mutation({
  args: {
    fullName: v.string(),
    organisation: v.string(),
    orgType: v.union(
      v.literal("hospital"),
      v.literal("clinic"),
      v.literal("pharmacy"),
      v.literal("diagnostic_lab"),
      v.literal("distributor")
    ),
    licenseNumber: v.string(),
    regionName: v.string(),
    role: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("buyerUsers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (existing) {
      throw new ConvexError("An account with this work email already exists.");
    }

    const now = Date.now();
    const id = await ctx.db.insert("buyerUsers", {
      fullName: args.fullName.trim(),
      organisation: args.organisation.trim(),
      orgType: args.orgType,
      licenseNumber: args.licenseNumber.trim().toUpperCase(),
      regionName: args.regionName.trim(),
      verificationStatus: "pending",
      role: args.role?.trim() || undefined,
      email,
      phone: args.phone?.trim() || undefined,
      avatarUrl: args.avatarUrl || undefined,
      hasAccess: false,
      createdAt: now,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      action: "buyer.verification_requested",
      resourceType: "buyerUser",
      resourceId: id,
      metadata: {
        organisation: args.organisation.trim(),
        orgType: args.orgType,
        regionName: args.regionName.trim(),
      },
    });

    return { id, status: "pending" as const };
  },
});

export const listBuyers = query({
  args: { sessionToken: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const buyers = await ctx.db.query("buyerUsers").take(500);

    // Super Admin sees all; Regional Manager sees only buyers in their region
    if (user.role === "super_admin") {
      return buyers.sort((a, b) => b.createdAt - a.createdAt);
    }

    if (!user.regionId) return [];
    const region = await ctx.db.get("regions", user.regionId);
    if (!region) return [];

    return buyers
      .filter(
        (b) =>
          (b.regionName ?? "").trim().toLowerCase() ===
          region.name.trim().toLowerCase()
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const setBuyerVerificationStatus = mutation({
  args: {
    sessionToken: v.string(),
    buyerId: v.id("buyerUsers"),
    status: v.union(
      v.literal("pending"),
      v.literal("verified"),
      v.literal("rejected")
    ),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const buyer = await ctx.db.get("buyerUsers", args.buyerId);
    if (!buyer) throw new ConvexError("Buyer record not found.");

    // Regional Manager can only verify buyers matching their assigned region
    if (user.role !== "super_admin") {
      if (!user.regionId) throw new ConvexError("FORBIDDEN: No assigned region.");
      const region = await ctx.db.get("regions", user.regionId);
      if (
        !region ||
        (buyer.regionName ?? "").trim().toLowerCase() !==
          region.name.trim().toLowerCase()
      ) {
        throw new ConvexError(
          "FORBIDDEN: Buyer does not belong to your assigned region."
        );
      }
    }

    await ctx.db.patch("buyerUsers", args.buyerId, {
      verificationStatus: args.status,
      hasAccess: args.status === "verified",
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: `buyer.verification_${args.status}`,
      resourceType: "buyerUser",
      resourceId: args.buyerId,
      regionId: user.regionId,
      metadata: { organisation: buyer.organisation },
    });

    return { ok: true };
  },
});

export const updateBuyerProfileByEmail = mutation({
  args: {
    email: v.string(),
    fullName: v.string(),
    organisation: v.string(),
    orgType: v.optional(
      v.union(
        v.literal("hospital"),
        v.literal("clinic"),
        v.literal("pharmacy"),
        v.literal("diagnostic_lab"),
        v.literal("distributor")
      )
    ),
    licenseNumber: v.optional(v.string()),
    regionName: v.optional(v.string()),
    role: v.optional(v.string()),
    phone: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("buyerUsers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (!existing) {
      throw new ConvexError("Buyer profile not found.");
    }

    await ctx.db.patch("buyerUsers", existing._id, {
      fullName: args.fullName.trim(),
      organisation: args.organisation.trim(),
      ...(args.orgType !== undefined ? { orgType: args.orgType } : {}),
      ...(args.licenseNumber !== undefined
        ? { licenseNumber: args.licenseNumber.trim().toUpperCase() }
        : {}),
      ...(args.regionName !== undefined
        ? { regionName: args.regionName.trim() }
        : {}),
      ...(args.role !== undefined ? { role: args.role.trim() || undefined } : {}),
      ...(args.phone !== undefined
        ? { phone: args.phone.trim() || undefined }
        : {}),
      avatarUrl: args.avatarUrl || undefined,
      updatedAt: Date.now(),
    });

    return { ok: true };
  },
});

export const getBuyerStatusByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!email) return null;
    const buyer = await ctx.db
      .query("buyerUsers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (!buyer) return null;
    return {
      verificationStatus: buyer.verificationStatus ?? "pending",
      hasAccess: buyer.hasAccess,
    };
  },
});
