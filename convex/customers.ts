import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  assertRegionOwnership,
  requireSession,
  requireSuperAdmin,
  resolveAuthorizedRegionId,
  writeAuditLog,
} from "./lib/authz";
import { isValidMobile, normalizeMobile } from "./lib/security";

export const listCustomers = query({
  args: {
    sessionToken: v.string(),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const scopedRegionId = resolveAuthorizedRegionId(user, args.regionId);

    return scopedRegionId
      ? await ctx.db
          .query("customers")
          .withIndex("by_region_created", (q) =>
            q.eq("regionId", scopedRegionId)
          )
          .order("desc")
          .take(200)
      : await ctx.db.query("customers").order("desc").take(200);
  },
});

export const getCustomer = query({
  args: {
    sessionToken: v.string(),
    customerId: v.id("customers"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const customer = await ctx.db.get("customers", args.customerId);
    if (!customer) throw new ConvexError("Customer not found.");
    assertRegionOwnership(user, customer.regionId);
    return customer;
  },
});

export const createCustomer = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    organisation: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    regionId: v.optional(v.id("regions")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const targetRegionId = resolveAuthorizedRegionId(user, args.regionId);
    if (!targetRegionId) throw new ConvexError("A valid regionId is required.");

    const region = await ctx.db.get("regions", targetRegionId);
    if (!region || !region.isActive) {
      throw new ConvexError("Target region not found or inactive.");
    }

    const phone = normalizeMobile(args.phone);
    if (!isValidMobile(phone)) {
      throw new ConvexError("Please provide a valid phone number.");
    }

    const now = Date.now();
    const customerId = await ctx.db.insert("customers", {
      name: args.name.trim(),
      organisation: args.organisation.trim(),
      phone,
      email: args.email?.trim() || undefined,
      regionId: targetRegionId,
      createdBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    // O(1) counter bump in the same transaction
    await ctx.db.patch("regions", targetRegionId, {
      customerCount: (region.customerCount ?? 0) + 1,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "customer.created",
      resourceType: "customer",
      resourceId: customerId,
      regionId: targetRegionId,
      metadata: { organisation: args.organisation.trim() },
    });

    return customerId;
  },
});

export const updateCustomer = mutation({
  args: {
    sessionToken: v.string(),
    customerId: v.id("customers"),
    name: v.string(),
    organisation: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireSession(ctx, args.sessionToken);
    const customer = await ctx.db.get("customers", args.customerId);
    if (!customer) throw new ConvexError("Customer not found.");
    assertRegionOwnership(user, customer.regionId);

    const phone = normalizeMobile(args.phone);
    if (!isValidMobile(phone)) {
      throw new ConvexError("Please provide a valid phone number.");
    }

    await ctx.db.patch("customers", args.customerId, {
      name: args.name.trim(),
      organisation: args.organisation.trim(),
      phone,
      email: args.email?.trim() || undefined,
      updatedAt: Date.now(),
    });

    await writeAuditLog(ctx, {
      userId: user._id,
      action: "customer.updated",
      resourceType: "customer",
      resourceId: args.customerId,
      regionId: customer.regionId,
    });

    return { ok: true };
  },
});

export const reassignCustomerRegion = mutation({
  args: {
    sessionToken: v.string(),
    customerId: v.id("customers"),
    newRegionId: v.id("regions"),
  },
  handler: async (ctx, args) => {
    const { user: admin } = await requireSuperAdmin(ctx, args.sessionToken);
    const customer = await ctx.db.get("customers", args.customerId);
    if (!customer) throw new ConvexError("Customer not found.");
    if (customer.regionId === args.newRegionId) return { ok: true };

    const oldRegion = await ctx.db.get("regions", customer.regionId);
    const newRegion = await ctx.db.get("regions", args.newRegionId);
    if (!newRegion || !newRegion.isActive) {
      throw new ConvexError("Target region not found or inactive.");
    }

    const now = Date.now();
    await ctx.db.patch("customers", args.customerId, {
      regionId: args.newRegionId,
      updatedAt: now,
    });

    // Update O(1) counters atomically
    if (oldRegion) {
      await ctx.db.patch("regions", oldRegion._id, {
        customerCount: Math.max(0, (oldRegion.customerCount ?? 1) - 1),
        updatedAt: now,
      });
    }
    await ctx.db.patch("regions", newRegion._id, {
      customerCount: (newRegion.customerCount ?? 0) + 1,
      updatedAt: now,
    });

    await writeAuditLog(ctx, {
      userId: admin._id,
      action: "customer.region_reassigned",
      resourceType: "customer",
      resourceId: args.customerId,
      regionId: args.newRegionId,
      metadata: {
        previousRegionId: customer.regionId,
        newRegionId: args.newRegionId,
      },
    });

    return { ok: true };
  },
});
